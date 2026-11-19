import { describe, expect, it } from "vitest";

import {
  attendancePercent,
  countStatuses,
  isAtRisk,
  nextStatus,
  truancyCount,
} from "@/lib/school/attendance";
import { buildIcs, firstDateForWeekday } from "@/lib/school/calendar";
import { canEditLesson, canSetStatus, canViewStudent } from "@/lib/school/permissions";
import { lessonsOnDate } from "@/lib/school/lessons";
import { SCHEDULE } from "@/lib/school/seed";

describe("Процент посещаемости", () => {
  it("опоздание считается посещением, уважительная причина и прогул — нет", () => {
    const c = countStatuses(["present", "late", "excused", "absent"]);
    expect(attendancePercent(c)).toBe(50);
  });
  it("без отметок — 100 %", () => {
    expect(attendancePercent(countStatuses([]))).toBe(100);
  });
  it("прогулы — только отсутствие без уважительной причины", () => {
    expect(truancyCount(countStatuses(["absent", "absent", "excused", "late"]))).toBe(2);
  });
  it("группа риска — посещаемость ниже 85 %", () => {
    const sixOfSeven = countStatuses([
      "present",
      "present",
      "present",
      "present",
      "present",
      "present",
      "absent",
    ]);
    expect(isAtRisk(sixOfSeven)).toBe(false); // 85.7 %
    const fiveOfSix = countStatuses([
      "present",
      "present",
      "present",
      "present",
      "present",
      "absent",
      "absent",
    ]);
    expect(isAtRisk(fiveOfSix)).toBe(true); // 71.4 %
  });
  it("быстрое выставление: цикл П → Н → О → У → П", () => {
    expect(nextStatus(undefined)).toBe("present");
    expect(nextStatus("present")).toBe("absent");
    expect(nextStatus("absent")).toBe("late");
    expect(nextStatus("late")).toBe("excused");
    expect(nextStatus("excused")).toBe("present");
  });
});

describe("Права ролей", () => {
  const today = "2026-11-19";
  const mathLesson7b = lessonsOnDate(today).find(
    (l) => l.classId === "7b" && l.subjectId === "math",
  )!;
  const bioLesson7b = lessonsOnDate(today).find(
    (l) => l.classId === "7b" && l.subjectId === "bio",
  )!;

  it("учитель отмечает только свои уроки", () => {
    expect(canEditLesson({ role: "teacher", personId: "t-ivanova" }, mathLesson7b, today)).toBe(
      true,
    );
    expect(canEditLesson({ role: "teacher", personId: "t-ivanova" }, bioLesson7b, today)).toBe(
      false,
    );
  });
  it("будущие уроки отметить нельзя", () => {
    expect(canEditLesson({ role: "admin", personId: "admin" }, mathLesson7b, "2026-11-18")).toBe(
      false,
    );
  });
  it("классный руководитель отмечает любые уроки своего класса", () => {
    expect(canEditLesson({ role: "classTeacher", personId: "t-ivanova" }, bioLesson7b, today)).toBe(
      true,
    );
  });
  it("родитель и ученик не редактируют отметки", () => {
    expect(canEditLesson({ role: "parent", personId: "7b-s1" }, mathLesson7b, today)).toBe(false);
    expect(canEditLesson({ role: "student", personId: "7b-s1" }, mathLesson7b, today)).toBe(false);
  });
  it("«уважительную причину» ставят только классный руководитель и завуч", () => {
    expect(canSetStatus({ role: "teacher", personId: "t-ivanova" }, "excused")).toBe(false);
    expect(canSetStatus({ role: "classTeacher", personId: "t-ivanova" }, "excused")).toBe(true);
    expect(canSetStatus({ role: "admin", personId: "admin" }, "excused")).toBe(true);
  });
  it("родитель видит только своего ребёнка", () => {
    expect(canViewStudent({ role: "parent", personId: "7b-s1" }, "7b-s1")).toBe(true);
    expect(canViewStudent({ role: "parent", personId: "7b-s1" }, "7b-s2")).toBe(false);
  });
});

describe("Экспорт в Google Calendar", () => {
  it("первый урок понедельника — 7 сентября 2026", () => {
    expect(firstDateForWeekday("2026-09-01", 1)).toBe("2026-09-07");
  });
  it("iCal содержит еженедельное повторение до конца периода", () => {
    const ics = buildIcs(SCHEDULE.filter((s) => s.classId === "7b").slice(0, 1), "Тест");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;UNTIL=20261225T235959Z");
    expect(ics).toContain("DTSTART:20260907T083000");
  });
});
