/** Parent contact rules: Ghana phone numbers, message wording and WhatsApp/email links. */
export const SCHOOL_NAME = "Majd International School";

/**
 * Normalises a phone number to +E.164. Ghana local numbers (0241234567, 241234567,
 * 233241234567) become +233XXXXXXXXX; numbers starting with + or 00 are kept as
 * foreign numbers. Returns null when empty, undefined when invalid.
 */
export function normalizePhone(raw: string): string | null | undefined {
  let t = raw.trim().replace(/[\s\-().]/g, "");
  if (t === "") return null;
  if (t.startsWith("00")) t = "+" + t.slice(2);
  if (t.startsWith("+")) return /^\+[1-9]\d{7,14}$/.test(t) ? t : undefined;
  if (!/^\d+$/.test(t)) return undefined;
  if (t.length === 10 && t.startsWith("0")) return "+233" + t.slice(1);
  if (t.length === 9 && !t.startsWith("0")) return "+233" + t;
  if (t.length === 12 && t.startsWith("233")) return "+" + t;
  return undefined;
}

/** ISO date (YYYY-MM-DD) -> DD/MM/YYYY. */
export function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function behaviourMessage(o: { parent: string; student: string; date: string; lesson?: string | null; reason: string; points: number }) {
  const when = o.lesson ? `on ${formatDate(o.date)} during ${o.lesson}` : `on ${formatDate(o.date)}`;
  const pts = o.points > 0 ? ` As a result, ${o.points} behaviour point${o.points === 1 ? " was" : "s were"} deducted.` : "";
  return `Dear ${o.parent},\n\nWe would like to inform you that ${o.student} was involved in a behaviour incident ${when}: ${o.reason.trim().replace(/\.$/, "")}.${pts}\n\nWe kindly ask you to discuss this with your child. Please contact the school if you have any questions.\n\nKind regards,\n${SCHOOL_NAME}`;
}

export function absenceMessage(o: { parent: string; student: string; date: string; lesson?: string | null }) {
  const what = o.lesson ? `absent from ${o.lesson}` : "absent from school";
  return `Dear ${o.parent},\n\nThis is to inform you that ${o.student} was marked ${what} on ${formatDate(o.date)}. If you were not aware of this absence, please contact the school.\n\nKind regards,\n${SCHOOL_NAME}`;
}

/** Opens WhatsApp (app or web) with the message ready; the staff member presses send. */
export function whatsappLink(phone: string, text: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function emailLink(email: string, subject: string, body: string) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
