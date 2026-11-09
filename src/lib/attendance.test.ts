import { describe, it, expect } from "vitest";
import { summarize, toCsv } from "./attendance";

describe("attendance rules", () => {
  it("counts late as attended in the percentage", () => {
    expect(summarize(["present", "late", "absent", "absent"]).rate).toBe(50);
  });
  it("gives 0% when nothing is marked", () => {
    expect(summarize([]).rate).toBe(0);
  });
  it("escapes commas in CSV", () => {
    expect(toCsv([["Ali, Omar", 1]])).toBe('"Ali, Omar",1');
  });
});
