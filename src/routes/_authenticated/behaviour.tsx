import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { todayISO } from "@/lib/attendance";
import { MAX_POINTS, SESSIONS_PER_DAY, parsePoints } from "@/lib/behaviour";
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

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: async () => (await supabase.from("classes").select("id,name").order("name")).data ?? [],
  });
  const selected = classId ?? classes[0]?.id;

  const { data } = useQuery({
    queryKey: ["behaviour-day", selected, date],
    enabled: !!selected,
    queryFn: async () => {
      const { data: students } = await supabase.from("students").select("id,full_name").eq("class_id", selected!).order("full_name");
      const ids = (students ?? []).map((s) => s.id);
      const { data: rows } = ids.length
        ? await supabase.from("behaviour_marks").select("student_id,session,points").eq("date", date).in("student_id", ids)
        : { data: [] };
      return { students: students ?? [], rows: rows ?? [] };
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

  const dayTotal = (id: string) => SESSIONS.reduce((t, s) => t + (parsePoints(marks[key(id, s)] ?? "") ?? 0), 0);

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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save marks"}</Button>
          </div>
        </>
      )}
    </div>
  );
}
