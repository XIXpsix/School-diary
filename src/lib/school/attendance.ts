import type { AttendanceStatus, Lesson, StatusCounts } from "./types";

export const STATUS_META: Record<
  AttendanceStatus,
  { label: string; mark: string; hint: string; className: string }
> = {
  present: { label: "Присутствует", mark: "✓", hint: "П", className: "status-present" },
  absent: { label: "Отсутствует", mark: "Н", hint: "Н", className: "status-absent" },
  excused: {
    label: "Уважительная причина / справка",
    mark: "У",
    hint: "У",
    className: "status-excused",
  },
  late: { label: "Опоздание", mark: "О", hint: "О", className: "status-late" },
};

export const STATUS_ORDER: AttendanceStatus[] = ["present", "absent", "late", "excused"];

/** Следующий статус при «циклическом» быстром выставлении отметки. */
export function nextStatus(current: AttendanceStatus | undefined): AttendanceStatus {
  if (!current) return "present";
  const i = STATUS_ORDER.indexOf(current);
  return STATUS_ORDER[(i + 1) % STATUS_ORDER.length] ?? "present";
}

export function emptyCounts(): StatusCounts {
  return { present: 0, late: 0, excused: 0, absent: 0, total: 0 };
}

export function addCount(c: StatusCounts, s: AttendanceStatus | undefined): StatusCounts {
  if (!s) return c;
  c[s] += 1;
  c.total += 1;
  return c;
}

export function countStatuses(list: Array<AttendanceStatus | undefined>): StatusCounts {
  return list.reduce(addCount, emptyCounts());
}

/**
 * Процент посещаемости = (присутствовал + опоздал) / все отмеченные уроки × 100.
 * Опоздание считается посещением; уважительная причина и прогул — нет.
 * Если отметок нет — 100 %.
 */
export function attendancePercent(c: StatusCounts): number {
  if (c.total === 0) return 100;
  return Math.round(((c.present + c.late) / c.total) * 1000) / 10;
}

/** Прогулы — только отсутствие без уважительной причины. */
export function truancyCount(c: StatusCounts): number {
  return c.absent;
}

/** Порог «группы риска» по посещаемости, % */
export const RISK_THRESHOLD = 85;

export function isAtRisk(c: StatusCounts): boolean {
  return c.total > 0 && attendancePercent(c) < RISK_THRESHOLD;
}

// ---------- Детерминированные демо-данные ----------

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** «Профиль» ученика: у некоторых больше пропусков, чтобы аналитика была интересной. */
const PROFILE: Record<string, number> = {
  "5a-s3": 2.2,
  "5a-s9": 3.4,
  "7b-s7": 4,
  "7b-s3": 2,
  "7b-s11": 1.8,
  "9v-s5": 3.6,
  "9v-s1": 2.4,
  "9v-s9": 2.8,
};

export function seededStatus(lesson: Lesson, studentId: string): AttendanceStatus {
  const r = hash(`${lesson.id}|${studentId}`);
  const k = PROFILE[studentId] ?? 1;
  // Целый день болезни: одинаковый для всех уроков дня
  const sick = hash(`${lesson.date}|${studentId}|sick`) < 0.018 * k;
  if (sick) return "excused";
  if (r < 0.022 * k) return "absent";
  if (r < 0.022 * k + 0.03 * Math.min(k, 2)) return "late";
  return "present";
}

export function recordKey(lessonId: string, studentId: string): string {
  return `${lessonId}::${studentId}`;
}
