import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Filter,
  Layers,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

import { PageHeader } from "@/components/school/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BUSINESS_GOALS,
  CONCLUSIONS,
  DOC,
  DOMAIN,
  FR,
  ISSUES,
  NFR,
  STAKEHOLDERS,
  SYSTEM_TASKS,
  type Priority,
} from "@/content/srs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/srs")({
  head: () => ({
    meta: [
      { title: "Спецификация требований (SRS) — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Интерактивная спецификация требований к ПО (SRS): стейкхолдеры, бизнес-цели, функциональные (FR) и нефункциональные (NFR) требования, анализ противоречий.",
      },
      { property: "og:title", content: "Спецификация требований (SRS)" },
      {
        property: "og:description",
        content: "Анализ требований к ПО школьного журнала посещаемости (Вариант 16).",
      },
    ],
  }),
  component: SrsPage,
});

function priorityBadgeClass(priority: Priority): string {
  switch (priority) {
    case "Must":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900";
    case "Should":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900";
    case "Could":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-900";
  }
}

function issueTypeBadgeClass(type: string): string {
  switch (type) {
    case "Противоречие":
      return "bg-red-500/15 text-red-700 dark:text-red-400 border-red-200";
    case "Неполнота":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200";
    case "Неоднозначность":
      return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200";
    default:
      return "bg-secondary text-secondary-foreground";
  }
}

