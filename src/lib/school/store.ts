import { useSyncExternalStore } from "react";

import { recordKey, seededStatus } from "./attendance";
import { addDays, toIso } from "./dates";
import { lessonsOnDate } from "./lessons";
import type { Actor } from "./permissions";
import { SCHEDULE, TERM } from "./seed";
import type { AttendanceStatus, CustomUser, ExcuseRequest, Lesson, ScheduleSlot } from "./types";

function computeToday(): string {
  const real = toIso(new Date());
  if (real < TERM.start) return TERM.start;
  if (real > TERM.end) return TERM.end;
  return real;
}

/** «Сегодня» в рамках учебного периода. */
export const TODAY = computeToday();

export interface SchoolState {
  overrides: Record<string, AttendanceStatus>;
  requests: ExcuseRequest[];
  actor: Actor;
  schedule: ScheduleSlot[];
  customUsers: CustomUser[];
}

const STORAGE_KEY = "attendance-journal-v1";

function demoRequest(): ExcuseRequest[] {
  const studentId = "7b-s7";
  for (let i = 1; i < 20; i++) {
    const date = addDays(TODAY, -i);
    const lessons = lessonsOnDate(date, (s) => s.classId === "7b");
    const absent = lessons.filter((l) => seededStatus(l, studentId) === "absent");
    if (absent.length) {
      return [
        {
          id: "req-demo-1",
          studentId,
          lessonIds: absent.map((l) => l.id),
          date,
          reason: "Был на приёме у врача-ортодонта, справка из поликлиники № 3 приложена.",
          createdAt: date,
          state: "pending",
        },
      ];
    }
  }
  return [];
}

function initialUsers(): CustomUser[] {
  return [
    {
      id: "u-admin",
      fullName: "Белова Наталья Ивановна",
      email: "admin@gimnaziya16.school",
      role: "admin",
      inviteCode: "ADM-BEL-26",
      isRegistered: true,
      createdAt: "2026-09-01",
    },
    {
      id: "u-ivanova",
      fullName: "Иванова Мария Петровна",
      email: "m.ivanova@gimnaziya16.school",
      role: "teacher",
      inviteCode: "T-IVAN-26",
      isRegistered: true,
      classId: "7b",
      subjectIds: ["math"],
      createdAt: "2026-09-01",
    },
    {
      id: "u-smirnov",
      fullName: "Смирнов Алексей Игоревич",
      email: "a.smirnov@gimnaziya16.school",
      role: "classTeacher",
      inviteCode: "CT-SMIR-26",
      isRegistered: true,
      classId: "9v",
      subjectIds: ["rus", "lit"],
      createdAt: "2026-09-01",
    },
    {
      id: "u-parent-morozov",
      fullName: "Морозова Елена (мама Даниила)",
      email: "morozova.parent@mail.ru",
      role: "parent",
      inviteCode: "P-MOROZ-26",
      isRegistered: true,
      studentId: "7b-s1",
      createdAt: "2026-09-01",
    },
    {
      id: "u-student-morozov",
      fullName: "Морозов Даниил (7 «Б»)",
      email: "d.morozov@school16.ru",
      role: "student",
      inviteCode: "S-MOROZ-26",
      isRegistered: true,
      classId: "7b",
      createdAt: "2026-09-01",
    },
  ];
}

function initialState(): SchoolState {
  return {
    overrides: {},
    requests: demoRequest(),
    actor: { role: "teacher", personId: "t-ivanova" },
    schedule: [...SCHEDULE],
    customUsers: initialUsers(),
  };
}

const SERVER_STATE = initialState();
let state: SchoolState = SERVER_STATE;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SchoolState>;
      state = {
        ...SERVER_STATE,
        ...parsed,
        schedule:
          Array.isArray(parsed.schedule) && parsed.schedule.length ? parsed.schedule : [...SCHEDULE],
        customUsers:
          Array.isArray(parsed.customUsers) && parsed.customUsers.length
            ? parsed.customUsers
            : initialUsers(),
      };
    }
  } catch {
    state = SERVER_STATE;
  }
}

function setState(updater: (s: SchoolState) => SchoolState) {
  state = updater(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* хранилище недоступно — работаем в памяти */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSchoolState(): SchoolState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER_STATE,
  );
}

/** Статус ученика на уроке: ручная отметка, иначе демо-данные для прошедших дней. */
export function getStatus(
  s: SchoolState,
  lesson: Lesson,
  studentId: string,
): AttendanceStatus | undefined {
  const o = s.overrides[recordKey(lesson.id, studentId)];
  if (o) return o;
  if (lesson.date < TODAY) return seededStatus(lesson, studentId);
  return undefined;
}

