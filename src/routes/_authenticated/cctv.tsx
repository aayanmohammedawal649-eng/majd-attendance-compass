import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Camera, ShieldCheck, Bell, ClipboardList, LockKeyhole, CircleAlert } from "lucide-react";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/cctv")({
  head: () => ({ meta: [{ title: "CCTV Incident Alerts — Majd Attendance Compass" }] }),
  component: CctvPage,
});

function CctvPage() {
  const { data: me } = useMe();

  if (!me?.isSuperAdmin && me?.role !== "admin") {
    return <div className="mx-auto max-w-xl rounded-xl border bg-card p-6"><h1 className="text-xl font-semibold">Restricted area</h1><p className="mt-2 text-sm text-muted-foreground">Only authorised school administrators can access CCTV integration settings.</p></div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-sm font-medium text-primary">SCHOOL SAFEGUARDING</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">CCTV incident alerts</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">A secure place for authorised staff to review camera-system event notifications. This page does not connect to cameras or watch live footage.</p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center">
        <CircleAlert className="h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">Hikvision connection not configured</p>
          <p className="text-sm text-muted-foreground">No recorder has been linked. No footage is being accessed, analysed or transmitted.</p>
        </div>
        <span className="sm:ml-auto rounded-full border px-3 py-1 text-xs font-semibold">Not connected</span>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <Info icon={<Camera className="h-5 w-5" />} title="Recorder connection" body="The school’s authorised CCTV administrator must configure a supported, secured integration. Recorder passwords and camera streams must never be placed in browser code." />
        <Info icon={<Bell className="h-5 w-5" />} title="Principal notifications" body="Once a school-approved event source is configured, alerts can be routed to the Principal and designated safeguarding staff." />
        <Info icon={<ClipboardList className="h-5 w-5" />} title="Human review" body="An alert should be treated only as a prompt to review an event. An authorised staff member verifies context before recording any conclusion." />
        <Info icon={<ShieldCheck className="h-5 w-5" />} title="Student privacy" body="No facial recognition, automatic student identification, behaviour scoring or automatic disciplinary action. Access to any footage stays within the school’s approved CCTV system." />
      </section>

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-muted p-2"><LockKeyhole className="h-5 w-5" /></div>
          <div><h2 className="font-semibold">Before enabling the connection</h2><p className="text-sm text-muted-foreground">Required checks for the school’s IT/CCTV administrator</p></div>
        </div>
        <ol className="mt-5 list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
          <li>Confirm written approval from school leadership and the person responsible for CCTV.</li>
          <li>Choose which limited camera events are appropriate for safeguarding alerts; do not enable continuous behavioural profiling.</li>
          <li>Use a school-managed connector or secure server-side integration. Never expose recorder credentials or live camera URLs in the website.</li>
          <li>Set who can receive alerts, review incidents and access any related footage in the original CCTV system.</li>
          <li>Agree retention, audit and parent/student privacy procedures with school leadership.</li>
        </ol>
      </section>

      <p className="text-xs text-muted-foreground">Setup screen only — no camera connection, incident detection, notification delivery or footage storage is active yet.</p>
    </div>
  );
}

function Info({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return <div className="rounded-xl border bg-card p-5"><div className="flex items-center gap-3"><div className="rounded-lg bg-muted p-2">{icon}</div><h2 className="font-semibold">{title}</h2></div><p className="mt-3 text-sm leading-6 text-muted-foreground">{body}</p></div>;
}
