import { CLASSES, STUDENTS, TEACHERS } from "./seed";
import type { AttendanceStatus, Lesson, Role } from "./types";

export interface Actor {
  role: Role;
  /** teacherId для учителей, studentId для родителя/ученика, "admin" для завуча */
  personId: string;
}

export const ROLE_META: Record<Role, { label: string; goal: string }> = {
  teacher: {
    label: "Учитель-предметник",
    goal: "Быстро отметить присутствующих на своём уроке и видеть пропуски по своему предмету",
  },
  classTeacher: {
    label: "Классный руководитель",
    goal: "Контролировать посещаемость класса, подтверждать справки, работать с группой риска",
  },
  admin: {
    label: "Завуч / Администрация",
    goal: "Видеть сводные ведомости по школе, анализировать прогулы, управлять расписанием",
  },
  parent: {
    label: "Родитель",
    goal: "Узнавать о пропусках ребёнка вовремя и подавать справки об уважительной причине",
  },
  student: {
    label: "Ученик",
    goal: "Видеть своё расписание и свою посещаемость по предметам",
  },
};

/** Классы, которые актор может видеть. */
export function visibleClassIds(actor: Actor): string[] {
  switch (actor.role) {
    case "admin":
      return CLASSES.map((c) => c.id);
    case "classTeacher": {
      const t = TEACHERS.find((t) => t.id === actor.personId);
      return t?.homeroomClassId ? [t.homeroomClassId] : [];
    }
    case "teacher":
      return CLASSES.map((c) => c.id); // видит классы, где ведёт уроки (фильтр по предмету — в журнале)
    case "parent":
    case "student": {
      const s = STUDENTS.find((s) => s.id === actor.personId);
      return s ? [s.classId] : [];
    }
  }
}

/** Может ли актор видеть отметки конкретного ученика. */
export function canViewStudent(actor: Actor, studentId: string): boolean {
  if (actor.role === "parent" || actor.role === "student") return actor.personId === studentId;
  const s = STUDENTS.find((s) => s.id === studentId);
  return !!s && visibleClassIds(actor).includes(s.classId);
}

/**
 * Правило редактирования отметок:
 *  - учитель-предметник — только на своих уроках и только в день урока или раньше (не в будущем);
 *  - классный руководитель — любые уроки своего класса;
 *  - завуч — любые уроки;
 *  - родитель и ученик — только просмотр.
 * Статус «Уважительная причина» ставят классный руководитель и завуч (по справке).
 */
export function canEditLesson(actor: Actor, lesson: Lesson, today: string): boolean {
  if (lesson.date > today) return false;
  switch (actor.role) {
    case "teacher":
      return lesson.teacherId === actor.personId;
    case "classTeacher":
      return visibleClassIds(actor).includes(lesson.classId) || lesson.teacherId === actor.personId;
    case "admin":
      return true;
    default:
      return false;
  }
}

export function canSetStatus(actor: Actor, status: AttendanceStatus): boolean {
  if (status === "excused") return actor.role === "classTeacher" || actor.role === "admin";
  return actor.role === "teacher" || actor.role === "classTeacher" || actor.role === "admin";
}
