import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { summarize, todayISO, type Status } from "@/lib/attendance";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Majd Attendance Compass" }] }),
  component: Dashboard,
});

const statusStyle: Record<Status, string> = {
  present: "bg-success text-success-foreground",
  late: "bg-warning text-warning-foreground",
  absent: "bg-destructive text-destructive-foreground",
};

function Dashboard() {
  const { data: me } = useMe();
  const today = todayISO();
  const { data } = useQuery({
    queryKey: ["dashboard", today],
    queryFn: async () => {
      const [classes, students, att] = await Promise.all([
        supabase.from("classes").select("id,name"),
        supabase.from("students").select("id,full_name,class_id"),
        supabase.from("attendance").select("student_id,status,date").order("date", { ascending: false }).limit(1000),
      ]);
      return { classes: classes.data ?? [], students: students.data ?? [], att: att.data ?? [] };
    },
  });

  const todays = (data?.att ?? []).filter((a) => a.date === today);
  const s = summarize(todays.map((a) => a.status as Status));
  const name = me?.profile?.full_name?.split(" ")[0] || "there";

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Good day, {name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Here is the latest overview of your school workspace.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Classes" value={data?.classes.length ?? 0} />
        <Stat label="Students" value={data?.students.length ?? 0} />
        <Stat label="Marked today" value={s.total} />
        <Stat label="Attendance today" value={`${s.rate}%`} accent />
      </div>

      {me?.role !== "parent" && (
        <div className="rounded-lg border border-border bg-card p-6 shadow-[0_1px_2px_rgba(32,48,36,0.04)]">
          <h2 className="text-lg font-semibold">Your classes</h2>
          {data?.classes.length === 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              {me?.role === "admin" ? "No classes yet — add them under Manage school." : "No classes assigned to you yet. Ask an admin."}
            </p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data?.classes.map((c) => {
              const ids = new Set(data.students.filter((st) => st.class_id === c.id).map((st) => st.id));
              const marked = todays.filter((a) => ids.has(a.student_id)).length;
              return (
                <div key={c.id} className="rounded-lg border border-border bg-[#FAFBF8] p-4">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-sm text-muted-foreground">{marked}/{ids.size} marked today</p>
                  <Button asChild size="sm" className="mt-3">
                    <Link to="/attendance" search={{ classId: c.id }}>Take attendance</Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {me?.role === "parent" && (
        <div className="rounded-lg border border-border bg-card p-6 shadow-[0_1px_2px_rgba(32,48,36,0.04)]">
          <h2 className="text-lg font-semibold">My children</h2>
          {data?.students.length === 0 && (
            <p className="mt-2 text-sm text-muted-foreground">No children linked to your account yet. Please ask the school office to link them.</p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {data?.students.map((st) => {
              const recs = data.att.filter((a) => a.student_id === st.id);
              const sum = summarize(recs.map((r) => r.status as Status));
              const last = recs[0];
              return (
                <div key={st.id} className="rounded-lg border border-border bg-[#FAFBF8] p-4">
                  <p className="font-semibold">{st.full_name}</p>
                  <p className="text-sm text-muted-foreground">{data.classes.find((c) => c.id === st.class_id)?.name}</p>
                  <p className="mt-3 text-3xl font-bold text-primary">{sum.rate}%</p>
                  <p className="text-xs text-muted-foreground">{sum.present} present · {sum.late} late · {sum.absent} absent</p>
                  {last && (
                    <span className={`mt-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusStyle[last.status as Status]}`}>
                      {last.date}: {last.status}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={`rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(32,48,36,0.04)] ${accent ? "border-l-[3px] border-l-primary" : ""}`}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-2 text-3xl font-bold tracking-tight ${accent ? "text-primary" : ""}`}>{value}</p>
    </div>
  );
}
