import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { Tables } from "@/integrations/supabase/types";

// Keep the legacy type for old views; parent roles are never granted access.
export type Role = "admin" | "teacher" | "parent";

export async function getStaffIdentity(): Promise<{
  user: User;
  role: Role | null;
  isSuperAdmin: boolean;
  profile: Tables<"profiles"> | null;
} | null> {
  const { data: identity, error: identityError } = await supabase.auth.getUser();
  if (!identity.user) {
    if (identityError && identityError.name !== "AuthSessionMissingError") throw identityError;
    return null;
  }
  const user = identity.user;
  const { data: allowed, error: accessError } = await supabase.rpc("staff_has_access", { _user_id: user.id });
  if (accessError) throw accessError;
  if (!allowed) return { user, role: null, isSuperAdmin: false, profile: null };

  const [roles, profile] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
  ]);
  if (roles.error) throw roles.error;
  if (profile.error) throw profile.error;
  const list = (roles.data ?? []).map((row) => row.role);
  const isSuperAdmin = list.includes("super_admin");
  const role: Role | null = isSuperAdmin || list.includes("admin") ? "admin" : list.includes("teacher") ? "teacher" : null;
  return { user, role, isSuperAdmin, profile: profile.data };
}