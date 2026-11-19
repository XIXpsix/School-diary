import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownUp, Download, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PageHeader } from "@/components/school/app-shell";
import { Kpi, Panel } from "@/components/school/kpi";
import { PercentPill } from "@/components/school/status";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { attendancePercent, isAtRisk, STATUS_META, STATUS_ORDER } from "@/lib/school/attendance";
import { addDays, formatShort, startOfWeek } from "@/lib/school/dates";
import type { Actor } from "@/lib/school/permissions";
import { CLASSES, SCHEDULE, STUDENTS, SUBJECTS, TERM, byId } from "@/lib/school/seed";
import {
  countsByKey,
  countsByStudent,
  lessonsIn,
  sumCounts,
  type Period,
} from "@/lib/school/stats";
import { TODAY, useSchoolState } from "@/lib/school/store";
import type { Lesson, StatusCounts } from "@/lib/school/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Ведомости и аналитика — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Сводные ведомости посещаемости, процент посещения и статистика прогулов по классам и ученикам.",
      },
      { property: "og:title", content: "Сводные ведомости и аналитика посещаемости" },
      {
        property: "og:description",
        content: "Процент посещаемости, прогулы по классам и ученикам, динамика по неделям.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalyticsPage,
});

const PERIODS: Record<string, { label: string; period: Period }> = {
  week: { label: "Последние 7 дней", period: { from: addDays(TODAY, -6), to: TODAY } },
  month: { label: "Последние 30 дней", period: { from: addDays(TODAY, -29), to: TODAY } },
  term: { label: "С начала периода", period: { from: TERM.start, to: TODAY } },
};

const STATUS_COLOR: Record<string, string> = {
  present: "var(--status-present)",
  late: "var(--status-late)",
  excused: "var(--status-excused)",
  absent: "var(--status-absent)",
};

function scope(actor: Actor): {
  classIds: string[];
  lessonFilter: (l: Lesson) => boolean;
  studentIds?: string[];
  title: string;
} {
  switch (actor.role) {
    case "admin":
      return { classIds: CLASSES.map((c) => c.id), lessonFilter: () => true, title: "вся школа" };
    case "classTeacher": {
      const cid = byId.teacher(actor.personId).homeroomClassId!;
      return {
        classIds: [cid],
        lessonFilter: (l) => l.classId === cid,
        title: `класс ${byId.klass(cid).name}`,
      };
    }
    case "teacher": {
      const cids = [
        ...new Set(SCHEDULE.filter((s) => s.teacherId === actor.personId).map((s) => s.classId)),
      ];
      return {
        classIds: cids,
        lessonFilter: (l) => l.teacherId === actor.personId,
        title: "мои уроки",
      };
    }
    default: {
      const st = byId.student(actor.personId);
      return {
        classIds: [st.classId],
        lessonFilter: (l) => l.classId === st.classId,
        studentIds: [st.id],
        title: st.fullName,
      };
    }
  }
}

type SortKey = "name" | "absent" | "late" | "excused" | "pct";

