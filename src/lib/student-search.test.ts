import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";

const mocks = vi.hoisted(() => ({ from: vi.fn(), select: vi.fn(), ilike: vi.fn(), order: vi.fn(), limit: vi.fn(), abortSignal: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { studentNamePattern, studentSearchOptions } from "./student-search";

describe("Quick student search", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    const chain = { select: mocks.select, ilike: mocks.ilike, order: mocks.order, limit: mocks.limit, abortSignal: mocks.abortSignal };
    mocks.from.mockReturnValue(chain);
    for (const fn of [mocks.select, mocks.ilike, mocks.order, mocks.limit]) fn.mockReturnValue(chain);
    mocks.abortSignal.mockResolvedValue({ data: [], error: null });
  });

  it("finds a name substring and includes the student's class for navigation", async () => {
    const student = { id: "student-1", full_name: "Ama Mensah", class_id: "class-1", classes: { name: "Year 3" } };
    mocks.abortSignal.mockResolvedValue({ data: [student], error: null });
    const result = await new QueryClient().fetchQuery(studentSearchOptions(" Ama "));
    expect(result.students).toEqual([student]);
    expect(mocks.ilike).toHaveBeenCalledWith("full_name", "%Ama%");
    expect(mocks.select).toHaveBeenCalledWith("id,full_name,class_id,classes(name)");
  });

  it("does not load the school roster for an empty or one-character search", async () => {
    await new QueryClient().fetchQuery(studentSearchOptions(" A "));
    expect(mocks.from).not.toHaveBeenCalled();
    expect(studentSearchOptions("").enabled).toBe(false);
  });

  it("searches wildcard characters literally rather than matching all students", () => {
    expect(studentNamePattern("100%_\\")).toBe("%100\\%\\_\\\\%");
  });

  it("limits results and asks for a more specific search when more names match", async () => {
    const rows = Array.from({ length: 21 }, (_, i) => ({ id: `student-${i}` }));
    mocks.abortSignal.mockResolvedValue({ data: rows, error: null });
    const result = await new QueryClient().fetchQuery(studentSearchOptions("Ama"));
    expect(result.students).toHaveLength(20);
    expect(result.hasMore).toBe(true);
    expect(mocks.limit).toHaveBeenCalledWith(21);
  });

  it("reports failed searches instead of claiming no students matched", async () => {
    mocks.abortSignal.mockResolvedValue({ data: null, error: { message: "Unavailable" } });
    await expect(new QueryClient().fetchQuery({ ...studentSearchOptions("Ama"), retry: false })).rejects.toThrow("Student search is unavailable");
  });
});