import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { todayISO } from "@/lib/attendance";
import { MAX_DEDUCTION, MAX_POINTS, SESSIONS_PER_DAY, netTotal, parseDeduction, parsePoints } from "@/lib/behaviour";
import { MinusCircle, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/behaviour")({
  validateSearch: (s: Record<string, unknown>) => ({ classId: typeof s["classId"] === "string" ? s["classId"] : undefined }),
  head: () => ({ meta: [{ title: "Behaviour marks — Majd Attendance" }] }),
  component: BehaviourPage,
});

const SESSIONS = Array.from({ length: SESSIONS_PER_DAY }, (_, i) => i + 1);
const key = (studentId: string, session: number) => `${studentId}:${session}`;

function BehaviourPage() {
  const { classId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const [date, setDate] = useState(todayISO());
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deductFor, setDeductFor] = useState<{ id: string; full_name: string; parent_email: string | null } | null>(null);

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: async () => (await supabase.from("classes").select("id,name").order("name")).data ?? [],
  });
  const selected = classId ?? classes[0]?.id;

  const { data } = useQuery({
    queryKey: ["behaviour-day", selected, date],
    enabled: !!selected,
    queryFn: async () => {
      const { data: students } = await supabase.from("students").select("id,full_name,parent_email").eq("class_id", selected!).order("full_name");
      const ids = (students ?? []).map((s) => s.id);
      const { data: rows } = ids.length
        ? await supabase.from("behaviour_marks").select("student_id,session,points").eq("date", date).in("student_id", ids)
        : { data: [] };
      const { data: deductions } = ids.length
        ? await supabase.from("behaviour_deductions").select("id,student_id,session,points,reason,parent_notified_at").eq("date", date).in("student_id", ids).order("created_at")
        : { data: [] };
      return { students: students ?? [], rows: rows ?? [], deductions: deductions ?? [] };
    },
  });

  useEffect(() => {
    if (!data) return;
    setMarks(Object.fromEntries(data.rows.map((r) => [key(r.student_id, r.session), String(r.points)])));
  }, [data]);

  const students = data?.students ?? [];

  async function save() {
    const upserts: { student_id: string; date: string; session: number; points: number; marked_by: string | null; updated_at: string }[] = [];
    const { data: u } = await supabase.auth.getUser();
    for (const st of students) {
      for (const s of SESSIONS) {
        const p = parsePoints(marks[key(st.id, s)] ?? "");
        if (p === undefined) {
          toast.error(`${st.full_name}, session ${s}: enter a whole number from 0 to ${MAX_POINTS}.`);
          return;
        }
        if (p !== null) upserts.push({ student_id: st.id, date, session: s, points: p, marked_by: u.user?.id ?? null, updated_at: new Date().toISOString() });
      }
    }
    const cleared = (data?.rows ?? []).filter((r) => parsePoints(marks[key(r.student_id, r.session)] ?? "") === null);
    if (!upserts.length && !cleared.length) { toast.error("Enter at least one mark."); return; }
    setSaving(true);
    const results = await Promise.all([
      upserts.length ? supabase.from("behaviour_marks").upsert(upserts, { onConflict: "student_id,date,session" }) : Promise.resolve({ error: null }),
      ...cleared.map((r) => supabase.from("behaviour_marks").delete().eq("student_id", r.student_id).eq("date", date).eq("session", r.session)),
    ]);
    setSaving(false);
    const err = results.find((r) => r.error)?.error;
    if (err) { toast.error(err.message); return; }
    toast.success("Behaviour marks saved");
    qc.invalidateQueries();
  }

  function fillSession(s: number) {
    setMarks((m) => ({ ...m, ...Object.fromEntries(students.map((st) => [key(st.id, s), String(MAX_POINTS)])) }));
  }

  const deductions = data?.deductions ?? [];
  const deductedFor = (id: string) => deductions.filter((d) => d.student_id === id).reduce((t, d) => t + d.points, 0);
  const dayTotal = (id: string) => netTotal(SESSIONS.reduce((t, s) => t + (parsePoints(marks[key(id, s)] ?? "") ?? 0), 0), deductedFor(id));
  const nameOf = (id: string) => students.find((s) => s.id === id)?.full_name ?? "";

  async function removeDeduction(id: string) {
    if (!confirm("Remove this deduction? The points will be given back.")) return;
    const { error } = await supabase.from("behaviour_deductions").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deduction removed"); qc.invalidateQueries(); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Behaviour marks</h1>
        <p className="text-muted-foreground">Give each student up to {MAX_POINTS} points after every class session.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Select value={selected ?? ""} onValueChange={(v) => navigate({ search: { classId: v } })}>
          <SelectTrigger className="w-56 bg-card"><SelectValue placeholder="Choose class" /></SelectTrigger>
          <SelectContent>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="w-44 bg-card" />
      </div>

      {classes.length === 0 ? (
        <p className="text-muted-foreground">No classes available to you yet.</p>
      ) : students.length === 0 ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">This class has no students yet.</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="px-4 py-3 font-semibold">Student</th>
                  {SESSIONS.map((s) => (
                    <th key={s} className="px-1 py-2 text-center font-semibold">
                      <div>Session {s}</div>
                      <button onClick={() => fillSession(s)} className="text-xs font-normal text-primary hover:underline">
                        all {MAX_POINTS}
                      </button>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-semibold">Day total</th>
                  <th className="px-2 py-3"><span className="sr-only">Deduct</span></th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => (
                  <tr key={st.id} className="border-b last:border-b-0">
                    <td className="px-4 py-2 font-medium">{st.full_name}</td>
                    {SESSIONS.map((s) => {
                      const v = marks[key(st.id, s)] ?? "";
                      const bad = parsePoints(v) === undefined;
                      return (
                        <td key={s} className="px-1 py-2 text-center">
                          <Input
                            inputMode="numeric"
                            aria-label={`${st.full_name} session ${s}`}
                            value={v}
                            placeholder="–"
                            onChange={(e) => setMarks((m) => ({ ...m, [key(st.id, s)]: e.target.value }))}
                            className={`mx-auto h-9 w-14 text-center ${bad ? "border-destructive ring-1 ring-destructive" : ""}`}
                          />
                        </td>
                      );
                    })}
                    <td className="px-4 py-2 text-right font-bold text-primary">
                      {dayTotal(st.id)}<span className="text-xs font-normal text-muted-foreground">/{MAX_POINTS * SESSIONS_PER_DAY}</span>
                      {deductedFor(st.id) > 0 && <div className="text-xs font-semibold text-destructive">−{deductedFor(st.id)} deducted</div>}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeductFor(st)}>
                        <MinusCircle className="h-4 w-4" /> Deduct
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save marks"}</Button>
          </div>

          <div className="space-y-3">
            <h2 className="text-xl font-semibold">Deductions for misbehaviour</h2>
            {deductions.length === 0 ? (
              <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">No deductions on this day. Use “Deduct” next to a student when they misbehave.</p>
            ) : (
              <div className="rounded-2xl border bg-card">
                {deductions.map((d) => (
                  <div key={d.id} className="flex items-start justify-between gap-3 border-b px-5 py-3 last:border-b-0">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {nameOf(d.student_id)} <span className="font-bold text-destructive">−{d.points}</span>
                        {d.session && <span className="ml-2 text-xs text-muted-foreground">Session {d.session}</span>}
                      </p>
                      <p className="text-sm text-muted-foreground">{d.reason}</p>
                      <p className="text-xs text-muted-foreground">{d.parent_notified_at ? "Parent emailed" : "Parent not emailed yet"}</p>
                    </div>
                    <Button variant="ghost" size="icon" aria-label="Remove deduction" onClick={() => removeDeduction(d.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DeductDialog student={deductFor} date={date} onClose={() => setDeductFor(null)} onSaved={() => qc.invalidateQueries()} />
        </>
      )}
    </div>
  );
}

function DeductDialog({ student, date, onClose, onSaved }: {
  student: { id: string; full_name: string; parent_email: string | null } | null;
  date: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [points, setPoints] = useState("5");
  const [session, setSession] = useState("none");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (student) { setPoints("5"); setSession("none"); setReason(""); }
  }, [student]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!student) return;
    const p = parseDeduction(points);
    if (p === undefined) { toast.error(`Deduct a whole number from 1 to ${MAX_DEDUCTION}.`); return; }
    if (!reason.trim()) { toast.error("Write what happened so the parent knows why."); return; }
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("behaviour_deductions").insert({
      student_id: student.id,
      date,
      session: session === "none" ? null : Number(session),
      points: p,
      reason: reason.trim().slice(0, 500),
      created_by: u.user?.id ?? null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`${p} points deducted from ${student.full_name}`);
    onSaved();
    onClose();
  }

  return (
    <Dialog open={!!student} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Deduct marks — {student?.full_name}</DialogTitle>
            <DialogDescription>
              {student?.parent_email
                ? `Their parent (${student.parent_email}) will be told about this.`
                : "No parent email saved for this student. An admin can add one under Manage school → Students."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="deduct-points">Points to deduct (1–{MAX_DEDUCTION})</Label>
              <Input id="deduct-points" inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Session</Label>
              <Select value={session} onValueChange={setSession}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not session-specific</SelectItem>
                  {SESSIONS.map((s) => <SelectItem key={s} value={String(s)}>Session {s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deduct-reason">What happened?</Label>
            <Textarea id="deduct-reason" value={reason} maxLength={500} rows={3} placeholder="e.g. Disrupted the lesson and ignored warnings" onChange={(e) => setReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Saving…" : "Deduct marks"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
