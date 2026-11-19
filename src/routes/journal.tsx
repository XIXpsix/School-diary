import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCheck, Lock, MousePointerClick } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/school/app-shell";
import { PercentPill, STATUS_CLASSES, StatusLegend } from "@/components/school/status";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { STATUS_META, STATUS_ORDER, countStatuses, nextStatus } from "@/lib/school/attendance";
import { MONTHS, WEEKDAYS_SHORT, formatLong, fromIso, weekdayOf } from "@/lib/school/dates";
import { allTermLessons } from "@/lib/school/lessons";
import { canEditLesson, canSetStatus, ROLE_META, type Actor } from "@/lib/school/permissions";
import { CLASSES, SCHEDULE, SUBJECTS, byId } from "@/lib/school/seed";
import { studentsOf } from "@/lib/school/stats";
import { actions, getStatus, TODAY, useSchoolState } from "@/lib/school/store";
import type { AttendanceStatus } from "@/lib/school/types";
import { cn } from "@/lib/utils";

interface JournalSearch {
  classId?: string | undefined;
  subjectId?: string | undefined;
  month?: string | undefined;
}

export const Route = createFileRoute("/journal")({
  validateSearch: (s: Record<string, unknown>): JournalSearch => {
    const rawClassId = s["classId"];
    const rawSubjectId = s["subjectId"];
    const rawMonth = s["month"];
    return {
      classId: typeof rawClassId === "string" ? rawClassId : undefined,
      subjectId: typeof rawSubjectId === "string" ? rawSubjectId : undefined,
      month: typeof rawMonth === "string" && /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Электронный журнал — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Сетка дат и уроков с быстрым выставлением отметок посещаемости по классу и предмету.",
      },
      { property: "og:title", content: "Электронный журнал посещаемости" },
      {
        property: "og:description",
        content:
          "Отметки «присутствует», «отсутствует», «опоздание», «уважительная причина» по датам.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JournalPage,
});

const TERM_MONTHS = ["2026-09", "2026-10", "2026-11", "2026-12"];

function pairsFor(actor: Actor): Array<{ classId: string; subjectId: string }> {
  const uniq = new Map<string, { classId: string; subjectId: string }>();
  const add = (classId: string, subjectId: string) =>
    uniq.set(`${classId}|${subjectId}`, { classId, subjectId });
  for (const s of SCHEDULE) {
    const own = s.teacherId === actor.personId;
    switch (actor.role) {
      case "teacher":
        if (own) add(s.classId, s.subjectId);
        break;
      case "classTeacher":
        if (own || byId.teacher(actor.personId).homeroomClassId === s.classId)
          add(s.classId, s.subjectId);
        break;
      case "admin":
        add(s.classId, s.subjectId);
        break;
      default:
        if (byId.student(actor.personId).classId === s.classId) add(s.classId, s.subjectId);
    }
  }
  return [...uniq.values()].sort(
    (a, b) =>
      CLASSES.findIndex((c) => c.id === a.classId) - CLASSES.findIndex((c) => c.id === b.classId) ||
      SUBJECTS.findIndex((x) => x.id === a.subjectId) -
        SUBJECTS.findIndex((x) => x.id === b.subjectId),
  );
}

type Brush = "cycle" | AttendanceStatus;

function JournalPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/journal" });
  const state = useSchoolState();
  const { actor } = state;
  const [brush, setBrush] = useState<Brush>("cycle");

  const pairs = useMemo(() => pairsFor(actor), [actor]);
  const classIds = [...new Set(pairs.map((p) => p.classId))];
  const classId =
    search.classId && classIds.includes(search.classId) ? search.classId : classIds[0];
  const subjectIds = pairs.filter((p) => p.classId === classId).map((p) => p.subjectId);
  const subjectId =
    search.subjectId && subjectIds.includes(search.subjectId) ? search.subjectId : subjectIds[0];
  const month = search.month ?? TODAY.slice(0, 7);

  const lessons = useMemo(
    () =>
      allTermLessons().filter(
        (l) => l.classId === classId && l.subjectId === subjectId && l.date.startsWith(month),
      ),
    [classId, subjectId, month],
  );

  const readOnlyRole = actor.role === "parent" || actor.role === "student";
  const students = studentsOf(classId ?? "").filter(
    (s) => !readOnlyRole || s.id === actor.personId,
  );
  const anyEditable = lessons.some((l) => canEditLesson(actor, l, TODAY));

  function apply(lessonId: string, studentId: string, current: AttendanceStatus | undefined) {
    let next: AttendanceStatus = brush === "cycle" ? nextStatus(current) : brush;
    if (!canSetStatus(actor, next)) next = brush === "cycle" ? nextStatus(next) : next;
    if (!canSetStatus(actor, next)) {
      toast.error("«Уважительную причину» ставит классный руководитель по справке");
      return;
    }
    actions.setStatus(lessonId, studentId, next);
  }

  function markAllPresent(lessonId: string) {
    const lesson = lessons.find((l) => l.id === lessonId)!;
    const entries = students
      .filter((s) => !getStatus(state, lesson, s.id))
      .map((s) => ({ lessonId, studentId: s.id, status: "present" as const }));
    actions.setMany(entries);
    toast.success(
      entries.length ? `Отмечено присутствующими: ${entries.length}` : "Все ученики уже отмечены",
    );
  }

  if (!classId || !subjectId) {
    return (
      <>
        <PageHeader eyebrow="Журнал" title="Электронный журнал" />
        <p className="text-muted-foreground">Для этой роли нет доступных классов.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={`Журнал · ${ROLE_META[actor.role].label}`}
        title={`${byId.klass(classId).name} · ${byId.subject(subjectId).name}`}
        description={
          readOnlyRole
            ? "Режим просмотра: отображаются только ваши отметки."
            : "Нажмите на клетку, чтобы поставить отметку. Будущие уроки и чужие предметы закрыты для изменения."
        }
      />

      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <Select
          value={classId}
          onValueChange={(v) =>
            navigate({ search: (p) => ({ ...p, classId: v, subjectId: undefined }) })
          }
        >
          <SelectTrigger className="w-32 bg-card" aria-label="Класс">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {classIds.map((id) => (
              <SelectItem key={id} value={id}>
                {byId.klass(id).name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={subjectId}
          onValueChange={(v) => navigate({ search: (p) => ({ ...p, subjectId: v }) })}
        >
          <SelectTrigger className="w-48 bg-card" aria-label="Предмет">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {subjectIds.map((id) => (
              <SelectItem key={id} value={id}>
                {byId.subject(id).name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={month}
          onValueChange={(v) => navigate({ search: (p) => ({ ...p, month: v }) })}
        >
          <SelectTrigger className="w-36 bg-card" aria-label="Месяц">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TERM_MONTHS.map((m) => (
              <SelectItem key={m} value={m}>
                {MONTHS[Number(m.slice(5)) - 1]} {m.slice(0, 4)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {anyEditable && (
          <div className="ml-auto flex items-center gap-2 rounded-md border bg-card px-2 py-1">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MousePointerClick className="size-3.5" /> Отметка:
            </span>
            <ToggleGroup
              type="single"
              size="sm"
              value={brush}
              onValueChange={(v) => v && setBrush(v as Brush)}
            >
              <ToggleGroupItem value="cycle" className="px-2 text-xs" aria-label="По кругу">
                По кругу
              </ToggleGroupItem>
              {STATUS_ORDER.map((s) => (
                <ToggleGroupItem
                  key={s}
                  value={s}
                  disabled={!canSetStatus(actor, s)}
                  title={STATUS_META[s].label}
                  aria-label={STATUS_META[s].label}
                  className="w-8 font-mono text-xs"
                >
                  {STATUS_META[s].mark}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card shadow-paper">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-secondary/60">
              <th className="sticky left-0 z-10 min-w-52 bg-secondary px-4 py-2 text-left font-medium">
                Ученик
              </th>
              {lessons.map((l) => {
                const isToday = l.date === TODAY;
                const editable = canEditLesson(actor, l, TODAY);
                return (
                  <th
                    key={l.id}
                    className={cn(
                      "min-w-11 border-l px-1 py-1.5 text-center font-normal",
                      isToday && "bg-accent/60",
                    )}
                    title={`${formatLong(l.date)}, ${l.period} урок`}
                  >
                    <div className="font-mono text-xs font-semibold">
                      {fromIso(l.date).getDate()}
                    </div>
                    <div className="text-[10px] uppercase text-muted-foreground">
                      {WEEKDAYS_SHORT[weekdayOf(l.date) - 1]}
                    </div>
                    {editable && !readOnlyRole ? (
                      <button
                        type="button"
                        onClick={() => markAllPresent(l.id)}
                        className="mt-0.5 inline-grid size-5 place-items-center rounded text-primary hover:bg-primary/10"
                        title="Отметить всех неотмеченных присутствующими"
                        aria-label="Все присутствуют"
                      >
                        <CheckCheck className="size-3.5" />
                      </button>
                    ) : (
                      <Lock className="mx-auto mt-1 size-3 text-muted-foreground/40" />
                    )}
                  </th>
                );
              })}
              <th
                className="border-l px-2 text-center text-xs font-medium text-status-absent"
                title="Пропуски без причины"
              >
                Н
              </th>
              <th className="border-l px-3 text-center text-xs font-medium">%</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s, i) => {
              const statuses = lessons.map((l) => getStatus(state, l, s.id));
              const counts = countStatuses(statuses);
              return (
                <tr key={s.id} className="border-b last:border-b-0 hover:bg-muted/40">
                  <td className="sticky left-0 z-10 bg-card px-4 py-1.5">
                    <span className="mr-2 inline-block w-5 font-mono text-xs text-muted-foreground">
                      {i + 1}
                    </span>
                    {s.fullName}
                  </td>
                  {lessons.map((l, j) => {
                    const st = statuses[j];
                    const editable = canEditLesson(actor, l, TODAY);
                    return (
                      <td
                        key={l.id}
                        className={cn(
                          "border-l p-0.5 text-center",
                          l.date === TODAY && "bg-accent/25",
                        )}
                      >
                        <button
                          type="button"
                          disabled={!editable}
                          onClick={() => apply(l.id, s.id, st)}
                          title={
                            st
                              ? STATUS_META[st].label
                              : editable
                                ? "Не отмечено — нажмите"
                                : "Не отмечено"
                          }
                          aria-label={`${s.fullName}, ${formatLong(l.date)}: ${st ? STATUS_META[st].label : "не отмечено"}`}
                          className={cn(
                            "grid h-8 w-full place-items-center rounded font-mono text-xs font-semibold transition",
                            st ? STATUS_CLASSES[st] : "text-muted-foreground/40",
                            editable && "cursor-pointer hover:ring-2 hover:ring-ring/50",
                            !editable && "cursor-default",
                            !st && editable && "border border-dashed border-border",
                          )}
                        >
                          {st ? STATUS_META[st].mark : l.date > TODAY ? "" : "·"}
                        </button>
                      </td>
                    );
                  })}
                  <td className="border-l text-center font-mono text-xs text-status-absent">
                    {counts.absent || ""}
                  </td>
                  <td className="border-l px-3 text-center">
                    <PercentPill counts={counts} className="text-xs" />
                  </td>
                </tr>
              );
            })}
          </tbody>
          {!readOnlyRole && (
            <tfoot>
              <tr className="border-t bg-secondary/40 text-xs text-muted-foreground">
                <td className="sticky left-0 z-10 bg-secondary px-4 py-1.5">Присутствовало</td>
                {lessons.map((l) => {
                  const c = countStatuses(students.map((s) => getStatus(state, l, s.id)));
                  return (
                    <td key={l.id} className="border-l text-center font-mono">
                      {c.total ? c.present + c.late : ""}
                    </td>
                  );
                })}
                <td className="border-l" />
                <td className="border-l" />
              </tr>
            </tfoot>
          )}
        </table>
        {lessons.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">
            В этом месяце уроков по предмету нет.
          </p>
        )}
      </div>
      <StatusLegend className="mt-4" />
    </>
  );
}
