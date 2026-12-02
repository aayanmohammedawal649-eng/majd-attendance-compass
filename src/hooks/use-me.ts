import { useQuery } from "@tanstack/react-query";
import { getStaffIdentity } from "@/lib/staff-access";
export type { Role } from "@/lib/staff-access";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: getStaffIdentity,
    refetchOnMount: "always",
  });
}
