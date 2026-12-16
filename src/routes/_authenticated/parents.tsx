import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { formatDate, normalizePhone, SCHOOL_NAME } from "@/lib/contact";
import { deleteHistoryMessage } from "@/lib/notification-history";
import { MessageParentDialog, type MessageRequest } from "@/components/message-parent-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/parents")({
  head: () => ({ meta: [
    { title: "Parents — Majd Attendance Compass" },
    { name: "description", content: "Manage parent contacts and review school message history." },
    { property: "og:title", content: "Parents — Majd Attendance Compass" },
    { property: "og:description", content: "Manage parent contacts and review school message history." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ParentsPage,
});

type Method = "whatsapp" | "email" | "both";
const RELATIONSHIPS = ["Mother", "Father", "Guardian", "Grandparent", "Other"];
const statusLabel: Record<string, string> = {
  opened: "Opened in WhatsApp/email", pending: "Waiting", accepted: "Accepted", sent: "Sent", delivered: "Delivered", read: "Read", failed: "Failed",
};
const kindLabel: Record<string, string> = { behaviour: "Behaviour", absence: "Absence", message: "Message" };

function useParents() {
  return useQuery({
    queryKey: ["parents"],
    queryFn: async () => {
      const [g, s, c] = await Promise.all([
        supabase.from("guardians").select("*, guardian_students(student_id, relationship)").order("full_name"),
        supabase.from("students").select("id,full_name,class_id").order("full_name"),
        supabase.from("classes").select("id,name").order("name"),
      ]);
      if (g.error) throw g.error;
      return { guardians: g.data ?? [], students: s.data ?? [], classes: c.data ?? [] };
    },
  });
}
type Guardian = NonNullable<ReturnType<typeof useParents>["data"]>["guardians"][number];

function ParentsPage() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const isSuperAdmin = me?.isSuperAdmin === true;
  const { data } = useParents();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Guardian | "new" | null>(null);
  const [msg, setMsg] = useState<MessageRequest | null>(null);

  const studentName = (id: string) => data?.students.find((s) => s.id === id)?.full_name ?? "Student";
  const q = search.trim().toLowerCase();
  const list = (data?.guardians ?? []).filter((g) =>
    !q || g.full_name.toLowerCase().includes(q) || g.guardian_students.some((l) => studentName(l.student_id).toLowerCase().includes(q)),
  );

  async function attach(g: Guardian, studentId: string, relationship: string) {
    const { error } = await supabase.from("guardian_students").insert({ guardian_id: g.id, student_id: studentId, relationship });
    if (error) { toast.error(error.code === "23505" ? "Already attached." : error.message); return; }
    toast.success(`${studentName(studentId)} attached to ${g.full_name}`);
    qc.invalidateQueries();
  }
  async function detach(g: Guardian, studentId: string) {
    if (!confirm(`Remove ${studentName(studentId)} from ${g.full_name}?`)) return;
    const { error } = await supabase.from("guardian_students").delete().eq("guardian_id", g.id).eq("student_id", studentId);
    if (error) toast.error(error.message); else qc.invalidateQueries();
  }
  async function remove(g: Guardian) {
    if (!confirm(`Delete ${g.full_name}? Their children stay in the school.`)) return;
    const { error } = await supabase.from("guardians").delete().eq("id", g.id);
    if (error) toast.error(error.message); else { toast.success("Parent deleted"); qc.invalidateQueries(); }
  }

  function message(g: Guardian, studentId: string) {
    const name = studentName(studentId);
    setMsg({
      studentId, studentName: name, kind: "message", guardianId: g.id, subject: `About ${name}`,
      body: (parent) => `Dear ${parent},\n\n\n\nKind regards,\n${SCHOOL_NAME}`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Parents</h1>
          <p className="text-muted-foreground">Attach parents to their children and message them on WhatsApp or email.</p>
        </div>
        {isAdmin && <Button onClick={() => setEditing("new")}>Add parent</Button>}
      </div>

      <div className="rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
        <p className="font-semibold">WhatsApp</p>
        <p className="mt-1 text-muted-foreground">
          “Open WhatsApp” opens WhatsApp on this phone or computer with the message ready. Check it, then press send in WhatsApp.
          Make sure you are signed in to the school's WhatsApp there.
        </p>
      </div>

      <Input placeholder="Search parent or student…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm bg-card" />

      <div className="grid gap-4 lg:grid-cols-2">
        {list.length === 0 && (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground lg:col-span-2">
            {data?.guardians.length ? "No parents match your search." : isAdmin ? "No parents yet. Click “Add parent” to start." : "No parents are attached to your students yet."}
          </p>
        )}
        {list.map((g) => (
          <div key={g.id} className="space-y-3 rounded-xl border bg-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg font-semibold">{g.full_name}</p>
                <p className="text-sm text-muted-foreground">
                  {[g.whatsapp && `WhatsApp ${g.whatsapp}`, g.email, g.alt_phone && `Other ${g.alt_phone}`].filter(Boolean).join(" · ") || "No contact details"}
                </p>
                <p className="mt-1 text-xs">
                  <span className="capitalize">Prefers {g.preferred_method === "both" ? "WhatsApp and email" : g.preferred_method}</span>
                  {" · "}
                  <span className={g.consent ? "text-success" : "font-semibold text-destructive"}>{g.consent ? "Agreed to messages" : "No consent yet"}</span>
                </p>
              </div>
              {isAdmin && (
                <div className="flex shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(g)}>Edit</Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(g)}>Delete</Button>
                </div>
              )}
            </div>
            <div className="space-y-2">
              {g.guardian_students.length === 0 && <p className="text-sm text-muted-foreground">No children attached.</p>}
              {g.guardian_students.map((l) => (
                <div key={l.student_id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2">
                  <p className="text-sm"><span className="font-medium">{studentName(l.student_id)}</span> <span className="text-muted-foreground">· {l.relationship}</span></p>
                  <div className="flex items-center">
                    <Button size="sm" variant="ghost" className="text-success hover:text-success" onClick={() => message(g, l.student_id)}>
                      Message
                    </Button>
                    {isAdmin && (
                      <Button size="sm" variant="ghost" onClick={() => detach(g, l.student_id)}>Remove</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {isAdmin && <AttachStudent guardian={g} students={data?.students ?? []} classes={data?.classes ?? []} onAttach={attach} />}
          </div>
        ))}
      </div>

      <History studentName={studentName} guardianName={(id) => data?.guardians.find((g) => g.id === id)?.full_name ?? "Parent"} isSuperAdmin={isSuperAdmin} />
      <GuardianDialog editing={editing} students={data?.students ?? []} onClose={() => setEditing(null)} />
      <MessageParentDialog request={msg} onClose={() => setMsg(null)} />
    </div>
  );
}

function AttachStudent({ guardian, students, classes, onAttach }: {
  guardian: Guardian;
  students: { id: string; full_name: string; class_id: string }[];
  classes: { id: string; name: string }[];
  onAttach: (g: Guardian, studentId: string, relationship: string) => void;
}) {
  const [studentId, setStudentId] = useState("");
  const [rel, setRel] = useState("Mother");
  const taken = new Set(guardian.guardian_students.map((l) => l.student_id));
  const options = students.filter((s) => !taken.has(s.id));
  if (!options.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 border-t pt-3">
      <Select value={studentId} onValueChange={setStudentId}>
        <SelectTrigger className="h-9 w-52" aria-label="Student to attach"><SelectValue placeholder="Attach a student…" /></SelectTrigger>
        <SelectContent>
          {options.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name} — {classes.find((c) => c.id === s.class_id)?.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={rel} onValueChange={setRel}>
        <SelectTrigger className="h-9 w-36" aria-label="Relationship"><SelectValue /></SelectTrigger>
        <SelectContent>{RELATIONSHIPS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
      </Select>
      <Button size="sm" variant="outline" disabled={!studentId} onClick={() => { onAttach(guardian, studentId, rel); setStudentId(""); }}>Attach</Button>
    </div>
  );
}

function GuardianDialog({ editing, students, onClose }: { editing: Guardian | "new" | null; students: { id: string; full_name: string }[]; onClose: () => void }) {
  const qc = useQueryClient();
  const isNew = editing === "new";
  const [f, setF] = useState({ full_name: "", whatsapp: "", email: "", alt_phone: "", preferred_method: "whatsapp" as Method, consent: false, student: "", relationship: "Mother" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    if (editing === "new") setF({ full_name: "", whatsapp: "", email: "", alt_phone: "", preferred_method: "whatsapp", consent: false, student: "", relationship: "Mother" });
    else setF({ full_name: editing.full_name, whatsapp: editing.whatsapp ?? "", email: editing.email ?? "", alt_phone: editing.alt_phone ?? "", preferred_method: editing.preferred_method, consent: editing.consent, student: "", relationship: "Mother" });
  }, [editing]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const whatsapp = normalizePhone(f.whatsapp);
    const alt = normalizePhone(f.alt_phone);
    const email = f.email.trim().toLowerCase();
    if (!f.full_name.trim()) { toast.error("Enter the parent's name."); return; }
    if (whatsapp === undefined) { toast.error("WhatsApp number is not valid. Use e.g. 0241234567 or +233241234567."); return; }
    if (alt === undefined) { toast.error("Other phone number is not valid."); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error("Enter a valid email address."); return; }
    if (!whatsapp && !email) { toast.error("Add a WhatsApp number or an email so the school can reach this parent."); return; }
    const row = { full_name: f.full_name.trim(), whatsapp, email: email || null, alt_phone: alt, preferred_method: f.preferred_method, consent: f.consent, updated_at: new Date().toISOString() };
    setBusy(true);
    const res = isNew
      ? await supabase.from("guardians").insert(row).select("id").single()
      : await supabase.from("guardians").update(row).eq("id", (editing as Guardian).id).select("id").single();
    if (!res.error && isNew && f.student) {
      const link = await supabase.from("guardian_students").insert({ guardian_id: res.data.id, student_id: f.student, relationship: f.relationship });
      if (link.error) toast.error(link.error.message);
    }
    setBusy(false);
    if (res.error) { toast.error(res.error.message); return; }
    toast.success(isNew ? `${row.full_name} added` : "Parent updated");
    qc.invalidateQueries();
    onClose();
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{isNew ? "Add parent" : "Edit parent"}</DialogTitle>
            <DialogDescription>Ghana numbers like 0241234567 are saved as +233241234567. Numbers from abroad: start with +.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="g-name">Full name</Label><Input id="g-name" value={f.full_name} onChange={set("full_name")} maxLength={120} placeholder="e.g. Mrs Abena Mensah" /></div>
            <div className="space-y-1.5"><Label htmlFor="g-wa">WhatsApp number</Label><Input id="g-wa" inputMode="tel" value={f.whatsapp} onChange={set("whatsapp")} placeholder="0241234567" /></div>
            <div className="space-y-1.5"><Label htmlFor="g-email">Email</Label><Input id="g-email" type="email" value={f.email} onChange={set("email")} placeholder="parent@email.com" /></div>
            <div className="space-y-1.5"><Label htmlFor="g-alt">Other phone (optional)</Label><Input id="g-alt" inputMode="tel" value={f.alt_phone} onChange={set("alt_phone")} /></div>
            <div className="space-y-1.5">
              <Label>Prefers</Label>
              <Select value={f.preferred_method} onValueChange={(v) => setF((x) => ({ ...x, preferred_method: v as Method }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="whatsapp">WhatsApp</SelectItem><SelectItem value="email">Email</SelectItem><SelectItem value="both">Both</SelectItem></SelectContent>
              </Select>
            </div>
            {isNew && (
              <>
                <div className="space-y-1.5">
                  <Label>Child (optional)</Label>
                  <Select value={f.student} onValueChange={(v) => setF((x) => ({ ...x, student: v }))}>
                    <SelectTrigger aria-label="Child"><SelectValue placeholder="Choose student" /></SelectTrigger>
                    <SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Relationship</Label>
                  <Select value={f.relationship} onValueChange={(v) => setF((x) => ({ ...x, relationship: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{RELATIONSHIPS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={f.consent} onCheckedChange={(c) => setF((x) => ({ ...x, consent: c === true }))} className="mt-0.5" />
            This parent agreed to receive messages from the school about their child.
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save parent"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function History({ studentName, guardianName, isSuperAdmin }: { studentName: (id: string) => string; guardianName: (id: string) => string; isSuperAdmin: boolean }) {
  const qc = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  async function deleteMessage() {
    if (!isSuperAdmin || !deleteId || deleting) return;
    setDeleting(true);
    try {
      await deleteHistoryMessage(deleteId);
      setDeleteId(null);
      await qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Message deleted from history.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The message could not be deleted. Please try again.");
    } finally {
      setDeleting(false);
    }
  }
  const { data: rows = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Message history</h2>
      <div className="rounded-xl border bg-card">
        {rows.length === 0 && <p className="p-5 text-sm text-muted-foreground">No messages yet.</p>}
        {rows.map((r) => (
          <details key={r.id} className="border-b px-5 py-3 last:border-b-0">
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                <span className="font-medium">{r.guardian_id ? guardianName(r.guardian_id) : r.recipient}</span>
                <span className="text-muted-foreground"> · about {studentName(r.student_id)} · {kindLabel[r.kind]} · {r.channel === "whatsapp" ? "WhatsApp" : "Email"}</span>
              </span>
              <span className="text-xs text-muted-foreground">{formatDate(r.created_at)} · {statusLabel[r.status] ?? r.status}</span>
            </summary>
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{r.body}</p>
            {isSuperAdmin && <div className="mt-2 flex justify-end"><Button size="sm" variant="destructive" onClick={() => setDeleteId(r.id)}>Delete message</Button></div>}
          </details>
        ))}
      </div>
      <Dialog open={deleteId !== null} onOpenChange={(open) => { if (!open && !deleting) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete parent message?</DialogTitle>
            <DialogDescription>This permanently removes this message from the school's history. It does not unsend a WhatsApp message or email already received by the parent.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={deleting} onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" disabled={deleting} onClick={deleteMessage}>{deleting ? "Deleting…" : "Confirm delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
