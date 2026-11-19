import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronRight,
  ExternalLink,
  Filter,
  Info,
  Network,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

import { PageHeader } from "@/components/school/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ACTORS, USE_CASES, type Actor, type UseCase } from "@/content/use-cases";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/use-cases")({
  head: () => ({
    meta: [
      { title: "Модель прецедентов (Use Case) — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Интерактивная диаграмма Use Case и подробная спецификация сценариев использования школьного журнала посещаемости.",
      },
      { property: "og:title", content: "Модель прецедентов (Use Case)" },
      {
        property: "og:description",
        content: "6 акторов, 11 прецедентов, интерактивная визуальная диаграмма и сценарии.",
      },
    ],
  }),
  component: UseCasesPage,
});

function UseCasesPage() {
  const [selectedUcId, setSelectedUcId] = useState<string>("UC-02");
  const [selectedActorId, setSelectedActorId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const activeUc = useMemo(() => {
    return USE_CASES.find((uc) => uc.id === selectedUcId) ?? USE_CASES[0]!;
  }, [selectedUcId]);

  const filteredUseCases = useMemo(() => {
    return USE_CASES.filter((uc) => {
      const matchSearch =
        search.trim() === "" ||
        uc.id.toLowerCase().includes(search.toLowerCase()) ||
        uc.name.toLowerCase().includes(search.toLowerCase()) ||
        uc.goal.toLowerCase().includes(search.toLowerCase());
      const matchActor = selectedActorId === null || uc.actors.includes(selectedActorId);
      return matchSearch && matchActor;
    });
  }, [search, selectedActorId]);

  // Coordinates for the interactive diagram
  const DIAGRAM_NODES: Record<string, { x: number; y: number }> = {
    // Left column actors
    teacher: { x: 70, y: 140 },
    classTeacher: { x: 70, y: 270 },
    admin: { x: 70, y: 410 },
    // Right column actors
    parent: { x: 890, y: 160 },
    student: { x: 890, y: 310 },
    gcal: { x: 890, y: 460 },
    // Use cases inside boundary (2 columns: center-left and center-right)
    "UC-01": { x: 340, y: 70 },
    "UC-02": { x: 340, y: 150 },
    "UC-03": { x: 340, y: 230 },
    "UC-04": { x: 340, y: 310 },
    "UC-05": { x: 340, y: 400 },
    "UC-06": { x: 340, y: 490 },

    "UC-07": { x: 620, y: 150 },
    "UC-08": { x: 620, y: 240 },
    "UC-09": { x: 620, y: 330 },
    "UC-10": { x: 620, y: 420 },
    "UC-11": { x: 620, y: 500 },
  };

  return (
    <>
      <PageHeader
        eyebrow="Проектная документация · Лабораторная работа"
        title="Модель прецедентов (Use Case)"
        description="Визуализация Use Case диаграммы, описание 6 акторов и 11 спецификаций сценариев использования."
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/srs">Спецификация (SRS)</Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/csharp">
                C# Архитектура и код <ArrowRight className="ml-1.5 size-4" />
              </Link>
            </Button>
          </div>
        }
      />

      {/* 1. ИНТЕРАКТИВНАЯ ДИАГРАММА USE CASE */}
      <Card className="mb-6 overflow-hidden">
        <CardHeader className="border-b bg-muted/30 pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Network className="size-5 text-primary" /> Интерактивная диаграмма Use Case
              </CardTitle>
              <CardDescription>
                Нажмите на прецедент или актора для подсветки связей и детального просмотра сценария
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-3 rounded-full bg-primary" />
                Выбранный элемент
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-muted-foreground/50" />
                Ассоциация
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-primary" />
                &laquo;include&raquo; / &laquo;extend&raquo;
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="relative w-full overflow-x-auto bg-slate-50/50 p-4 dark:bg-zinc-950/40">
            <svg
              viewBox="0 0 960 560"
              className="mx-auto min-w-[800px] max-w-full select-none"
              style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.05))" }}
            >
              <defs>
                <marker
                  id="arrow-primary"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="hsl(var(--primary))" />
                </marker>
              </defs>

              {/* Граница системы (System Boundary) */}
              <rect
                x="200"
                y="20"
                width="560"
                height="520"
                rx="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeDasharray="6 4"
                className="text-muted-foreground/30"
              />
              <text
                x="215"
                y="45"
                fontSize="12"
                fontWeight="700"
                letterSpacing="0.05em"
                className="fill-muted-foreground/70 uppercase"
              >
                Система «Школьный журнал посещаемости»
              </text>

              {/* Линии ассоциаций от акторов к прецедентам */}
              {USE_CASES.flatMap((uc) => {
                const ucPos = DIAGRAM_NODES[uc.id];
                if (!ucPos) return [];
                return uc.actors.map((actorId) => {
                  const actorPos = DIAGRAM_NODES[actorId];
                  if (!actorPos) return null;
                  const isHighlighted =
                    uc.id === selectedUcId ||
                    actorId === selectedActorId ||
                    (activeUc && activeUc.actors.includes(actorId) && uc.id === activeUc.id);

                  return (
                    <line
                      key={`${actorId}-${uc.id}`}
                      x1={actorPos.x + (actorPos.x < 200 ? 25 : -25)}
                      y1={actorPos.y}
                      x2={ucPos.x}
                      y2={ucPos.y}
                      stroke={isHighlighted ? "hsl(var(--primary))" : "currentColor"}
                      strokeWidth={isHighlighted ? "2" : "1"}
                      strokeOpacity={isHighlighted ? "0.9" : "0.15"}
                      className="transition-colors duration-200"
                    />
                  );
                });
              })}

              {/* Отношения <<include>> и <<extend>> */}
              {/* UC-02 includes UC-01 */}
              <g>
                <line
                  x1={DIAGRAM_NODES["UC-02"]!.x}
                  y1={DIAGRAM_NODES["UC-02"]!.y - 20}
                  x2={DIAGRAM_NODES["UC-01"]!.x}
                  y2={DIAGRAM_NODES["UC-01"]!.y + 20}
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrow-primary)"
                  strokeOpacity="0.7"
                />
                <text
                  x={DIAGRAM_NODES["UC-02"]!.x + 10}
                  y={115}
                  fontSize="9"
                  fill="hsl(var(--primary))"
                  fontWeight="600"
                >
                  «include»
                </text>
              </g>

              {/* UC-06 extends UC-05 */}
              <g>
                <line
                  x1={DIAGRAM_NODES["UC-06"]!.x}
                  y1={DIAGRAM_NODES["UC-06"]!.y - 20}
                  x2={DIAGRAM_NODES["UC-05"]!.x}
                  y2={DIAGRAM_NODES["UC-05"]!.y + 20}
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrow-primary)"
                  strokeOpacity="0.7"
                />
                <text
                  x={DIAGRAM_NODES["UC-06"]!.x + 10}
                  y={450}
                  fontSize="9"
                  fill="hsl(var(--primary))"
                  fontWeight="600"
                >
                  «extend»
                </text>
              </g>

              {/* UC-08 extends UC-07 */}
              <g>
                <line
                  x1={DIAGRAM_NODES["UC-08"]!.x}
                  y1={DIAGRAM_NODES["UC-08"]!.y - 20}
                  x2={DIAGRAM_NODES["UC-07"]!.x}
                  y2={DIAGRAM_NODES["UC-07"]!.y + 20}
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrow-primary)"
                  strokeOpacity="0.7"
                />
                <text
                  x={DIAGRAM_NODES["UC-08"]!.x + 10}
                  y={200}
                  fontSize="9"
                  fill="hsl(var(--primary))"
                  fontWeight="600"
                >
                  «extend»
                </text>
              </g>

              {/* UC-10 extends UC-09 */}
              <g>
                <line
                  x1={DIAGRAM_NODES["UC-10"]!.x}
                  y1={DIAGRAM_NODES["UC-10"]!.y - 20}
                  x2={DIAGRAM_NODES["UC-09"]!.x}
                  y2={DIAGRAM_NODES["UC-09"]!.y + 20}
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrow-primary)"
                  strokeOpacity="0.7"
                />
                <text
                  x={DIAGRAM_NODES["UC-10"]!.x + 10}
                  y={380}
                  fontSize="9"
                  fill="hsl(var(--primary))"
                  fontWeight="600"
                >
                  «extend»
                </text>
              </g>

              {/* АКТОРЫ СЛЕВА И СПРАВА */}
              {ACTORS.map((actor) => {
                const pos = DIAGRAM_NODES[actor.id];
                if (!pos) return null;
                const isSelected =
                  selectedActorId === actor.id || activeUc.actors.includes(actor.id);
                return (
                  <g
                    key={actor.id}
                    className="cursor-pointer transition-all duration-200"
                    onClick={() => {
                      setSelectedActorId(selectedActorId === actor.id ? null : actor.id);
                    }}
                  >
                    {/* Человечек (Stick figure) или Сервер */}
                    {actor.kind === "human" ? (
                      <g
                        stroke={isSelected ? "hsl(var(--primary))" : "currentColor"}
                        strokeWidth="2"
                        fill="none"
                        className={isSelected ? "text-primary" : "text-muted-foreground"}
                      >
                        {/* Голова */}
                        <circle cx={pos.x} cy={pos.y - 18} r="10" />
                        {/* Туловище */}
                        <line x1={pos.x} y1={pos.y - 8} x2={pos.x} y2={pos.y + 12} />
                        {/* Руки */}
                        <line x1={pos.x - 14} y1={pos.y} x2={pos.x + 14} y2={pos.y} />
                        {/* Ноги */}
                        <line x1={pos.x} y1={pos.y + 12} x2={pos.x - 12} y2={pos.y + 28} />
                        <line x1={pos.x} y1={pos.y + 12} x2={pos.x + 12} y2={pos.y + 28} />
                      </g>
                    ) : (
                      <g
                        stroke={isSelected ? "hsl(var(--primary))" : "currentColor"}
                        strokeWidth="2"
                        fill="none"
                        className={isSelected ? "text-primary" : "text-muted-foreground"}
                      >
                        {/* Иконка внешней системы */}
                        <rect x={pos.x - 18} y={pos.y - 20} width="36" height="40" rx="4" />
                        <line x1={pos.x - 14} y1={pos.y - 8} x2={pos.x + 14} y2={pos.y - 8} />
                        <line x1={pos.x - 14} y1={pos.y + 4} x2={pos.x + 14} y2={pos.y + 4} />
                        <circle cx={pos.x + 8} cy={pos.y + 12} r="2" fill="currentColor" />
                      </g>
                    )}
                    {/* Текстовая подпись актора */}
                    <text
                      x={pos.x}
                      y={pos.y + 44}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? "700" : "500"}
                      className={isSelected ? "fill-primary" : "fill-foreground"}
                    >
                      {actor.name}
                    </text>
                  </g>
                );
              })}

              {/* ПРЕЦЕДЕНТЫ (OVALS / PILLS) */}
              {USE_CASES.map((uc) => {
                const pos = DIAGRAM_NODES[uc.id];
                if (!pos) return null;
                const isSelected = selectedUcId === uc.id;
                const isActorLinked =
                  selectedActorId !== null && uc.actors.includes(selectedActorId);

                return (
                  <g
                    key={uc.id}
                    className="cursor-pointer transition-all duration-200"
                    onClick={() => setSelectedUcId(uc.id)}
                  >
                    <rect
                      x={pos.x - 105}
                      y={pos.y - 22}
                      width="210"
                      height="44"
                      rx="22"
                      fill={
                        isSelected
                          ? "hsl(var(--primary))"
                          : isActorLinked
                            ? "hsl(var(--primary) / 0.15)"
                            : "hsl(var(--card))"
                      }
                      stroke={
                        isSelected
                          ? "hsl(var(--primary))"
                          : isActorLinked
                            ? "hsl(var(--primary))"
                            : "currentColor"
                      }
                      strokeWidth={isSelected || isActorLinked ? "2" : "1"}
                      className={cn(
                        "transition-all duration-200",
                        !isSelected &&
                          !isActorLinked &&
                          "text-muted-foreground/30 hover:stroke-primary/60",
                      )}
                    />
                    <text
                      x={pos.x}
                      y={pos.y - 3}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      className={isSelected ? "fill-primary-foreground" : "fill-primary"}
                    >
                      {uc.id}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 11}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? "600" : "500"}
                      className={isSelected ? "fill-primary-foreground" : "fill-foreground"}
                    >
                      {uc.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </CardContent>
      </Card>

      {/* 2. ДЕТАЛЬНАЯ СПЕЦИФИКАЦИЯ ВЫБРАННОГО ПРЕЦЕДЕНТА */}
      <div className="mb-8 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="pb-3 border-b bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge className="font-mono text-xs">{activeUc.id}</Badge>
                <CardTitle className="text-xl">{activeUc.name}</CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">Акторы:</span>
                {activeUc.actors.map((aId) => {
                  const act = ACTORS.find((x) => x.id === aId);
                  return (
                    <Badge key={aId} variant="outline" className="text-xs">
                      {act?.name}
                    </Badge>
                  );
                })}
              </div>
            </div>
            <CardDescription className="text-sm mt-1">{activeUc.goal}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border bg-card p-3">
                <div className="font-semibold text-foreground text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  Предусловие (Preconditions)
                </div>
                <p className="text-foreground/90">{activeUc.pre}</p>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <div className="font-semibold text-foreground text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  Постусловие (Postconditions)
                </div>
                <p className="text-foreground/90">{activeUc.post}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-foreground text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Основной сценарий выполнения (Main Success Scenario)
              </h4>
              <ol className="list-decimal pl-5 space-y-2 text-foreground/90 leading-relaxed">
                {activeUc.main.map((step, idx) => (
                  <li key={idx} className="pl-1">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            {activeUc.alt.length > 0 && (
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3.5">
                <h4 className="font-semibold text-amber-700 dark:text-amber-400 text-xs uppercase tracking-wider mb-2">
                  Альтернативные / Исключительные сценарии (Extension / Alternate)
                </h4>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-foreground/90 leading-relaxed">
                  {activeUc.alt.map((altStep, idx) => (
                    <li key={idx}>{altStep}</li>
                  ))}
                </ul>
              </div>
            )}

            {(activeUc.includes || activeUc.extendsUc) && (
              <div className="flex flex-wrap items-center gap-3 border-t pt-3 text-xs">
                {activeUc.includes && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">Включает (&laquo;include&raquo;):</span>
                    {activeUc.includes.map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => setSelectedUcId(inc)}
                        className="font-mono text-primary hover:underline font-semibold"
                      >
                        {inc}
                      </button>
                    ))}
                  </div>
                )}
                {activeUc.extendsUc && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">Расширяет (&laquo;extend&raquo;):</span>
                    <button
                      type="button"
                      onClick={() => setSelectedUcId(activeUc.extendsUc!)}
                      className="font-mono text-primary hover:underline font-semibold"
                    >
                      {activeUc.extendsUc}
                    </button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* СПИСОК ПРЕЦЕДЕНТОВ ДЛЯ БЫСТРОГО ПЕРЕКЛЮЧЕНИЯ */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3 border-b bg-muted/20">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Все прецеденты ({USE_CASES.length})</span>
              {selectedActorId && (
                <button
                  type="button"
                  onClick={() => setSelectedActorId(null)}
                  className="text-xs text-primary hover:underline"
                >
                  Сбросить фильтр
                </button>
              )}
            </CardTitle>
            <div className="relative mt-2">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Поиск прецедента..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 text-xs h-8"
              />
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-2 max-h-[460px]">
            <div className="space-y-1">
              {filteredUseCases.map((uc) => {
                const isSelected = uc.id === selectedUcId;
                return (
                  <button
                    key={uc.id}
                    type="button"
                    onClick={() => setSelectedUcId(uc.id)}
                    className={cn(
                      "w-full text-left rounded-lg p-2.5 transition flex items-center justify-between text-xs",
                      isSelected
                        ? "bg-primary text-primary-foreground font-medium"
                        : "hover:bg-muted text-foreground",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "font-mono font-bold",
                          isSelected ? "text-primary-foreground" : "text-primary",
                        )}
                      >
                        {uc.id}
                      </span>
                      <span>{uc.name}</span>
                    </div>
                    <ChevronRight className="size-3.5 shrink-0 opacity-60" />
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. ОПИСАНИЕ АКТОРОВ СИСТЕМЫ */}
      <div>
        <h3 className="mb-4 text-base font-semibold text-foreground flex items-center gap-2">
          <Users className="size-4 text-primary" /> Акторы системы (Actors) и их роли
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACTORS.map((actor) => {
            const count = USE_CASES.filter((u) => u.actors.includes(actor.id)).length;
            const isFilterActive = selectedActorId === actor.id;
            return (
              <Card
                key={actor.id}
                className={cn(
                  "cursor-pointer transition-all",
                  isFilterActive && "ring-2 ring-primary border-primary",
                )}
                onClick={() => setSelectedActorId(isFilterActive ? null : actor.id)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{actor.name}</CardTitle>
                    <Badge
                      variant={actor.kind === "human" ? "secondary" : "outline"}
                      className="text-[10px]"
                    >
                      {actor.kind === "human" ? "Пользователь" : "Внешняя система"}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">{actor.description}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs pt-1">
                  <div className="flex items-center justify-between text-muted-foreground border-t pt-2 mt-1">
                    <span>Участвует в прецедентах:</span>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {count}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
