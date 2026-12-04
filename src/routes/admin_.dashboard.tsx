import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid } from "recharts";

export const Route = createFileRoute("/admin_/dashboard")({ ssr: false, component: DashboardGate });

function DashboardGate() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (!user) { setIsAdmin(false); return; }
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data: ok }) => setIsAdmin(!!ok));
    });
  }, []);
  if (isAdmin === null) return <p className="p-10 text-center text-muted-foreground">Checking access…</p>;
  if (!isAdmin) return <p className="p-10 text-center">Admins only. Please sign in on the Admin page.</p>;
  return <Dashboard />;
}

type View = { created_at: string; country: string | null; device: string | null; session_id: string };
type Order = { id: string; created_at: string; total: number; status: string; quantity: number; books: { title: string } | null };
type OrderRow = { id: string; created_at: string; total_afn: number; status: string; items: unknown };

const RANGES = [{ label: "۷ ورځې", days: 7 }, { label: "۳۰ ورځې", days: 30 }, { label: "۹۰ ورځې", days: 90 }];
const INK = "#14213D", TEAL = "#0F766E", AMBER = "#F59E0B";
const fmt = (n: number) => n.toLocaleString("en-US");
const day = (d: string) => d.slice(0, 10);

function Dashboard() {
  const [days, setDays] = useState(30);
  const [views, setViews] = useState<View[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true); setError("");
      const since = new Date(Date.now() - days * 864e5).toISOString();
      const [v, o, u] = await Promise.all([
        supabase.from("page_views").select("created_at,country,device,session_id").gte("created_at", since).limit(20000),
        supabase.from("orders").select("id,created_at,total_afn,status,items").gte("created_at", since).order("created_at", { ascending: false }).limit(5000),
        supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since),
      ]);
      if (v.error || o.error) setError((v.error || o.error)!.message);
      setViews((v.data as View[]) ?? []);
      setOrders(((o.data as unknown as OrderRow[]) ?? []).map((r) => {
        const items = Array.isArray(r.items) ? (r.items as { title?: string; qty?: number }[]) : [];
        return { id: r.id, created_at: r.created_at, total: Number(r.total_afn), status: r.status,
          quantity: items.reduce((a, i) => a + (Number(i.qty) || 1), 0) || 1,
          books: items[0]?.title ? { title: items[0].title } : null };
      }));
      setUsers(u.count ?? 0);
      setLoading(false);
    })();
  }, [days]);

  const s = useMemo(() => {
    const visitors = new Set(views.map((x) => x.session_id)).size;
    const paid = orders.filter((o) => o.status !== "cancelled");
    const revenue = paid.reduce((a, o) => a + Number(o.total), 0);
    const byDay: Record<string, { date: string; visits: number; sales: number }> = {};
    for (let i = days - 1; i >= 0; i--) { const d = day(new Date(Date.now() - i * 864e5).toISOString()); byDay[d] = { date: d.slice(5), visits: 0, sales: 0 }; }
    views.forEach((x) => { const r = byDay[day(x.created_at)]; if (r) r.visits++; });
    paid.forEach((x) => { const r = byDay[day(x.created_at)]; if (r) r.sales += Number(x.total); });
    const books: Record<string, number> = {};
    paid.forEach((o) => { const t = o.books?.title ?? "—"; books[t] = (books[t] || 0) + (o.quantity || 1); });
    const topBooks = Object.entries(books).map(([title, qty]) => ({ title, qty })).sort((a, b) => b.qty - a.qty).slice(0, 6);
    const c: Record<string, number> = {};
    views.forEach((x) => { const k = x.country || "Unknown"; c[k] = (c[k] || 0) + 1; });
    const countries = Object.entries(c).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 8);
    const dev: Record<string, number> = {};
    views.forEach((x) => { const k = x.device || "other"; dev[k] = (dev[k] || 0) + 1; });
    return { visitors, revenue, paid: paid.length, series: Object.values(byDay), topBooks, countries, dev };
  }, [views, orders, days]);

  const maxC = s.countries[0]?.n || 1;
  const convRate = s.visitors ? ((s.paid / s.visitors) * 100).toFixed(1) : "0";

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-8" style={{ color: INK }}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Learnova — د مدیریت ډاشبورډ</h1>
          <p className="text-sm text-slate-500">د ویبسایټ، خرڅلاو او ویزیټرانو لنډ انځور</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin" className="rounded-md border px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
            ← Back to admin / بېرته اډمین ته
          </Link>
          <div className="flex gap-1 rounded-lg bg-white p-1 shadow-sm">
            {RANGES.map((r) => (
              <button key={r.days} onClick={() => setDays(r.days)} className="rounded-md px-3 py-1.5 text-sm font-medium transition"
                style={days === r.days ? { background: INK, color: "#fff" } : { color: "#475569" }}>{r.label}</button>
            ))}
          </div>
        </div>
      </header>
      {error && <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">ډاټا نه شوه لوستل: {error}</div>}
      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="ویزیټرز" value={fmt(s.visitors)} />
        <Kpi label="د پاڼو کتنې" value={fmt(views.length)} />
        <Kpi label="سفارشونه" value={fmt(s.paid)} />
        <Kpi label="عاید ($)" value={fmt(Math.round(s.revenue))} accent />
        <Kpi label="نوي کاروونکي" value={fmt(users)} sub={`Conversion ${convRate}%`} />
      </section>
      <section className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card title="ویزیټرز (هره ورځ)" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={s.series}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={TEAL} stopOpacity={0.35} /><stop offset="100%" stopColor={TEAL} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11 }} width={36} />
              <Tooltip />
              <Area type="monotone" dataKey="visits" name="کتنې" stroke={TEAL} strokeWidth={2} fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card title="د ویزیټرانو هیوادونه">
          {s.countries.length === 0 && <Empty text="لا تر اوسه ډاټا نشته" />}
          <ul className="space-y-3">
            {s.countries.map((c) => (
              <li key={c.name}>
                <div className="mb-1 flex justify-between text-sm"><span>{c.name}</span><span className="text-slate-500">{fmt(c.n)}</span></div>
                <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${(c.n / maxC) * 100}%`, background: TEAL }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </section>
      <section className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card title="ډیر خرڅ شوي کتابونه" className="lg:col-span-2">
          {s.topBooks.length === 0 ? <Empty text="په دې موده کې خرڅلاو نشته" /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={s.topBooks} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="title" width={120} tick={{ fontSize: 11 }} orientation="right" />
                <Tooltip />
                <Bar dataKey="qty" name="شمېر" fill={AMBER} radius={[4, 4, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card title="وسیله">
          {Object.entries(s.dev).map(([k, n]) => (
            <div key={k} className="mb-3 flex justify-between text-sm"><span>{k}</span><span className="font-semibold">{views.length ? Math.round((n / views.length) * 100) : 0}%</span></div>
          ))}
          {views.length === 0 && <Empty text="لا تر اوسه ډاټا نشته" />}
        </Card>
      </section>
      <Card title="وروستي سفارشونه">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-slate-500"><tr className="border-b text-right"><th className="py-2 font-medium">کتاب</th><th className="font-medium">شمېر</th><th className="font-medium">مبلغ</th><th className="font-medium">حالت</th><th className="font-medium">نېټه</th></tr></thead>
            <tbody>
              {orders.slice(0, 10).map((o) => (
                <tr key={o.id} className="border-b last:border-0">
                  <td className="py-2">{o.books?.title ?? "—"}</td><td>{o.quantity}</td><td>${Number(o.total).toFixed(2)}</td><td><Badge status={o.status} /></td><td className="text-slate-500">{day(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && orders.length === 0 && <Empty text="سفارشونه نشته" />}
        </div>
      </Card>
    </div>
  );
}

function Kpi({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (<div className="rounded-xl p-4 shadow-sm" style={accent ? { background: INK, color: "#fff" } : { background: "#fff" }}><div className="text-xs opacity-70">{label}</div><div className="mt-1 text-2xl font-bold">{value}</div>{sub && <div className="mt-1 text-xs opacity-70">{sub}</div>}</div>);
}
function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (<div className={`rounded-xl bg-white p-4 shadow-sm ${className}`}><h2 className="mb-3 font-semibold">{title}</h2>{children}</div>);
}
function Empty({ text }: { text: string }) { return <p className="py-6 text-center text-sm text-slate-400">{text}</p>; }
function Badge({ status }: { status: string }) {
  const color = status === "delivered" ? "#15803d" : status === "cancelled" ? "#b91c1c" : "#b45309";
  return <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ color, background: color + "18" }}>{status}</span>;
}
