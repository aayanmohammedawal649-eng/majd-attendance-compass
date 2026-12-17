import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { useBranding } from "@/hooks/use-site";
import { BUILTIN_IMAGES, SITE_BUCKET, isBuiltin, prepareImage } from "@/lib/site-images";
import { normalizePhone } from "@/lib/contact";
import { HeroSlideshow } from "@/components/hero-slideshow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/site")({
  head: () => ({ meta: [{ title: "Website & branding — Majd Attendance Compass" }] }),
  component: SitePage,
});

type SlideRow = Tables<"site_slides">;

async function signedUrls(paths: (string | null | undefined)[]) {
  const out: Record<string, string> = {};
  const stored = [...new Set(paths.filter((p): p is string => !!p && !isBuiltin(p)))];
  for (const p of paths) if (p && BUILTIN_IMAGES[p]) out[p] = BUILTIN_IMAGES[p]!;
  if (stored.length) {
    const { data } = await supabase.storage.from(SITE_BUCKET).createSignedUrls(stored, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  }
  return out;
}

async function upload(folder: "slides" | "branding", blob: Blob, ext: "jpg" | "png") {
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(SITE_BUCKET).upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) throw error;
  return path;
}

async function removeFiles(paths: (string | null | undefined)[]) {
  const stored = [...new Set(paths.filter((p): p is string => !!p && !isBuiltin(p)))];
  if (stored.length) await supabase.storage.from(SITE_BUCKET).remove(stored);
}

function SitePage() {
  const { data: me } = useMe();
  if (me && !me.isSuperAdmin) return <p className="text-muted-foreground">Only the super admin can change the website and branding.</p>;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Website & branding</h1>
        <p className="mt-1 text-muted-foreground">Change the school logo, name and the homepage photo slideshow. Changes appear on the homepage straight away once published.</p>
      </div>
      <Tabs defaultValue="slides">
        <TabsList>
          <TabsTrigger value="slides">Homepage slideshow</TabsTrigger>
          <TabsTrigger value="branding">Logo & school details</TabsTrigger>
          <TabsTrigger value="email">Email delivery</TabsTrigger>
          <TabsTrigger value="experience">Experience & security</TabsTrigger>
        </TabsList>
        <TabsContent value="slides"><SlidesEditor /></TabsContent>
        <TabsContent value="branding"><BrandingEditor /></TabsContent>
        <TabsContent value="email"><EmailDeliverySettings /></TabsContent>
        <TabsContent value="experience"><ExperienceSettings /></TabsContent>
      </Tabs>
    </div>
  );
}


function ExperienceSettings() {
  const qc = useQueryClient();
  const { data: settings } = useQuery({
    queryKey: ["school-experience-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("school_settings")
        .select("welcome_tour_enabled,welcome_tour_version,session_idle_minutes")
        .eq("id", true).single();
      if (error) throw error;
      return data;
    },
  });
  const [tourEnabled, setTourEnabled] = useState(true);
  const [idleMinutes, setIdleMinutes] = useState(15);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (settings) {
      setTourEnabled(settings.welcome_tour_enabled);
      setIdleMinutes(settings.session_idle_minutes);
    }
  }, [settings]);

  async function save() {
    setBusy(true);
    const wasEnabled = settings?.welcome_tour_enabled ?? true;
    const nextVersion = (settings?.welcome_tour_version ?? 1) + (!wasEnabled && tourEnabled ? 1 : 0);
    const { error } = await supabase.from("school_settings").update({
      welcome_tour_enabled: tourEnabled,
      welcome_tour_version: nextVersion,
      session_idle_minutes: idleMinutes,
      updated_at: new Date().toISOString(),
    }).eq("id", true);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Experience and security settings saved.");
    await qc.invalidateQueries({ queryKey: ["school-experience-settings"] });
  }

  return (
    <div className="mt-6 max-w-3xl space-y-5">
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-lg font-semibold">Welcome Tour</h2>
        <p className="mt-1 text-sm text-muted-foreground">Choose whether staff see the guided introduction. Turning it back on creates a fresh tour for the next sign-in.</p>
        <label className="mt-5 flex items-center justify-between gap-4">
          <span className="text-sm font-medium">Enable welcome tour</span>
          <input aria-label="Enable welcome tour" type="checkbox" checked={tourEnabled} onChange={(e) => setTourEnabled(e.target.checked)} className="h-5 w-5 accent-primary" />
        </label>
        <Button type="button" variant="outline" className="mt-4" onClick={() => window.dispatchEvent(new Event("majd:show-welcome-tour"))}>Preview tour now</Button>
      </section>
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-lg font-semibold">Automatic session timeout</h2>
        <p className="mt-1 text-sm text-muted-foreground">Staff are warned one minute before an inactive session ends. Choose an idle limit between 5 and 120 minutes.</p>
        <div className="mt-4 flex items-center gap-3">
          <label htmlFor="idle-timeout" className="text-sm font-medium">Idle timeout</label>
          <select id="idle-timeout" value={idleMinutes} onChange={(e) => setIdleMinutes(Number(e.target.value))} className="h-10 rounded-md border bg-background px-3 text-sm">
            {[5,10,15,20,30,45,60,90,120].map((n) => <option key={n} value={n}>{n} minutes</option>)}
          </select>
        </div>
      </section>
      <Button onClick={save} disabled={busy}>{busy ? "Saving…" : "Save settings"}</Button>
    </div>
  );
}