function AnalyticsPage() {
  const state = useSchoolState();
  const { actor } = state;
  const sc = scope(actor);
  const [periodKey, setPeriodKey] = useState("term");
  const [classFilter, setClassFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("pct");
  const classId = classFilter !== "all" && sc.classIds.includes(classFilter) ? classFilter : "all";
  const currentPeriod = PERIODS[periodKey] ?? PERIODS["term"]!;
  const period = currentPeriod.period;

  const d = useMemo(() => {
    const lessons = lessonsIn(
      period,
      (l) => sc.lessonFilter(l) && (classId === "all" || l.classId === classId),
    );
    const byStudent = countsByStudent(state, lessons, sc.studentIds);
    const total = sumCounts(byStudent.values());
    const byClass = countsByKey(state, lessons, (l) => l.classId, sc.studentIds);
    const bySubject = countsByKey(state, lessons, (l) => l.subjectId, sc.studentIds);
    const byWeek = countsByKey(state, lessons, (l) => startOfWeek(l.date), sc.studentIds);
    const matrix = countsByKey(state, lessons, (l) => `${l.classId}|${l.subjectId}`, sc.studentIds);
    return { lessons, byStudent, total, byClass, bySubject, byWeek, matrix };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, periodKey, classId, actor.role, actor.personId]);

  const rows = [...d.byStudent.entries()].map(([id, c]) => ({ id, s: byId.student(id), c }));
  rows.sort((a, b) => {
    switch (sort) {
      case "name":
        return a.s.fullName.localeCompare(b.s.fullName, "ru");
      case "pct":
        return attendancePercent(a.c) - attendancePercent(b.c);
      default:
        return b.c[sort] - a.c[sort];
    }
  });

  const weekData = [...d.byWeek.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([w, c]) => ({ week: formatShort(w), pct: attendancePercent(c), absent: c.absent }));
  const barSource = sc.classIds.length > 1 && classId === "all" ? d.byClass : d.bySubject;
  const barData = [...barSource.entries()].map(([k, c]) => ({
    name: barSource === d.byClass ? byId.klass(k).name : byId.subject(k).short,
    pct: attendancePercent(c),
  }));
  const pieData = STATUS_ORDER.map((s) => ({
    name: STATUS_META[s].label,
    key: s,
    value: d.total[s],
  })).filter((x) => x.value);

  function exportCsv() {
    const header = [
      "Ученик",
      "Класс",
      "Присутствовал",
      "Опоздал",
      "Уважит. причина",
      "Прогул",
      "Всего уроков",
      "% посещаемости",
    ];
    const lines = rows.map(({ s, c }) =>
      [
        s.fullName,
        byId.klass(s.classId).name,
        c.present,
        c.late,
        c.excused,
        c.absent,
        c.total,
        attendancePercent(c),
      ].join(";"),
    );
    const blob = new Blob(["\uFEFF" + [header.join(";"), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `vedomost-${periodKey}-${classId}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const SortBtn = ({ k, children }: { k: SortKey; children: string }) => (
    <button
      type="button"
      onClick={() => setSort(k)}
      className={cn(
        "inline-flex items-center gap-1 hover:text-foreground",
        sort === k && "text-foreground",
      )}
    >
      {children}
      <ArrowDownUp className="size-3" />
    </button>
  );

  return (
    <>
      <PageHeader
        eyebrow="Аналитика"
        title="Сводная ведомость посещаемости"
        description={`Область просмотра: ${sc.title}. ${currentPeriod.label.toLowerCase()}.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="size-4" /> CSV для Excel
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="size-4" /> Печать
            </Button>
          </>
        }
      />
      <div className="no-print mb-6 flex flex-wrap gap-2">
        <Select value={periodKey} onValueChange={setPeriodKey}>
          <SelectTrigger className="w-52 bg-card" aria-label="Период">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PERIODS).map(([k, p]) => (
              <SelectItem key={k} value={k}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {sc.classIds.length > 1 && (
          <Select value={classId} onValueChange={setClassFilter}>
            <SelectTrigger className="w-40 bg-card" aria-label="Класс">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все классы</SelectItem>
              {sc.classIds.map((id) => (
                <SelectItem key={id} value={id}>
                  {byId.klass(id).name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi
          label="Посещаемость"
          value={`${attendancePercent(d.total).toFixed(1)}%`}
          tone="good"
          hint={`${d.total.total} отметок`}
        />
        <Kpi label="Прогулы" value={d.total.absent} tone="bad" hint="без уважительной причины" />
        <Kpi label="По справке" value={d.total.excused} tone="info" />
        <Kpi label="Опоздания" value={d.total.late} tone="warn" />
        <Kpi
          label="Группа риска"
          value={rows.filter((r) => isAtRisk(r.c)).length}
          tone="bad"
          hint="учеников < 85%"
        />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Динамика по неделям" description="% посещаемости" className="xl:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weekData} margin={{ left: -16, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis
                  domain={[70, 100]}
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted-foreground)"
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                  formatter={(v: number, n: string) =>
                    n === "pct" ? [`${v}%`, "Посещаемость"] : [v, "Прогулы"]
                  }
                />
                <Line
                  type="monotone"
                  dataKey="pct"
                  stroke="var(--chart-1)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Структура отметок">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={85}
                  paddingAngle={2}
                >
                  {pieData.map((p) => (
                    <Cell key={p.key} fill={STATUS_COLOR[p.key]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel
          title={barSource === d.byClass ? "Посещаемость по классам" : "Посещаемость по предметам"}
          className="xl:col-span-3"
        >
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ left: -16, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis
                  domain={[60, 100]}
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted-foreground)"
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                  formatter={(v: number) => [`${v}%`, "Посещаемость"]}
                />
                <Bar dataKey="pct" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {actor.role === "admin" && classId === "all" && <Heatmap matrix={d.matrix} />}

      <Panel
        title="Ведомость по ученикам"
        description="Нажмите на заголовок столбца для сортировки"
      >
        <div className="-mx-5 -mb-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-secondary/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-2 text-left font-medium">
                  <SortBtn k="name">Ученик</SortBtn>
                </th>
                <th className="px-3 text-left font-medium">Класс</th>
                <th className="px-3 text-right font-medium">Присут.</th>
                <th className="px-3 text-right font-medium">
                  <SortBtn k="late">Опозд.</SortBtn>
                </th>
                <th className="px-3 text-right font-medium">
                  <SortBtn k="excused">Уважит.</SortBtn>
                </th>
                <th className="px-3 text-right font-medium">
                  <SortBtn k="absent">Прогулы</SortBtn>
                </th>
                <th className="px-3 text-right font-medium">Всего</th>
                <th className="px-5 text-right font-medium">
                  <SortBtn k="pct">%</SortBtn>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, s, c }) => (
                <tr
                  key={id}
                  className={cn(
                    "border-b last:border-0",
                    isAtRisk(c) && "bg-status-absent-soft/50",
                  )}
                >
                  <td className="px-5 py-2">{s.fullName}</td>
                  <td className="px-3 text-muted-foreground">{byId.klass(s.classId).name}</td>
                  <td className="px-3 text-right font-mono">{c.present}</td>
                  <td className="px-3 text-right font-mono text-status-late">{c.late}</td>
                  <td className="px-3 text-right font-mono text-status-excused">{c.excused}</td>
                  <td className="px-3 text-right font-mono text-status-absent">{c.absent}</td>
                  <td className="px-3 text-right font-mono text-muted-foreground">{c.total}</td>
                  <td className="px-5 text-right">
                    <PercentPill counts={c} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="mt-3 text-xs text-muted-foreground">
        Процент посещаемости = (присутствовал + опоздал) / все отмеченные уроки. Учеников в базе:{" "}
        {STUDENTS.length}.
      </p>
    </>
  );
}

function Heatmap({ matrix }: { matrix: Map<string, StatusCounts> }) {
  return (
    <Panel
      title="Матрица «класс × предмет»"
      description="Где чаще всего пропускают уроки"
      className="mb-6"
    >
      <div className="overflow-x-auto">
        <table className="text-xs">
          <thead>
            <tr>
              <th />
              {SUBJECTS.map((s) => (
                <th key={s.id} className="px-1 pb-2 font-medium text-muted-foreground">
                  {s.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CLASSES.map((c) => (
              <tr key={c.id}>
                <th className="pr-3 text-left font-display text-sm font-semibold">{c.name}</th>
                {SUBJECTS.map((s) => {
                  const cnt = matrix.get(`${c.id}|${s.id}`);
                  const p = cnt ? attendancePercent(cnt) : null;
                  const tone =
                    p === null
                      ? "bg-muted text-muted-foreground"
                      : p < 88
                        ? "bg-status-absent-soft text-status-absent"
                        : p < 94
                          ? "bg-status-late-soft text-status-late"
                          : "bg-status-present-soft text-status-present";
                  return (
                    <td key={s.id} className="p-0.5">
                      <div
                        className={cn(
                          "grid h-9 w-14 place-items-center rounded font-mono font-semibold",
                          tone,
                        )}
                      >
                        {p === null ? "—" : `${Math.round(p)}`}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
