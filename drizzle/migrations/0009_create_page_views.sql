create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  path text, country text, device text, session_id text
);
grant insert on public.page_views to anon, authenticated;
grant select on public.page_views to authenticated;
grant all on public.page_views to service_role;
alter table public.page_views enable row level security;
create policy "anyone can insert page_views" on public.page_views for insert to anon, authenticated with check (true);
create policy "admins can read page_views" on public.page_views for select to authenticated using (public.has_role(auth.uid(), 'admin'));