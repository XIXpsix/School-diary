import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  GripVertical,
  Info,
  MoreVertical,
  Move,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/school/app-shell";
import { Panel } from "@/components/school/kpi";
import { STATUS_DOT, StatusBadge } from "@/components/school/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { BELLS, CLASSES, SUBJECTS, TEACHERS, byId } from "@/lib/school/seed";
import { actions, getStatus, TODAY, useSchoolState } from "@/lib/school/store";
import type { ScheduleSlot } from "@/lib/school/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/schedule")({
  head: () => ({
    meta: [
      { title: "Расписание и календарь — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Недельное интерактивное расписание уроков (Drag-and-Drop / Touch), календарь занятий и синхронизация с Google Calendar.",
      },
      { property: "og:title", content: "Расписание уроков и синхронизация с Google Calendar" },
      {
        property: "og:description",
        content: "Интерактивная сетка уроков с переносом зажатием мыши/тачем, календарь и подписка iCal.",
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
  const found = slotsForCalendarId(calendarId, state.schedule)!;
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => setPicked(null), [actor.role, actor.personId]);

  const [monthStart, setMonthStart] = useState(TODAY.slice(0, 7) + "-01");
  const [selectedDay, setSelectedDay] = useState(TODAY);

  // Drag and Drop состояние (мышь на ПК)
  const [draggingSlotId, setDraggingSlotId] = useState<string | null>(null);
  const [dragOverCell, setDragOverCell] = useState<{ weekday: number; period: number } | null>(null);
  const [isOverTrash, setIsOverTrash] = useState(false);

  // Touch Drag состояние (сенсорный ввод / смартфон)
  const [touchDrag, setTouchDrag] = useState<{
    slotId: string;
    title: string;
    x: number;
    y: number;
  } | null>(null);
  const [touchTarget, setTouchTarget] = useState<{ weekday: number; period: number } | null>(null);
  const [touchOverTrash, setTouchOverTrash] = useState(false);

  // Диалог добавления урока
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addSlotData, setAddSlotData] = useState<{
    weekday: number;
    period: number;
    classId: string;
    subjectId: string;
    teacherId: string;
    room: string;
  }>({
    weekday: 1,
    period: 1,
    classId: "7a",
    subjectId: "math",
    teacherId: "t-ivanova",
    room: "204",
  });

  // Диалог быстрого перемещения урока (для мобильных или кнопочного управления)
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [slotToMove, setSlotToMove] = useState<ScheduleSlot | null>(null);
  const [targetWeekday, setTargetWeekday] = useState(1);
  const [targetPeriod, setTargetPeriod] = useState(1);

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

  const dayLessons = lessonsOnDate(selectedDay, filter, state.schedule);

  // Удаление слота с возможностью отмены
  function handleDeleteSlot(slotId: string) {
    const slot = state.schedule.find((s) => s.id === slotId);
    if (!slot) return;
    const subjectName = byId.subject(slot.subjectId).name;
    actions.deleteScheduleSlot(slotId);
    toast(`Урок «${subjectName}» удалён из расписания`, {
      action: {
        label: "Отменить",
        onClick: () => {
          actions.addScheduleSlot(slot);
          toast.success(`Урок «${subjectName}» восстановлен`);
        },
      },
    });
  }

  // Перемещение слота
  function handleMoveSlot(slotId: string, wd: number, p: number) {
    const slot = state.schedule.find((s) => s.id === slotId);
    if (!slot) return;
    if (slot.weekday === wd && slot.period === p) return;
    actions.moveScheduleSlot(slotId, wd, p);
    const dayName = WEEKDAYS[wd - 1] ?? "День";
    toast.success(`Урок «${byId.subject(slot.subjectId).name}» перемещён на ${dayName}, ${p}-й урок`);
  }

  // Открытие диалога добавления урока для пустой ячейки
  function openAddDialog(wd: number, p: number) {
    const defaultClassId = calendarId.startsWith("t-") ? (CLASSES[0]?.id ?? "7a") : calendarId;
    const defaultSubject = SUBJECTS[0]?.id ?? "math";
    const defaultTeacher = TEACHERS.find((t) => t.subjectIds.includes(defaultSubject))?.id ?? "t-ivanova";
    setAddSlotData({
      weekday: wd,
      period: p,
      classId: defaultClassId,
      subjectId: defaultSubject,
      teacherId: defaultTeacher,
      room: "204",
    });
    setAddDialogOpen(true);
  }

  // Добавление урока из диалога
  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    actions.addScheduleSlot({
      weekday: addSlotData.weekday,
      period: addSlotData.period,
      classId: addSlotData.classId,
      subjectId: addSlotData.subjectId,
      teacherId: addSlotData.teacherId,
      room: addSlotData.room.trim() || "101",
    });
    toast.success(
      `Урок «${byId.subject(addSlotData.subjectId).name}» добавлен (${WEEKDAYS[addSlotData.weekday - 1]}, ${addSlotData.period}-й урок)`,
    );
    setAddDialogOpen(false);
  }

  // Открытие диалога быстрого перемещения
  function openMoveDialog(slot: ScheduleSlot) {
    setSlotToMove(slot);
    setTargetWeekday(slot.weekday);
    setTargetPeriod(slot.period);
    setMoveDialogOpen(true);
  }

  function handleMoveSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slotToMove) return;
    handleMoveSlot(slotToMove.id, targetWeekday, targetPeriod);
    setMoveDialogOpen(false);
  }

  // Обработчики сенсорного перемещения (Touch)
  function handleTouchStart(e: React.TouchEvent, slot: ScheduleSlot) {
    const touch = e.touches[0];
    if (!touch) return;
    setTouchDrag({
      slotId: slot.id,
      title: byId.subject(slot.subjectId).name,
      x: touch.clientX,
      y: touch.clientY,
    });
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!touchDrag) return;
    const touch = e.touches[0];
    if (!touch) return;
    setTouchDrag((prev) => (prev ? { ...prev, x: touch.clientX, y: touch.clientY } : null));

    const elem = document.elementFromPoint(touch.clientX, touch.clientY);
    const trashElem = elem?.closest("[data-drop-trash]");
    if (trashElem) {
      setTouchOverTrash(true);
      setTouchTarget(null);
      return;
    }
    setTouchOverTrash(false);

    const cellElem = elem?.closest("[data-drop-cell]");
    if (cellElem) {
      const wd = Number(cellElem.getAttribute("data-weekday"));
      const p = Number(cellElem.getAttribute("data-period"));
      if (wd && p) {
        setTouchTarget({ weekday: wd, period: p });
        return;
      }
    }
    setTouchTarget(null);
  }

  function handleTouchEnd() {
    if (!touchDrag) return;
    if (touchOverTrash) {
      handleDeleteSlot(touchDrag.slotId);
    } else if (touchTarget) {
      handleMoveSlot(touchDrag.slotId, touchTarget.weekday, touchTarget.period);
    }
    setTouchDrag(null);
    setTouchTarget(null);
    setTouchOverTrash(false);
  }

  return (
    <>
      <PageHeader
        eyebrow="Расписание"
        title={found.name}
        description="Интерактивная сетка уроков с поддержкой перемещения зажатием (Drag-and-Drop / Touch), календарь и Google Calendar."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={calendarId} onValueChange={setPicked}>
              <SelectTrigger className="w-56 bg-card" aria-label="Расписание">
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

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (window.confirm("Сбросить все перемещения и изменения расписания к исходному варианту?")) {
                  actions.resetSchedule();
                  toast.info("Сетка расписания сброшена к начальным данным");
                }
              }}
              className="gap-1.5 text-xs h-9"
              title="Восстановить начальную сетку уроков"
            >
              <RotateCcw className="size-3.5 text-muted-foreground" />
              <span className="hidden sm:inline">Сбросить</span>
            </Button>
          </div>
        }
      />

      {/* Панель подсказок и корзина удаления */}
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="flex items-center gap-2.5 rounded-lg border bg-card/60 px-3.5 py-2 text-xs text-muted-foreground">
          <Info className="size-4 shrink-0 text-primary" />
          <span>
            <strong className="text-foreground">Интерактивный режим:</strong> Зажмите урок мышью на ПК или
            удерживайте пальцем на телефоне за значок <GripVertical className="inline size-3 text-foreground" /> для
            перемещения между клетками или перетащите в корзину справа для удаления.
          </span>
        </div>

        {/* Зона удаления при перетаскивании (Drop to Trash) */}
        <div
          data-drop-trash="true"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            setIsOverTrash(true);
          }}
          onDragLeave={() => setIsOverTrash(false)}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain") || draggingSlotId;
            if (id) {
              handleDeleteSlot(id);
            }
            setIsOverTrash(false);
            setDraggingSlotId(null);
          }}
          className={cn(
            "flex min-w-[200px] items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-2 text-xs font-medium transition-all select-none",
            isOverTrash || touchOverTrash
              ? "border-destructive bg-destructive/15 text-destructive scale-[1.02] shadow-sm font-semibold"
              : "border-border/70 bg-card/40 text-muted-foreground hover:border-destructive/60 hover:bg-destructive/5 hover:text-destructive",
          )}
        >
          <Trash2 className="size-4" />
          <span>Перетащите сюда для удаления</span>
        </div>
      </div>

      {/* Недельная сетка расписания уроков */}
      <div
        className="mb-6 overflow-x-auto rounded-lg border bg-card shadow-paper"
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <table className="w-full min-w-[780px] border-collapse text-sm">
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
                  <div className="flex items-center justify-between">
                    <span>{WEEKDAYS[wd - 1]}</span>
                    {weekdayOf(TODAY) === wd && (
                      <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-primary text-primary">
                        Сегодня
                      </Badge>
                    )}
                  </div>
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
                  const isHoveredDnD = dragOverCell?.weekday === wd && dragOverCell?.period === p;
                  const isHoveredTouch = touchTarget?.weekday === wd && touchTarget?.period === p;
                  const isTargetCell = isHoveredDnD || isHoveredTouch;

                  return (
                    <td
                      key={wd}
                      data-drop-cell="true"
                      data-weekday={wd}
                      data-period={p}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dragOverCell?.weekday !== wd || dragOverCell?.period !== p) {
                          setDragOverCell({ weekday: wd, period: p });
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverCell?.weekday === wd && dragOverCell?.period === p) {
                          setDragOverCell(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = e.dataTransfer.getData("text/plain") || draggingSlotId;
                        if (id) {
                          handleMoveSlot(id, wd, p);
                        }
                        setDraggingSlotId(null);
                        setDragOverCell(null);
                      }}
                      className={cn(
                        "group/cell relative border-l p-1.5 align-top transition-colors min-h-[78px]",
                        weekdayOf(TODAY) === wd && "bg-accent/10",
                        isTargetCell && "bg-primary/20 ring-2 ring-primary ring-inset",
                      )}
                    >
                      {slot ? (
                        <div
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", slot.id);
                            e.dataTransfer.effectAllowed = "move";
                            setDraggingSlotId(slot.id);
                          }}
                          onDragEnd={() => {
                            setDraggingSlotId(null);
                            setDragOverCell(null);
                          }}
                          className={cn(
                            "group relative rounded-md border border-l-4 border-l-primary bg-background px-2.5 py-2 shadow-xs transition-all",
                            draggingSlotId === slot.id && "opacity-40 scale-95 border-dashed",
                          )}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {/* Ручка захвата для мыши и тача */}
                              <button
                                type="button"
                                onTouchStart={(e) => handleTouchStart(e, slot)}
                                className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground/60 hover:text-foreground transition-colors p-0.5"
                                title="Зажмите для перетаскивания"
                                aria-label="Перетащить урок"
                              >
                                <GripVertical className="size-3.5" />
                              </button>
                              <div className="font-medium leading-tight truncate">
                                {byId.subject(slot.subjectId).name}
                              </div>
                            </div>

                            {/* Кнопки действий: Переместить, Google Cal, Удалить */}
                            <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
                              <a
                                href={googleCalendarUrl(slot)}
                                target="_blank"
                                rel="noreferrer"
                                title="Добавить в Google Календарь (еженедельно)"
                                aria-label="Добавить в Google Календарь"
                                className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-primary transition-colors"
                              >
                                <CalendarPlus className="size-3.5" />
                              </a>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                                    aria-label="Опции урока"
                                  >
                                    <MoreVertical className="size-3.5" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="text-xs">
                                  <DropdownMenuItem onClick={() => openMoveDialog(slot)}>
                                    <Move className="size-3.5 mr-2" /> Переместить урок...
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleDeleteSlot(slot.id)}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="size-3.5 mr-2" /> Удалить урок
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>

                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(slot.id)}
                                title="Удалить урок"
                                aria-label="Удалить урок"
                                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-1 text-[11px] text-muted-foreground flex items-center justify-between">
                            <span>
                              {calendarId.startsWith("t-")
                                ? byId.klass(slot.classId).name
                                : byId
                                    .teacher(slot.teacherId)
                                    .fullName.split(" ")
                                    .slice(0, 1)
                                    .join("")}
                            </span>
                            <span className="font-mono">каб. {slot.room}</span>
                          </div>
                        </div>
                      ) : (
                        /* Пустая клетка с кнопкой быстрого добавления */
                        <div className="flex h-full min-h-[64px] items-center justify-center">
                          <button
                            type="button"
                            onClick={() => openAddDialog(wd, p)}
                            className="hidden group-hover/cell:flex items-center gap-1 rounded border border-dashed border-primary/40 bg-primary/5 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/15 transition-all"
                            title="Добавить урок в эту ячейку"
                          >
                            <Plus className="size-3" /> Добавить
                          </button>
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

      {/* Плавающий элемент предпросмотра при переносе пальцем на смартфоне (Touch Ghost) */}
      {touchDrag && (
        <div
          style={{
            position: "fixed",
            left: `${touchDrag.x}px`,
            top: `${touchDrag.y - 40}px`,
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
            zIndex: 9999,
          }}
          className={cn(
            "rounded-md border-2 px-3 py-1.5 shadow-xl font-medium text-xs flex items-center gap-2 select-none",
            touchOverTrash
              ? "border-destructive bg-destructive text-destructive-foreground animate-bounce"
              : "border-primary bg-background text-foreground shadow-primary/20",
          )}
        >
          {touchOverTrash ? <Trash2 className="size-4" /> : <Move className="size-4 text-primary" />}
          <span>{touchDrag.title}</span>
        </div>
      )}

      {/* Диалог добавления урока */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Добавить урок в расписание</DialogTitle>
            <DialogDescription>
              {WEEKDAYS[addSlotData.weekday - 1]}, {addSlotData.period}-й урок (
              {BELLS[addSlotData.period]?.start}–{BELLS[addSlotData.period]?.end})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="add-subject">Предмет</Label>
              <Select
                value={addSlotData.subjectId}
                onValueChange={(val) => {
                  const autoTeacher =
                    TEACHERS.find((t) => t.subjectIds.includes(val))?.id ?? addSlotData.teacherId;
                  setAddSlotData({ ...addSlotData, subjectId: val, teacherId: autoTeacher });
                }}
              >
                <SelectTrigger id="add-subject">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="add-class">Класс</Label>
                <Select
                  value={addSlotData.classId}
                  onValueChange={(val) => setAddSlotData({ ...addSlotData, classId: val })}
                >
                  <SelectTrigger id="add-class">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLASSES.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        Класс {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-room">Кабинет</Label>
                <Input
                  id="add-room"
                  value={addSlotData.room}
                  onChange={(e) => setAddSlotData({ ...addSlotData, room: e.target.value })}
                  placeholder="например, 204"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="add-teacher">Преподаватель</Label>
              <Select
                value={addSlotData.teacherId}
                onValueChange={(val) => setAddSlotData({ ...addSlotData, teacherId: val })}
              >
                <SelectTrigger id="add-teacher">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEACHERS.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAddDialogOpen(false)}>
                Отмена
              </Button>
              <Button type="submit">Добавить урок</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Диалог быстрого перемещения урока */}
      <Dialog open={moveDialogOpen} onOpenChange={setMoveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Переместить урок</DialogTitle>
            <DialogDescription>
              {slotToMove ? byId.subject(slotToMove.subjectId).name : "Урок"} (сейчас:{" "}
              {slotToMove ? WEEKDAYS[slotToMove.weekday - 1] : ""}, {slotToMove?.period}-й урок)
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleMoveSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="move-weekday">Новый день недели</Label>
                <Select
                  value={String(targetWeekday)}
                  onValueChange={(v) => setTargetWeekday(Number(v))}
                >
                  <SelectTrigger id="move-weekday">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((wd) => (
                      <SelectItem key={wd} value={String(wd)}>
                        {WEEKDAYS[wd - 1]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="move-period">Новый номер урока</Label>
                <Select
                  value={String(targetPeriod)}
                  onValueChange={(v) => setTargetPeriod(Number(v))}
                >
                  <SelectTrigger id="move-period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                      <SelectItem key={p} value={String(p)}>
                        {p}-й урок ({BELLS[p]?.start})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setMoveDialogOpen(false)}>
                Отмена
              </Button>
              <Button type="submit">Применить перемещение</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Месячный календарь и панель синхронизации */}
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
              const lessons = school ? lessonsOnDate(d, filter, state.schedule) : [];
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
