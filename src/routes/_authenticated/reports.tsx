import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { downloadCsv, summarize, toCsv, todayISO, type Status } from "@/lib/attendance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VerificationTick, useStudentOfMonthWinnerId } from "@/components/verification-tick";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Reports — Majd Attendance Compass" }] }),
  component: Reports,
});

function monthStart() {
  return todayISO().slice(0, 8) + "01";
}

function Reports() {
  const winnerId = useStudentOfMonthWinnerId();
  const [classId, setClassId] = useState("all");
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(todayISO());

  const { data } = useQuery({
    queryKey: ["report", from, to],
    queryFn: async () => {
      const [c, s, a] = await Promise.all([
        supabase.from("classes").select("id,name").order("name"),
        supabase.from("students").select("id,full_name,class_id").order("full_name"),
        supabase.from("attendance").select("student_id,status,date").gte("date", from).lte("date", to).limit(10000),
      ]);
      return { classes: c.data ?? [], students: s.data ?? [], att: a.data ?? [] };
    },
  });

  const className = (id: string) => data?.classes.find((c) => c.id === id)?.name ?? "";
  const rows = (data?.students ?? [])
    .filter((s) => classId === "all" || s.class_id === classId)
    .map((s) => ({ ...s, sum: summarize((data?.att ?? []).filter((a) => a.student_id === s.id).map((a) => a.status as Status)) }));

  function exportCsv() {
    const csv = toCsv([
      ["Student", "Class", "Present", "Late", "Absent", "Days marked", "Attendance %"],
      ...rows.map((r) => [r.full_name, className(r.class_id), r.sum.present, r.sum.late, r.sum.absent, r.sum.total, r.sum.rate]),
    ]);
    downloadCsv(csv, `majd-attendance-${from}-to-${to}.csv`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold">Reports</h1>
        <Button onClick={exportCsv} disabled={!rows.length}>Export spreadsheet</Button>
      </div>
      <div className="flex flex-wrap gap-3">
        <Select value={classId} onValueChange={setClassId}>
          <SelectTrigger className="w-56 bg-card"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All classes</SelectItem>
            {data?.classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-44 bg-card" />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-44 bg-card" />
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Student</th><th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Present</th><th className="px-4 py-3">Late</th><th className="px-4 py-3">Absent</th>
              <th className="px-4 py-3 w-56">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-muted-foreground">No students to show.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-4 py-3 font-medium">{r.full_name}{winnerId === r.id && <VerificationTick kind="student" />}</td>
                <td className="px-4 py-3">{className(r.class_id)}</td>
                <td className="px-4 py-3">{r.sum.present}</td>
                <td className="px-4 py-3">{r.sum.late}</td>
                <td className="px-4 py-3">{r.sum.absent}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 rounded-full bg-muted">
                      <div className={`h-2 rounded-full ${r.sum.rate >= 90 ? "bg-success" : r.sum.rate >= 75 ? "bg-warning" : "bg-destructive"}`} style={{ width: `${r.sum.rate}%` }} />
                    </div>
                    <span className="w-10 text-right font-semibold">{r.sum.total ? `${r.sum.rate}%` : "—"}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
