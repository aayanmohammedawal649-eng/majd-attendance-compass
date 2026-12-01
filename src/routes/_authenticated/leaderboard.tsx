import { createFileRoute } from "@tanstack/react-router";
import { StudentAwardsPage } from "@/components/student-awards";

export const Route = createFileRoute("/_authenticated/leaderboard")({
  head: () => ({ meta: [
    { title: "Student of the Week — Majd Attendance Compass" },
    { name: "description", content: "Weekly student recognition and behaviour rankings by class and across Majd International School." },
    { property: "og:title", content: "Student of the Week — Majd Attendance Compass" },
    { property: "og:description", content: "Celebrate weekly achievement with class and whole-school behaviour rankings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <StudentAwardsPage period="week" />,
});
