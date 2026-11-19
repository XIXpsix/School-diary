export type AttendanceStatus = "present" | "absent" | "excused" | "late";

export type Role = "teacher" | "classTeacher" | "admin" | "parent" | "student";

export interface Subject {
  id: string;
  name: string;
  short: string;
}

export interface Teacher {
  id: string;
  fullName: string;
  subjectIds: string[];
  homeroomClassId?: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  homeroomTeacherId: string;
}

export interface Student {
  id: string;
  fullName: string;
  classId: string;
  parentName: string;
}

/** Повторяющийся слот расписания (день недели + номер урока). */
export interface ScheduleSlot {
  id: string;
  classId: string;
  weekday: number; // 1 = понедельник … 5 = пятница
  period: number; // 1…7
  subjectId: string;
  teacherId: string;
  room: string;
}

/** Конкретный урок в конкретную дату. */
export interface Lesson {
  id: string; // `${slotId}@${date}`
  slotId: string;
  date: string; // YYYY-MM-DD
  classId: string;
  subjectId: string;
  teacherId: string;
  period: number;
  room: string;
}

export interface ExcuseRequest {
  id: string;
  studentId: string;
  lessonIds: string[];
  date: string;
  reason: string;
  createdAt: string;
  state: "pending" | "approved" | "rejected";
}

export interface StatusCounts {
  present: number;
  late: number;
  excused: number;
  absent: number;
  total: number;
}

export interface CustomUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  inviteCode: string;
  isRegistered: boolean;
  classId?: string | undefined;
  subjectIds?: string[] | undefined;
  studentId?: string | undefined;
  createdAt: string;
}
