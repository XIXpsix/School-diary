import { addCount, emptyCounts } from "./attendance";
import { allTermLessons } from "./lessons";
import { STUDENTS } from "./seed";
import { getStatus, type SchoolState } from "./store";
import type { Lesson, StatusCounts } from "./types";

export interface Period {
  from: string;
  to: string;
}

export function lessonsIn(period: Period, filter?: (l: Lesson) => boolean): Lesson[] {
  return allTermLessons().filter(
    (l) => l.date >= period.from && l.date <= period.to && (!filter || filter(l)),
  );
}

export function studentsOf(classId: string) {
  return STUDENTS.filter((s) => s.classId === classId);
}

/** Сводка по каждому ученику за период. */
export function countsByStudent(
  state: SchoolState,
  lessons: Lesson[],
  studentIds?: string[],
): Map<string, StatusCounts> {
  const map = new Map<string, StatusCounts>();
  const allowed = studentIds ? new Set(studentIds) : null;
  for (const l of lessons) {
    for (const s of STUDENTS) {
      if (s.classId !== l.classId) continue;
      if (allowed && !allowed.has(s.id)) continue;
      const c = map.get(s.id) ?? emptyCounts();
      addCount(c, getStatus(state, l, s.id));
      map.set(s.id, c);
    }
  }
  return map;
}

export function sumCounts(list: Iterable<StatusCounts>): StatusCounts {
  const t = emptyCounts();
  for (const c of list) {
    t.present += c.present;
    t.late += c.late;
    t.excused += c.excused;
    t.absent += c.absent;
    t.total += c.total;
  }
  return t;
}

export function countsByKey(
  state: SchoolState,
  lessons: Lesson[],
  keyOf: (l: Lesson) => string,
  studentIds?: string[],
): Map<string, StatusCounts> {
  const map = new Map<string, StatusCounts>();
  const allowed = studentIds ? new Set(studentIds) : null;
  for (const l of lessons) {
    const k = keyOf(l);
    const c = map.get(k) ?? emptyCounts();
    for (const s of STUDENTS) {
      if (s.classId !== l.classId) continue;
      if (allowed && !allowed.has(s.id)) continue;
      addCount(c, getStatus(state, l, s.id));
    }
    map.set(k, c);
  }
  return map;
}
