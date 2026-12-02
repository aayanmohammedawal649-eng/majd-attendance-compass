import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: mocks.getUser }, rpc: mocks.rpc, from: mocks.from } }));
import { getStaffIdentity } from "./staff-access";

function account(provider: string) {
  return { id: "staff-id", email: "teacher@example.com", app_metadata: { provider }, email_confirmed_at: "2026-12-02T09:00:00Z" };
}

function roles(role: string) {
  mocks.from.mockImplementation((table: string) => ({
    select: () => ({ eq: () => table === "user_roles"
      ? Promise.resolve({ data: [{ role }], error: null })
      : { maybeSingle: () => Promise.resolve({ data: { full_name: "Teacher" }, error: null }) } }),
  }));
}

describe("Approved staff access", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    roles("teacher");
  });

  it.each(["email", "google"])("denies an unapproved %s account without reading school records", async (provider) => {
    mocks.getUser.mockResolvedValue({ data: { user: account(provider) }, error: null });
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    const result = await getStaffIdentity();
    expect(result?.role).toBeNull();
    expect(result?.isSuperAdmin).toBe(false);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it.each(["email", "google"])("allows an approved %s teacher after the database checks the current email", async (provider) => {
    mocks.getUser.mockResolvedValue({ data: { user: account(provider) }, error: null });
    expect((await getStaffIdentity())?.role).toBe("teacher");
    expect(mocks.rpc).toHaveBeenCalledWith("staff_has_access", { _user_id: "staff-id" });
  });

  it("keeps the existing super admin able to manage approved emails", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: account("google") }, error: null });
    roles("super_admin");
    expect(await getStaffIdentity()).toMatchObject({ role: "admin", isSuperAdmin: true });
  });

  it("does not accept an old admin role after approval is revoked", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: account("google") }, error: null });
    roles("admin");
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    expect((await getStaffIdentity())?.role).toBeNull();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("never grants parent access", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: account("email") }, error: null });
    roles("parent");
    expect((await getStaffIdentity())?.role).toBeNull();
  });

  it("fails closed when the approval check fails", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: account("google") }, error: null });
    mocks.rpc.mockResolvedValue({ data: null, error: new Error("Approval unavailable") });
    await expect(getStaffIdentity()).rejects.toThrow("Approval unavailable");
    expect(mocks.from).not.toHaveBeenCalled();
  });
});