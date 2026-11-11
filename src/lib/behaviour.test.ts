import { describe, it, expect } from "vitest";
import { MAX_WEEKLY, netTotal, parseDeduction, parsePoints, rankLeaderboard, studentsOfWeek, weekRange } from "./behaviour";

describe("behaviour rules", () => {
  it("allows a maximum of 20 points per session", () => {
    expect(parsePoints("20")).toBe(20);
    expect(parsePoints("21")).toBeUndefined();
    expect(parsePoints("0")).toBe(0);
    expect(parsePoints("")).toBeNull();
  });
  it("caps a week at 20 points x 6 sessions x 5 days", () => {
    expect(MAX_WEEKLY).toBe(600);
  });
  it("uses a Monday to Friday school week", () => {
    expect(weekRange("2026-11-11")).toEqual({ start: "2026-11-09", end: "2026-11-13" }); // Wednesday
    expect(weekRange("2026-11-15")).toEqual({ start: "2026-11-09", end: "2026-11-13" }); // Sunday
  });
  it("ranks by total and shares first place on a tie", () => {
    const ranked = rankLeaderboard([
      { full_name: "Bilal", total: 90 },
      { full_name: "Amina", total: 120 },
      { full_name: "Zaid", total: 120 },
    ]);
    expect(ranked.map((r) => [r.full_name, r.rank])).toEqual([["Amina", 1], ["Zaid", 1], ["Bilal", 3]]);
    expect(studentsOfWeek(ranked).map((r) => r.full_name)).toEqual(["Amina", "Zaid"]);
  });
  it("has no student of the week when nobody has points", () => {
    expect(studentsOfWeek(rankLeaderboard([{ full_name: "A", total: 0 }]))).toEqual([]);
  });
  it("deducts between 1 and 20 points for misbehaviour", () => {
    expect(parseDeduction("5")).toBe(5);
    expect(parseDeduction("20")).toBe(20);
    expect(parseDeduction("0")).toBeUndefined();
    expect(parseDeduction("21")).toBeUndefined();
    expect(parseDeduction("")).toBeUndefined();
  });
  it("subtracts deductions from the total", () => {
    expect(netTotal(100, 15)).toBe(85);
  });
});
