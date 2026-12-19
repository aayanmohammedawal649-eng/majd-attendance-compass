import { useEffect, useRef, useState } from "react";

export function SchoolBackgroundVideo({ src, poster, children }: { src: string; poster: string; children: React.ReactNode }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handlePlaybackError = (error: unknown) => {
      setPlaying(false);
      if (video.current?.error || (error instanceof DOMException && error.name === "NotSupportedError")) setFailed(true);
    };
    const start = () => {
      if (video.current?.error) { setFailed(true); return; }
      if (preference.matches) video.current?.pause();
      else void video.current?.play().catch(handlePlaybackError);
    };
    start();
    preference.addEventListener("change", start);
    return () => preference.removeEventListener("change", start);
  }, []);

  function toggle() {
    if (playing) video.current?.pause();
    else void video.current?.play().catch(() => setPlaying(false));
  }

  return (
    <section aria-label="Majd school video" className="school-video-frame rounded-xl" data-playing={playing}>
      <div className="relative isolate h-[520px] overflow-hidden rounded-xl bg-primary md:h-[580px]">
        <img src={poster} alt="School-branded learning photographs from Majd International School’s website" width={960} height={540} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
        {!failed && <video ref={video} src={src} poster={poster} muted loop playsInline preload="metadata" aria-hidden="true" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setFailed(true); setPlaying(false); }} className="absolute inset-0 h-full w-full object-cover" />}
        <div aria-hidden="true" className="absolute inset-0 bg-hero-overlay" />
        <div className="relative flex h-full flex-col justify-end p-6 text-primary-foreground md:p-12">
          {children}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {!failed && <button type="button" onClick={toggle} className="rounded-md border border-primary-foreground/60 px-4 py-2 text-sm hover:bg-primary-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-4">{playing ? "Pause video" : "Play video"}</button>}
            <p className="text-xs text-primary-foreground/85">Images from the school website · Silent photo film</p>
          </div>
        </div>
      </div>
    </section>
  );
}