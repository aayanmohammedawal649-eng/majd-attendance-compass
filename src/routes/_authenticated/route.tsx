import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { Button } from "@/components/ui/button";
import { useBranding } from "@/hooks/use-site";
import { BrandLoader } from "@/components/brand-loader";
import { QuickStudentSearch } from "@/components/quick-student-search";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  pendingComponent: () => <BrandLoader />,
  component: Layout,
});

function Layout() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const role = me?.role;
  const { logoUrl, schoolName } = useBranding();
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);
  const { data: experienceSettings } = useQuery({
    queryKey: ["school-experience-settings"],
    enabled: !!me?.role,
    queryFn: async () => {
      const { data, error } = await supabase.from("school_settings")
        .select("welcome_tour_enabled,welcome_tour_version,session_idle_minutes")
        .eq("id", true).single();
      if (error) throw error;
      return data;
    },
  });
  const idleMinutes = experienceSettings?.session_idle_minutes ?? 15;

  useEffect(() => {
    if (!me?.role || !experienceSettings?.welcome_tour_enabled) return;
    const key = "majd-welcome-tour-v" + experienceSettings.welcome_tour_version;
    if (localStorage.getItem(key) !== "completed") setShowWelcomeTour(true);
  }, [me?.role, experienceSettings?.welcome_tour_enabled, experienceSettings?.welcome_tour_version]);

  useEffect(() => {
    const show = () => setShowWelcomeTour(true);
    window.addEventListener("majd:show-welcome-tour", show);
    return () => window.removeEventListener("majd:show-welcome-tour", show);
  }, []);

  // Automatically end an unattended staff session after 15 minutes.
  useEffect(() => {
    const IDLE_LIMIT_MS = idleMinutes * 60 * 1000;
    const WARNING_AFTER_MS = Math.max(1, idleMinutes - 1) * 60 * 1000;
    let warningTimeout: ReturnType<typeof setTimeout>;
    let logoutTimeout: ReturnType<typeof setTimeout>;

    const endIdleSession = async () => {
      await qc.cancelQueries();
      qc.clear();
      await supabase.auth.signOut();
      navigate({ to: "/auth", replace: true });
    };

    const resetIdleTimer = () => {
      clearTimeout(warningTimeout);
      clearTimeout(logoutTimeout);
      setShowSessionWarning(false);
      warningTimeout = setTimeout(() => setShowSessionWarning(true), WARNING_AFTER_MS);
      logoutTimeout = setTimeout(() => {
        void endIdleSession();
      }, IDLE_LIMIT_MS);
    };

    const activityEvents = ["pointerdown", "keydown", "touchstart"];
    activityEvents.forEach((event) => window.addEventListener(event, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      clearTimeout(warningTimeout);
      clearTimeout(logoutTimeout);
      activityEvents.forEach((event) => window.removeEventListener(event, resetIdleTimer));
    };
  }, [qc, navigate, idleMinutes]);

  const links = [
    { to: "/dashboard" as const, label: "Dashboard", show: true },
    { to: "/attendance" as const, label: "Take attendance", show: role === "admin" || role === "teacher" },
    { to: "/behaviour" as const, label: "Behaviour marks", show: role === "admin" || role === "teacher" },
    { to: "/leaderboard" as const, label: "Student of the week", show: true },
    { to: "/student-of-the-month" as const, label: "Student of the month", show: true },
    { to: "/parents" as const, label: "Parent communication", show: role === "admin" || role === "teacher" },
    { to: "/reports" as const, label: "Reports", show: true },
    { to: "/manage" as const, label: "Manage school", show: role === "admin" },
    { to: "/site" as const, label: "Website & branding", show: !!me?.isSuperAdmin },
    { to: "/cctv" as const, label: "CCTV incident alerts", show: role === "admin" },
  ];

  async function continueSession() {
    const { error } = await supabase.auth.refreshSession();
    if (error) {
      await signOut();
      return;
    }
    setShowSessionWarning(false);
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (!me) return <BrandLoader />;

  if (!me.role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="max-w-md space-y-4 rounded-xl border bg-card p-8 text-center">
          <img src={logoUrl} alt={schoolName} className="mx-auto h-12 w-auto" />
          <h1 className="text-2xl font-bold">Waiting for access</h1>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">{me.user.email}</span> is not on the school's approved staff list yet.
            Please ask the school's super admin to add your email, then sign in again.
          </p>
          <Button variant="outline" onClick={signOut}>Sign out</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col">
        <div className="m-4 rounded-lg bg-card p-3">
          <img src={logoUrl} alt={schoolName} className="h-10 w-auto" />
        </div>
        <p className="-mt-2 mb-3 hidden px-5 text-xs font-medium uppercase tracking-[0.16em] opacity-60 md:block">Attendance Compass</p>
        <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
          {links.filter((l) => l.show).map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="flex items-center gap-3 whitespace-nowrap rounded-md border border-transparent px-3 py-2.5 text-sm font-medium opacity-85 transition-colors hover:bg-sidebar-accent hover:opacity-100"
              activeProps={{ className: "border-sidebar-border bg-sidebar-accent opacity-100" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden border-t border-sidebar-border p-4 md:block">
          <p className="truncate text-sm font-semibold">{me?.profile?.full_name || me?.user.email}</p>
          <p className="text-xs capitalize opacity-70">{me?.isSuperAdmin ? "Super admin" : role}</p>
          <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </aside>
      {showWelcomeTour && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="welcome-tour-title" className="w-full max-w-lg rounded-2xl border bg-card p-7 shadow-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Majd International School</p>
            <h2 id="welcome-tour-title" className="mt-2 text-2xl font-bold">Welcome to Majd Teachers Web</h2>
            <p className="mt-2 text-sm text-muted-foreground">A quick guide to the main areas of your school workspace.</p>
            <ul className="mt-5 space-y-3 text-sm">
              <li><strong>Dashboard</strong> — check today's attendance and your classes.</li>
              <li><strong>Attendance & behaviour</strong> — record daily attendance and behaviour marks.</li>
              <li><strong>Student awards</strong> — view weekly and monthly recognition.</li>
              <li><strong>Parent communication</strong> — manage guardian details and prepare messages.</li>
              <li><strong>Manage school</strong> — available to authorised admins for classes, students and staff approval.</li>
            </ul>
            <div className="mt-6 flex justify-end">
              <Button onClick={() => {
                if (experienceSettings) localStorage.setItem("majd-welcome-tour-v" + experienceSettings.welcome_tour_version, "completed");
                setShowWelcomeTour(false);
              }}>Start using Majd</Button>
            </div>
          </section>
        </div>
      )}
      {showSessionWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="session-warning-title"
            aria-describedby="session-warning-description"
            className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl"
          >
            <h2 id="session-warning-title" className="text-lg font-semibold">Are you still there?</h2>
            <p id="session-warning-description" className="mt-2 text-sm text-muted-foreground">
              You have been inactive for {Math.max(1, idleMinutes - 1)} minutes. For security, you will be signed out after {idleMinutes} minutes unless you continue your session.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={signOut}>Sign out now</Button>
              <Button onClick={() => void continueSession()}>Continue session</Button>
            </div>
          </section>
        </div>
      )}
      <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">
        <div className="mx-auto w-full max-w-[1440px]">
          <div className="mb-6 flex items-center justify-between gap-3">
            <QuickStudentSearch />
            <Button variant="outline" size="sm" className="md:hidden" onClick={signOut}>
              Sign out
            </Button>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
