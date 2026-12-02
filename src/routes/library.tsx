import { BookLoader } from "@/components/BookLoader";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Download, Loader2 } from "lucide-react";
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

function LibraryPage() {
  const { books, booksLoading } = useStore();
  const [ids, setIds] = useState<string[] | null>(null);
  const [signedIn, setSignedIn] = useState(true);
  const [launchingId, setLaunchingId] = useState<string | null>(null);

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
      toast.error("مهرباني وکړئ لومړی خپل اکاونټ ته ننوځئ / Please sign in first");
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
        toast.error("د ټوکن جوړول ونه شول / Failed to generate token");
        return;
      }

      // په مستقیم ډول او له بشپړ ټوکن سره ریډر پرانیستل
      const readerUrl = `https://learnova-book-reader.lovable.app/open?book=${encodeURIComponent(bookId)}#token=${result.token}`;
      window.location.href = readerUrl;
    } catch (err: any) {
      toast.error(err?.message || "ستونزه راغله، بیا هڅه وکړئ");
    } finally {
      setLaunchingId(null);
    }
  };

  const mine = books.filter((b) => ids?.includes(b.id));
  const free = books.filter((b) => b.softPrice === 0 && !ids?.includes(b.id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl">My Library · زما کتابتون</h1>
      <p className="mt-2 text-muted-foreground">
        د هغو ټولو کتابونو لړلیک چې تاسو پېرودلي یا وړیا ډاونلوډ کړي دي.
      </p>

      {booksLoading || ids === null ? (
        <div className="flex h-64 items-center justify-center">
          <BookLoader />
        </div>
      ) : !signedIn ? (
        <div className="mt-12 rounded-lg border border-dashed p-8 text-center">
          <p className="text-muted-foreground">
            د خپلو کتابونو د لیدلو او لوستلو لپاره مهرباني وکړئ لومړی ننوځئ.
          </p>
          <Link
            to="/account"
            className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
          >
            ننوتل / حساب
          </Link>
        </div>
      ) : mine.length === 0 && free.length === 0 ? (
        <div className="mt-12 rounded-lg border border-dashed p-8 text-center">
          <p className="text-muted-foreground">
            تاسو تر اوسه کوم کتاب نه دی پېرودلی.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
          >
            کتابونه وپلټئ
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {mine.length > 0 && (
            <section>
              <h2 className="text-xl font-bold">زما رانیول شوي کتابونه</h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {mine.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between rounded-lg border bg-card p-3 shadow-sm transition hover:shadow-md"
                  >
                    <div>
                      <div className="aspect-[3/4] overflow-hidden rounded-md">
                        <BookCover
                          title={b.title}
                          author={b.author}
                          coverUrl={b.coverUrl}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <h3 className="mt-2 line-clamp-1 font-bold text-foreground">
                        {b.title}
                      </h3>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {b.author}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                      <Link
                        to="/reader/$id"
                        params={{ id: b.id }}
                        className="flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        آنلاین لوستل
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleReadOffline(b.id)}
                        disabled={launchingId === b.id}
                        className="flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                      >
                        {launchingId === b.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        افلاین لوستل (ریډر)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {free.length > 0 && (
            <section>
              <h2 className="text-xl font-bold">وړیا کتابونه</h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {free.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between rounded-lg border bg-card p-3 shadow-sm transition hover:shadow-md"
                  >
                    <div>
                      <div className="aspect-[3/4] overflow-hidden rounded-md">
                        <BookCover
                          title={b.title}
                          author={b.author}
                          coverUrl={b.coverUrl}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <h3 className="mt-2 line-clamp-1 font-bold text-foreground">
                        {b.title}
                      </h3>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {b.author}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                      <Link
                        to="/reader/$id"
                        params={{ id: b.id }}
                        className="flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        آنلاین لوستل
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleReadOffline(b.id)}
                        disabled={launchingId === b.id}
                        className="flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                      >
                        {launchingId === b.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        افلاین لوستل (ریډر)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
