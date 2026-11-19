import type { SchoolClass, ScheduleSlot, Student, Subject, Teacher } from "./types";

export const SCHOOL_NAME = "Гимназия № 16";

/** Учебный период (первое и второе полугодие до зимних каникул). */
export const TERM = { start: "2026-09-01", end: "2026-12-25" };

/** Каникулы — уроков нет. */
export const HOLIDAYS: string[] = [
  "2026-11-02",
  "2026-11-03",
  "2026-11-04",
  "2026-11-05",
  "2026-11-06",
];

export const BELLS: Record<number, { start: string; end: string }> = {
  1: { start: "08:30", end: "09:15" },
  2: { start: "09:25", end: "10:10" },
  3: { start: "10:30", end: "11:15" },
  4: { start: "11:35", end: "12:20" },
  5: { start: "12:30", end: "13:15" },
  6: { start: "13:25", end: "14:10" },
  7: { start: "14:20", end: "15:05" },
};

/** Опоздание — приход позже звонка более чем на это число минут (см. SRS, проблема A-02). */
export const LATE_THRESHOLD_MIN = 5;

export const SUBJECTS: Subject[] = [
  { id: "math", name: "Математика", short: "Мат" },
  { id: "rus", name: "Русский язык", short: "Рус" },
  { id: "lit", name: "Литература", short: "Лит" },
  { id: "eng", name: "Английский язык", short: "Англ" },
  { id: "hist", name: "История", short: "Ист" },
  { id: "phys", name: "Физика", short: "Физ" },
  { id: "bio", name: "Биология", short: "Био" },
  { id: "pe", name: "Физкультура", short: "Физк" },
  { id: "inf", name: "Информатика", short: "Инф" },
];

export const TEACHERS: Teacher[] = [
  {
    id: "t-ivanova",
    fullName: "Иванова Мария Петровна",
    subjectIds: ["math"],
    homeroomClassId: "7b",
  },
  {
    id: "t-smirnov",
    fullName: "Смирнов Алексей Игоревич",
    subjectIds: ["rus", "lit"],
    homeroomClassId: "9v",
  },
  {
    id: "t-kuznetsova",
    fullName: "Кузнецова Ольга Викторовна",
    subjectIds: ["hist"],
    homeroomClassId: "5a",
  },
  { id: "t-petrov", fullName: "Петров Сергей Николаевич", subjectIds: ["phys", "inf"] },
  { id: "t-orlova", fullName: "Орлова Анна Дмитриевна", subjectIds: ["eng"] },
  { id: "t-volkov", fullName: "Волков Игорь Андреевич", subjectIds: ["pe"] },
  { id: "t-sokolova", fullName: "Соколова Елена Сергеевна", subjectIds: ["bio"] },
];

export const ADMIN = {
  id: "admin",
  fullName: "Белова Наталья Ивановна",
  title: "Заместитель директора по УВР",
};

export const CLASSES: SchoolClass[] = [
  { id: "5a", name: "5 «А»", homeroomTeacherId: "t-kuznetsova" },
  { id: "7b", name: "7 «Б»", homeroomTeacherId: "t-ivanova" },
  { id: "9v", name: "9 «В»", homeroomTeacherId: "t-smirnov" },
];

