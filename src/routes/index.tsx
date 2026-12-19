import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { siteQuery } from "@/hooks/use-site";
import logo from "@/assets/majd-logo.png.asset.json";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  head: () => ({
    meta: [
      { title: "Majd International School | Staff Portal" },
      { name: "description", content: "The staff portal for attendance, student achievement and family communication at Majd International School, East Legon, Accra." },
      { property: "og:title", content: "Majd International School | Staff Portal" },
      { property: "og:description", content: "Attendance, student achievement and school communication for Majd International School." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { number: "01", title: "Attendance", text: "Record lesson attendance and keep a clear view of daily class registers." },
  { number: "02", title: "Student achievement", text: "Recognise effort and progress through behaviour records and school awards." },
  { number: "03", title: "Family communication", text: "Keep parent communication organised and connected to the school." },
  { number: "04", title: "Reports", text: "Review attendance and class information in practical, easy-to-read reports." },
];

function Index() {
  const { data: site } = useSuspenseQuery(siteQuery);
  const logoUrl = site.logoUrl ?? logo.url;
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label={site.schoolName + " home"}>
            <img src={logoUrl} alt={site.schoolName} className="h-12 w-auto object-contain" />
            <span className="hidden border-l border-border pl-3 text-sm font-medium tracking-wide text-muted-foreground sm:block">STAFF PORTAL</span>
          </Link>
          <Button asChild className="rounded-md px-5"><Link to="/auth">Staff sign in</Link></Button>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-7xl px-5 pb-14 pt-7 sm:px-8 lg:pb-20 lg:pt-10">
          <div className="grid overflow-hidden rounded-xl border border-border bg-[#203B2C] lg:min-h-[500px] lg:grid-cols-[0.92fr_1.08fr]">
            <div className="flex flex-col justify-center px-7 py-12 text-white sm:px-10 lg:px-14 lg:py-16">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#D8C49A]">{site.schoolName} · East Legon, Accra</p>
              <h1 className="max-w-xl font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">Supporting the people who make our school thrive.</h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-white/80">A dedicated space for school staff to manage attendance, celebrate student progress and stay connected with families.</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button asChild size="lg" className="bg-white text-[#203B2C] hover:bg-[#F0F2EB]"><Link to="/auth">Enter staff portal</Link></Button>
                <span className="text-xs text-white/65">Secure access for approved school accounts</span>
              </div>
            </div>
            <div className="relative min-h-[280px] bg-[#DCE4D8] lg:min-h-full">
              <img src="/majd-school-entrance.jpg" alt="Entrance to Majd International School" className="absolute inset-0 h-full w-full object-cover" loading="eager" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#172C20]/35 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 rounded-md bg-white/95 px-4 py-3 text-sm text-[#26382F] shadow-sm">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6B776C]">Our school</span>
                <span className="mt-1 block font-semibold">{site.schoolName}</span>
              </div>
            </div>
          </div>
          <div className="mt-12 grid gap-8 border-b border-border pb-12 md:grid-cols-[1fr_1fr] md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">A connected school community</p>
              <h2 className="mt-3 max-w-xl font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl">The everyday work of a great school, in one place.</h2>
            </div>
            <p className="max-w-xl text-sm leading-7 text-muted-foreground md:justify-self-end">Practical tools for the routines that matter: knowing who is present, recognising positive contributions and keeping school information organised.</p>
          </div>
          <section aria-label="Staff portal features" className="grid gap-0 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <article key={feature.number} className={`py-7 sm:px-6 ${index % 2 === 0 ? "sm:border-r" : ""} lg:border-r lg:first:pl-0 lg:last:border-r-0 lg:last:pl-6`}>
                <span className="text-xs font-semibold tracking-[0.16em] text-[#9A7945]">{feature.number}</span>
                <h3 className="mt-3 text-lg font-semibold text-foreground">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.text}</p>
              </article>
            ))}
          </section>
          <section className="mt-8 flex flex-col gap-5 rounded-lg border border-[#D9E2D5] bg-[#EAF0E7] px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#52705A]">Staff access</p>
              <h2 className="mt-2 text-xl font-semibold text-[#263F30]">Your school workspace is ready when you are.</h2>
              <p className="mt-1 text-sm text-[#617064]">Sign in with the email address approved by your school administrator.</p>
            </div>
            <Button asChild variant="outline" className="shrink-0 border-[#AEBEAA] bg-white text-[#294A35] hover:bg-[#F7F9F5]"><Link to="/auth">Go to sign in</Link></Button>
          </section>
        </section>
      </main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-muted-foreground sm:px-8 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {site.schoolName}. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            {site.contactPhone && <a href={`tel:${site.contactPhone}`} className="hover:text-foreground">{site.contactPhone}</a>}
            {site.contactEmail && <a href={`mailto:${site.contactEmail}`} className="hover:text-foreground">{site.contactEmail}</a>}
            <span>East Legon, Accra, Ghana</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