function SrsPage() {
  const [frSearch, setFrSearch] = useState("");
  const [frPriority, setFrPriority] = useState<string>("all");
  const [frStakeholder, setFrStakeholder] = useState<string>("all");

  const [issueTypeFilter, setIssueTypeFilter] = useState<string>("all");

  const filteredFr = useMemo(() => {
    return FR.filter((req) => {
      const matchSearch =
        frSearch.trim() === "" ||
        req.id.toLowerCase().includes(frSearch.toLowerCase()) ||
        req.title.toLowerCase().includes(frSearch.toLowerCase()) ||
        req.text.toLowerCase().includes(frSearch.toLowerCase());
      const matchPriority = frPriority === "all" || req.priority === frPriority;
      const matchStakeholder = frStakeholder === "all" || req.source.includes(frStakeholder);
      return matchSearch && matchPriority && matchStakeholder;
    });
  }, [frSearch, frPriority, frStakeholder]);

  const filteredIssues = useMemo(() => {
    return ISSUES.filter((issue) => {
      return issueTypeFilter === "all" || issue.type === issueTypeFilter;
    });
  }, [issueTypeFilter]);

  const nfrByCategory = useMemo(() => {
    const map = new Map<string, typeof NFR>();
    for (const item of NFR) {
      const cat = item.category ?? "Общие";
      const existing = map.get(cat) ?? [];
      existing.push(item);
      map.set(cat, existing);
    }
    return [...map.entries()];
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Проектная документация · Лабораторная работа"
        title="Спецификация требований (SRS)"
        description={`${DOC.variant} · ${DOC.author} · Дата: ${DOC.date}`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/use-cases">
                Модель прецедентов <ArrowRight className="ml-1.5 size-4" />
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/csharp">
                C# Архитектура <ArrowRight className="ml-1.5 size-4" />
              </Link>
            </Button>
          </div>
        }
      />

      {/* Верхняя информационная плашка */}
      <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-primary">
              <Sparkles className="size-4 shrink-0" />
              Цель работы:
            </div>
            <p className="text-sm text-foreground/85 leading-relaxed">{DOC.goal}</p>
          </div>
          <div className="flex shrink-0 gap-3 text-center sm:text-right">
            <div className="rounded-lg border bg-card px-3 py-1.5">
              <div className="font-mono text-lg font-bold text-primary">{FR.length}</div>
              <div className="text-[11px] text-muted-foreground">Требований FR</div>
            </div>
            <div className="rounded-lg border bg-card px-3 py-1.5">
              <div className="font-mono text-lg font-bold text-primary">{NFR.length}</div>
              <div className="text-[11px] text-muted-foreground">Требований NFR</div>
            </div>
            <div className="rounded-lg border bg-card px-3 py-1.5">
              <div className="font-mono text-lg font-bold text-primary">{STAKEHOLDERS.length}</div>
              <div className="text-[11px] text-muted-foreground">Стейкхолдеров</div>
            </div>
            <div className="rounded-lg border bg-card px-3 py-1.5">
              <div className="font-mono text-lg font-bold text-primary">{ISSUES.length}</div>
              <div className="text-[11px] text-muted-foreground">Коллизий решено</div>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="domain" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl bg-muted p-1 md:grid-cols-6">
          <TabsTrigger value="domain" className="py-2 text-xs sm:text-sm">
            Предметная область
          </TabsTrigger>
          <TabsTrigger value="stakeholders" className="py-2 text-xs sm:text-sm">
            Стейкхолдеры и цели
          </TabsTrigger>
          <TabsTrigger value="fr" className="py-2 text-xs sm:text-sm">
            Требования (FR)
          </TabsTrigger>
          <TabsTrigger value="nfr" className="py-2 text-xs sm:text-sm">
            Качество (NFR)
          </TabsTrigger>
          <TabsTrigger value="issues" className="py-2 text-xs sm:text-sm">
            Анализ проблем
          </TabsTrigger>
          <TabsTrigger value="conclusions" className="py-2 text-xs sm:text-sm">
            Выводы
          </TabsTrigger>
        </TabsList>

        {/* 1. ПРЕДМЕТНАЯ ОБЛАСТЬ */}
        <TabsContent value="domain" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="size-5 text-primary" /> Описание предметной области
              </CardTitle>
              <CardDescription>{DOMAIN.summary}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Предпосылки автоматизации и проблемы существующего процесса
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  {DOMAIN.context.map((text, i) => (
                    <div key={i} className="flex gap-3 rounded-lg border bg-card p-3 text-sm">
                      <AlertCircle className="size-4 shrink-0 text-amber-500 mt-0.5" />
                      <span>{text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Четыре статуса посещаемости в журнале
                </h4>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {DOMAIN.statuses.map((s) => (
                    <div key={s.code} className="rounded-lg border bg-card p-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-lg font-bold text-primary">{s.code}</span>
                        <Badge variant="outline">{s.name}</Badge>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{s.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Глоссарий предметной области
                </h4>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-muted/60 text-xs text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Термин</th>
                        <th className="px-4 py-2.5 font-medium">Определение</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {DOMAIN.glossary.map((g) => (
                        <tr key={g.term} className="hover:bg-muted/40">
                          <td className="px-4 py-2.5 font-semibold text-foreground whitespace-nowrap">
                            {g.term}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">{g.def}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. СТЕЙКХОЛДЕРЫ И ЦЕЛИ */}
        <TabsContent value="stakeholders" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="size-5 text-primary" /> Бизнес-цели проекта
                </CardTitle>
                <CardDescription>
                  Измеримые цели внедрения системы в образовательный процесс
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {BUSINESS_GOALS.map((bg) => (
                  <div
                    key={bg.id}
                    className="flex items-start gap-3 rounded-lg border bg-card p-3 text-sm"
                  >
                    <Badge variant="secondary" className="font-mono text-xs">
                      {bg.id}
                    </Badge>
                    <span className="text-foreground/90">{bg.text}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Layers className="size-5 text-primary" /> Основные задачи системы
                </CardTitle>
                <CardDescription>
                  Ключевой скоуп возможностей информационной системы
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {SYSTEM_TASKS.map((task, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-lg border bg-card p-3 text-sm"
                  >
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-500 mt-0.5" />
                    <span className="text-foreground/90">{task}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div>
            <h3 className="mb-4 text-base font-semibold text-foreground">
              Заинтересованные стороны (Stakeholders) и их профили
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {STAKEHOLDERS.map((sh) => (
                <Card key={sh.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{sh.name}</CardTitle>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          sh.influence === "Высокое"
                            ? "border-emerald-300 text-emerald-700 dark:text-emerald-400"
                            : sh.influence === "Среднее"
                              ? "border-amber-300 text-amber-700 dark:text-amber-400"
                              : "border-slate-300 text-slate-700 dark:text-slate-400",
                        )}
                      >
                        Влияние: {sh.influence}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">{sh.role}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div>
                      <div className="font-semibold text-foreground mb-1">Основные цели:</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                        {sh.goals.map((g, idx) => (
                          <li key={idx}>{g}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-foreground mb-1">Интересы и ожидания:</div>
                      <div className="flex flex-wrap gap-1">
                        {sh.interests.map((it, idx) => (
                          <span
                            key={idx}
                            className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
                          >
                            {it}
                          </span>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* 3. ФУНКЦИОНАЛЬНЫЕ ТРЕБОВАНИЯ */}
        <TabsContent value="fr" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center justify-between">
                <span>Функциональные требования (FR)</span>
                <span className="text-sm font-normal text-muted-foreground">
                  Показано: {filteredFr.length} из {FR.length}
                </span>
              </CardTitle>
              <CardDescription>
                Классификация по MoSCoW (Must / Should / Could) с трассировкой к стейкхолдерам и
                прецедентам
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-48 flex-1">
                  <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Поиск по ID, названию или тексту..."
                    value={frSearch}
                    onChange={(e) => setFrSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="size-4 text-muted-foreground" />
                  <select
                    value={frPriority}
                    onChange={(e) => setFrPriority(e.target.value)}
                    className="rounded-md border bg-background px-3 py-2 text-xs"
                    aria-label="Фильтр по приоритету"
                  >
                    <option value="all">Все приоритеты</option>
                    <option value="Must">Must (обязательно)</option>
                    <option value="Should">Should (важно)</option>
                    <option value="Could">Could (желательно)</option>
                  </select>
                  <select
                    value={frStakeholder}
                    onChange={(e) => setFrStakeholder(e.target.value)}
                    className="rounded-md border bg-background px-3 py-2 text-xs"
                    aria-label="Фильтр по стейкхолдеру"
                  >
                    <option value="all">Все стейкхолдеры</option>
                    {STAKEHOLDERS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/60 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Код</th>
                      <th className="px-3 py-2.5 font-medium">Приоритет</th>
                      <th className="px-3 py-2.5 font-medium">Название</th>
                      <th className="px-3 py-2.5 font-medium">Формулировка требования</th>
                      <th className="px-3 py-2.5 font-medium">Источник</th>
                      <th className="px-3 py-2.5 font-medium">Use Case</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredFr.map((req) => (
                      <tr key={req.id} className="hover:bg-muted/40">
                        <td className="px-3 py-2.5 font-mono text-xs font-bold text-primary">
                          {req.id}
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge
                            variant="outline"
                            className={cn("text-[10px]", priorityBadgeClass(req.priority))}
                          >
                            {req.priority}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 font-medium text-foreground whitespace-nowrap">
                          {req.title}
                        </td>
                        <td className="px-3 py-2.5 text-foreground/90 max-w-md">{req.text}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1">
                            {req.source.map((srcId) => {
                              const s = STAKEHOLDERS.find((x) => x.id === srcId);
                              return (
                                <span
                                  key={srcId}
                                  className="rounded bg-secondary px-1.5 py-0.5 text-[11px] text-muted-foreground"
                                  title={s?.name}
                                >
                                  {s?.name.split(" ")[0]}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1">
                            {req.useCases.map((uc) => (
                              <Link
                                key={uc}
                                to="/use-cases"
                                className="font-mono text-[11px] text-primary hover:underline"
                              >
                                {uc}
                              </Link>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. НЕФУНКЦИОНАЛЬНЫЕ ТРЕБОВАНИЯ */}
        <TabsContent value="nfr" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nfrByCategory.map(([category, items]) => (
              <Card key={category}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span>{category}</span>
                    <Badge variant="secondary" className="text-xs">
                      {items.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border bg-muted/30 p-2.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-primary">{item.id}</span>
                        <Badge
                          variant="outline"
                          className={cn("text-[10px]", priorityBadgeClass(item.priority))}
                        >
                          {item.priority}
                        </Badge>
                      </div>
                      <div className="font-semibold text-foreground">{item.title}</div>
                      <p className="text-muted-foreground leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* 5. АНАЛИЗ ПРОБЛЕМ И КОЛЛИЗИЙ */}
        <TabsContent value="issues" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ShieldAlert className="size-5 text-amber-500" /> Анализ требований: разрешение
                    коллизий
                  </CardTitle>
                  <CardDescription>
                    Выявление противоречий, неполноты и неоднозначностей на этапе спецификации и
                    методы их решения
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={issueTypeFilter}
                    onChange={(e) => setIssueTypeFilter(e.target.value)}
                    className="rounded-md border bg-background px-3 py-1.5 text-xs"
                    aria-label="Фильтр по типу проблемы"
                  >
                    <option value="all">Все типы коллизий</option>
                    <option value="Противоречие">Противоречия</option>
                    <option value="Неполнота">Неполнота</option>
                    <option value="Неоднозначность">Неоднозначность</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {filteredIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-primary">{issue.id}</span>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={cn("text-[10px]", issueTypeBadgeClass(issue.type))}
                          >
                            {issue.type}
                          </Badge>
                          {issue.refs.map((r) => (
                            <Badge key={r} variant="secondary" className="font-mono text-[10px]">
                              {r}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-lg bg-rose-500/10 p-3 text-xs border border-rose-500/20">
                        <div className="font-semibold text-rose-700 dark:text-rose-400 mb-1">
                          Выявленная проблема:
                        </div>
                        <p className="text-foreground/90 leading-relaxed">{issue.problem}</p>
                      </div>

                      <div className="rounded-lg bg-emerald-500/10 p-3 text-xs border border-emerald-500/20">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                          Принятое решение (устранение):
                        </div>
                        <p className="text-foreground/90 leading-relaxed">{issue.solution}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. ВЫВОДЫ */}
        <TabsContent value="conclusions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileCheck2 className="size-5 text-emerald-600" /> Выводы по анализу требований
              </CardTitle>
              <CardDescription>
                Результаты этапа анализа требований и соответствие целям варианта № 16
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-decimal pl-5 space-y-3 text-sm leading-relaxed text-foreground/90">
                {CONCLUSIONS.map((c, i) => (
                  <li key={i} className="pl-1">
                    {c}
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex flex-wrap gap-3 border-t pt-4">
                <Button asChild>
                  <Link to="/use-cases">
                    Перейти к модели прецедентов (Use Case) <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/csharp">
                    Перейти к архитектуре C# и коду <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