/* ---------------- Email delivery ---------------- */


function EmailDeliverySettings() {
  return (
    <div className="mt-6 max-w-3xl space-y-6">
      <div className="rounded-xl border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">School email sender</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage the address used for account confirmations, password resets and other Supabase Auth emails.
            </p>
          </div>
          <Badge variant="outline">Supabase setup required</Badge>
        </div>
        <div className="mt-5 rounded-lg border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-medium">Why isn't the sender changed here?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Supabase Auth sends account-confirmation emails. Its SMTP sender and credentials are managed in the Supabase project settings, not in the browser app. This page does not collect or store Gmail passwords or App Passwords.
          </p>
        </div>
        <div className="mt-6 space-y-4">
          <h3 className="font-semibold">Change the sender whenever the school needs to</h3>
          <ol className="list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
            <li>Open the Supabase dashboard and select the project used by Majd Teachers Web.</li>
            <li>Go to <span className="font-medium text-foreground">Project Settings → Authentication → SMTP Settings</span> (the menu wording may vary).</li>
            <li>Enable custom SMTP and enter the current school's sender name, Gmail address, SMTP host, port and username.</li>
            <li>Generate a Google App Password for that Gmail account and enter it only in Supabase's secure SMTP password field.</li>
            <li>Save the settings and send a test signup confirmation to verify delivery. When the school changes Gmail accounts, update the SMTP username, sender address and App Password together.</li>
          </ol>
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Open Supabase dashboard
          </a>
        </div>
      </div>
      <div className="rounded-xl border bg-card p-6">
        <h3 className="font-semibold">Security notes</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Only a Super Admin can view this setup guide inside the school app.</li>
          <li>Never put Gmail passwords, Google App Passwords or SMTP credentials in website fields, GitHub, or frontend environment variables.</li>
          <li>Changing the sender in Supabase applies to future Auth emails; it does not change users' login addresses or account roles.</li>
          <li>Use a dedicated school mailbox and enable Google's 2-Step Verification.</li>
        </ul>
      </div>
    </div>
  );
}

/* ---------------- Branding ---------------- */

