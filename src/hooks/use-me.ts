import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "teacher" | "parent";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const [{ data: roles }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", u.user.id),
        supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle(),
      ]);
      const list = (roles ?? []).map((r) => r.role);
      const isSuperAdmin = list.includes("super_admin");
      // No role means the email is not on the approved staff list: no access.
      const role: Role | null = list.includes("admin") || isSuperAdmin ? "admin" : list.includes("teacher") ? "teacher" : list.includes("parent") ? "parent" : null;
      return { user: u.user, role, isSuperAdmin, profile };
    },
  });
}
