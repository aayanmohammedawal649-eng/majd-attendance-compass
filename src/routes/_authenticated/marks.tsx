import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Printer, Save, GraduationCap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/marks")({
  validateSearch: (s: Record<string, unknown>) => ({ classId: typeof s.classId === "string" ? s.classId : undefined }),
  head: () => ({ meta: [{ title: "Marks & grades — Majd International School" }] }),
  component: MarksPage,
});

type Student = { id: string; full_name: string };
type Mark = { id?: string; student_id: string; classwork_score: number; exam_score: number; remarks: string };
const gradeFor = (n: number) => n >= 80 ? "A" : n >= 70 ? "B" : n >= 60 ? "C" : n >= 50 ? "D" : "F";
const emptyMark = (student_id: string): Mark => ({ student_id, classwork_score: 0, exam_score: 0, remarks: "" });

function MarksPage() {
  const { classId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [subject, setSubject] = useState("");
  const [term, setTerm] = useState("Term 1");
  const [academicYear, setAcademicYear] = useState("2026/2027");
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [saving, setSaving] = useState(false);

  const { data: classes = [], isLoading: classesLoading } = useQuery({
    queryKey: ["marks-classes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("classes").select("id,name").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const selected = classId ?? classes[0]?.id;
  const { data: students = [], isLoading: studentsLoading, error: studentsError } = useQuery({
    queryKey: ["marks-students", selected],
    enabled: !!selected,
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id,full_name").eq("class_id", selected!).order("full_name");
      if (error) throw error;
      return (data ?? []) as Student[];
    },
  });
  const { data: savedRows = [], isLoading: marksLoading, error: marksError } = useQuery({
    queryKey: ["student-marks", selected, subject.trim(), term, academicYear.trim()],
    enabled: !!selected && !!subject.trim() && !!academicYear.trim(),
    queryFn: async () => {
      const ids = students.map((s) => s.id);
      if (!ids.length) return [];
      const { data, error } = await supabase.from("student_marks").select("id,student_id,classwork_score,exam_score,remarks").in("student_id", ids).eq("subject", subject.trim()).eq("term", term).eq("academic_year", academicYear.trim());
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!students.length) { setMarks({}); return; }
    const existing = new Map(savedRows.map((r) => [r.student_id, r]));
    setMarks(Object.fromEntries(students.map((s) => {
      const r = existing.get(s.id);
      return [s.id, r ? { id: r.id, student_id: s.id, classwork_score: Number(r.classwork_score), exam_score: Number(r.exam_score), remarks: r.remarks ?? "" } : emptyMark(s.id)];
    })));
  }, [students, savedRows]);

  const completeCount = useMemo(() => students.filter((s) => {
    const m = marks[s.id]; return m && (m.classwork_score > 0 || m.exam_score > 0 || m.remarks.trim());
  }).length, [students, marks]);
  const average = students.length ? students.reduce((sum, s) => sum + (marks[s.id]?.classwork_score ?? 0) + (marks[s.id]?.exam_score ?? 0), 0) / students.length : 0;

  function updateMark(id: string, field: "classwork_score" | "exam_score" | "remarks", value: number | string) {
    setMarks((prev) => ({ ...prev, [id]: { ...(prev[id] ?? emptyMark(id)), [field]: value } }));
  }

  async function save() {
    if (!selected || !subject.trim() || !academicYear.trim()) { toast.error("Choose a class and enter the subject and academic year."); return; }
    for (const s of students) {
      const m = marks[s.id] ?? emptyMark(s.id);
      if (!Number.isFinite(m.classwork_score) || m.classwork_score < 0 || m.classwork_score > 30 || !Number.isFinite(m.exam_score) || m.exam_score < 0 || m.exam_score > 70) {
        toast.error("Check the marks: classwork must be 0–30 and examination 0–70."); return;
      }
    }
    if (!students.length) { toast.error("There are no students in this class."); return; }
    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    const rows = students.map((s) => {
      const m = marks[s.id] ?? emptyMark(s.id);
      return { student_id: s.id, subject: subject.trim(), term, academic_year: academicYear.trim(), classwork_score: m.classwork_score, exam_score: m.exam_score, remarks: m.remarks.trim(), created_by: userData.user?.id ?? null, updated_at: new Date().toISOString() };
    });
    const { error } = await supabase.from("student_marks").upsert(rows, { onConflict: "student_id,subject,term,academic_year" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Marks saved successfully.");
    await qc.invalidateQueries({ queryKey: ["student-marks"] });
  }

  const className = classes.find((c) => c.id === selected)?.name ?? "Class";
  const total = (id: string) => (marks[id]?.classwork_score ?? 0) + (marks[id]?.exam_score ?? 0);

  return (
    <div className="space-y-6 marks-page">
      <div className="flex flex-wrap items-start justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Academic records</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Marks & grades</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Record classwork and examination marks, review class performance, and print an official-looking class sheet.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()} disabled={!students.length}><Printer className="mr-2 h-4 w-4" />Print marks sheet</Button>
          <Button onClick={save} disabled={saving || studentsLoading || !students.length}><Save className="mr-2 h-4 w-4" />{saving ? "Saving…" : "Save marks"}</Button>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4 no-print">
        <div><label className="mb-1.5 block text-xs font-semibold text-muted-foreground">CLASS</label>
          <Select value={selected ?? ""} onValueChange={(v) => navigate({ search: { classId: v } })}>
            <SelectTrigger><SelectValue placeholder="Choose class" /></SelectTrigger><SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><label className="mb-1.5 block text-xs font-semibold text-muted-foreground">SUBJECT</label><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. English" /></div>
        <div><label className="mb-1.5 block text-xs font-semibold text-muted-foreground">TERM</label>
          <Select value={term} onValueChange={setTerm}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Term 1">Term 1</SelectItem><SelectItem value="Term 2">Term 2</SelectItem><SelectItem value="Term 3">Term 3</SelectItem></SelectContent></Select>
        </div>
        <div><label className="mb-1.5 block text-xs font-semibold text-muted-foreground">ACADEMIC YEAR</label><Input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="2026/2027" /></div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 no-print">
        <div className="rounded-xl border bg-card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Students in class</p><p className="mt-1 text-2xl font-bold">{students.length}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Marks entered</p><p className="mt-1 text-2xl font-bold">{completeCount}<span className="ml-1 text-sm font-normal text-muted-foreground">/ {students.length}</span></p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Class average</p><p className="mt-1 text-2xl font-bold">{students.length ? average.toFixed(1) : "—"}<span className="ml-1 text-sm font-normal text-muted-foreground">/ 100</span></p></div>
      </div>

      <section className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 print-header">
          <div className="flex items-center gap-3"><div className="rounded-lg bg-emerald-50 p-2 text-emerald-800 no-print"><GraduationCap className="h-5 w-5" /></div><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Majd International School · Accra</p><h2 className="text-lg font-bold">Student Marks Record Sheet</h2></div></div>
          <div className="text-sm text-muted-foreground print-meta">{className} · {subject || "Subject"} · {term} · {academicYear}</div>
        </div>
        {classesLoading || studentsLoading || (subject.trim() && marksLoading) ? <p className="p-8 text-center text-sm text-muted-foreground">Loading class records…</p> :
          studentsError || marksError ? <p className="p-6 text-sm text-destructive">{studentsError?.message ?? marksError?.message}</p> :
          !selected ? <p className="p-8 text-center text-sm text-muted-foreground">No class is available to this account.</p> :
          !students.length ? <p className="p-8 text-center text-sm text-muted-foreground">There are no students in this class yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm print-table">
              <thead><tr className="border-b bg-muted/50 text-left"><th className="w-10 px-3 py-3">No.</th><th className="px-3 py-3">Student name</th><th className="w-28 px-3 py-3 text-center">Classwork<br/><span className="text-xs font-normal text-muted-foreground">/ 30</span></th><th className="w-28 px-3 py-3 text-center">Examination<br/><span className="text-xs font-normal text-muted-foreground">/ 70</span></th><th className="w-24 px-3 py-3 text-center">Total<br/><span className="text-xs font-normal text-muted-foreground">/ 100</span></th><th className="w-20 px-3 py-3 text-center">Grade</th><th className="min-w-48 px-3 py-3">Teacher remarks</th></tr></thead>
              <tbody>{students.map((s, i) => <tr key={s.id} className="border-b last:border-0"><td className="px-3 py-2.5 text-muted-foreground">{i + 1}</td><td className="px-3 py-2.5 font-medium">{s.full_name}</td><td className="px-3 py-2 text-center no-print"><Input type="number" min="0" max="30" step="0.5" value={marks[s.id]?.classwork_score ?? 0} onChange={(e) => updateMark(s.id, "classwork_score", Number(e.target.value))} className="mx-auto h-9 w-20 text-center"/></td><td className="px-3 py-2 text-center no-print"><Input type="number" min="0" max="70" step="0.5" value={marks[s.id]?.exam_score ?? 0} onChange={(e) => updateMark(s.id, "exam_score", Number(e.target.value))} className="mx-auto h-9 w-20 text-center"/></td><td className="hidden px-3 py-2 text-center print-cell">{marks[s.id]?.classwork_score ?? 0}</td><td className="hidden px-3 py-2 text-center print-cell">{marks[s.id]?.exam_score ?? 0}</td><td className="px-3 py-2.5 text-center font-semibold">{total(s.id).toFixed(1).replace(/\.0$/, "")}</td><td className="px-3 py-2.5 text-center font-semibold">{gradeFor(total(s.id))}</td><td className="px-3 py-2 no-print"><Input value={marks[s.id]?.remarks ?? ""} onChange={(e) => updateMark(s.id, "remarks", e.target.value)} placeholder="Optional note" className="min-w-40"/></td><td className="hidden px-3 py-2 print-cell">{marks[s.id]?.remarks ?? ""}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
      <div className="hidden print:block"><p className="mt-3 text-xs text-muted-foreground">Grade guide (default): A 80–100 · B 70–79 · C 60–69 · D 50–59 · F below 50.</p><div className="mt-12 grid grid-cols-2 gap-16 text-sm"><div className="border-t pt-2">Class Teacher's Signature</div><div className="border-t pt-2">Head of Department's Signature</div></div></div>
      <p className="text-xs text-muted-foreground no-print">Classwork is out of 30 and examination is out of 70. Grades currently use the displayed default bands; confirm these with the school's official grading policy.</p>
      <style>{`@media print {
        @page { size: A4 landscape; margin: 12mm; }
        body { background: white !important; color: #17251b !important; }
        body * { visibility: hidden; }
        .marks-page, .marks-page * { visibility: visible; }
        .marks-page { position: absolute; inset: 0; width: 100%; padding: 0 !important; }
        .no-print { display: none !important; }
        .marks-page section { border: 0 !important; box-shadow: none !important; }
        .marks-page .overflow-x-auto { overflow: visible !important; }
        .print-table { min-width: 0 !important; width: 100% !important; font-size: 9pt !important; }
        .print-table th, .print-table td { padding: 5px 6px !important; border: 1px solid #cbd5cc !important; }
        .print-cell { display: table-cell !important; }
        .print-header { border-bottom: 2px solid #254a34 !important; padding: 0 0 10px !important; margin-bottom: 8px; }
        .print-meta { color: #334155 !important; }
      }`}</style>
    </div>
  );
}
