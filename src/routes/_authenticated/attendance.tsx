import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { todayISO, type Status } from "@/lib/attendance";
import { absenceMessage } from "@/lib/contact";
import { accraNow, currentSession, lessonName, lessonTime, SESSIONS, type Lesson } from "@/lib/lessons";
import { MessageParentDialog, type MessageRequest } from "@/components/message-parent-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/attendance")({
  validateSearch: (s: Record<string, unknown>) => ({ classId: typeof s["classId"] === "string" ? s["classId"] : undefined }),
  head: () => ({ meta: [{ title: "Take attendance — Majd Attendance Compass" }] }),
  component: AttendancePage,
});

const options: { value: Status; label: string; on: string }[] = [
  { value: "present", label: "Present", on: "bg-success text-success-foreground border-success" },
  { value: "late", label: "Late", on: "bg-warning text-warning-foreground border-warning" },
  { value: "absent", label: "Absent", on: "bg-destructive text-destructive-foreground border-destructive" },
];

export function useLessons(classId: string | undefined) {
  return useQuery({
    queryKey: ["lessons", classId],
    enabled: !!classId,
    queryFn: async () => ((await supabase.from("lessons").select("session,name,start_time,end_time").eq("class_id", classId!)).data ?? []) as Lesson[],
  });
}

function AttendancePage() {
  const { classId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const [date, setDate] = useState(todayISO());
  const [session, setSession] = useState<number | null>(null);
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<MessageRequest | null>(null);

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: async () => (await supabase.from("classes").select("id,name").order("name")).data ?? [],
  });
  const selected = classId ?? classes[0]?.id;
  const { data: lessons = [], isFetched: lessonsLoaded } = useLessons(selected);

  // Start on the lesson happening now (Ghana time), otherwise lesson 1.
  useEffect(() => {
    if (lessonsLoaded && session === null) setSession(currentSession(lessons, accraNow()) ?? 1);
  }, [lessonsLoaded, lessons, session]);
  const s = session ?? 1;

  const { data } = useQuery({
    queryKey: ["roster", selected, date],
    enabled: !!selected,
    queryFn: async () => {
      const { data: students } = await supabase.from("students").select("id,full_name").eq("class_id", selected!).order("full_name");
      const ids = (students ?? []).map((st) => st.id);
      const { data: att } = ids.length
        ? await supabase.from("attendance").select("student_id,status,session").eq("date", date).in("student_id", ids)
        : { data: [] };
      return { students: students ?? [], att: att ?? [] };
    },
  });

  const saved = (data?.att ?? []).filter((a) => a.session === s);
  useEffect(() => {
    if (!data) return;
    setMarks(Object.fromEntries(data.att.filter((a) => a.session === s).map((a) => [a.student_id, a.status as Status])));
  }, [data, s]);

  async function save() {
    const { data: u } = await supabase.auth.getUser();
    const rows = Object.entries(marks).map(([student_id, status]) => ({
      student_id, status, date, session: s, marked_by: u.user?.id ?? null, updated_at: new Date().toISOString(),
    }));
    if (!rows.length) { toast.error("Mark at least one student."); return; }
    setSaving(true);
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date,session" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Attendance saved for ${lessonName(s, lessons)}`);
    qc.invalidateQueries();
  }

  function copyPrevious() {
    const prev = (data?.att ?? []).filter((a) => a.session === s - 1);
    if (!prev.length) { toast.error(`${lessonName(s - 1, lessons)} has no attendance saved yet.`); return; }
    setMarks(Object.fromEntries(prev.map((a) => [a.student_id, a.status as Status])));
  }

  function messageAbsent(st: { id: string; full_name: string }) {
    const lesson = lessonName(s, lessons);
    setMsg({
      studentId: st.id, studentName: st.full_name, kind: "absence", sourceKey: `${st.id}:${date}:${s}`, subject: `Absence of ${st.full_name}`,
      body: (parent) => absenceMessage({ parent, student: st.full_name, date, lesson }),
    });
  }

  const students = data?.students ?? [];
  const count = (st: Status) => students.filter((x) => marks[x.id] === st).length;
  const savedAbsent = new Set(saved.filter((a) => a.status === "absent").map((a) => a.student_id));
  const doneSessions = new Set((data?.att ?? []).map((a) => a.session));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Take attendance</h1>
      <div className="flex flex-wrap gap-3">
        <Select value={selected ?? ""} onValueChange={(v) => { setSession(null); navigate({ search: { classId: v } }); }}>
          <SelectTrigger className="w-56 bg-card"><SelectValue placeholder="Choose class" /></SelectTrigger>
          <SelectContent>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="w-44 bg-card" />
      </div>

      {classes.length === 0 ? (
        <p className="text-muted-foreground">No classes available to you yet.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" role="tablist" aria-label="Lessons">
            {SESSIONS.map((n) => (
              <button
                key={n}
                role="tab"
                aria-selected={n === s}
                onClick={() => setSession(n)}
                className={`rounded-xl border px-3 py-2 text-left transition ${n === s ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}
              >
                <p className="truncate text-sm font-semibold">{lessonName(n, lessons)}</p>
                <p className="text-xs opacity-80">{lessonTime(n, lessons) || `Lesson ${n}`}{doneSessions.has(n) ? " · ✓" : ""}</p>
              </button>
            ))}
          </div>
          {lessons.length === 0 && <p className="text-sm text-muted-foreground">Lesson names and times can be set by an admin under Manage school → Lessons.</p>}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setMarks(Object.fromEntries(students.map((st) => [st.id, "present" as Status])))}>Mark all present</Button>
            {s > 1 && <Button variant="outline" onClick={copyPrevious}>Same as {lessonName(s - 1, lessons)}</Button>}
          </div>

          <div className="overflow-hidden rounded-2xl border bg-card">
            {students.length === 0 && <p className="p-6 text-sm text-muted-foreground">This class has no students yet.</p>}
            {students.map((st, i) => (
              <div key={st.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 last:border-b-0">
                <p className="font-medium"><span className="mr-3 text-muted-foreground">{i + 1}.</span>{st.full_name}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {options.map((o) => (
                    <button
                      key={o.value}
                      onClick={() => setMarks((m) => ({ ...m, [st.id]: o.value }))}
                      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${marks[st.id] === o.value ? o.on : "bg-background hover:bg-muted"}`}
                    >
                      {o.label}
                    </button>
                  ))}
                  {savedAbsent.has(st.id) && (
                    <Button size="sm" variant="ghost" className="text-success hover:text-success" onClick={() => messageAbsent(st)}>
                      <MessageCircle className="h-4 w-4" /> Tell parent
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {students.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                {lessonName(s, lessons)}: {count("present")} present · {count("late")} late · {count("absent")} absent · {students.length - Object.keys(marks).length} unmarked
              </p>
              <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save attendance"}</Button>
            </div>
          )}
        </>
      )}
      <MessageParentDialog request={msg} onClose={() => setMsg(null)} />
    </div>
  );
}
