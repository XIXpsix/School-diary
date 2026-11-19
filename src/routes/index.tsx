import { createFileRoute } from "@tanstack/react-router";

import {
  AdminDashboard,
  ClassTeacherDashboard,
  ParentDashboard,
  StudentDashboard,
  TeacherDashboard,
} from "@/components/school/dashboards";
import { useSchoolState } from "@/lib/school/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Кабинет — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Личный кабинет учителя, классного руководителя, завуча, родителя и ученика: посещаемость и пропуски.",
      },
      { property: "og:title", content: "Кабинет — Школьный журнал посещаемости" },
      {
        property: "og:description",
        content: "Личные кабинеты пяти ролей школьного журнала посещаемости.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { actor } = useSchoolState();
  switch (actor.role) {
    case "teacher":
      return <TeacherDashboard actor={actor} />;
    case "classTeacher":
      return <ClassTeacherDashboard actor={actor} />;
    case "admin":
      return <AdminDashboard />;
    case "parent":
      return <ParentDashboard actor={actor} />;
    case "student":
      return <StudentDashboard actor={actor} />;
  }
}
