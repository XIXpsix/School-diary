import { addDays, weekdayOf } from "./dates";
import { BELLS, HOLIDAYS, SCHEDULE, SCHOOL_NAME, TERM, byId } from "./seed";
import type { ScheduleSlot } from "./types";

/** Первая дата учебного периода, приходящаяся на данный день недели. */
export function firstDateForWeekday(start: string, weekday: number): string {
  let d = start;
  while (weekdayOf(d) !== weekday) d = addDays(d, 1);
  return d;
}

function stamp(date: string, time: string): string {
  return `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
}

function esc(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 60) {
    parts.push(rest.slice(0, 60));
    rest = rest.slice(60);
  }
  parts.push(rest);
  return parts.join("\r\n ");
}

export function slotTitle(slot: ScheduleSlot): string {
  return `${byId.subject(slot.subjectId).name} — ${byId.klass(slot.classId).name}`;
}

export function slotDetails(slot: ScheduleSlot): string {
  return `Учитель: ${byId.teacher(slot.teacherId).fullName}\nКабинет: ${slot.room}\n${SCHOOL_NAME}`;
}

export const RRULE_UNTIL = `${TERM.end.replaceAll("-", "")}T235959Z`;

/** Файл iCalendar (RFC 5545) с еженедельно повторяющимися уроками до конца периода. */
export function buildIcs(slots: ScheduleSlot[], calendarName: string): string {
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gimnaziya16//AttendanceJournal//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(calendarName)}`,
  ];
  for (const slot of slots) {
    const date = firstDateForWeekday(TERM.start, slot.weekday);
    const bell = BELLS[slot.period] ?? { start: "08:30", end: "09:15" };
    const exdates = HOLIDAYS.filter((h) => weekdayOf(h) === slot.weekday).map((h) =>
      stamp(h, bell.start),
    );
    lines.push(
      "BEGIN:VEVENT",
      `UID:${slot.id}@gimnaziya16.school`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(date, bell.start)}`,
      `DTEND:${stamp(date, bell.end)}`,
      `RRULE:FREQ=WEEKLY;UNTIL=${RRULE_UNTIL}`,
      ...(exdates.length ? [`EXDATE:${exdates.join(",")}`] : []),
      `SUMMARY:${esc(`${slot.period}. ${slotTitle(slot)}`)}`,
      `LOCATION:${esc(slot.room)}`,
      `DESCRIPTION:${esc(slotDetails(slot))}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Ссылка «Добавить в Google Календарь» для повторяющегося урока. */
export function googleCalendarUrl(slot: ScheduleSlot, fromDate?: string): string {
  const date = fromDate ?? firstDateForWeekday(TERM.start, slot.weekday);
  const bell = BELLS[slot.period] ?? { start: "08:30", end: "09:15" };
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${slot.period}. ${slotTitle(slot)}`,
    dates: `${stamp(date, bell.start)}/${stamp(date, bell.end)}`,
    details: slotDetails(slot),
    location: slot.room,
    recur: `RRULE:FREQ=WEEKLY;UNTIL=${RRULE_UNTIL}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Слоты по идентификатору класса или учителя (для подписки). */
export function slotsForCalendarId(
  id: string,
  customSlots?: ScheduleSlot[],
): { slots: ScheduleSlot[]; name: string } | null {
  const allSlots = customSlots ?? SCHEDULE;
  if (id.startsWith("t-")) {
    const t = byId.teacher(id);
    if (!t) return null;
    return { slots: allSlots.filter((s) => s.teacherId === id), name: `Уроки: ${t.fullName}` };
  }
  const k = byId.klass(id);
  if (!k) return null;
  return { slots: allSlots.filter((s) => s.classId === id), name: `Расписание ${k.name}` };
}
