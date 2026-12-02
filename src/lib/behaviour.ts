/** Behaviour marks rules: shared by mark entry and leaderboards. */
export const MAX_POINTS = 20;
export const SESSIONS_PER_DAY = 6;
export const SCHOOL_DAYS = 5; // Monday to Friday
export const MAX_WEEKLY = MAX_POINTS * SESSIONS_PER_DAY * SCHOOL_DAYS;

/** Parses a typed mark. Empty -> null (no mark). Invalid -> undefined. */
export function parsePoints(raw: string): number | null | undefined {
  const t = raw.trim();
  if (t === "") return null;
  if (!/^\d+$/.test(t)) return undefined;
  const n = Number(t);
  return n >= 0 && n <= MAX_POINTS ? n : undefined;
}

function toDate(iso: string) {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function toISO(d: Date) {
  return d.toISOString().slice(0, 10);
}
export function addDays(iso: string, n: number) {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

/** School week (Monday–Friday) containing the date. Weekends belong to the week just finished. */
export function weekRange(iso: string) {
  const d = toDate(iso);
  const offset = (d.getUTCDay() + 6) % 7; // Monday = 0
  const start = addDays(iso, -offset);
  return { start, end: addDays(start, SCHOOL_DAYS - 1) };
}

export function weekDays(start: string) {
  return Array.from({ length: SCHOOL_DAYS }, (_, i) => addDays(start, i));
}

/** Calendar month, including its first and last day. */
export function monthRange(iso: string) {
  const d = toDate(iso);
  return {
    start: toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))),
    end: toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))),
  };
}

export function addMonths(iso: string, count: number) {
  const d = toDate(iso);
  return toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + count, 1)));
}

/** Maximum points across Monday–Friday sessions in a date range. */
export function maximumPointsForRange(start: string, end: string) {
  let schoolDays = 0;
  for (let day = start; day <= end; day = addDays(day, 1)) {
    const weekday = toDate(day).getUTCDay();
    if (weekday >= 1 && weekday <= SCHOOL_DAYS) schoolDays++;
  }
  return schoolDays * MAX_POINTS * SESSIONS_PER_DAY;
}

export function formatDay(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return toDate(iso).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

export type Ranked<T> = T & { rank: number };

/** Highest total first; equal totals share a rank (1, 1, 3). */
export function rankLeaderboard<T extends { total: number; full_name: string }>(rows: T[]): Ranked<T>[] {
  const sorted = [...rows].sort((a, b) => b.total - a.total || a.full_name.localeCompare(b.full_name));
  let rank = 0;
  return sorted.map((r, i) => {
    if (i === 0 || r.total !== sorted[i - 1]?.total) rank = i + 1;
    return { ...r, rank };
  });
}

/** One Student of the Week: highest net total wins. Ties are resolved by the existing alphabetical sort in rankLeaderboard. */
export function studentsOfWeek<T extends { total: number; rank: number }>(ranked: T[]) {
  const winner = ranked.find((r) => r.total > 0);
  return winner ? [winner] : [];
}

/** Misbehaviour deductions: whole points, 1 to MAX_POINTS each, always with a reason. */
export const MAX_DEDUCTION = MAX_POINTS;
export function parseDeduction(raw: string): number | undefined {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) return undefined;
  const n = Number(t);
  return n >= 1 && n <= MAX_DEDUCTION ? n : undefined;
}

/** Day/week total after deductions. */
export function netTotal(points: number, deducted: number) {
  return points - deducted;
}
