import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), remove: vi.fn(), eq: vi.fn(), select: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { deleteHistoryMessage } from "./notification-history";

describe("Parent message deletion", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.from.mockReturnValue({ delete: mocks.remove });
    mocks.remove.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ select: mocks.select });
  });

  it("deletes only the selected message and verifies its removal", async () => {
    mocks.select.mockResolvedValue({ data: [{ id: "message-id" }], error: null });
    await expect(deleteHistoryMessage("message-id")).resolves.toBeUndefined();
    expect(mocks.from).toHaveBeenCalledWith("notifications");
    expect(mocks.eq).toHaveBeenCalledWith("id", "message-id");
    expect(mocks.select).toHaveBeenCalledWith("id");
  });

  it("does not report success when permissions hide the row", async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    await expect(deleteHistoryMessage("message-id")).rejects.toThrow("The message was not deleted.");
  });

  it("does not report success when deletion fails", async () => {
    mocks.select.mockResolvedValue({ data: null, error: { message: "permission denied" } });
    await expect(deleteHistoryMessage("message-id")).rejects.toThrow("could not be deleted");
  });
});