import { useSyncExternalStore } from "react";

import { recordKey, seededStatus } from "./attendance";
import { addDays, toIso } from "./dates";
import { lessonsOnDate } from "./lessons";
import type { Actor } from "./permissions";
import { TERM } from "./seed";
import type { AttendanceStatus, ExcuseRequest, Lesson } from "./types";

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

function initialState(): SchoolState {
  return {
    overrides: {},
    requests: demoRequest(),
    actor: { role: "teacher", personId: "t-ivanova" },
  };
}

const SERVER_STATE = initialState();
let state: SchoolState = SERVER_STATE;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...SERVER_STATE, ...(JSON.parse(raw) as Partial<SchoolState>) };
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
      }));
      return true;
    } catch {
      return false;
    }
  },
};
