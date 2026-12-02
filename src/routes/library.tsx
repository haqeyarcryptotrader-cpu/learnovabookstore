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
    const base = `https://learnova-book-reader.lovable.app/open?book=${bookId}`;
    // Open synchronously so the popup blocker allows it, then add the token.
    const win = window.open(base, "_blank");
    if (!signedIn) return;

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
        toast.error("Failed to generate offline launch link");
        return;
      }

      // Secure reader link with short-lived RS256 token in fragment (#token=...)
      const readerUrl = `${base}#token=${result.token}`;
      if (win) win.location.href = readerUrl;
      else window.location.href = readerUrl;
    } catch (err: any) {
      toast.error(err?.message || "Could not open offline reader");
    } finally {
      setLaunchingId(null);
    }
  };

  const mine = books.filter((b) => ids?.includes(b.id));
  const free = books.filter((b) => b.softPrice === 0 && !ids?.includes(b.id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl">My Library · زما کتابتون</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose <strong>Read online</strong> for the website browser reader, or <strong>Read offline</strong> to download and read in your secure device reader.
      </p>

      {ids === null || booksLoading ? (
        <BookLoader />
      ) : false ? (
        <div className="mt-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="font-display text-xl">Purchased books · رانیول شوي</h2>
            {mine.length === 0 ? (
              <p className="mt-3 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                No purchased books yet. Browse the catalog to buy your first book!
              </p>
            ) : (
              <BookGrid
                books={mine}
                launchingId={launchingId}
                onReadOffline={handleReadOffline}
              />
            )}
          </section>

          {free.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display text-xl">Free books · وړیا کتابونه</h2>
              <BookGrid
                books={free}
                launchingId={launchingId}
                onReadOffline={handleReadOffline}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function BookGrid({
  books,
  launchingId,
  onReadOffline,
}: {
  books: any[];
  launchingId: string | null;
  onReadOffline: (id: string) => void;
}) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {books.map((b) => (
        <div key={b.id} className="flex flex-col rounded-lg border bg-card p-3 shadow-sm">
          <BookCover book={b} className="aspect-[2/3] w-full rounded object-cover" />
          <h3 className="mt-2 line-clamp-1 text-sm font-semibold">{b.title}</h3>
          <p className="line-clamp-1 text-xs text-muted-foreground">{b.author}</p>
          <div className="mt-3 flex flex-col gap-1.5">
            <Link
              to="/reader/$id"
              params={{ id: b.id }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-secondary px-2.5 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Read online · لوستل</span>
            </Link>
            <button
              onClick={() => onReadOffline(b.id)}
              disabled={launchingId === b.id}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {launchingId === b.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>Read offline · آفلاین</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
