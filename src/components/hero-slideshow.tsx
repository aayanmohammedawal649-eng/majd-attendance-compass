import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface Slide { id: string; title: string; description: string; imageUrl: string | null }

/** Auto-advancing photo slideshow with text controls. */
export function HeroSlideshow({ slides, interval = 6000, className, children }: { slides: Slide[]; interval?: number; className?: string; children?: React.ReactNode }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const at = n ? i % n : 0;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), interval);
    return () => clearInterval(t);
  }, [n, paused, interval]);

  const go = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <div
      className={cn("relative overflow-hidden bg-primary", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      {slides.map((s, k) => (
        <div key={s.id} className={cn("absolute inset-0 transition-opacity duration-1000", k === at ? "opacity-100" : "opacity-0")} aria-hidden={k !== at}>
          {s.imageUrl && (
            <img
              src={s.imageUrl}
              alt={s.title}
              width={1600}
              height={912}
              loading={k === 0 ? "eager" : "lazy"}
              className="h-full w-full object-cover"
            />
          )}
        </div>
      ))}
      <div className="absolute inset-0 bg-hero-overlay" />
      <div className="relative flex h-full flex-col justify-end p-6 text-primary-foreground md:p-12">
        {children}
        {n > 0 && (
          <div key={slides[at]?.id} className="mt-6 max-w-xl animate-in fade-in slide-in-from-bottom-2 duration-700">
            <p className="font-display text-xl font-semibold md:text-2xl">{slides[at]?.title}</p>
            {slides[at]?.description && <p className="mt-1 text-sm opacity-85 md:text-base">{slides[at]?.description}</p>}
          </div>
        )}
        {n > 1 && (
          <div className="mt-6 flex items-center gap-3">
            <button type="button" onClick={() => go(-1)} className="rounded-full border border-primary-foreground/40 px-4 py-2 text-sm transition hover:bg-primary-foreground/15">
              Previous
            </button>
            <button type="button" onClick={() => go(1)} className="rounded-full border border-primary-foreground/40 px-4 py-2 text-sm transition hover:bg-primary-foreground/15">
              Next
            </button>
            <div className="ml-2 flex gap-2">
              {slides.map((s, k) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setI(k)}
                  aria-label={`Go to slide ${k + 1}`}
                  aria-current={k === at}
                  className={cn("rounded-md border border-primary-foreground/40 px-2 py-1 text-xs", k === at ? "bg-primary-foreground text-primary" : "text-primary-foreground hover:bg-primary-foreground/15")}
                >
                  {k + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