export const actions = {
  setActor(actor: Actor) {
    setState((s) => ({ ...s, actor }));
  },
  setStatus(lessonId: string, studentId: string, status: AttendanceStatus) {
    setState((s) => ({
      ...s,
      overrides: { ...s.overrides, [recordKey(lessonId, studentId)]: status },
    }));
  },
  setMany(entries: Array<{ lessonId: string; studentId: string; status: AttendanceStatus }>) {
    setState((s) => {
      const overrides = { ...s.overrides };
      for (const e of entries) overrides[recordKey(e.lessonId, e.studentId)] = e.status;
      return { ...s, overrides };
    });
  },
  submitExcuse(req: Omit<ExcuseRequest, "id" | "createdAt" | "state">) {
    setState((s) => ({
      ...s,
      requests: [
        { ...req, id: `req-${Date.now()}`, createdAt: TODAY, state: "pending" },
        ...s.requests,
      ],
    }));
  },
  resolveExcuse(id: string, approve: boolean) {
    setState((s) => {
      const req = s.requests.find((r) => r.id === id);
      if (!req) return s;
      const overrides = { ...s.overrides };
      if (approve) {
        for (const l of req.lessonIds) overrides[recordKey(l, req.studentId)] = "excused";
      }
      return {
        ...s,
        overrides,
        requests: s.requests.map((r) =>
          r.id === id ? { ...r, state: approve ? "approved" : "rejected" } : r,
        ),
      };
    });
  },
  moveScheduleSlot(slotId: string, targetWeekday: number, targetPeriod: number) {
    setState((s) => {
      const current = s.schedule.find((x) => x.id === slotId);
      if (!current) return s;
      const occupant = s.schedule.find(
        (x) =>
          x.classId === current.classId &&
          x.weekday === targetWeekday &&
          x.period === targetPeriod &&
          x.id !== slotId,
      );
      return {
        ...s,
        schedule: s.schedule.map((item) => {
          if (item.id === slotId) {
            return { ...item, weekday: targetWeekday, period: targetPeriod };
          }
          if (occupant && item.id === occupant.id) {
            return { ...item, weekday: current.weekday, period: current.period };
          }
          return item;
        }),
      };
    });
  },
  deleteScheduleSlot(slotId: string) {
    setState((s) => ({
      ...s,
      schedule: s.schedule.filter((x) => x.id !== slotId),
    }));
  },
  addScheduleSlot(slot: Omit<ScheduleSlot, "id">) {
    setState((s) => {
      const id = `${slot.classId}-${slot.weekday}-${slot.period}-${Date.now()}`;
      const filtered = s.schedule.filter(
        (x) =>
          !(x.classId === slot.classId && x.weekday === slot.weekday && x.period === slot.period),
      );
      return {
        ...s,
        schedule: [...filtered, { ...slot, id }],
      };
    });
  },
  resetSchedule() {
    setState((s) => ({
      ...s,
      schedule: [...SCHEDULE],
    }));
  },
  createUser(
    user: Omit<CustomUser, "id" | "inviteCode" | "isRegistered" | "createdAt">,
  ): CustomUser {
    const randomCode = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
    const newUser: CustomUser = {
      ...user,
      id: `usr-${Date.now()}`,
      inviteCode: randomCode,
      isRegistered: false,
      createdAt: TODAY,
    };
    setState((s) => ({
      ...s,
      customUsers: [newUser, ...s.customUsers],
    }));
    return newUser;
  },
  registerWithCode(email: string, inviteCode: string): boolean {
    let success = false;
    setState((s) => {
      const match = s.customUsers.find(
        (u) =>
          u.email.toLowerCase() === email.trim().toLowerCase() &&
          u.inviteCode.trim().toUpperCase() === inviteCode.trim().toUpperCase(),
      );
      if (!match) return s;
      success = true;
      return {
        ...s,
        customUsers: s.customUsers.map((u) => (u.id === match.id ? { ...u, isRegistered: true } : u)),
        actor: {
          role: match.role,
          personId:
            match.role === "teacher" || match.role === "classTeacher"
              ? "t-ivanova"
              : match.role === "admin"
                ? "admin"
                : "7b-s1",
        },
      };
    });
    return success;
  },
  deleteCustomUser(id: string) {
    setState((s) => ({
      ...s,
      customUsers: s.customUsers.filter((u) => u.id !== id),
    }));
  },
  resetDemo() {
    setState(() => initialState());
  },
  downloadBackup() {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `school-journal-backup-${TODAY}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
  importBackup(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString) as Partial<SchoolState>;
      if (!parsed || typeof parsed !== "object") return false;
      setState((prev) => ({
        ...prev,
        overrides:
          parsed.overrides && typeof parsed.overrides === "object"
            ? (parsed.overrides as Record<string, AttendanceStatus>)
            : prev.overrides,
        requests: Array.isArray(parsed.requests) ? parsed.requests : prev.requests,
        actor:
          parsed.actor && typeof parsed.actor === "object" ? (parsed.actor as Actor) : prev.actor,
        schedule:
          Array.isArray(parsed.schedule) && parsed.schedule.length ? parsed.schedule : prev.schedule,
        customUsers:
          Array.isArray(parsed.customUsers) && parsed.customUsers.length
            ? parsed.customUsers
            : prev.customUsers,
      }));
      return true;
    } catch {
      return false;
    }
  },
};
