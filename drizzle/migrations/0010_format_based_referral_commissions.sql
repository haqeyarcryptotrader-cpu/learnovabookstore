ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referred_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE TABLE public.referral_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.referral_clicks TO service_role;
ALTER TABLE public.referral_clicks ENABLE ROW LEVEL SECURITY;

CREATE INDEX referral_clicks_referrer_created_idx
  ON public.referral_clicks(referrer_id, created_at DESC);
CREATE INDEX profiles_referred_by_idx ON public.profiles(referred_by);

CREATE OR REPLACE FUNCTION public.calculate_referral_commission(items jsonb)
RETURNS numeric
LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(sum(
    (it->>'price')::numeric * (it->>'qty')::integer *
    CASE it->>'format'
      WHEN 'hard' THEN 0.10
      WHEN 'soft' THEN 0.25
      ELSE 0
    END
  ), 0)
  FROM jsonb_array_elements(coalesce(items, '[]'::jsonb)) AS e(it);
$$;

CREATE OR REPLACE FUNCTION public.protect_referral_code() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.referral_code := public.gen_referral_code();
    IF current_setting('lnv.referral_claim', true) IS DISTINCT FROM 'on' THEN
      NEW.referred_by := NULL;
    END IF;
  ELSIF NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.referral_code := OLD.referral_code;
    IF current_setting('lnv.referral_claim', true) IS DISTINCT FROM 'on' THEN
      NEW.referred_by := OLD.referred_by;
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.claim_stored_referral(_code text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid; rphone text; own record; code text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  code := NULLIF(upper(trim(coalesce(_code, ''))), '');
  IF code IS NULL OR code !~ '^[A-Z0-9]{4,12}$' THEN RETURN; END IF;
  SELECT id, referred_by, phone INTO own FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR own.referred_by IS NOT NULL THEN RETURN; END IF;
  SELECT p.id, p.phone INTO r, rphone FROM public.profiles p WHERE p.referral_code = code;
  IF r IS NULL OR r = auth.uid() THEN RETURN; END IF;
  IF length(regexp_replace(coalesce(rphone, ''), '\D', '', 'g')) >= 9
     AND length(regexp_replace(coalesce(own.phone, ''), '\D', '', 'g')) >= 9
     AND right(regexp_replace(rphone, '\D', '', 'g'), 9) = right(regexp_replace(own.phone, '\D', '', 'g'), 9)
  THEN RETURN; END IF;
  PERFORM set_config('lnv.referral_claim', 'on', true);
  UPDATE public.profiles SET referred_by = r WHERE id = auth.uid() AND referred_by IS NULL;
END $$;

CREATE OR REPLACE FUNCTION public.record_referral_click(_code text, _book_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid; code text;
BEGIN
  code := NULLIF(upper(trim(coalesce(_code, ''))), '');
  IF code IS NULL OR code !~ '^[A-Z0-9]{4,12}$' THEN RETURN; END IF;
  SELECT p.id INTO r FROM public.profiles p WHERE p.referral_code = code;
  IF r IS NULL OR r = auth.uid() THEN RETURN; END IF;
  IF _book_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.books b WHERE b.id = _book_id) THEN RETURN; END IF;
  INSERT INTO public.referral_clicks(referrer_id, book_id) VALUES (r, _book_id);
END $$;

CREATE OR REPLACE FUNCTION public.resolve_order_referrer() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid; rphone text; linked uuid;
BEGIN
  NEW.referrer_id := NULL;
  NEW.referral_code := NULLIF(upper(trim(coalesce(NEW.referral_code, ''))), '');

  IF NEW.user_id IS NOT NULL THEN
    SELECT p.referred_by INTO linked FROM public.profiles p WHERE p.id = NEW.user_id;
  END IF;

  IF linked IS NOT NULL THEN
    r := linked;
    SELECT p.phone INTO rphone FROM public.profiles p WHERE p.id = r;
  ELSE
    IF NEW.referral_code IS NULL THEN RETURN NEW; END IF;
    SELECT p.id, p.phone INTO r, rphone FROM public.profiles p WHERE p.referral_code = NEW.referral_code;
  END IF;

  IF r IS NULL THEN RETURN NEW; END IF;
  IF NEW.user_id IS NOT NULL AND NEW.user_id = r THEN RETURN NEW; END IF;
  IF length(regexp_replace(coalesce(rphone, ''), '\D', '', 'g')) >= 9
     AND right(regexp_replace(rphone, '\D', '', 'g'), 9) = right(regexp_replace(NEW.phone, '\D', '', 'g'), 9)
  THEN RETURN NEW; END IF;

  NEW.referrer_id := r;
  IF NEW.user_id IS NOT NULL AND linked IS NULL THEN
    PERFORM set_config('lnv.referral_claim', 'on', true);
    UPDATE public.profiles SET referred_by = r WHERE id = NEW.user_id AND referred_by IS NULL;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.orders_referral_commission() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE amt numeric;
BEGIN
  IF NEW.referrer_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.status IN ('paid','delivered') AND OLD.status IS DISTINCT FROM NEW.status THEN
    amt := public.calculate_referral_commission(NEW.items);
    IF amt > 0 THEN
      INSERT INTO public.referral_commissions(referrer_id, order_id, amount_afn)
      VALUES (NEW.referrer_id, NEW.id, round(amt)) ON CONFLICT (order_id) DO NOTHING;
    END IF;
  ELSIF NEW.status = 'cancelled' THEN
    UPDATE public.referral_commissions SET status = 'rejected' WHERE order_id = NEW.id AND status = 'pending';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.my_referral_summary()
RETURNS TABLE(code text, pending_afn numeric, available_afn numeric, paid_afn numeric, referred_orders bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.referral_code,
    coalesce((SELECT sum(c.amount_afn) FROM public.referral_commissions c WHERE c.referrer_id = p.id AND c.status = 'pending' AND c.approve_after > now()), 0),
    coalesce((SELECT sum(c.amount_afn) FROM public.referral_commissions c WHERE c.referrer_id = p.id AND c.status = 'pending' AND c.approve_after <= now()), 0)
      - coalesce((SELECT sum(x.amount_afn) FROM public.referral_payouts x WHERE x.user_id = p.id AND x.status IN ('requested','paid')), 0),
    coalesce((SELECT sum(x.amount_afn) FROM public.referral_payouts x WHERE x.user_id = p.id AND x.status = 'paid'), 0),
    (SELECT count(*) FROM public.orders o WHERE o.referrer_id = p.id AND o.status <> 'cancelled')
  FROM public.profiles p WHERE p.id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.my_referral_overview()
RETURNS TABLE(clicks bigint, customers bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    (SELECT count(*) FROM public.referral_clicks c WHERE c.referrer_id = p.id),
    (SELECT count(*) FROM public.profiles buyer WHERE buyer.referred_by = p.id)
  FROM public.profiles p WHERE p.id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.admin_list_referrers()
RETURNS TABLE(user_id uuid, full_name text, phone text, customers bigint, clicks bigint, orders bigint, pending_commission_afn numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY
    SELECT p.id, p.full_name, p.phone,
      (SELECT count(*) FROM public.profiles buyer WHERE buyer.referred_by = p.id),
      (SELECT count(*) FROM public.referral_clicks click WHERE click.referrer_id = p.id),
      (SELECT count(*) FROM public.orders o WHERE o.referrer_id = p.id AND o.status <> 'cancelled'),
      coalesce((SELECT sum(c.amount_afn) FROM public.referral_commissions c WHERE c.referrer_id = p.id AND c.status = 'pending'), 0)
    FROM public.profiles p
    WHERE EXISTS (SELECT 1 FROM public.profiles buyer WHERE buyer.referred_by = p.id)
       OR EXISTS (SELECT 1 FROM public.referral_clicks click WHERE click.referrer_id = p.id)
       OR EXISTS (SELECT 1 FROM public.orders o WHERE o.referrer_id = p.id)
    ORDER BY pending_commission_afn DESC, customers DESC
    LIMIT 200;
END $$;

REVOKE EXECUTE ON FUNCTION public.calculate_referral_commission(jsonb), public.protect_referral_code(),
  public.resolve_order_referrer(), public.orders_referral_commission() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_stored_referral(text), public.record_referral_click(text,text),
  public.my_referral_overview(), public.admin_list_referrers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_referral_click(text,text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_stored_referral(text), public.my_referral_overview(),
  public.admin_list_referrers() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_referral_click(text,text), public.claim_stored_referral(text),
  public.my_referral_overview(), public.admin_list_referrers(), public.calculate_referral_commission(jsonb) TO service_role;
COMMENT ON COLUMN public.profiles.referred_by IS 'Durable referral attribution: future orders by this customer reward this referrer.';
COMMENT ON TABLE public.referral_clicks IS 'Private referral-link visits recorded through record_referral_click; no direct client access.';