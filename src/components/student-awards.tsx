import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { useBranding } from "@/hooks/use-site";
import { todayISO } from "@/lib/attendance";
import { MAX_WEEKLY, SESSIONS_PER_DAY, addDays, addMonths, maximumPointsForRange, monthRange, formatDay, rankLeaderboard, studentsOfWeek, weekDays, weekRange } from "@/lib/behaviour";
import { Button } from "@/components/ui/button";
import { CertificateEditor } from "@/components/certificate-editor";
import { VerificationTick, useStudentOfMonthWinnerId } from "@/components/verification-tick";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Row = { student_id: string; full_name: string; total: number; sessions: number; deducted: number; class_name?: string; gender?: string };

export function StudentAwardsPage({ period = "week" }: { period?: "week" | "month" }) {
  const monthly = period === "month";
  const { data: me } = useMe();
  const { schoolName, logoUrl } = useBranding();
  const [anchor, setAnchor] = useState(todayISO());
  const range = monthly ? monthRange : weekRange;
  const { start, end } = range(anchor);
  const isCurrent = range(todayISO()).start === start;
  const maximum = monthly ? maximumPointsForRange(start, end) : MAX_WEEKLY;
  const shift = (count: number) => setAnchor(monthly ? addMonths(start, count) : addDays(start, count * 7));
  const [classId, setClassId] = useState<string>();

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: async () => (await supabase.from("classes").select("id,name").order("name")).data ?? [],
  });
  const selected = classId ?? classes[0]?.id;

  // Students the user can see directly: a parent's own children.
  const { data: myKids = [] } = useQuery({
    queryKey: ["my-children"],
    enabled: me?.role === "parent",
    queryFn: async () => (await supabase.from("students").select("id,full_name,class_id").order("full_name")).data ?? [],
  });
  const mine = new Set(myKids.map((k) => k.id));

  const classBoard = useQuery({
    queryKey: ["class-leaderboard", selected, start, end],
    enabled: !!selected,
    queryFn: async () => {
      if (!selected) return [];
      const { data, error } = await supabase.rpc("class_leaderboard", { _class_id: selected, _from: start, _to: end });
      if (error) throw error;
      const leaderboard = (data ?? []) as Row[];
      const studentIds = leaderboard.map((student) => student.student_id);
      const { data: studentDetails } = studentIds.length
        ? await supabase.from("students").select("id,gender").in("id", studentIds)
        : { data: [] as { id: string; gender: string | null }[] };
      const genderById = new Map((studentDetails ?? []).map((student) => [student.id, student.gender ?? undefined]));
      return rankLeaderboard(leaderboard.map((student) => ({ ...student, gender: genderById.get(student.student_id) })));
    },
  });

  const schoolBoard = useQuery({
    queryKey: ["school-leaderboard", start, end],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("school_leaderboard", { _from: start, _to: end });
      if (error) throw error;
      return rankLeaderboard((data ?? []) as Row[]);
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Student of the {period}</h1>
        <p className="text-muted-foreground">{monthly ? "Monthly behaviour points, minus deductions for misbehaviour." : "Behaviour points added up from Monday to Friday, minus any deductions for misbehaviour."} Maximum {maximum} this {period}.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => shift(-1)}>
          Previous {period}
        </Button>
        <p className="min-w-52 text-center font-semibold">
          {monthly ? formatDay(start, { month: "long", year: "numeric" }) : `${formatDay(start, { day: "numeric", month: "short" })} – ${formatDay(end, { day: "numeric", month: "short", year: "numeric" })}`}
        </p>
        <Button variant="outline" size="sm" disabled={isCurrent} onClick={() => shift(1)}>
          Next {period}
        </Button>
        {!isCurrent && <Button variant="ghost" size="sm" onClick={() => setAnchor(todayISO())}>This {period}</Button>}
      </div>

      <Tabs defaultValue="class">
        <TabsList>
          <TabsTrigger value="class">By class</TabsTrigger>
          <TabsTrigger value="school">Whole school</TabsTrigger>
        </TabsList>

        <TabsContent value="class" className="space-y-4">
          {classes.length === 0 ? (
            <p className="text-muted-foreground">No classes available to you yet.</p>
          ) : (
            <>
              <Select value={selected ?? ""} onValueChange={setClassId}>
                <SelectTrigger className="w-56 bg-card"><SelectValue placeholder="Choose class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Board period={period} maximum={maximum} rows={classBoard.data} error={classBoard.error} mine={mine} isSuperAdmin={!!me?.isSuperAdmin} start={start} end={end} schoolName={schoolName} logoUrl={logoUrl} />
            </>
          )}
        </TabsContent>

        <TabsContent value="school" className="space-y-4">
          <Board period={period} maximum={maximum} rows={schoolBoard.data} error={schoolBoard.error} mine={mine} isSuperAdmin={!!me?.isSuperAdmin} showClass start={start} end={end} schoolName={schoolName} logoUrl={logoUrl} />
        </TabsContent>
      </Tabs>

      {!monthly && me?.role === "parent" && myKids.length > 0 && <ChildMarks kids={myKids} start={start} />}
    </div>
  );
}


