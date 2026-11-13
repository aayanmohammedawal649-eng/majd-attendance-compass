import { describe, it, expect } from "vitest";
import { absenceMessage, behaviourMessage, formatDate, normalizePhone, whatsappLink } from "./contact";
import { currentSession, lessonName, lessonTime } from "./lessons";

describe("Ghana phone numbers", () => {
  it("turns local 024 numbers into +233", () => {
    expect(normalizePhone("024 123 4567")).toBe("+233241234567");
    expect(normalizePhone("233241234567")).toBe("+233241234567");
    expect(normalizePhone("+233241234567")).toBe("+233241234567");
  });
  it("keeps foreign numbers", () => {
    expect(normalizePhone("+447911123456")).toBe("+447911123456");
    expect(normalizePhone("00447911123456")).toBe("+447911123456");
  });
  it("rejects invalid numbers and allows empty", () => {
    expect(normalizePhone("12345")).toBeUndefined();
    expect(normalizePhone("02412345678")).toBeUndefined();
    expect(normalizePhone("")).toBeNull();
  });
});

describe("parent messages", () => {
  it("uses DD/MM/YYYY dates", () => {
    expect(formatDate("2026-11-13")).toBe("13/11/2026");
  });
  it("signs messages from the school and names the lesson", () => {
    const m = absenceMessage({ parent: "Mrs Mensah", student: "Ama", date: "2026-11-13", lesson: "Mathematics" });
    expect(m).toContain("absent from Mathematics on 13/11/2026");
    expect(m.endsWith("Majd International School")).toBe(true);
    const b = behaviourMessage({ parent: "Mr Owusu", student: "Kofi", date: "2026-11-13", reason: "Fighting", points: 5 });
    expect(b).toContain("5 behaviour points were deducted");
  });
  it("builds WhatsApp links with digits only", () => {
    expect(whatsappLink("+233241234567", "Hi")).toBe("https://wa.me/233241234567?text=Hi");
  });
});

describe("lessons", () => {
  const lessons = [
    { session: 1, name: "Mathematics", start_time: "08:00:00", end_time: "08:45:00" },
    { session: 2, name: "English", start_time: "08:45:00", end_time: "09:30:00" },
  ];
  it("shows lesson name and time", () => {
    expect(lessonName(1, lessons)).toBe("Mathematics");
    expect(lessonName(3, lessons)).toBe("Lesson 3");
    expect(lessonTime(2, lessons)).toBe("08:45–09:30");
  });
  it("finds the lesson happening now", () => {
    expect(currentSession(lessons, "08:45")).toBe(2);
    expect(currentSession(lessons, "07:59")).toBeNull();
  });
});
