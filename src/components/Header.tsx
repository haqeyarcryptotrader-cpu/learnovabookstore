import logo from "@/assets/learnova-mark.png.asset.json";
import { Link, useRouterState } from "@tanstack/react-router";
import { Moon, ShoppingBag, Sun, Settings, Menu, X, User, LayoutDashboard, Grid2X2, BookOpen, TrendingUp, Sparkles, Gift, Library } from "lucide-react";
import { useEffect, useState } from "react";
import { Sheet, SheetTrigger, SheetPortal, SheetOverlay, SheetClose, SheetTitle } from "@/components/ui/sheet";
import { Content as DialogContent } from "@radix-ui/react-dialog";
import { supabase } from "@/integrations/supabase/client";


const NAV = [
  { to: "/", label: "Books", ps: "کتابونه" },
  { to: "/community", label: "Community", ps: "ټولنه" },
  { to: "/about", label: "About", ps: "زموږ په اړه" },
  { to: "/contact", label: "Contact", ps: "اړیکه" },
] as const;
import { useStore } from "@/lib/store";

export function Header() {
  const location = useRouterState({ select: (s) => s.location });
  const homepage = location.pathname === "/";
  const { cart, setCartOpen, dark, toggleDark, lang, setLang } = useStore();
  const [open, setOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const rtl = lang !== "en";
  const drawerItems = [
    { label: ["Browse All Books", "مشاهده همه کتاب‌ها", "ټول کتابونه وګورئ"], icon: BookOpen, to: "/", hash: "books" },
    { label: ["Categories", "دسته‌بندی‌ها", "کټګورۍ"], icon: Grid2X2, to: "/", hash: "topics" },
    { label: ["Best Sellers", "پرفروش‌ترین‌ها", "ډېر پلورل شوي"], icon: TrendingUp, unavailable: true },
    { label: ["New Arrivals", "تازه‌رسیده‌ها", "نوي کتابونه"], icon: Sparkles, unavailable: true },
    { label: ["Free Books", "کتاب‌های رایگان", "وړیا کتابونه"], icon: Gift, to: "/", hash: "free" },
    { label: ["My Library", "کتابخانه من", "زما کتابتون"], icon: Library, to: "/library", hash: "" },
  ] as const;
  const languageIndex = lang === "en" ? 0 : lang === "fa" ? 1 : 2;
  const unavailableText = lang === "en" ? "Not available yet" : lang === "fa" ? "هنوز موجود نیست" : "تراوسه نشته";
  const count = cart.reduce((s, i) => s + i.qty, 0);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (!user) return;
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data: ok }) => setIsAdmin(!!ok));
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setIsAdmin(false);
      const user = s?.user;
      if (user) supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data: ok }) => setIsAdmin(!!ok));
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <header className={`sticky top-0 z-40 border-b bg-background/85 backdrop-blur ${homepage ? "learnova-home-header" : ""}`}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo.url} alt="Learnova Books" width={208} height={208} className="h-11 w-11 shrink-0 object-contain dark:brightness-150 dark:drop-shadow-[0_0_2px_rgba(255,255,255,0.65)]" />
          <span className="font-display text-lg leading-none sm:text-xl">Learnova <span className="text-primary">Books</span></span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: true }}
              activeProps={{ className: "bg-muted text-foreground" }}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground">{n.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <div className="hidden rounded-md border p-0.5 text-xs sm:flex">
            {(["en", "fa", "ps"] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)}
                className={`rounded px-2 py-1 ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                {l === "en" ? "EN" : l === "fa" ? "دری" : "پښتو"}
              </button>
            ))}
          </div>
          <Link to="/account" aria-label="My account" className="rounded-md p-2 text-muted-foreground hover:bg-muted">
            <User className="h-5 w-5" />
          </Link>
          {isAdmin && (
            <>
              <Link to="/admin/dashboard" aria-label="Dashboard" className="rounded-md p-2 text-muted-foreground hover:bg-muted">
                <LayoutDashboard className="h-5 w-5" />
              </Link>
              <Link to="/admin" aria-label="Admin" className="rounded-md p-2 text-muted-foreground hover:bg-muted">
                <Settings className="h-5 w-5" />
              </Link>
            </>
          )}
          {homepage && <Link to="/" hash="topics" aria-label="Book categories" className="rounded-md p-2 text-muted-foreground hover:bg-muted"><Grid2X2 className="h-5 w-5" /></Link>}
          <button onClick={toggleDark} aria-label="Toggle theme" className="rounded-md p-2 text-muted-foreground hover:bg-muted">
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button onClick={() => setCartOpen(true)} aria-label="Open cart" className="relative rounded-md p-2 hover:bg-muted">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{count}</span>}
          </button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button aria-label="Menu" className="rounded-md p-2" aria-expanded={open}><Menu className="h-5 w-5" /></button>
            </SheetTrigger>
            <SheetPortal>
              <SheetOverlay className="bookstore-drawer-overlay" />
              <DialogContent dir={rtl ? "rtl" : "ltr"} aria-describedby={undefined} className={`bookstore-drawer ${rtl ? "font-rtl" : ""}`}>
                <div className="bookstore-drawer-brand">
                  <img src={logo.url} alt="" width={208} height={208} className="h-12 w-12 shrink-0 object-contain dark:brightness-150" />
                  <SheetTitle className="bookstore-drawer-title font-display">Learnova <span>Books</span></SheetTitle>
                  <SheetClose asChild><button aria-label={lang === "en" ? "Close menu" : lang === "fa" ? "بستن منو" : "مېنو وتړئ"} className="bookstore-drawer-close"><X aria-hidden className="h-5 w-5" /></button></SheetClose>
                </div>
                <nav aria-label={lang === "en" ? "Bookstore navigation" : lang === "fa" ? "راهنمای کتاب‌فروشی" : "د کتابپلورنځي مېنو"} className="bookstore-drawer-nav">
                  {drawerItems.map((item) => {
                    const Icon = item.icon;
                    const label = item.label[languageIndex];
                    if ("unavailable" in item) return <button key={label} disabled title={unavailableText} className="bookstore-drawer-item"><Icon aria-hidden /><span>{label}<small>{unavailableText}</small></span></button>;
                    const active = location.pathname === item.to && (item.to === "/library" || location.hash === item.hash);
                    return <Link key={label} to={item.to} hash={item.hash} aria-current={active ? "location" : undefined} onClick={() => setOpen(false)} className="bookstore-drawer-item"><Icon aria-hidden /><span>{label}</span></Link>;
                  })}
                </nav>
              </DialogContent>
            </SheetPortal>
          </Sheet>
        </div>
      </div>
      <div className="flex justify-center gap-1 border-t py-1 text-xs sm:hidden">
        {(["en", "fa", "ps"] as const).map((l) => (
          <button key={l} onClick={() => setLang(l)}
            className={`rounded px-2 py-0.5 ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {l === "en" ? "English" : l === "fa" ? "دری" : "پښتو"}
          </button>
        ))}
      </div>
    </header>
  );
}
