import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useStore } from "@/lib/store";
import { BookCover } from "@/components/BookCover";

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
  const { books } = useStore();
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
      toast.error("Please sign in first to access offline reading / لومړی ننوځئ");
      return;
    }

    try {
      setLaunchingId(bookId);
      const { data, error } = await supabase.functions.invoke("reader-launch", {
        body: { bookId },
      });

      if (error || !data?.token) {
        toast.error(error?.message || "Failed to generate offline launch link");
        return;
      }

      // Secure reader link with short-lived RS256 token in fragment (#token=...)
      const readerUrl = `https://learnova-book-nest.lovable.app/open?book=${bookId}#token=${data.token}`;
      window.open(readerUrl, "_blank");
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

      {!signedIn && (
        <p className="mt-6 rounded-lg border bg-card p-6 text-center">
          <Link to="/account" className="text-primary underline">Sign in / ننوتل</Link> to see your books.
        </p>
      )}

      {ids === null ? (
        <p className="mt-8 text-muted-foreground">Loading…</p>
      ) : (
        <>
          {signedIn && mine.length === 0 && (
            <p className="mt-6 rounded-lg border p-6 text-center text-muted-foreground">
              No purchased books yet.
            </p>
          )}

          <Grid
            list={mine}
            launchingId={launchingId}
            onReadOffline={handleReadOffline}
          />

          {free.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-xl">Free books · وړیا کتابونه</h2>
              <Grid
                list={free}
                launchingId={launchingId}
                onReadOffline={handleReadOffline}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}

function Grid({
  list,
  launchingId,
  onReadOffline,
}: {
  list: ReturnType<typeof useStore>["books"];
  launchingId: string | null;
  onReadOffline: (id: string) => void;
}) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {list.map((b) => (
        <div
          key={b.id}
          className="group flex flex-col justify-between rounded-lg border bg-card p-2.5 shadow-sm transition-shadow hover:shadow-md"
        >
          <div>
            <BookCover book={b} />
            <p className="mt-2 line-clamp-2 text-sm font-medium">{b.title}</p>
          </div>

          <div className="mt-3 flex flex-col gap-1.5 pt-2 border-t border-border/50">
            <Link
              to="/reader/$id"
              params={{ id: b.id }}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-secondary px-2.5 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Read online · لوستل</span>
            </Link>

            <button
              type="button"
              onClick={() => onReadOffline(b.id)}
              disabled={launchingId === b.id}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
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
