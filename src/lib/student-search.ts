import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const STUDENT_SEARCH_LIMIT = 20;

export function studentNamePattern(value: string): string {
  // Treat SQL LIKE wildcard characters as literal parts of the student's name.
  return `%${value.trim().replace(/[\\%_]/g, "\\$&")}%`;
}

export function studentSearchOptions(value: string) {
  const term = value.trim();
  return queryOptions({
    queryKey: ["quick-student-search", term],
    enabled: term.length >= 2,
    retry: 1,
    gcTime: 60_000,
    queryFn: async ({ signal }) => {
      if (term.length < 2) return { students: [], hasMore: false };
      // Use the signed-in client: existing student and class RLS applies.
      const { data, error } = await supabase.from("students")
        .select("id,full_name,class_id,classes(name)")
        .ilike("full_name", studentNamePattern(term))
        .order("full_name").order("id")
        .limit(STUDENT_SEARCH_LIMIT + 1)
        .abortSignal(signal);
      if (error) throw new Error("Student search is unavailable. Please try again.");
      const rows = data ?? [];
      return { students: rows.slice(0, STUDENT_SEARCH_LIMIT), hasMore: rows.length > STUDENT_SEARCH_LIMIT };
    },
  });
}