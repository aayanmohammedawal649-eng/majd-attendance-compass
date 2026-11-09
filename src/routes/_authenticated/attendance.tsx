import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { todayISO, type Status } from "@/lib/attendance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/attendance")({
  validateSearch: (s: Record<string, unknown>) => ({ classId: typeof s["classId"] === "string" ? s["classId"] : undefined }),
  head: () => ({ meta: [{ title: "Take attendance — Majd Attendance" }] }),
  component: AttendancePage,
});

const options: { value: Status; label: string; on: string }[] = [
  { value: "present", label: "Present", on: "bg-success text-success-foreground border-success" },
  { value: "late", label: "Late", on: "bg-warning text-warning-foreground border-warning" },
  { value: "absent", label: "Absent", on: "bg-destructive text-destructive-foreground border-destructive" },
];

function AttendancePage() {
  const { classId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const [date, setDate] = useState(todayISO());
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [saving, setSaving] = useState(false);

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: async () => (await supabase.from("classes").select("id,name").order("name")).data ?? [],
  });
  const selected = classId ?? classes[0]?.id;

  const { data } = useQuery({
    queryKey: ["roster", selected, date],
    enabled: !!selected,
    queryFn: async () => {
      const { data: students } = await supabase.from("students").select("id,full_name").eq("class_id", selected!).order("full_name");
      const ids = (students ?? []).map((s) => s.id);
      const { data: att } = ids.length
        ? await supabase.from("attendance").select("student_id,status").eq("date", date).in("student_id", ids)
        : { data: [] };
      return { students: students ?? [], att: att ?? [] };
    },
  });

  useEffect(() => {
    if (!data) return;
    setMarks(Object.fromEntries(data.att.map((a) => [a.student_id, a.status as Status])));
  }, [data]);

  async function save() {
    const { data: u } = await supabase.auth.getUser();
    const rows = Object.entries(marks).map(([student_id, status]) => ({
      student_id, status, date, marked_by: u.user?.id ?? null, updated_at: new Date().toISOString(),
    }));
    if (!rows.length) { toast.error("Mark at least one student."); return; }
    setSaving(true);
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Attendance saved");
    qc.invalidateQueries();
  }

  const students = data?.students ?? [];
  const count = (s: Status) => students.filter((st) => marks[st.id] === s).length;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Take attendance</h1>
      <div className="flex flex-wrap gap-3">
        <Select value={selected ?? ""} onValueChange={(v) => navigate({ search: { classId: v } })}>
          <SelectTrigger className="w-56 bg-card"><SelectValue placeholder="Choose class" /></SelectTrigger>
          <SelectContent>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="w-44 bg-card" />
        <Button variant="outline" onClick={() => setMarks(Object.fromEntries(students.map((s) => [s.id, "present" as Status])))}>
          Mark all present
        </Button>
      </div>

      {classes.length === 0 ? (
        <p className="text-muted-foreground">No classes available to you yet.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card">
          {students.length === 0 && <p className="p-6 text-sm text-muted-foreground">This class has no students yet.</p>}
          {students.map((st, i) => (
            <div key={st.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 last:border-b-0">
              <p className="font-medium"><span className="mr-3 text-muted-foreground">{i + 1}.</span>{st.full_name}</p>
              <div className="flex gap-2">
                {options.map((o) => (
                  <button
                    key={o.value}
                    onClick={() => setMarks((m) => ({ ...m, [st.id]: o.value }))}
                    className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${marks[st.id] === o.value ? o.on : "bg-background hover:bg-muted"}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {students.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            {count("present")} present · {count("late")} late · {count("absent")} absent · {students.length - Object.keys(marks).length} unmarked
          </p>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save attendance"}</Button>
        </div>
      )}
    </div>
  );
}