function escapeCertificateText(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

const recognitionMessages = [
  `For demonstrating focus, respect, and determination throughout the term, while encouraging classmates and contributing positively to learning and school life every single day.`,
  `For showing responsibility, curiosity, and steady effort in lessons, and approaching new challenges with confidence, patience, and a genuine desire to improve continually.`,
  `For being a thoughtful classmate who listens carefully, works hard, follows school values, and helps create a welcoming classroom for everyone at school.`,
  `For displaying perseverance in learning, respect towards others, and a positive attitude that makes a meaningful difference within the whole school community today.`,
  `For taking pride in {{possessive}} work, participating enthusiastically, and showing consistent commitment to personal progress and the success of {{possessive}} classmates each day.`,
  `For demonstrating honesty, teamwork, and excellent effort, while treating teachers and fellow students with courtesy, fairness, and consideration in class and beyond, always.`,
  `For approaching each lesson with enthusiasm, asking thoughtful questions, and showing the determination needed to make steady and meaningful progress throughout the term.`,
  `For setting a positive example through responsible choices, helpful actions, respectful communication, and a willingness to learn from every new experience at school.`,
  `For showing impressive growth, staying committed to learning goals, and contributing thoughtful ideas that make classroom activities richer and more engaging for everyone.`,
  `For demonstrating kindness, self-discipline, and perseverance, while encouraging others and helping maintain a respectful and supportive learning environment at school each school day.`,
  `For consistently giving {{possessive}} best effort, welcoming feedback, and showing maturity, responsibility, and enthusiasm across classroom and school activities throughout the term daily.`,
  `For celebrating progress through dedication, cooperation, and respectful behaviour, while inspiring classmates to participate, improve, and achieve their best throughout the school year.`
];
const generateRecognitionMessage = (gender?: string) => {
  const value = (gender ?? "").trim().toLowerCase();
  const possessive = value === "boy" || value === "male" ? "his" : value === "girl" || value === "female" ? "her" : "their";
  const message = recognitionMessages[Math.floor(Math.random() * recognitionMessages.length)];
  return message.replace(/{{possessive}}/g, possessive);
};

function printStudentCertificate(
  winner: Row,
  details: { start: string; end: string; schoolName: string; logoUrl: string; period: "week" | "month"; className?: string },
) {
  const printWindow = window.open("", "_blank", "width=1000,height=760");
  if (!printWindow) return;
  const school = escapeCertificateText(details.schoolName);
  const student = escapeCertificateText(winner.full_name);
  const className = details.className ? escapeCertificateText(details.className) : "";
  const logo = escapeCertificateText(details.logoUrl);
  const recognitionMessage = escapeCertificateText(generateRecognitionMessage(winner.gender));
  const week = `${formatDay(details.start, { day: "numeric", month: "long", year: "numeric" })} – ${formatDay(details.end, { day: "numeric", month: "long", year: "numeric" })}`;
  printWindow.document.write(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Student Achievement Certificate — ${student}</title>
<style>
  @page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}
  body{margin:0;background:#fff;color:#20382f;font-family:Georgia,"Times New Roman",serif}
  .sheet{min-height:194mm;position:relative;overflow:hidden;border:3px solid #174536;outline:2px solid #c7a45f;outline-offset:-8px;background:radial-gradient(ellipse at 50% 45%,rgba(255,255,255,.98),rgba(250,247,237,.96) 68%,#f2ead8 100%);padding:10mm 22mm;text-align:center}
  .sheet:before{content:"";position:absolute;inset:7mm;border:1px solid #c7a45f;background:repeating-linear-gradient(135deg,transparent 0 13px,rgba(199,164,95,.035) 13px 14px);pointer-events:none}
  .topline{position:relative;z-index:1;color:#98733b;font:700 8px Arial,sans-serif;letter-spacing:.42em;text-transform:uppercase}
  img{position:relative;z-index:1;width:62px;height:46px;object-fit:contain;margin:0 auto 2px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.08))}
  .subtitle{position:relative;z-index:1;color:#98733b;font:700 9px Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase}
  h1{position:relative;z-index:1;margin:6px 0 5px;color:#174536;font-size:34px;letter-spacing:.055em;text-transform:uppercase}
  .intro{position:relative;z-index:1;margin:12px 0 4px;color:#69746a;font-size:14px;font-style:italic}
  .student{position:relative;z-index:1;margin:5px auto;color:#173f32;font-size:36px;font-weight:bold;border-bottom:2px solid #b18a45;padding:2px 24px 7px;max-width:80%}
  .statement{position:relative;z-index:1;margin:10px auto;max-width:650px;color:#46564c;font-size:14px;line-height:1.5}
  .meta{position:relative;z-index:1;margin-top:7px;color:#748076;font:9px Arial,sans-serif;letter-spacing:.09em;text-transform:uppercase}
  .footer{position:relative;z-index:1;display:flex;justify-content:space-between;gap:40px;margin:22px 42px 0;color:#344b40;font:9px Arial,sans-serif}
  .sign{width:205px;border-top:1px solid #a98548;padding-top:6px;font-weight:700;letter-spacing:.13em;text-transform:uppercase}
  .seal{position:absolute;right:18mm;bottom:13mm;width:29mm;height:29mm;border:3px double #b18a45;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#98733b;font:700 7px Arial,sans-serif;letter-spacing:.14em;text-align:center;transform:rotate(-12deg);background:radial-gradient(circle,#fffdf7 45%,#efe4ca 100%);box-shadow:0 2px 8px rgba(64,48,20,.12);z-index:3}
  .number{position:absolute;left:18mm;bottom:17mm;color:#8b8067;font:8px Arial,sans-serif;letter-spacing:.15em;z-index:2}
  @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.sheet{break-inside:avoid}}
</style>
</head>
<body>
<main class="sheet">
  <div class="topline">Proudly presented by</div>
  <img src="${logo}" alt="${school} logo" />
  <div class="subtitle">${school}</div>
  <h1>Certificate of Achievement</h1>
  <div class="subtitle">Student of the ${details.period === "month" ? "Month" : "Week"}</div>
  <p class="intro">This certificate is proudly awarded to</p>
  <div class="student">${student}</div>
  <p class="statement">${recognitionMessage}</p>
  <p class="meta">Recognition period: ${week}${className ? ` &nbsp; • &nbsp; Class: ${className}` : ""}</p>
  <div class="number">CERTIFICATE MJD-${"${"}winner.student_id.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase().padStart(6, "0")}</div>
  <div class="seal">MAJD<br>HONOURS</div>
  <div class="footer">
    <div class="sign">Class Teacher</div>
    <div class="sign">Head of School</div>
  </div>
</main>
<script>
  const logoImage = document.querySelector("img");
  const startPrint = () => setTimeout(() => { window.focus(); window.print(); }, 250);
  if (logoImage.complete) startPrint(); else { logoImage.onload = startPrint; logoImage.onerror = startPrint; }
</script>
</body>
</html>`);
  printWindow.document.close();
}

function Board({ period, maximum, rows, error, mine, isSuperAdmin, showClass, start, end, schoolName, logoUrl }: { period: "week" | "month"; maximum: number; rows: (Row & { rank: number })[] | undefined; error: Error | null; mine: Set<string>; isSuperAdmin: boolean; showClass?: boolean; start: string; end: string; schoolName: string; logoUrl: string }) {
  if (error) return <p className="text-sm text-muted-foreground">You don't have access to this leaderboard.</p>;
  if (!rows) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (rows.length === 0) return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">No students yet.</p>;
  const winners = studentsOfWeek(rows);
  const verifiedWinnerId = useStudentOfMonthWinnerId();
  const monthlyWinnerIds = new Set(period === "month" ? winners.map((winner) => winner.student_id) : []);

  return (
    <div className="space-y-4">
      {winners.length > 0 ? (
        <section className="border-y border-border py-6 text-foreground sm:py-8">
          <div className="relative">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <span>{period === "month" ? "Monthly recognition" : "Weekly recognition"}</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {winners.length > 1 ? `A big well done to this ${period}'s students.` : `A big well done to this ${period}'s standout student.`}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {winners.map((winner) => (
                <div key={winner.student_id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border bg-muted text-lg font-bold text-foreground">
                    {winner.full_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <p className="truncate font-serif text-xl font-semibold leading-tight">{winner.full_name}{verifiedWinnerId === winner.student_id && <VerificationTick kind="student" />}</p>
                      {period === "month" && <BadgeCheck aria-label="Verified Student of the Month" title="Verified Student of the Month" className="h-4 w-4 shrink-0 fill-[#20D5EC] text-white" />}
                    </div>
                    {showClass && <p className="mt-1 text-sm text-muted-foreground">{winner.class_name}</p>}
                    <p className="mt-1 text-sm font-medium">{winner.total} points earned this {period}</p>
                  </div>
                  {isSuperAdmin ? <CertificateEditor period={period} winner={winner} start={start} end={end} schoolName={schoolName} logoUrl={logoUrl} {...(winner.class_name ? { className: winner.class_name } : {})} /> : <Button size="sm" variant="outline" className="shrink-0" onClick={() => printStudentCertificate(winner, { start, end, schoolName, logoUrl, period, ...(winner.class_name ? { className: winner.class_name } : {}) })}>Certificate</Button>}
                </div>
              ))}
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              Thank you for your effort, positive choices and contribution to our school community.
            </p>
          </div>
        </section>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">No positive behaviour totals for this {period} yet.</p>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        {rows.map((r) => (
          <div key={r.student_id} className={`flex items-center gap-4 border-b px-5 py-3 last:border-b-0 ${mine.has(r.student_id) ? "bg-accent/40" : ""}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${r.rank <= 3 && r.total > 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {r.rank}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex min-w-0 items-center gap-1.5 font-medium">
                <span className="truncate">{r.full_name}{verifiedWinnerId === r.student_id && <VerificationTick kind="student" />}</span>
                {monthlyWinnerIds.has(r.student_id) && <BadgeCheck aria-label="Verified Student of the Month" title="Verified Student of the Month" className="h-3.5 w-3.5 shrink-0 fill-[#20D5EC] text-white" />}
                {mine.has(r.student_id) && <span className="text-xs font-semibold text-primary">Your child</span>}
              </p>
              {showClass && <p className="text-xs text-muted-foreground">{r.class_name}</p>}
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, (r.total / maximum) * 100))}%` }} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold">{r.total}</p>
              <p className="text-xs text-muted-foreground">{r.sessions} {r.sessions === 1 ? "session" : "sessions"}</p>
              {r.deducted > 0 && <p className="text-xs font-semibold text-destructive">−{r.deducted} deducted</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChildMarks({ kids, start }: { kids: { id: string; full_name: string }[]; start: string }) {
  const days = weekDays(start);
  const { data: marks = [] } = useQuery({
    queryKey: ["child-marks", start, kids.map((k) => k.id).join(",")],
    queryFn: async () =>
      (await supabase.from("behaviour_marks").select("student_id,date,session,points").in("student_id", kids.map((k) => k.id)).gte("date", start).lte("date", addDays(start, 4))).data ?? [],
  });
  const sessions = Array.from({ length: SESSIONS_PER_DAY }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">My children's marks this week</h2>
      {kids.map((k) => (
        <div key={k.id} className="overflow-x-auto rounded-xl border bg-card">
          <p className="px-5 pt-4 font-semibold">{k.full_name}</p>
          <table className="mt-2 w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-5 py-2 text-left font-medium">Day</th>
                {sessions.map((s) => <th key={s} className="px-2 py-2 text-center font-medium">S{s}</th>)}
                <th className="px-5 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const dayMarks = marks.filter((m) => m.student_id === k.id && m.date === d);
                return (
                  <tr key={d} className="border-b last:border-b-0">
                    <td className="px-5 py-2">{formatDay(d)}</td>
                    {sessions.map((s) => (
                      <td key={s} className="px-2 py-2 text-center">{dayMarks.find((m) => m.session === s)?.points ?? "–"}</td>
                    ))}
                    <td className="px-5 py-2 text-right font-bold">{dayMarks.reduce((t, m) => t + m.points, 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
