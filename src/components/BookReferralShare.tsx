import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fmtAfn, type Book } from "@/lib/books";
import { fetchReferralSummary } from "@/lib/referral";
import { buildBookReferralUrl, referralCommission } from "@/lib/referral-rules";

export function BookReferralShare({ book }: { book: Book }) {
  const [code, setCode] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) {
        if (active) setCode(null);
        return;
      }
      try {
        const summary = await fetchReferralSummary();
        if (active) setCode(summary?.code || null);
      } catch {
        if (active) setCode(null);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (code === undefined) {
    return (
      <div className="mt-8 rounded-xl border bg-card p-5 text-sm text-muted-foreground">
        د شریکولو لینک چمتو کېږي…
      </div>
    );
  }

  if (!code) {
    return (
      <div className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">له دې کتاب څخه عاید وګټئ</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          چاپي کتاب ته ١٠٪ او ډیجیټل ته ٢٥٪ کمیشن. د خپل ځانګړي لینک لپاره ننوځئ.
        </p>
        <Link
          to="/account"
          className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          ننوتل / حساب جوړول
        </Link>
      </div>
    );
  }

  const link = buildBookReferralUrl(window.location.origin, book.id, code);
  const text = `📚 «${book.title}» له لرنووا کتاب پلورنځي وګورئ.\nد دې لینک له لارې چاپي کتاب ١٠٪ او ډیجیټل کتاب ٢٥٪ کمیشن لري.`;
  const earnings = [
    book.hardPrice != null
      ? {
          key: "hard",
          label: "چاپي · ١٠٪",
          amount: referralCommission([{ format: "hard", price: book.hardPrice, qty: 1 }]),
        }
      : null,
    book.softPrice != null && book.softPrice > 0
      ? {
          key: "soft",
          label: "ډیجیټل · ٢٥٪",
          amount: referralCommission([{ format: "soft", price: book.softPrice, qty: 1 }]),
        }
      : null,
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("د کتاب ستاسو ځانګړی لینک کاپي شو");
    } catch {
      toast.error("لینک کاپي نه شو؛ لطفاً بیا هڅه وکړئ");
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: book.title, text, url: link });
        return;
      } catch {
        return;
      }
    }
    await copy();
  };

  return (
    <section dir="rtl" className="mt-8 rounded-xl border bg-card p-5 font-rtl">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-primary/10 p-2 text-primary">
          <Share2 className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-bold">د دې کتاب له شریکولو عاید وګټئ</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            خپل ځانګړی لینک ولېږئ. پېرودونکی نېغ د همدې کتاب د اخیستلو برخې ته راځي؛ چاپي کتاب ته
            ١٠٪ او ډیجیټل ته ٢٥٪ کمیشن ستاسو دی.
          </p>
        </div>
      </div>
      {earnings.length > 0 && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {earnings.map((item) => (
            <div key={item.key} className="rounded-lg bg-muted p-3 text-sm">
              <span className="text-muted-foreground">{item.label}</span>
              <p className="mt-1 font-semibold">د هر پلور ګټه: {fmtAfn(item.amount)}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <input
          dir="ltr"
          readOnly
          className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-xs"
          value={link}
          onFocus={(e) => e.target.select()}
          aria-label="ستاسو د کتاب شریکولو لینک"
        />
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border px-3 py-2 text-sm"
        >
          <Copy className="h-4 w-4" /> کاپي
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={share}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <Share2 className="h-4 w-4" /> لینک شریک کړئ
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${link}`)}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-md border px-4 py-2 text-sm"
        >
          WhatsApp
        </a>
        <a
          href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-md border px-4 py-2 text-sm"
        >
          Telegram
        </a>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        کمیشن هغه مهال ثبتېږي چې اډمین فرمایش تایید کړي. د خپل ځان له لارې پېرود ته کمیشن نشته.
      </p>
    </section>
  );
}
