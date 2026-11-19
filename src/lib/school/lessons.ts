import { daysBetween, weekdayOf } from "./dates";
import { HOLIDAYS, SCHEDULE, TERM } from "./seed";
import type { Lesson, ScheduleSlot } from "./types";

export function isSchoolDay(iso: string): boolean {
  return iso >= TERM.start && iso <= TERM.end && weekdayOf(iso) <= 5 && !HOLIDAYS.includes(iso);
}

export function lessonFromSlot(slot: ScheduleSlot, date: string): Lesson {
  return {
    id: `${slot.id}@${date}`,
    slotId: slot.id,
    date,
    classId: slot.classId,
    subjectId: slot.subjectId,
    teacherId: slot.teacherId,
    period: slot.period,
    room: slot.room,
  };
}

export function lessonsOnDate(
  date: string,
  filter?: (s: ScheduleSlot) => boolean,
  customSlots?: ScheduleSlot[],
): Lesson[] {
  if (!isSchoolDay(date)) return [];
  const wd = weekdayOf(date);
  const slots = customSlots ?? SCHEDULE;
  return slots
    .filter((s) => s.weekday === wd && (!filter || filter(s)))
    .sort((a, b) => a.period - b.period)
    .map((s) => lessonFromSlot(s, date));
}

export function lessonsBetween(
  from: string,
  to: string,
  filter?: (s: ScheduleSlot) => boolean,
  customSlots?: ScheduleSlot[],
): Lesson[] {
  return daysBetween(from, to).flatMap((d) => lessonsOnDate(d, filter, customSlots));
}

export function allTermLessons(customSlots?: ScheduleSlot[]): Lesson[] {
  return lessonsBetween(TERM.start, TERM.end, undefined, customSlots);
}
