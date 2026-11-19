import { Link } from "@tanstack/react-router";
import { AlertTriangle, BellRing, Check, Clock, X } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";

import { ExcuseDialog } from "@/components/school/excuse-dialog";
import { Empty, Kpi, Panel } from "@/components/school/kpi";
import { PercentPill, StatusBadge, StatusBar } from "@/components/school/status";
import { Button } from "@/components/ui/button";
import { attendancePercent, isAtRisk, RISK_THRESHOLD } from "@/lib/school/attendance";
import { addDays, formatLong, formatShort } from "@/lib/school/dates";
import { lessonsOnDate } from "@/lib/school/lessons";
import type { Actor } from "@/lib/school/permissions";
import { ADMIN, BELLS, CLASSES, STUDENTS, TERM, byId } from "@/lib/school/seed";
import { countsByKey, countsByStudent, lessonsIn, studentsOf, sumCounts } from "@/lib/school/stats";
import { getStatus, actions, TODAY, useSchoolState, type SchoolState } from "@/lib/school/store";
import type { Lesson } from "@/lib/school/types";

const MONTH = { from: addDays(TODAY, -30), to: TODAY };
const TERM_TO_DATE = { from: TERM.start, to: TODAY };

function Greeting({ name, subtitle }: { name: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <p className="text-sm text-muted-foreground">Сегодня {formatLong(TODAY)}</p>
      <h1 className="mt-1 text-2xl font-semibold md:text-3xl">Здравствуйте, {name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function shortName(full: string) {
  const [last, first, middle] = full.split(" ");
  return middle ? `${first} ${middle}` : `${first ?? last}`;
}

function LessonRow({
  lesson,
  state,
  editable,
}: {
  lesson: Lesson;
  state: SchoolState;
  editable: boolean;
}) {
  const students = studentsOf(lesson.classId);
  const marked = students.filter((s) => getStatus(state, lesson, s.id)).length;
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="grid size-10 place-items-center rounded-md bg-secondary font-display text-lg font-semibold">
        {lesson.period}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-medium">
          {byId.subject(lesson.subjectId).name} · {byId.klass(lesson.classId).name}
        </div>
        <div className="text-xs text-muted-foreground">
          {BELLS[lesson.period]?.start}–{BELLS[lesson.period]?.end} · каб. {lesson.room} · отмечено{" "}
          {marked}/{students.length}
        </div>
      </div>
      <Button size="sm" variant={marked === students.length ? "outline" : "default"} asChild>
        <Link to="/journal" search={{ classId: lesson.classId, subjectId: lesson.subjectId }}>
          {editable ? (marked === students.length ? "Изменить" : "Отметить") : "Открыть"}
        </Link>
      </Button>
    </li>
  );
}

// ---------------- Учитель-предметник ----------------
export function TeacherDashboard({ actor }: { actor: Actor }) {
  const state = useSchoolState();
  const teacher = byId.teacher(actor.personId);
  const today = lessonsOnDate(TODAY, (s) => s.teacherId === teacher.id);
  const data = useMemo(() => {
    const lessons = lessonsIn(MONTH, (l) => l.teacherId === teacher.id);
    const total = sumCounts(countsByKey(state, lessons, () => "all").values());
    const week = lessonsIn(
      { from: addDays(TODAY, -7), to: TODAY },
      (l) => l.teacherId === teacher.id,
    );
    const misses: Array<{ lesson: Lesson; studentId: string; status: "absent" | "late" }> = [];
    for (const l of week)
      for (const s of studentsOf(l.classId)) {
        const st = getStatus(state, l, s.id);
        if (st === "absent" || st === "late")
          misses.push({ lesson: l, studentId: s.id, status: st });
      }
    misses.sort((a, b) => (a.lesson.date < b.lesson.date ? 1 : -1));
    return { total, misses, lessonsCount: lessons.length };
  }, [state, teacher.id]);

  return (
    <>
      <Greeting
        name={shortName(teacher.fullName)}
        subtitle={`Учитель: ${teacher.subjectIds.map((s) => byId.subject(s).name).join(", ")}`}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Kpi label="Уроков сегодня" value={today.length} />
        <Kpi
          label="Посещаемость за 30 дней"
          value={`${attendancePercent(data.total).toFixed(1)}%`}
          hint={`${data.lessonsCount} уроков`}
          tone="good"
        />
        <Kpi label="Пропусков без причины" value={data.total.absent} hint="за 30 дней" tone="bad" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="Мои уроки сегодня"
          description="Нажмите «Отметить», чтобы открыть журнал на сегодняшней дате"
        >
          {today.length ? (
            <ul className="divide-y">
              {today.map((l) => (
                <LessonRow key={l.id} lesson={l} state={state} editable />
              ))}
            </ul>
          ) : (
            <Empty>Сегодня у вас нет уроков.</Empty>
          )}
        </Panel>
        <Panel title="Пропуски и опоздания за неделю" description="На ваших уроках">
          {data.misses.length ? (
            <ul className="max-h-96 divide-y overflow-auto">
              {data.misses.slice(0, 25).map((m) => (
                <li
                  key={`${m.lesson.id}-${m.studentId}`}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <div>
                    <div className="font-medium">{byId.student(m.studentId).fullName}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatShort(m.lesson.date)} · {m.lesson.period} урок ·{" "}
                      {byId.subject(m.lesson.subjectId).name}, {byId.klass(m.lesson.classId).name}
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Пропусков нет — отличная неделя.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}

// ---------------- Классный руководитель ----------------
export function ClassTeacherDashboard({ actor }: { actor: Actor }) {
  const state = useSchoolState();
  const teacher = byId.teacher(actor.personId);
  const classId = teacher.homeroomClassId!;
  const klass = byId.klass(classId);
  const students = studentsOf(classId);
  const pending = state.requests.filter(
    (r) => r.state === "pending" && byId.student(r.studentId).classId === classId,
  );

  const data = useMemo(() => {
    const lessons = lessonsIn(TERM_TO_DATE, (l) => l.classId === classId);
    const byStudent = countsByStudent(state, lessons);
    const total = sumCounts(byStudent.values());
    const todayLessons = lessonsOnDate(TODAY, (s) => s.classId === classId);
    const absentToday = students
      .map((s) => ({ s, statuses: todayLessons.map((l) => getStatus(state, l, s.id)) }))
      .filter((x) => x.statuses.some((st) => st === "absent" || st === "excused"));
    return { byStudent, total, todayLessons, absentToday };
  }, [state, classId, students]);

  const risk = students.filter((s) => isAtRisk(data.byStudent.get(s.id)!));

  return (
    <>
      <Greeting
        name={shortName(teacher.fullName)}
        subtitle={`Классный руководитель ${klass.name} · ${students.length} учеников`}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Посещаемость класса"
          value={`${attendancePercent(data.total).toFixed(1)}%`}
          hint="с начала периода"
          tone="good"
        />
        <Kpi label="Прогулы" value={data.total.absent} hint="уроков без причины" tone="bad" />
        <Kpi
          label="Справки на рассмотрении"
          value={pending.length}
          tone={pending.length ? "warn" : "default"}
        />
        <Kpi
          label="Группа риска"
          value={risk.length}
          hint={`посещаемость < ${RISK_THRESHOLD}%`}
          tone={risk.length ? "bad" : "good"}
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="Справки от родителей"
          description="Подтверждение меняет «Н» на «У» по всем урокам дня"
        >
          {pending.length ? (
            <ul className="space-y-3">
              {pending.map((r) => (
                <li key={r.id} className="rounded-md border bg-background p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium">{byId.student(r.studentId).fullName}</div>
                    <span className="text-xs text-muted-foreground">
                      {formatLong(r.date)} · {r.lessonIds.length} ур.
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">«{r.reason}»</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    От: {byId.student(r.studentId).parentName}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        actions.resolveExcuse(r.id, true);
                        toast.success("Справка принята, отметки изменены на «У»");
                      }}
                    >
                      <Check className="size-4" /> Принять
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        actions.resolveExcuse(r.id, false);
                        toast("Справка отклонена");
                      }}
                    >
                      <X className="size-4" /> Отклонить
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Новых справок нет.</Empty>
          )}
        </Panel>
        <Panel
          title="Посещаемость учеников"
          description="С начала учебного периода"
          right={
            <Button size="sm" variant="outline" asChild>
              <Link to="/analytics">Ведомость</Link>
            </Button>
          }
        >
          <ul className="space-y-2.5">
            {[...students]
              .sort(
                (a, b) =>
                  attendancePercent(data.byStudent.get(a.id)!) -
                  attendancePercent(data.byStudent.get(b.id)!),
              )
              .map((s) => {
                const c = data.byStudent.get(s.id)!;
                return (
                  <li
                    key={s.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {isAtRisk(c) && (
                        <AlertTriangle className="size-3.5 shrink-0 text-status-absent" />
                      )}
                      {s.fullName}
                    </span>
                    <PercentPill counts={c} />
                    <StatusBar counts={c} className="col-span-2" />
                  </li>
                );
              })}
          </ul>
        </Panel>
        <Panel title="Отсутствуют сегодня" className="xl:col-span-2">
          {data.absentToday.length ? (
            <ul className="divide-y text-sm">
              {data.absentToday.map(({ s, statuses }) => (
                <li key={s.id} className="flex items-center justify-between gap-2 py-2">
                  <span>{s.fullName}</span>
                  <span className="text-xs text-muted-foreground">
                    пропущено {statuses.filter((x) => x === "absent" || x === "excused").length} из{" "}
                    {data.todayLessons.length} уроков
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Сегодня пока никто не отмечен отсутствующим.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}

// ---------------- Завуч ----------------
export function AdminDashboard() {
  const state = useSchoolState();
  const data = useMemo(() => {
    const lessons = lessonsIn(TERM_TO_DATE);
    const byClass = countsByKey(state, lessons, (l) => l.classId);
    const byStudent = countsByStudent(state, lessons);
    const total = sumCounts(byClass.values());
    const top = [...byStudent.entries()].sort((a, b) => b[1].absent - a[1].absent).slice(0, 8);
    return { byClass, total, top, lessonsCount: lessons.length };
  }, [state]);
  const pending = state.requests.filter((r) => r.state === "pending").length;

  return (
    <>
      <Greeting name={shortName(ADMIN.fullName)} subtitle={ADMIN.title} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Посещаемость школы"
          value={`${attendancePercent(data.total).toFixed(1)}%`}
          tone="good"
          hint="с начала периода"
        />
        <Kpi label="Проведено уроков" value={data.lessonsCount} />
        <Kpi
          label="Прогулы"
          value={data.total.absent}
          tone="bad"
          hint={`опозданий: ${data.total.late}`}
        />
        <Kpi label="Справки ждут решения" value={pending} tone={pending ? "warn" : "default"} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Panel
          title="Посещаемость по классам"
          right={
            <Button size="sm" asChild>
              <Link to="/analytics">Сводная ведомость</Link>
            </Button>
          }
        >
          <ul className="space-y-4">
            {CLASSES.map((c) => {
              const cnt = data.byClass.get(c.id)!;
              return (
                <li key={c.id}>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <span className="font-display text-lg font-semibold">{c.name}</span>
                    <PercentPill counts={cnt} />
                  </div>
                  <StatusBar counts={cnt} className="h-2.5" />
                  <div className="mt-1 text-xs text-muted-foreground">
                    Кл. рук.: {byId.teacher(c.homeroomTeacherId).fullName} · прогулов {cnt.absent} ·
                    по справке {cnt.excused}
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Больше всего прогулов" description="Отсутствие без уважительной причины">
          <ol className="divide-y text-sm">
            {data.top.map(([id, c], i) => (
              <li key={id} className="flex items-center gap-3 py-2">
                <span className="w-5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                <span className="flex-1">
                  {byId.student(id).fullName}{" "}
                  <span className="text-xs text-muted-foreground">
                    {byId.klass(byId.student(id).classId).name}
                  </span>
                </span>
                <span className="font-mono text-status-absent">{c.absent}</span>
                <PercentPill counts={c} className="w-14 text-right" />
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </>
  );
}

// ---------------- Родитель ----------------
export function ParentDashboard({ actor }: { actor: Actor }) {
  const state = useSchoolState();
  const child = byId.student(actor.personId);
  const data = useMemo(() => {
    const lessons = lessonsIn(TERM_TO_DATE, (l) => l.classId === child.classId);
    const counts = countsByStudent(state, lessons, [child.id]).get(child.id)!;
    const recent = lessonsIn(
      { from: addDays(TODAY, -21), to: TODAY },
      (l) => l.classId === child.classId,
    );
    const byDate = new Map<
      string,
      Array<{ lesson: Lesson; status: "absent" | "late" | "excused" }>
    >();
    for (const l of recent) {
      const st = getStatus(state, l, child.id);
      if (st === "absent" || st === "late" || st === "excused") {
        byDate.set(l.date, [...(byDate.get(l.date) ?? []), { lesson: l, status: st }]);
      }
    }
    return { counts, byDate: [...byDate.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)) };
  }, [state, child.id, child.classId]);
  const requests = state.requests.filter((r) => r.studentId === child.id);

  return (
    <>
      <Greeting
        name={shortName(child.parentName)}
        subtitle={`Родитель: ${child.fullName}, ${byId.klass(child.classId).name}`}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Посещаемость"
          value={`${attendancePercent(data.counts).toFixed(1)}%`}
          tone={isAtRisk(data.counts) ? "bad" : "good"}
          hint="с начала периода"
        />
        <Kpi label="Пропуски без причины" value={data.counts.absent} tone="bad" />
        <Kpi label="По уважительной" value={data.counts.excused} tone="info" />
        <Kpi label="Опоздания" value={data.counts.late} tone="warn" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel
          title="Уведомления о пропусках"
          description="За последние 3 недели"
          right={<BellRing className="size-5 text-status-late" />}
        >
          {data.byDate.length ? (
            <ul className="space-y-3">
              {data.byDate.map(([date, items]) => {
                const absent = items.filter((i) => i.status === "absent").map((i) => i.lesson);
                const requested = requests.some((r) => r.date === date && r.state === "pending");
                return (
                  <li key={date} className="rounded-md border bg-background p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{formatLong(date)}</span>
                      {absent.length > 0 &&
                        (requested ? (
                          <span className="inline-flex items-center gap-1 text-xs text-status-late">
                            <Clock className="size-3.5" /> Справка на рассмотрении
                          </span>
                        ) : (
                          <ExcuseDialog studentId={child.id} date={date} lessons={absent} />
                        ))}
                    </div>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {items.map(({ lesson, status }) => (
                        <li key={lesson.id} className="flex items-center gap-1.5 text-xs">
                          <span className="text-muted-foreground">
                            {lesson.period}. {byId.subject(lesson.subjectId).name}
                          </span>
                          <StatusBadge status={status} />
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Пропусков за последние 3 недели нет.</Empty>
          )}
        </Panel>
        <Panel title="История справок">
          {requests.length ? (
            <ul className="divide-y text-sm">
              {requests.map((r) => (
                <li key={r.id} className="py-2">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium">{formatLong(r.date)}</span>
                    <span
                      className={
                        r.state === "approved"
                          ? "text-status-present"
                          : r.state === "rejected"
                            ? "text-status-absent"
                            : "text-status-late"
                      }
                    >
                      {r.state === "approved"
                        ? "Принята"
                        : r.state === "rejected"
                          ? "Отклонена"
                          : "На рассмотрении"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.reason}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Справок ещё не подавали.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}

// ---------------- Ученик ----------------
export function StudentDashboard({ actor }: { actor: Actor }) {
  const state = useSchoolState();
  const me = byId.student(actor.personId);
  const today = lessonsOnDate(TODAY, (s) => s.classId === me.classId);
  const data = useMemo(() => {
    const lessons = lessonsIn(TERM_TO_DATE, (l) => l.classId === me.classId);
    const bySubject = countsByKey(state, lessons, (l) => l.subjectId, [me.id]);
    return { bySubject, total: sumCounts(bySubject.values()) };
  }, [state, me.id, me.classId]);

  return (
    <>
      <Greeting
        name={me.fullName.split(" ")[1] ?? me.fullName}
        subtitle={`Ученик ${byId.klass(me.classId).name}`}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Kpi
          label="Моя посещаемость"
          value={`${attendancePercent(data.total).toFixed(1)}%`}
          tone="good"
        />
        <Kpi
          label="Пропущено уроков"
          value={data.total.absent + data.total.excused}
          hint={`по справке: ${data.total.excused}`}
        />
        <Kpi label="Опоздания" value={data.total.late} tone="warn" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="Расписание на сегодня"
          right={
            <Button size="sm" variant="outline" asChild>
              <Link to="/schedule">Вся неделя</Link>
            </Button>
          }
        >
          {today.length ? (
            <ul className="divide-y text-sm">
              {today.map((l) => {
                const st = getStatus(state, l, me.id);
                return (
                  <li key={l.id} className="flex items-center gap-3 py-2.5">
                    <span className="w-24 font-mono text-xs text-muted-foreground">
                      {BELLS[l.period]?.start}–{BELLS[l.period]?.end}
                    </span>
                    <span className="flex-1">
                      {byId.subject(l.subjectId).name}{" "}
                      <span className="text-xs text-muted-foreground">каб. {l.room}</span>
                    </span>
                    {st ? (
                      <StatusBadge status={st} />
                    ) : (
                      <span className="text-xs text-muted-foreground">не отмечено</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Сегодня уроков нет.</Empty>
          )}
        </Panel>
        <Panel title="Посещаемость по предметам">
          <ul className="space-y-2.5 text-sm">
            {[...data.bySubject.entries()].map(([sid, c]) => (
              <li key={sid} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
                <span>{byId.subject(sid).name}</span>
                <PercentPill counts={c} />
                <StatusBar counts={c} className="col-span-2" />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

export function studentsCount() {
  return STUDENTS.length;
}
