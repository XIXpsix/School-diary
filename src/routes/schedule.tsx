import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/school/app-shell";
import { Panel } from "@/components/school/kpi";
import { STATUS_DOT, StatusBadge } from "@/components/school/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { buildIcs, googleCalendarUrl, slotsForCalendarId } from "@/lib/school/calendar";
import {
  MONTHS,
  WEEKDAYS,
  WEEKDAYS_SHORT,
  addDays,
  formatLong,
  startOfWeek,
  toIso,
  weekdayOf,
} from "@/lib/school/dates";
import { isSchoolDay, lessonsOnDate } from "@/lib/school/lessons";
import type { Actor } from "@/lib/school/permissions";
import { BELLS, CLASSES, TEACHERS, byId } from "@/lib/school/seed";
import { getStatus, TODAY, useSchoolState } from "@/lib/school/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/schedule")({
  head: () => ({
    meta: [
      { title: "Расписание и календарь — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Недельное расписание уроков, календарь занятий и синхронизация с Google Calendar.",
      },
      { property: "og:title", content: "Расписание уроков и синхронизация с Google Calendar" },
      {
        property: "og:description",
        content: "Сетка уроков по классам, календарь и подписка iCal для Google Calendar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SchedulePage,
});

function defaultCalendarId(actor: Actor): string {
  switch (actor.role) {
    case "teacher":
      return actor.personId;
    case "classTeacher":
      return byId.teacher(actor.personId).homeroomClassId ?? "7a";
    case "admin":
      return CLASSES[0]?.id ?? "7a";
    default:
      return byId.student(actor.personId).classId;
  }
}

function SchedulePage() {
  const state = useSchoolState();
  const { actor } = state;
  const [picked, setPicked] = useState<string | null>(null);
  const calendarId = picked ?? defaultCalendarId(actor);
  const found = slotsForCalendarId(calendarId)!;
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => setPicked(null), [actor.role, actor.personId]);

  const [monthStart, setMonthStart] = useState(TODAY.slice(0, 7) + "-01");
  const [selectedDay, setSelectedDay] = useState(TODAY);

  const filter = (s: { classId: string; teacherId: string }) =>
    calendarId.startsWith("t-") ? s.teacherId === calendarId : s.classId === calendarId;
  const childId = actor.role === "parent" || actor.role === "student" ? actor.personId : null;

  const monthDays = useMemo(() => {
    const first = startOfWeek(monthStart);
    return Array.from({ length: 42 }, (_, i) => addDays(first, i));
  }, [monthStart]);
  const monthIdx = Number(monthStart.slice(5, 7)) - 1;

  const subscribeUrl = `${origin}/api/public/calendar/${calendarId}`;
  const googleSubscribe = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(subscribeUrl.replace(/^https?:/, "webcal:"))}`;

  function download() {
    const blob = new Blob([buildIcs(found.slots, found.name)], {
      type: "text/calendar;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `raspisanie-${calendarId}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Файл .ics скачан — импортируйте его в Google Календарь");
  }

  function shiftMonth(n: number) {
    const parts = monthStart.split("-").map(Number);
    const y = parts[0] ?? 2026;
    const m = parts[1] ?? 1;
    setMonthStart(toIso(new Date(y, m - 1 + n, 1)));
  }

  const dayLessons = lessonsOnDate(selectedDay, filter);

  return (
    <>
      <PageHeader
        eyebrow="Расписание"
        title={found.name}
        description="Недельная сетка уроков, календарь на месяц и синхронизация с Google Calendar."
        actions={
          <Select value={calendarId} onValueChange={setPicked}>
            <SelectTrigger className="w-64 bg-card" aria-label="Расписание">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CLASSES.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  Класс {c.name}
                </SelectItem>
              ))}
              {TEACHERS.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  Учитель: {t.fullName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="mb-6 overflow-x-auto rounded-lg border bg-card shadow-paper">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b bg-secondary/60">
              <th className="w-24 px-3 py-2 text-left text-xs font-medium text-muted-foreground">
                Урок
              </th>
              {[1, 2, 3, 4, 5].map((wd) => (
                <th
                  key={wd}
                  className={cn(
                    "border-l px-3 py-2 text-left font-medium",
                    weekdayOf(TODAY) === wd && "bg-accent/60",
                  )}
                >
                  {WEEKDAYS[wd - 1]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5, 6, 7].map((p) => (
              <tr key={p} className="border-b last:border-0">
                <td className="px-3 py-2 align-top">
                  <div className="font-display text-lg font-semibold">{p}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {BELLS[p]?.start}–{BELLS[p]?.end}
                  </div>
                </td>
                {[1, 2, 3, 4, 5].map((wd) => {
                  const slot = found.slots.find((s) => s.weekday === wd && s.period === p);
                  return (
                    <td
                      key={wd}
                      className={cn(
                        "border-l p-1.5 align-top",
                        weekdayOf(TODAY) === wd && "bg-accent/15",
                      )}
                    >
                      {slot && (
                        <div className="group relative rounded-md border border-l-4 border-l-primary bg-background px-2.5 py-1.5">
                          <div className="font-medium leading-tight">
                            {byId.subject(slot.subjectId).name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">
                            {calendarId.startsWith("t-")
                              ? byId.klass(slot.classId).name
                              : byId
                                  .teacher(slot.teacherId)
                                  .fullName.split(" ")
                                  .slice(0, 1)
                                  .join("")}{" "}
                            · {slot.room}
                          </div>
                          <a
                            href={googleCalendarUrl(slot)}
                            target="_blank"
                            rel="noreferrer"
                            title="Добавить в Google Календарь (еженедельно)"
                            aria-label="Добавить в Google Календарь"
                            className="absolute right-1 top-1 rounded p-1 text-muted-foreground opacity-60 hover:bg-secondary hover:text-primary group-hover:opacity-100"
                          >
                            <CalendarPlus className="size-3.5" />
                          </a>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel
          title={`Календарь уроков · ${MONTHS[monthIdx]} ${monthStart.slice(0, 4)}`}
          right={
            <div className="flex gap-1">
              <Button
                size="icon"
                variant="outline"
                onClick={() => shiftMonth(-1)}
                aria-label="Предыдущий месяц"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={() => shiftMonth(1)}
                aria-label="Следующий месяц"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          }
        >
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase text-muted-foreground">
            {WEEKDAYS_SHORT.map((w) => (
              <div key={w} className="pb-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthDays.map((d) => {
              const inMonth = Number(d.slice(5, 7)) - 1 === monthIdx;
              const school = isSchoolDay(d);
              const lessons = school ? lessonsOnDate(d, filter) : [];
              const statuses = childId
                ? lessons.map((l) => getStatus(state, l, childId)).filter(Boolean)
                : [];
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className={cn(
                    "flex h-16 flex-col items-start rounded-md border p-1.5 text-left text-xs transition",
                    !inMonth && "opacity-35",
                    !school && "bg-muted/60 text-muted-foreground",
                    d === selectedDay && "ring-2 ring-primary",
                    d === TODAY && "border-primary",
                  )}
                >
                  <span className={cn("font-mono font-semibold", d === TODAY && "text-primary")}>
                    {Number(d.slice(8))}
                  </span>
                  {lessons.length > 0 && (
                    <span className="text-[10px] text-muted-foreground">{lessons.length} ур.</span>
                  )}
                  {statuses.length > 0 && (
                    <span className="mt-auto flex flex-wrap gap-0.5">
                      {statuses.map((s, i) => (
                        <span key={i} className={cn("size-1.5 rounded-full", STATUS_DOT[s!])} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-5 border-t pt-4">
            <h3 className="mb-2 text-base font-semibold">{formatLong(selectedDay)}</h3>
            {dayLessons.length ? (
              <ul className="divide-y text-sm">
                {dayLessons.map((l) => {
                  const st = childId ? getStatus(state, l, childId) : undefined;
                  return (
                    <li key={l.id} className="flex flex-wrap items-center gap-3 py-2">
                      <span className="w-24 font-mono text-xs text-muted-foreground">
                        {BELLS[l.period]?.start}–{BELLS[l.period]?.end}
                      </span>
                      <span className="flex-1">
                        {byId.subject(l.subjectId).name}{" "}
                        <span className="text-xs text-muted-foreground">
                          {byId.klass(l.classId).name} · каб. {l.room}
                        </span>
                      </span>
                      {st && <StatusBadge status={st} />}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Уроков нет (выходной или каникулы).</p>
            )}
          </div>
        </Panel>

        <Panel title="Синхронизация с Google Calendar" description="Три способа — выберите удобный">
          <ol className="space-y-5 text-sm">
            <li>
              <div className="mb-1 flex items-center gap-2 font-medium">
                <RefreshCw className="size-4 text-primary" /> 1. Подписка (автообновление)
              </div>
              <p className="mb-2 text-muted-foreground">
                Google Календарь сам подтягивает изменения расписания по ссылке iCal примерно раз в
                несколько часов.
              </p>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={subscribeUrl}
                  className="font-mono text-xs"
                  aria-label="Ссылка подписки"
                />
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Копировать ссылку"
                  onClick={() => {
                    navigator.clipboard.writeText(subscribeUrl);
                    toast.success("Ссылка скопирована");
                  }}
                >
                  <Copy className="size-4" />
                </Button>
              </div>
              <Button size="sm" className="mt-2" asChild>
                <a href={googleSubscribe} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" /> Открыть в Google Календаре
                </a>
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                Вручную: Google Календарь → «Другие календари» → «+» → «Добавить по URL». Подписка
                работает с опубликованного адреса приложения.
              </p>
            </li>
            <li>
              <div className="mb-1 flex items-center gap-2 font-medium">
                <Download className="size-4 text-primary" /> 2. Импорт файла .ics
              </div>
              <p className="mb-2 text-muted-foreground">
                Все уроки повторяются еженедельно до {formatLong("2026-12-25")}, каникулы исключены.
              </p>
              <Button size="sm" variant="outline" onClick={download}>
                <Download className="size-4" /> Скачать {found.slots.length} уроков (.ics)
              </Button>
            </li>
            <li>
              <div className="mb-1 flex items-center gap-2 font-medium">
                <CalendarPlus className="size-4 text-primary" /> 3. По одному уроку
              </div>
              <p className="text-muted-foreground">
                Нажмите значок <CalendarPlus className="inline size-3.5" /> на любом уроке в сетке —
                откроется Google Календарь с готовым повторяющимся событием.
              </p>
            </li>
          </ol>
        </Panel>
      </div>
    </>
  );
}
