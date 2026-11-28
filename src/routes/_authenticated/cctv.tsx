import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Camera, ShieldCheck, Bell, ClipboardList, LockKeyhole, CircleAlert, Cable, X, Globe, Server, Wifi } from "lucide-react";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/cctv")({
  head: () => ({ meta: [{ title: "CCTV Incident Alerts — Majd Attendance Compass" }] }),
  component: CctvPage,
});

function CctvPage() {
  const { data: me } = useMe();
  const [showConnectSetup, setShowConnectSetup] = useState(false);
  const [gatewayUrl, setGatewayUrl] = useState("");
  const [recorderModel, setRecorderModel] = useState("");
  const [protocol, setProtocol] = useState("ISAPI");
  const [setupMessage, setSetupMessage] = useState("");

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

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Remote Hikvision connection</h2>
          <p className="mt-1 text-sm text-muted-foreground">Prepare a school-managed remote gateway with the authorised CCTV/IT administrator.</p>
        </div>
        <button type="button" onClick={() => setShowConnectSetup(true)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90">
          <Cable className="h-4 w-4" /> Set up remote connection
        </button>
      </div>

      {showConnectSetup && (
        <section role="dialog" aria-modal="true" aria-labelledby="connect-dialog-title" className="rounded-xl border-2 border-primary/30 bg-card p-5 shadow-lg sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2"><Cable className="h-5 w-5 text-primary" /></div>
              <div><h2 id="connect-dialog-title" className="text-lg font-semibold">Remote gateway setup</h2><p className="text-sm text-muted-foreground">School CCTV administrator required</p></div>
            </div>
            <button type="button" onClick={() => setShowConnectSetup(false)} aria-label="Close setup" className="rounded-md p-2 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">A remote connection should go through a school-managed gateway, not directly from a student’s browser to the recorder. The CCTV administrator must identify the recorder model and configure a supported Hikvision integration method (such as ISAPI or ONVIF, if supported) behind the school’s approved network security. The gateway can send limited event notifications to the app over an authenticated HTTPS connection.</p>
          <form className="mt-5 space-y-4 rounded-xl border p-4" onSubmit={(event) => { event.preventDefault(); setSetupMessage("Details checked in this page only. They have not been saved or sent, and no connection has been made. A secure backend connector must be configured before activation."); }}>
            <div>
              <p className="font-semibold">Remote connection details</p>
              <p className="mt-1 text-xs text-muted-foreground">Enter only non-secret setup information supplied by the authorised CCTV administrator. These fields stay in this page and are not transmitted or saved.</p>
            </div>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Secure gateway HTTPS address</span>
              <input type="url" value={gatewayUrl} onChange={(event) => { setGatewayUrl(event.target.value); setSetupMessage(""); }} placeholder="https://gateway.school.example" className="w-full rounded-lg border bg-background px-3 py-2" />
              <span className="text-xs text-muted-foreground">Use the school-managed gateway address, not the camera/NVR address.</span>
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Hikvision recorder model</span>
              <input type="text" value={recorderModel} onChange={(event) => { setRecorderModel(event.target.value); setSetupMessage(""); }} placeholder="Model supplied by CCTV administrator" className="w-full rounded-lg border bg-background px-3 py-2" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Supported event interface</span>
              <select value={protocol} onChange={(event) => { setProtocol(event.target.value); setSetupMessage(""); }} className="w-full rounded-lg border bg-background px-3 py-2">
                <option value="ISAPI">Hikvision ISAPI</option>
                <option value="ONVIF">ONVIF</option>
                <option value="Unknown">Not confirmed yet</option>
              </select>
            </label>
            <div className="rounded-lg bg-amber-500/10 p-3 text-xs text-muted-foreground">
              Never enter a recorder password, VPN password, API secret, camera IP/port or live video URL here. Those secrets must be configured by the school administrator directly in the protected server environment.
            </div>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Check setup details</button>
            {setupMessage && <p role="status" className="text-sm text-amber-700 dark:text-amber-400">{setupMessage}</p>}
          </form>
          <div className="mt-4 rounded-lg border bg-muted/40 p-4 text-sm">
            <p className="font-semibold">Remote connection details for the authorised administrator</p>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-muted-foreground">
              <li>Approve the integration with school leadership.</li>
              <li>Identify the recorder model and confirm which event interface it supports (for example, ISAPI or ONVIF).</li>
              <li>Configure a school-managed gateway reachable through the school’s approved remote-access method; do not expose the recorder directly to the public internet.</li>
              <li>Have the website developer connect the gateway to a protected server endpoint using server-side secrets, never browser fields.</li>
              <li>Send a harmless test event and verify that only designated safeguarding staff receive a review alert.</li>
            </ol>
          </div>
          <p className="mt-4 text-sm font-medium text-amber-700 dark:text-amber-400">Not connected yet. Do not enter camera passwords, recorder addresses, VPN details or live-stream links into this page or a chat. The secure gateway and its secrets must be configured privately by the school’s authorised administrator. No footage is being accessed and no alerts are being sent.</p>
          <div className="mt-5 flex justify-end"><button type="button" onClick={() => setShowConnectSetup(false)} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted">Close</button></div>
        </section>
      )}

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3"><div className="rounded-lg bg-muted p-2"><Globe className="h-5 w-5" /></div><div><h2 className="font-semibold">Remote connection architecture</h2><p className="text-sm text-muted-foreground">A secure route from the school recorder to approved app notifications</p></div></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border p-3"><Camera className="h-5 w-5 text-primary" /><p className="mt-2 text-sm font-semibold">Hikvision recorder</p><p className="mt-1 text-xs text-muted-foreground">Remains on the school-managed CCTV network.</p></div>
          <div className="rounded-lg border p-3"><Server className="h-5 w-5 text-primary" /><p className="mt-2 text-sm font-semibold">Secure remote gateway</p><p className="mt-1 text-xs text-muted-foreground">Administrator-managed; authenticates and forwards approved event data.</p></div>
          <div className="rounded-lg border p-3"><Bell className="h-5 w-5 text-primary" /><p className="mt-2 text-sm font-semibold">Majd staff alerts</p><p className="mt-1 text-xs text-muted-foreground">Limited notifications for authorised human review.</p></div>
        </div>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground"><Wifi className="mt-0.5 h-4 w-4 shrink-0" />Remote access must use the school’s approved VPN or secure gateway. Do not port-forward the recorder or expose camera streams publicly.</p>
      </section>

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
