import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardCheck, Star, MessageCircle, BarChart3, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroSlideshow } from "@/components/hero-slideshow";
import { siteQuery } from "@/hooks/use-site";
import logo from "@/assets/majd-logo.png.asset.json";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  head: () => ({
    meta: [
      { title: "Majd Attendance Compass — Majd International School" },
      { name: "description", content: "Attendance, behaviour and parent communication platform for the staff of Majd International School, Ghana." },
      { property: "og:title", content: "Majd Attendance Compass — Majd International School" },
      { property: "og:description", content: "Lesson attendance, behaviour marks, student of the week and parent messages for Majd International School staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: ClipboardCheck, title: "Lesson attendance", text: "Present, late or absent for each of the six daily lessons, in a tap." },
  { icon: Star, title: "Behaviour & student of the week", text: "Points every lesson, deductions with reasons, class and school leaderboards." },
  { icon: MessageCircle, title: "Parent communication", text: "Prepared WhatsApp and email messages that staff review before sending." },
  { icon: BarChart3, title: "Reports", text: "Attendance rates per student and class, ready to download." },
];

function Index() {
  const { data: site } = useSuspenseQuery(siteQuery);
  const logoUrl = site.logoUrl ?? logo.url;

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt={site.schoolName} className="h-11 w-auto" />
            <span className="hidden border-l pl-3 text-sm font-medium text-muted-foreground sm:block">Attendance Compass</span>
          </div>
          <Button asChild variant="outline"><Link to="/auth">Staff sign in</Link></Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-6">
        <HeroSlideshow slides={site.slides} className="h-[520px] rounded-xl border md:h-[580px]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] opacity-80">{site.schoolName}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-[1.05] md:text-6xl">{site.tagline || "Every student, every day, accounted for."}</h1>
          <div className="mt-6">
            <Button asChild size="lg" variant="secondary"><Link to="/auth">Get started</Link></Button>
          </div>
        </HeroSlideshow>

        <section className="mt-16 grid gap-x-10 gap-y-8 border-t pt-12 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title}>
              <f.icon className="h-6 w-6 text-accent" />
              <h2 className="mt-4 text-base font-semibold">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>

        <footer className="mt-16 flex flex-col gap-3 border-t pt-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {site.schoolName} · For staff only</p>
          <div className="flex flex-wrap gap-5">
            {site.contactPhone && <a href={`tel:${site.contactPhone}`} className="inline-flex items-center gap-1.5 hover:text-foreground"><Phone className="h-4 w-4" />{site.contactPhone}</a>}
            {site.contactEmail && <a href={`mailto:${site.contactEmail}`} className="inline-flex items-center gap-1.5 hover:text-foreground"><Mail className="h-4 w-4" />{site.contactEmail}</a>}
          </div>
        </footer>
      </main>
    </div>
  );
}
