export type Status = "present" | "absent" | "late";

export interface Summary {
  present: number;
  absent: number;
  late: number;
  total: number;
  /** Percentage of marked days the student attended (present or late), 0-100, rounded. */
  rate: number;
}

/** Late counts as attended; unmarked days are not counted. */
export function summarize(statuses: Status[]): Summary {
  const s = { present: 0, absent: 0, late: 0 };
  for (const st of statuses) s[st]++;
  const total = statuses.length;
  const rate = total === 0 ? 0 : Math.round(((s.present + s.late) / total) * 100);
  return { ...s, total, rate };
}

function csvCell(v: string | number) {
  const str = String(v);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function toCsv(rows: (string | number)[][]) {
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

export function downloadCsv(csv: string, filename: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
