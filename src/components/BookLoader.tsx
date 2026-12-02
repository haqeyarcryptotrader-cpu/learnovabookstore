import { useEffect, useState } from "react";

const LINES = [
  { ps: "هر کتاب، یوه نوې نړۍ ده.", en: "Every book, a new world." },
  { ps: "لوستل د ذهن خواړه دي.", en: "Reading is food for the mind." },
  { ps: "پوهه هغه خزانه ده چې هېڅوک یې نه شي غلا کولی.", en: "Knowledge is a treasure no one can steal." },
  { ps: "نن یوه پاڼه، سبا یو نوی فکر.", en: "One page today, a new idea tomorrow." },
  { ps: "کتاب تر ټولو وفادار ملګری دی.", en: "A book is the most loyal friend." },
  { ps: "Learnova — د افغان لوستونکو کور.", en: "Learnova — home of Afghan readers." },
  { ps: "څوک چې لولي، زر ژوندونه تېروي.", en: "A reader lives a thousand lives." },
] as const;

export function BookLoader() {
  const [i, setI] = useState(() => Math.floor(Math.random() * LINES.length));
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % LINES.length), 3200);
    return () => clearInterval(t);
  }, []);
  const line = LINES[i];
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
      <style>{`
        @keyframes bl-flip { 0% { transform: rotateY(0) } 50%,100% { transform: rotateY(-180deg) } }
        @keyframes bl-fade { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
        @keyframes bl-bar { 0% { transform: translateX(-100%) } 100% { transform: translateX(250%) } }
        .bl-page { transform-origin: left center; animation: bl-flip 1.6s cubic-bezier(.6,.05,.3,1) infinite; }
        @media (prefers-reduced-motion: reduce) { .bl-page, .bl-bar { animation: none !important } }
      `}</style>
      <div className="relative mb-8 h-20 w-32" style={{ perspective: "600px" }} aria-hidden>
        <div className="absolute inset-0 rounded-md bg-primary/15 blur-xl" />
        <div className="absolute left-0 top-0 h-full w-1/2 rounded-l-md border bg-card shadow-md" />
        <div className="absolute left-1/2 top-0 h-full w-1/2 rounded-r-md border bg-card shadow-md" />
        {[0, 0.4, 0.8].map((d) => (
          <div key={d} className="bl-page absolute left-1/2 top-0 h-full w-1/2 rounded-r-md border bg-secondary" style={{ animationDelay: `${d}s` }} />
        ))}
        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-border" />
      </div>
      <div key={i} style={{ animation: "bl-fade .5s ease both" }} className="max-w-md">
        <p dir="rtl" className="font-rtl text-xl font-semibold leading-relaxed text-foreground sm:text-2xl">{line.ps}</p>
        <p className="mt-2 font-display text-base italic text-muted-foreground">{line.en}</p>
      </div>
      <div className="mt-8 h-1 w-48 overflow-hidden rounded-full bg-muted">
        <div className="bl-bar h-full w-1/3 rounded-full bg-primary" style={{ animation: "bl-bar 1.4s ease-in-out infinite" }} />
      </div>
      <p className="mt-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">Learnova Books</p>
    </div>
  );
}
