import { SESSIONS_PER_DAY } from "./behaviour";

export interface Lesson { session: number; name: string; start_time: string | null; end_time: string | null }

export const SESSIONS = Array.from({ length: SESSIONS_PER_DAY }, (_, i) => i + 1);

/** "08:00:00" -> "08:00". */
export const hhmm = (t: string | null) => (t ? t.slice(0, 5) : "");

export function lessonName(session: number, lessons: Lesson[]) {
  return lessons.find((l) => l.session === session)?.name || `Lesson ${session}`;
}

export function lessonTime(session: number, lessons: Lesson[]) {
  const l = lessons.find((x) => x.session === session);
  if (!l?.start_time) return "";
  return l.end_time ? `${hhmm(l.start_time)}–${hhmm(l.end_time)}` : hhmm(l.start_time);
}

/** The lesson happening at `now` ("HH:MM"), or null. */
export function currentSession(lessons: Lesson[], now: string): number | null {
  const hit = lessons.find((l) => l.start_time && l.end_time && hhmm(l.start_time) <= now && now < hhmm(l.end_time));
  return hit?.session ?? null;
}

/** Current time in Ghana (Africa/Accra) as "HH:MM". */
export function accraNow(d = new Date()) {
  return d.toLocaleTimeString("en-GB", { timeZone: "Africa/Accra", hour: "2-digit", minute: "2-digit", hour12: false });
}