const NAMES: Record<string, Array<[string, string]>> = {
  "5a": [
    ["Алексеев Тимофей", "Алексеева Ирина"],
    ["Борисова Полина", "Борисов Андрей"],
    ["Васильев Матвей", "Васильева Ольга"],
    ["Григорьева Ева", "Григорьев Павел"],
    ["Дмитриев Артём", "Дмитриева Светлана"],
    ["Егорова Варвара", "Егоров Николай"],
    ["Зайцев Лев", "Зайцева Марина"],
    ["Ильина София", "Ильин Роман"],
    ["Козлов Марк", "Козлова Татьяна"],
    ["Лебедева Алиса", "Лебедев Сергей"],
  ],
  "7b": [
    ["Морозов Даниил", "Морозова Елена"],
    ["Новикова Анна", "Новиков Виктор"],
    ["Павлов Кирилл", "Павлова Юлия"],
    ["Романова Виктория", "Романов Олег"],
    ["Семёнов Иван", "Семёнова Наталья"],
    ["Тарасова Мария", "Тарасов Денис"],
    ["Фёдоров Максим", "Фёдорова Анастасия"],
    ["Хохлова Дарья", "Хохлов Евгений"],
    ["Чернов Никита", "Чернова Людмила"],
    ["Шестакова Ксения", "Шестаков Илья"],
    ["Яковлев Глеб", "Яковлева Вера"],
  ],
  "9v": [
    ["Абрамов Егор", "Абрамова Галина"],
    ["Белова Екатерина", "Белов Михаил"],
    ["Гусев Александр", "Гусева Оксана"],
    ["Жукова Милана", "Жуков Константин"],
    ["Калинин Степан", "Калинина Лариса"],
    ["Медведева Ульяна", "Медведев Артур"],
    ["Орлов Владислав", "Орлова Кристина"],
    ["Попова Арина", "Попов Георгий"],
    ["Соловьёв Ярослав", "Соловьёва Инна"],
    ["Титова Злата", "Титов Вадим"],
  ],
};

export const STUDENTS: Student[] = Object.entries(NAMES).flatMap(([classId, list]) =>
  list.map(([fullName, parentName], i) => ({
    id: `${classId}-s${i + 1}`,
    fullName,
    classId,
    parentName,
  })),
);

/** Недельная сетка расписания: [weekday][period] = subjectId */
const GRID: Record<string, string[][]> = {
  "5a": [
    ["rus", "math", "eng", "hist", "pe"],
    ["math", "lit", "bio", "rus", "eng"],
    ["rus", "math", "hist", "pe", "inf"],
    ["lit", "eng", "math", "bio", "rus"],
    ["math", "rus", "hist", "pe"],
  ],
  "7b": [
    ["math", "phys", "rus", "eng", "hist", "pe"],
    ["rus", "math", "bio", "lit", "inf", "eng"],
    ["phys", "math", "rus", "hist", "pe", "lit"],
    ["eng", "math", "bio", "rus", "inf"],
    ["math", "lit", "phys", "eng", "pe", "hist"],
  ],
  "9v": [
    ["lit", "rus", "math", "phys", "eng", "hist", "inf"],
    ["math", "phys", "rus", "bio", "pe", "eng"],
    ["rus", "lit", "math", "hist", "inf", "phys"],
    ["math", "eng", "bio", "rus", "pe", "lit"],
    ["phys", "math", "hist", "eng", "rus", "bio"],
  ],
};

const ROOMS: Record<string, string> = {
  math: "204",
  rus: "112",
  lit: "112",
  eng: "305",
  hist: "210",
  phys: "301",
  bio: "215",
  pe: "Спортзал",
  inf: "Каб. 401",
};

function teacherFor(subjectId: string): string {
  const t = TEACHERS.find((t) => t.subjectIds.includes(subjectId));
  if (!t) throw new Error(`Нет учителя для предмета ${subjectId}`);
  return t.id;
}

export const SCHEDULE: ScheduleSlot[] = Object.entries(GRID).flatMap(([classId, days]) =>
  days.flatMap((periods, di) =>
    periods.map((subjectId, pi) => ({
      id: `${classId}-${di + 1}-${pi + 1}`,
      classId,
      weekday: di + 1,
      period: pi + 1,
      subjectId,
      teacherId: teacherFor(subjectId),
      room: ROOMS[subjectId] ?? "101",
    })),
  ),
);

export const byId = {
  subject: (id: string) => SUBJECTS.find((s) => s.id === id)!,
  teacher: (id: string) => TEACHERS.find((t) => t.id === id)!,
  klass: (id: string) => CLASSES.find((c) => c.id === id)!,
  student: (id: string) => STUDENTS.find((s) => s.id === id)!,
};
