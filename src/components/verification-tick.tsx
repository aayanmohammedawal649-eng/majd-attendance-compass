import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { todayISO } from "@/lib/attendance";
import { monthRange, rankLeaderboard } from "@/lib/behaviour";

type LeaderRow = { student_id: string; full_name: string; total: number; sessions: number; deducted: number };

export function useStudentOfMonthWinnerId() {
  const { start, end } = monthRange(todayISO());
  return useQuery({
    queryKey: ["student-of-month-verification", start, end],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("school_leaderboard", { _from: start, _to: end });
      if (error) throw error;
      const ranked = rankLeaderboard((data ?? []) as LeaderRow[]);
      return ranked.find((row) => row.total > 0)?.student_id ?? null;
    },
  }).data ?? null;
}

export function VerificationTick({ kind }: { kind: "student" | "super-admin" }) {
  const student = kind === "student";
  return (
    <span
      role="img"
      aria-label={student ? "Student of the Month verified" : "Ultra Verified Super Admin"}
      title={student ? "Student of the Month" : "Ultra Verified Super Admin"}
      className={`ml-1 inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full align-middle ${student ? "bg-[#20D5EC]" : "bg-[#D6A43A]"}`}
    >
      <Check aria-hidden="true" className="h-[12px] w-[12px] stroke-[3] text-white" />
    </span>
  );
}
