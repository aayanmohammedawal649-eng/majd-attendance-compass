import { createFileRoute } from "@tanstack/react-router";
import { StudentAwardsPage } from "@/components/student-awards";

export const Route = createFileRoute("/_authenticated/student-of-the-month")({
  head: () => ({ meta: [
    { title: "Student of the Month — Majd Attendance Compass" },
    { name: "description", content: "Monthly student recognition and behaviour rankings by class and across Majd International School." },
    { property: "og:title", content: "Student of the Month — Majd Attendance Compass" },
    { property: "og:description", content: "Celebrate monthly achievement with class and whole-school behaviour rankings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <StudentAwardsPage period="month" />,
});