import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, BarChart3, Users, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/majd-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Majd Attendance — Majd International School" },
      { name: "description", content: "Attendance, behaviour marks and student of the week for staff of Majd International School." },
      { property: "og:title", content: "Majd Attendance — Majd International School" },
      { property: "og:description", content: "Attendance, behaviour marks and student of the week for Majd International School staff." },
    ],
  }),
  component: Index,
});

const features = [
  { icon: CheckCircle2, title: "Mark in seconds", text: "Present, absent or late — one tap per student." },
  { icon: Users, title: "Student of the week", text: "Behaviour points every session, with class and school leaderboards." },
  { icon: BarChart3, title: "Clear reports", text: "Attendance percentages for every student." },
  { icon: FileSpreadsheet, title: "Export", text: "Download any report as a spreadsheet." },
];

function Index() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <img src={logo.url} alt="Majd International School" className="h-12 w-auto" />
        <Button asChild variant="outline">
          <Link to="/auth">Sign in</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <section className="relative overflow-hidden rounded-3xl bg-brand-gradient px-8 py-20 text-primary-foreground shadow-soft md:px-16">
          <span className="absolute right-12 top-10 text-6xl text-gold">✦</span>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-80">Majd International School</p>
          <h1 className="mt-4 max-w-2xl text-5xl font-extrabold leading-tight md:text-6xl">Every student, every day, accounted for.</h1>
          <p className="mt-5 max-w-xl text-lg opacity-90">One simple place for teachers to take attendance and give behaviour marks, and for admins to oversee the school. Staff only.</p>
          <Button asChild size="lg" variant="secondary" className="mt-8">
            <Link to="/auth">Get started</Link>
          </Button>
        </section>
        <section className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border bg-card p-6">
              <f.icon className="h-7 w-7 text-accent" />
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
