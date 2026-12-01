import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { HeroSlideshow } from "@/components/hero-slideshow";
import { siteQuery } from "@/hooks/use-site";
import logo from "@/assets/majd-logo.png.asset.json";
import { Trophy } from "lucide-react";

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
  { title: "Lesson attendance", text: "Present, late or absent for each of the six daily lessons, in a tap." },
  { title: "Behaviour & student of the week", text: "Points every lesson, deductions with reasons, class and school leaderboards." },
  { title: "Parent communication", text: "Prepared WhatsApp and email messages that staff review before sending." },
  { title: "Reports", text: "Attendance rates per student and class, ready to download." },
];

function Index() {
  const { data: site } = useSuspenseQuery(siteQuery);
  const logoUrl = site.logoUrl ?? logo.url;
  const homepageSlides = [
    ...site.slides,
    {
      id: "majd-school-entrance",
      title: "Welcome to Majd International School",
      description: "East Legon, Accra, Ghana",
      imageUrl: "/majd-school-entrance.jpg",
    },
  ];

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
        <HeroSlideshow slides={homepageSlides} className="h-[520px] rounded-xl border md:h-[580px]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] opacity-80">{site.schoolName}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-[1.05] md:text-6xl">{site.tagline || "Every student, every day, accounted for."}</h1>
          <div className="mt-6">
            <Button asChild size="lg" variant="secondary"><Link to="/auth">Get started</Link></Button>
          </div>
        </HeroSlideshow>

        <section aria-labelledby="student-of-the-month-title" className="mt-16 overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="grid items-center gap-8 p-7 md:grid-cols-[1fr_auto] md:p-10">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                <Trophy className="h-4 w-4" aria-hidden="true" />
                Celebrating achievement
              </div>
              <h2 id="student-of-the-month-title" className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">
                Student of the Month
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">
                Recognising students who show dedication, kindness, good character and a love of learning.
              </p>
              <p className="mt-5 text-sm font-medium text-muted-foreground">
                Our next outstanding student will be featured here.
              </p>
            </div>
            <div className="mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-full border-8 border-primary/10 bg-muted text-center md:mx-0 md:h-44 md:w-44">
              <Trophy className="h-12 w-12 text-primary" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Award spotlight</span>
            </div>
          </div>
          <div className="border-t bg-muted/40 px-7 py-4 text-xs text-muted-foreground md:px-10">
            Majd International School · Inspiring excellence, one student at a time
          </div>
        </section>

        <section className="mt-16 grid gap-x-10 gap-y-8 border-t pt-12 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title}>
              <h2 className="text-base font-semibold">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>

        <footer className="mt-16 flex flex-col gap-3 border-t pt-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {site.schoolName} · For staff only</p>
          <div className="flex flex-wrap gap-5">
            {site.contactPhone && <a href={`tel:${site.contactPhone}`} className="hover:text-foreground">{site.contactPhone}</a>}
            {site.contactEmail && <a href={`mailto:${site.contactEmail}`} className="hover:text-foreground">{site.contactEmail}</a>}
          </div>
        </footer>
      </main>
    </div>
  );
}
