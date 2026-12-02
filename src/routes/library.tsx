import { BookLoader } from "@/components/BookLoader";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Download,
  Loader2,
  Search,
  Library,
  Gift,
  CheckCircle2,
  Globe,
  WifiOff,
  LogIn,
  Compass,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useStore } from "@/lib/store";
import { BookCover } from "@/components/BookCover";
import { generateReaderLaunchToken } from "@/lib/reader.functions";

export const Route = createFileRoute("/library")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "My Library — Learnova Books Store" },
      { name: "description", content: "Read the PDF books you bought in the Learnova Reader." },
      { property: "og:title", content: "My Library — Learnova Books Store" },
      { property: "og:description", content: "Your purchased books, ready to read online or offline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

/* ───────────────────────── Translations ───────────────────────── */

type Lang = "en" | "ps" | "prs";

const LANGS: { code: Lang; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "ps", label: "پښتو", dir: "rtl" },
  { code: "prs", label: "دری", dir: "rtl" },
];

const T = {
  en: {
    title: "My Library",
    subtitle: "All your purchased and free books in one place — read online or offline.",
    search: "Search by title or author…",
    statPurchased: "Purchased",
    statFree: "Free",
    purchasedTitle: "My Purchased Books",
    purchasedDesc: "Books you own. They are yours to read anytime, anywhere.",
    freeTitle: "Free Books",
    freeDesc: "Enjoy these books at no cost.",
    badgePurchased: "Purchased",
    badgeFree: "Free",
    readOnline: "Read online",
    readOffline: "Read offline (Reader)",
    offlineHint: "Download once, read without internet.",
    openingReader: "Opening Learnova Reader…",
    openingHint: "Please wait, preparing your book.",
    signInTitle: "Sign in to see your library",
    signInDesc: "Sign in to view and read your books.",
    signInBtn: "Sign in",
    signInToast: "Please sign in first",
    tokenFail: "Failed to generate access token",
    genericErr: "Something went wrong, please try again",
    emptyTitle: "Your shelf is empty",
    emptyDesc: "You haven't purchased any books yet. Explore the store and find your next read.",
    emptyPurchased: "You haven't purchased any books yet.",
    browse: "Browse books",
    noResults: "No books match your search.",
    language: "Language",
  },
  ps: {
    title: "زما کتابتون",
    subtitle: "ستاسو ټول پېرودل شوي او وړیا کتابونه په یو ځای کې — آنلاین یا آفلاین یې ولولئ.",
    search: "د کتاب نوم یا لیکوال وپلټئ…",
    statPurchased: "پېرودل شوي",
    statFree: "وړیا",
    purchasedTitle: "زما پېرودل شوي کتابونه",
    purchasedDesc: "هغه کتابونه چې ستاسو دي. هر وخت او هر ځای یې لوستلای شئ.",
    freeTitle: "وړیا کتابونه",
    freeDesc: "له دې کتابونو پرته له لګښته ګټه واخلئ.",
    badgePurchased: "پېرودل شوی",
    badgeFree: "وړیا",
    readOnline: "آنلاین لوستل",
    readOffline: "آفلاین لوستل (ریډر)",
    offlineHint: "یو ځل ډاونلوډ کړئ، بې انټرنېټه یې ولولئ.",
    openingReader: "د لرنوا ریډر پرانیستل کېږي…",
    openingHint: "مهرباني وکړئ لږ صبر وکړئ، کتاب چمتو کېږي.",
    signInTitle: "خپلې کتابتون لیدلو لپاره ننوځئ",
    signInDesc: "د خپلو کتابونو د لیدلو او لوستلو لپاره مهرباني وکړئ لومړی ننوځئ.",
    signInBtn: "ننوتل",
    signInToast: "مهرباني وکړئ لومړی خپل اکاونټ ته ننوځئ",
    tokenFail: "د ټوکن جوړول ونه شول",
    genericErr: "ستونزه راغله، بیا هڅه وکړئ",
    emptyTitle: "ستاسو المارۍ خالي ده",
    emptyDesc: "تاسو تر اوسه کوم کتاب نه دی پېرودلی. پلورنځی وګورئ او خپل راتلونکی کتاب ومومئ.",
    emptyPurchased: "تاسو تر اوسه کوم کتاب نه دی پېرودلی.",
    browse: "کتابونه وپلټئ",
    noResults: "ستاسو د لټون سره هېڅ کتاب سمون نه خوري.",
    language: "ژبه",
  },
  prs: {
    title: "کتابخانهٔ من",
    subtitle: "تمام کتاب‌های خریداری‌شده و رایگان شما در یک جا — آنلاین یا آفلاین بخوانید.",
    search: "جستجو بر اساس نام کتاب یا نویسنده…",
    statPurchased: "خریداری‌شده",
    statFree: "رایگان",
    purchasedTitle: "کتاب‌های خریداری‌شدهٔ من",
    purchasedDesc: "کتاب‌هایی که از شما هستند. هر زمان و هر جا می‌توانید بخوانید.",
    freeTitle: "کتاب‌های رایگان",
    freeDesc: "از این کتاب‌ها بدون هیچ هزینه‌ای استفاده کنید.",
    badgePurchased: "خریداری‌شده",
    badgeFree: "رایگان",
    readOnline: "مطالعهٔ آنلاین",
    readOffline: "مطالعهٔ آفلاین (ریدر)",
    offlineHint: "یک‌بار دانلود کنید، بدون انترنت بخوانید.",
    openingReader: "ریدر لرنوا باز می‌شود…",
    openingHint: "لطفاً کمی صبر کنید، کتاب آماده می‌شود.",
    signInTitle: "برای دیدن کتابخانه وارد شوید",
    signInDesc: "برای دیدن و خواندن کتاب‌های خود لطفاً اول وارد حساب شوید.",
    signInBtn: "ورود",
    signInToast: "لطفاً اول وارد حساب خود شوید",
    tokenFail: "ساختن توکن ناکام شد",
    genericErr: "مشکلی پیش آمد، دوباره تلاش کنید",
    emptyTitle: "قفسهٔ شما خالی است",
    emptyDesc: "شما تا هنوز کتابی خریداری نکرده‌اید. فروشگاه را ببینید و کتاب بعدی‌تان را پیدا کنید.",
    emptyPurchased: "شما تا هنوز کتابی خریداری نکرده‌اید.",
    browse: "جستجوی کتاب‌ها",
    noResults: "هیچ کتابی با جستجوی شما مطابقت ندارد.",
    language: "زبان",
  },
} as const;

