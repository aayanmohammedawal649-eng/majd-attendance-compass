import logo from "@/assets/majd-logo.png.asset.json";

/** Full-screen branded loading screen. */
export function BrandLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background" role="status" aria-live="polite">
      <img src={logo.url} alt="" className="h-14 w-auto animate-pulse" />
      <div className="h-1 w-40 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/3 animate-loader-bar rounded-full bg-primary" />
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