function BrandingEditor() {
  const qc = useQueryClient();
  const { logoUrl } = useBranding();
  const { data: settings } = useQuery({
    queryKey: ["school-settings"],
    queryFn: async () => (await supabase.from("school_settings").select("*").maybeSingle()).data,
  });
  const [form, setForm] = useState({ school_name: "", tagline: "", contact_phone: "", contact_email: "" });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settings) setForm({
      school_name: settings.school_name, tagline: settings.tagline ?? "",
      contact_phone: settings.contact_phone ?? "", contact_email: settings.contact_email ?? "",
    });
  }, [settings]);

  const refresh = () => { qc.invalidateQueries({ queryKey: ["school-settings"] }); qc.invalidateQueries({ queryKey: ["site"] }); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const phone = normalizePhone(form.contact_phone);
    if (phone === undefined) { toast.error("Enter a valid phone number, e.g. 0241234567 or +233241234567."); return; }
    const email = form.contact_email.trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error("Enter a valid email address."); return; }
    if (!form.school_name.trim()) { toast.error("School name is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("school_settings").update({
      school_name: form.school_name.trim(), tagline: form.tagline.trim() || null,
      contact_phone: phone, contact_email: email || null, updated_at: new Date().toISOString(), updated_by: me()?.id ?? null,
    }).eq("id", true);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("School details saved");
    refresh();
  }

  async function changeLogo(file: File) {
    setBusy(true);
    try {
      const blob = await prepareImage(file, { maxWidth: 800, type: "image/png" });
      const path = await upload("branding", blob, "png");
      const { error } = await supabase.from("school_settings").update({ logo_path: path, updated_at: new Date().toISOString() }).eq("id", true);
      if (error) { await removeFiles([path]); throw error; }
      await removeFiles([settings?.logo_path]);
      toast.success("Logo updated");
      refresh();
    } catch (err) { toast.error((err as Error).message); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function resetLogo() {
    const { error } = await supabase.from("school_settings").update({ logo_path: null }).eq("id", true);
    if (error) { toast.error(error.message); return; }
    await removeFiles([settings?.logo_path]);
    toast.success("Original logo restored");
    refresh();
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="rounded-xl border bg-card p-6">
        <h2 className="font-semibold">School logo</h2>
        <div className="mt-4 grid h-36 place-items-center rounded-xl border bg-background p-4">
          <img src={logoUrl} alt="Current logo" className="max-h-full max-w-full object-contain" />
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Upload logo"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) changeLogo(f); }} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => fileRef.current?.click()} disabled={busy}>Upload new logo</Button>
          {settings?.logo_path && <Button variant="ghost" onClick={resetLogo} disabled={busy}>Use original</Button>}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">PNG with a transparent background works best. Shown in the menu, sign-in page and homepage.</p>
      </div>

      <form onSubmit={save} className="space-y-4 rounded-xl border bg-card p-6">
        <h2 className="font-semibold">School details</h2>
        <div className="space-y-1.5">
          <Label htmlFor="school_name">School name</Label>
          <Input id="school_name" value={form.school_name} maxLength={120} onChange={(e) => setForm({ ...form, school_name: e.target.value })} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tagline">Homepage headline</Label>
          <Input id="tagline" value={form.tagline} maxLength={200} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="Every student, every day, accounted for." />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="contact_phone">School phone</Label>
            <Input id="contact_phone" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} placeholder="0241234567" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact_email">School email</Label>
            <Input id="contact_email" type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} placeholder="info@majdschool.net" />
          </div>
        </div>
        <Button type="submit" disabled={busy}>Save details</Button>
      </form>
    </div>
  );
}

let cachedUserId: string | null = null;
supabase.auth.getUser().then(({ data }) => { cachedUserId = data.user?.id ?? null; });
const me = () => (cachedUserId ? { id: cachedUserId } : null);

/* ---------------- Slides ---------------- */

function useAdminSlides() {
  return useQuery({
    queryKey: ["admin-slides"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_slides").select("*").order("position");
      if (error) throw error;
      const rows = data ?? [];
      const urls = await signedUrls(rows.flatMap((r) => [r.image_path, r.draft_image_path]));
      return { rows, urls };
    },
  });
}

