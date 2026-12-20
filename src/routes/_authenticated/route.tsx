import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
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

  // Automatically end an unattended staff session after 15 minutes.
  useEffect(() => {
    const WARNING_AFTER_MS = 14 * 60 * 1000;
    const IDLE_LIMIT_MS = 15 * 60 * 1000;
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
  }, [qc, navigate]);

  const links = [
    { to: "/dashboard" as const, label: "Dashboard", show: true },
    { to: "/attendance" as const, label: "Take attendance", show: role === "admin" || role === "teacher" },
    { to: "/behaviour" as const, label: "Behaviour marks", show: role === "admin" || role === "teacher" },
    { to: "/marks" as const, label: "Marks & grades", show: role === "admin" || role === "teacher" || !!me?.isSuperAdmin },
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
        <div className="m-4 rounded-lg border border-sidebar-border bg-white px-4 py-4">
          <img src={logoUrl} alt={schoolName} className="h-11 w-auto object-contain" />
          <p className="mt-3 border-t border-[#E5EBE1] pt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6A796C]">Staff workspace</p>
        </div>
        <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
          {links.filter((l) => l.show).map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="flex items-center gap-3 whitespace-nowrap rounded-md border border-transparent px-3 py-2.5 text-[13px] font-medium text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground hover:opacity-100"
              activeProps={{ className: "border-sidebar-border bg-white font-semibold text-[#254A34] shadow-sm opacity-100" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden border-t border-sidebar-border p-4 md:block">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="truncate text-sm font-semibold">{me?.profile?.full_name || me?.user.email}</p>
            {me?.isSuperAdmin && <ShieldCheck aria-label="Ultra Verified Super Admin" title="Ultra Verified Super Admin" className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />}
          </div>
          {!me?.isSuperAdmin && <p className="text-xs capitalize opacity-70">{role}</p>}
          <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </aside>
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
              You have been inactive for 14 minutes. For security, you will be signed out in 1 minute unless you continue your session.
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
          <div className="mb-7 flex min-h-12 items-center justify-between gap-3 border-b border-border pb-4">
            <div className="hidden sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-muted-foreground">{schoolName}</p>
              <p className="mt-1 text-sm font-medium text-foreground">School management</p>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <QuickStudentSearch />
              <Button variant="outline" size="sm" className="md:hidden" onClick={signOut}>Sign out</Button>
            </div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