type Dict = (typeof T)[Lang];

const LANG_KEY = "learnova-lang";

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "ps" || saved === "prs") return saved;
  } catch {}
  return "ps";
}

/* ───────────────────────── Page ───────────────────────── */

function LibraryPage() {
  const { books, booksLoading } = useStore();
  const [ids, setIds] = useState<string[] | null>(null);
  const [signedIn, setSignedIn] = useState(true);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState<Lang>(getInitialLang);

  const t: Dict = T[lang];
  const dir = LANGS.find((l) => l.code === lang)!.dir;

  const changeLang = (l: Lang) => {
    setLang(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
  };

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) {
        setSignedIn(false);
        setIds([]);
        return;
      }
      const { data: rows } = await supabase
        .from("book_access")
        .select("book_id")
        .eq("user_id", data.session.user.id);
      setIds((rows ?? []).map((r) => r.book_id));
    });
  }, []);

  const handleReadOffline = async (bookId: string) => {
    if (!signedIn) {
      toast.error(t.signInToast);
      return;
    }

    try {
      setLaunchingId(bookId);
      const { data: sessionData } = await supabase.auth.getSession();

      const result = await generateReaderLaunchToken({
        data: {
          bookId,
          accessToken: sessionData.session?.access_token,
        },
      });

      if (!result?.token) {
        toast.error(t.tokenFail);
        setLaunchingId(null);
        return;
      }

      // Direct hand-off to the Learnova offline reader (download + progress + auto-open happen there)
      const readerUrl = `https://learnova-book-reader.lovable.app/open?book=${encodeURIComponent(
        bookId,
      )}&lang=${lang}#token=${result.token}`;
      window.location.href = readerUrl;
    } catch (err: any) {
      toast.error(err?.message || t.genericErr);
      setLaunchingId(null);
    }
  };

  const q = query.trim().toLowerCase();
  const matches = (b: { title: string; author?: string | null }) =>
    !q || b.title?.toLowerCase().includes(q) || (b.author ?? "").toLowerCase().includes(q);

  const allMine = useMemo(() => books.filter((b) => ids?.includes(b.id)), [books, ids]);
  const allFree = useMemo(
    () => books.filter((b) => b.softPrice === 0 && !ids?.includes(b.id)),
    [books, ids],
  );
  const mine = allMine.filter(matches);
  const free = allFree.filter(matches);

  const loading = booksLoading || ids === null;
  const launchingBook = books.find((b) => b.id === launchingId);

  return (
    <div dir={dir} lang={lang === "prs" ? "fa-AF" : lang} className="min-h-screen">
      {/* ── Hero ── */}
      <header className="relative overflow-hidden border-b bg-gradient-to-br from-primary/10 via-background to-primary/5">
        <div className="pointer-events-none absolute -top-24 end-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 start-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-10">
          {/* Language switcher */}
          <div className="mb-6 flex justify-end">
            <div
              role="tablist"
              aria-label={t.language}
              className="inline-flex items-center gap-1 rounded-full border bg-background/80 p-1 shadow-sm backdrop-blur"
            >
              <Globe className="mx-2 h-4 w-4 text-muted-foreground" />
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  role="tab"
                  aria-selected={lang === l.code}
                  onClick={() => changeLang(l.code)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    lang === l.code
                      ? "bg-primary text-primary-foreground shadow"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
                <Library className="h-6 w-6" />
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight md:text-4xl">
                {t.title}
              </h1>
              <p className="mt-2 text-muted-foreground">{t.subtitle}</p>
            </div>

            {/* Stats */}
            {!loading && signedIn && (
              <div className="flex gap-3">
                <StatCard icon={<CheckCircle2 className="h-4 w-4" />} value={allMine.length} label={t.statPurchased} />
                <StatCard icon={<Gift className="h-4 w-4" />} value={allFree.length} label={t.statFree} />
              </div>
            )}
          </div>

          {/* Search */}
          {!loading && signedIn && (allMine.length > 0 || allFree.length > 0) && (
            <div className="relative mt-8 max-w-xl">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                className="w-full rounded-xl border bg-background/90 py-2.5 pe-4 ps-10 text-sm shadow-sm outline-none ring-primary/30 transition focus:ring-2"
              />
            </div>
          )}
        </div>
      </header>

      {/* ── Content ── */}
      <main className="mx-auto max-w-6xl px-4 py-10">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <BookLoader />
          </div>
        ) : !signedIn ? (
          <EmptyState
            icon={<LogIn className="h-7 w-7" />}
            title={t.signInTitle}
            desc={t.signInDesc}
            action={
              <Link
                to="/account"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
              >
                <LogIn className="h-4 w-4" />
                {t.signInBtn}
              </Link>
            }
          />
        ) : allMine.length === 0 && allFree.length === 0 ? (
          <EmptyState
            icon={<Library className="h-7 w-7" />}
            title={t.emptyTitle}
            desc={t.emptyDesc}
            action={
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
              >
                <Compass className="h-4 w-4" />
                {t.browse}
              </Link>
            }
          />
        ) : mine.length === 0 && free.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">{t.noResults}</p>
        ) : (
          <div className="space-y-14">
            {/* Purchased (top, highlighted) */}
            {(mine.length > 0 || (allMine.length === 0 && !q)) && (
              <section>
                <SectionHeader
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  title={t.purchasedTitle}
                  desc={t.purchasedDesc}
                  count={mine.length}
                  tone="primary"
                />
                {mine.length > 0 ? (
                  <div className="mt-6 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent p-4 md:p-6">
                    <BookGrid>
                      {mine.map((b) => (
                        <BookCard
                          key={b.id}
                          book={b}
                          t={t}
                          purchased
                          launching={launchingId === b.id}
                          onOffline={() => handleReadOffline(b.id)}
                        />
                      ))}
                    </BookGrid>
                  </div>
                ) : (
                  <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed p-8 text-center">
                    <p className="text-muted-foreground">{t.emptyPurchased}</p>
                    <Link
                      to="/"
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      <Compass className="h-4 w-4" />
                      {t.browse}
                    </Link>
                  </div>
                )}
              </section>
            )}

            {/* Free */}
            {free.length > 0 && (
              <section>
                <SectionHeader
                  icon={<Gift className="h-5 w-5" />}
                  title={t.freeTitle}
                  desc={t.freeDesc}
                  count={free.length}
                  tone="muted"
                />
                <div className="mt-6">
                  <BookGrid>
                    {free.map((b) => (
                      <BookCard
                        key={b.id}
                        book={b}
                        t={t}
                        launching={launchingId === b.id}
                        onOffline={() => handleReadOffline(b.id)}
                      />
                    ))}
                  </BookGrid>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* ── Launch overlay ── */}
      {launchingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md">
          <div className="mx-4 flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl border bg-card p-8 text-center shadow-2xl">
            <div className="relative">
              <div className="h-16 w-16 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
              <WifiOff className="absolute inset-0 m-auto h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-lg font-bold">{t.openingReader}</p>
              {launchingBook && (
                <p className="mt-1 line-clamp-1 text-sm font-medium text-foreground/80">
                  {launchingBook.title}
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">{t.openingHint}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Pieces ───────────────────────── */

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="min-w-[110px] rounded-2xl border bg-background/80 px-4 py-3 shadow-sm backdrop-blur">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  desc,
  count,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  count: number;
  tone: "primary" | "muted";
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          tone === "primary" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
        }`}
      >
        {icon}
      </div>
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold md:text-2xl">
          {title}
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
            {count}
          </span>
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

function BookGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 md:gap-5 lg:grid-cols-5">
      {children}
    </div>
  );
}

function BookCard({
  book,
  t,
  purchased,
  launching,
  onOffline,
}: {
  book: any;
  t: Dict;
  purchased?: boolean;
  launching: boolean;
  onOffline: () => void;
}) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-3 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div>
        <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted shadow-md">
          <BookCover
            book={book}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <span
            className={`absolute start-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow ${
              purchased
                ? "bg-primary text-primary-foreground"
                : "bg-emerald-500 text-white"
            }`}
          >
            {purchased ? <CheckCircle2 className="h-3 w-3" /> : <Gift className="h-3 w-3" />}
            {purchased ? t.badgePurchased : t.badgeFree}
          </span>
        </div>
        {/* Book titles/authors stay in their own language */}
        <h3 dir="auto" className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-foreground">
          {book.title}
        </h3>
        <p dir="auto" className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
          {book.author}
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <Link
          to="/reader/$id"
          params={{ id: book.id }}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {t.readOnline}
        </Link>
        <button
          type="button"
          onClick={onOffline}
          disabled={launching}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-input bg-background px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
        >
          {launching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          {t.readOffline}
        </button>
        <p className="text-center text-[10px] leading-tight text-muted-foreground">{t.offlineHint}</p>
      </div>
    </article>
  );
}

function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  action: React.ReactNode;
}) {
  return (
    <div className="mx-auto mt-6 flex max-w-md flex-col items-center rounded-3xl border border-dashed bg-card/50 p-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        {icon}
      </div>
      <h2 className="mt-5 text-xl font-bold">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
      <div className="mt-6">{action}</div>
    </div>
  );
          }