function SlidesEditor() {
  const qc = useQueryClient();
  const { data, isLoading } = useAdminSlides();
  const rows = data?.rows ?? [];
  const urls = data?.urls ?? {};
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-slides"] }); qc.invalidateQueries({ queryKey: ["site"] }); };

  const live = rows.filter((r) => r.is_published && r.image_path).map((r) => ({ id: r.id, title: r.title, description: r.description, imageUrl: urls[r.image_path!] ?? null }));
  const preview = rows.filter((r) => r.draft_image_path).map((r) => ({ id: r.id, title: r.draft_title, description: r.draft_description, imageUrl: urls[r.draft_image_path!] ?? null }));

  async function move(row: SlideRow, dir: -1 | 1) {
    const idx = rows.findIndex((r) => r.id === row.id);
    const other = rows[idx + dir];
    if (!other) return;
    const a = row.position === other.position ? idx + 1 : row.position;
    const b = row.position === other.position ? idx + 1 + dir : other.position;
    const [r1, r2] = await Promise.all([
      supabase.from("site_slides").update({ position: b }).eq("id", row.id),
      supabase.from("site_slides").update({ position: a }).eq("id", other.id),
    ]);
    if (r1.error || r2.error) toast.error((r1.error ?? r2.error)!.message);
    refresh();
  }

  return (
    <div className="mt-6 space-y-8">
      <div className="rounded-xl border bg-card p-4">
        <Tabs defaultValue="live">
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3">
            <h2 className="font-semibold">Preview</h2>
            <TabsList>
              <TabsTrigger value="live">Live homepage</TabsTrigger>
              <TabsTrigger value="draft">With unpublished changes</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="live">
            {live.length ? <HeroSlideshow slides={live} className="h-80 rounded-xl" /> : <Empty text="No slides are published. The homepage shows a plain banner." />}
          </TabsContent>
          <TabsContent value="draft">
            {preview.length ? <HeroSlideshow slides={preview} className="h-80 rounded-xl" /> : <Empty text="No slides yet." />}
            <p className="mt-2 px-2 text-xs text-muted-foreground">How the homepage would look if every slide below were published with its latest edits.</p>
          </TabsContent>
        </Tabs>
      </div>

      <NewSlide nextPosition={(rows.at(-1)?.position ?? 0) + 1} onAdded={refresh} />

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Slides ({rows.length})</h2>
        {isLoading && <p className="text-sm text-muted-foreground">Loading slides…</p>}
        {!isLoading && rows.length === 0 && <Empty text="No slides yet — add your first photo above." />}
        {rows.map((r, i) => (
          <SlideCard key={r.id} row={r} urls={urls} first={i === 0} last={i === rows.length - 1} onMove={(d) => move(r, d)} onChanged={refresh} />
        ))}
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="grid h-40 place-items-center rounded-xl border border-dashed text-sm text-muted-foreground">{text}</div>;
}

function NewSlide({ nextPosition, onAdded }: { nextPosition: number; onAdded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewUrl = file ? URL.createObjectURL(file) : null;
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { toast.error("Choose a photo for the slide."); return; }
    if (!title.trim()) { toast.error("Give the slide a title."); return; }
    setBusy(true);
    try {
      const blob = await prepareImage(file, { maxWidth: 1920, type: "image/jpeg" });
      const path = await upload("slides", blob, "jpg");
      const { error } = await supabase.from("site_slides").insert({
        draft_title: title.trim(), draft_description: description.trim(), draft_image_path: path, position: nextPosition, has_changes: true,
      });
      if (error) { await removeFiles([path]); throw error; }
      toast.success("Slide saved as a draft. Publish it to show it on the homepage.");
      setFile(null); setTitle(""); setDescription("");
      if (fileRef.current) fileRef.current.value = "";
      onAdded();
    } catch (err) { toast.error((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={add} className="grid gap-5 rounded-xl border bg-card p-5 md:grid-cols-[240px_1fr]">
      <button type="button" onClick={() => fileRef.current?.click()} className="grid aspect-video place-items-center overflow-hidden rounded-xl border border-dashed bg-background text-sm text-muted-foreground transition hover:border-primary">
        {previewUrl ? <img src={previewUrl} alt="New slide preview" className="h-full w-full object-cover" /> : <span>Choose photo</span>}
      </button>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="New slide photo" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <div className="space-y-3">
        <h2 className="font-semibold">Add a slide</h2>
        <Input placeholder="Slide title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label="Slide title" />
        <Textarea placeholder="Short description (optional)" value={description} maxLength={400} rows={2} onChange={(e) => setDescription(e.target.value)} aria-label="Slide description" />
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save as draft"}</Button>
      </div>
    </form>
  );
}

function SlideCard({ row, urls, first, last, onMove, onChanged }: { row: SlideRow; urls: Record<string, string>; first: boolean; last: boolean; onMove: (d: -1 | 1) => void; onChanged: () => void }) {
  const [title, setTitle] = useState(row.draft_title);
  const [description, setDescription] = useState(row.draft_description);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setTitle(row.draft_title); setDescription(row.draft_description); }, [row.draft_title, row.draft_description]);

  const dirty = title.trim() !== row.draft_title || description.trim() !== row.draft_description;
  const pending = row.has_changes || dirty;
  const status = !row.is_published
    ? (row.image_path ? { label: "Hidden", cls: "bg-muted text-muted-foreground" } : { label: "Draft", cls: "bg-warning text-warning-foreground" })
    : pending ? { label: "Live · has unpublished edits", cls: "bg-secondary text-secondary-foreground" } : { label: "Live", cls: "bg-success text-success-foreground" };

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); onChanged(); } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
  }

  const saveDraft = () => run(async () => {
    if (!title.trim()) throw new Error("Title can't be empty.");
    const { error } = await supabase.from("site_slides").update({ draft_title: title.trim(), draft_description: description.trim(), has_changes: true, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (error) throw error;
    toast.success("Draft saved");
  });

  const publish = () => run(async () => {
    if (!title.trim()) throw new Error("Title can't be empty.");
    if (!row.draft_image_path) throw new Error("Add a photo first.");
    const old = row.image_path;
    const { error } = await supabase.from("site_slides").update({
      draft_title: title.trim(), draft_description: description.trim(),
      title: title.trim(), description: description.trim(), image_path: row.draft_image_path,
      is_published: true, has_changes: false, published_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    }).eq("id", row.id);
    if (error) throw error;
    if (old && old !== row.draft_image_path) await removeFiles([old]);
    toast.success("Published — the homepage now shows this slide");
  });

  const unpublish = () => run(async () => {
    const { error } = await supabase.from("site_slides").update({ is_published: false, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (error) throw error;
    toast.success("Slide hidden from the homepage");
  });

  const replace = (file: File) => run(async () => {
    const blob = await prepareImage(file, { maxWidth: 1920, type: "image/jpeg" });
    const path = await upload("slides", blob, "jpg");
    const prev = row.draft_image_path;
    const { error } = await supabase.from("site_slides").update({ draft_image_path: path, has_changes: true, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (error) { await removeFiles([path]); throw error; }
    if (prev && prev !== row.image_path) await removeFiles([prev]);
    if (fileRef.current) fileRef.current.value = "";
    toast.success("New photo saved as a draft. Publish to show it on the homepage.");
  });

  const remove = () => {
    if (!confirm(`Delete the slide “${row.draft_title}”? This can't be undone.`)) return;
    run(async () => {
      const { error } = await supabase.from("site_slides").delete().eq("id", row.id);
      if (error) throw error;
      await removeFiles([row.image_path, row.draft_image_path]);
      toast.success("Slide deleted");
    });
  };

  const img = row.draft_image_path ? urls[row.draft_image_path] : null;
  const liveImg = row.image_path && row.image_path !== row.draft_image_path ? urls[row.image_path] : null;

  return (
    <div className="grid gap-5 rounded-xl border bg-card p-5 md:grid-cols-[240px_1fr]">
      <div className="space-y-2">
        <div className="aspect-video overflow-hidden rounded-xl bg-muted">
          {img ? <img src={img} alt={row.draft_title} className="h-full w-full object-cover" loading="lazy" /> : <div className="grid h-full place-items-center text-xs text-muted-foreground">No photo</div>}
        </div>
        {liveImg && <p className="flex items-center gap-2 text-xs text-muted-foreground"><img src={liveImg} alt="" className="h-6 w-10 rounded object-cover" /> Homepage still shows the old photo</p>}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label={`Replace photo for ${row.draft_title}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) replace(f); }} />
        <Button type="button" variant="outline" size="sm" className="w-full" disabled={busy} onClick={() => fileRef.current?.click()}>Replace photo</Button>
      </div>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge className={status.cls}>{status.label}</Badge>
          <div className="flex gap-1">
            <Button type="button" variant="ghost" size="sm" disabled={first || busy} onClick={() => onMove(-1)}>Up</Button>
            <Button type="button" variant="ghost" size="sm" disabled={last || busy} onClick={() => onMove(1)}>Down</Button>
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={remove}>Delete</Button>
          </div>
        </div>
        <Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label="Slide title" />
        <Textarea value={description} maxLength={400} rows={2} onChange={(e) => setDescription(e.target.value)} aria-label="Slide description" />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={busy || !dirty} onClick={saveDraft}>Save draft</Button>
          <Button type="button" disabled={busy || (row.is_published && !pending)} onClick={publish}>{row.is_published ? "Publish changes" : "Publish"}</Button>
          {row.is_published && <Button type="button" variant="ghost" disabled={busy} onClick={unpublish}>Unpublish</Button>}
        </div>
      </div>
    </div>
  );
}
