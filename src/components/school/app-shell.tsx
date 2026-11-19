import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpenCheck,
  CalendarDays,
  ChartColumnBig,
  Code2,
  Download,
  FileText,
  LayoutDashboard,
  Menu,
  Network,
  RotateCcw,
  Upload,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { UserManagementDialog } from "@/components/school/user-management-dialog";
import { ROLE_META } from "@/lib/school/permissions";
import { ADMIN, SCHOOL_NAME, STUDENTS, TEACHERS, byId } from "@/lib/school/seed";
import { actions, useSchoolState } from "@/lib/school/store";
import type { Role } from "@/lib/school/types";
import { cn } from "@/lib/utils";

const NAV = [
  {
    title: "Разделы журнала",
    items: [
      { to: "/", label: "Кабинет", icon: LayoutDashboard },
      { to: "/journal", label: "Электронный журнал", icon: BookOpenCheck },
      { to: "/analytics", label: "Ведомости и аналитика", icon: ChartColumnBig },
      { to: "/schedule", label: "Расписание и календарь", icon: CalendarDays },
    ],
  },
] as const;

const DEFAULT_PERSON: Record<Role, string> = {
  teacher: "t-ivanova",
  classTeacher: "t-ivanova",
  admin: ADMIN.id,
  parent: "7b-s7",
  student: "7b-s7",
};

function personOptions(role: Role): Array<{ id: string; label: string }> {
  switch (role) {
    case "teacher":
      return TEACHERS.map((t) => ({
        id: t.id,
        label: `${t.fullName} · ${t.subjectIds.map((s) => byId.subject(s).name).join(", ")}`,
      }));
    case "classTeacher":
      return TEACHERS.filter((t) => t.homeroomClassId).map((t) => ({
        id: t.id,
        label: `${t.fullName} · ${byId.klass(t.homeroomClassId!).name}`,
      }));
    case "admin":
      return [{ id: ADMIN.id, label: `${ADMIN.fullName} · ${ADMIN.title}` }];
    case "parent":
      return STUDENTS.map((s) => ({
        id: s.id,
        label: `${s.parentName} → ${s.fullName} (${byId.klass(s.classId).name})`,
      }));
    case "student":
      return STUDENTS.map((s) => ({
        id: s.id,
        label: `${s.fullName} · ${byId.klass(s.classId).name}`,
      }));
  }
}

function NavLinks({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex flex-col gap-6">
      {NAV.map((group) => (
        <div key={group.title}>
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/55">
            {group.title}
          </div>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
                        : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3 px-3">
      <div className="grid size-10 place-items-center rounded-md border border-sidebar-border bg-sidebar-accent font-display text-lg font-bold text-sidebar-primary">
        Ж
      </div>
      <div className="leading-tight">
        <div className="font-display text-base font-semibold">Журнал посещаемости</div>
        <div className="text-xs text-sidebar-foreground/60">{SCHOOL_NAME}</div>
      </div>
    </Link>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === "string") {
        const success = actions.importBackup(text);
        if (success) {
          toast.success("Данные успешно импортированы из резервной копии");
        } else {
          toast.error("Ошибка при чтении файла резервной копии");
        }
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div className="flex h-full flex-col gap-8 bg-sidebar px-3 py-6 text-sidebar-foreground">
      <Brand />
      <NavLinks onNavigate={onNavigate} />
      <div className="mt-auto space-y-2.5 px-3 text-xs text-sidebar-foreground/55">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="application/json"
          className="hidden"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              actions.downloadBackup();
              toast.success("Резервная копия скачана (JSON)");
            }}
            className="inline-flex items-center gap-1.5 hover:text-sidebar-foreground transition"
            title="Выгрузить данные в файл JSON"
          >
            <Download className="size-3.5" /> Экспорт БД (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 hover:text-sidebar-foreground transition"
            title="Загрузить ранее выгруженный файл резервной копии"
          >
            <Upload className="size-3.5" /> Импорт БД (JSON)
          </button>
          <button
            type="button"
            onClick={() => {
              actions.resetDemo();
              toast.info("Демо-данные сброшены к начальным");
            }}
            className="inline-flex items-center gap-1.5 hover:text-sidebar-foreground transition"
          >
            <RotateCcw className="size-3.5" /> Сбросить демо-данные
          </button>
        </div>
        <p className="border-t border-sidebar-border/40 pt-2">Вариант 16 · Лебедев Д. С.</p>
      </div>
    </div>
  );
}

function RoleSwitcher() {
  const { actor } = useSchoolState();
  const options = personOptions(actor.role);
  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      <span className="hidden text-xs font-medium uppercase tracking-wider text-muted-foreground sm:inline">
        Вход как
      </span>
      <Select
        value={actor.role}
        onValueChange={(v) =>
          actions.setActor({ role: v as Role, personId: DEFAULT_PERSON[v as Role] })
        }
      >
        <SelectTrigger className="h-9 w-[210px] bg-card" aria-label="Роль">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(ROLE_META) as Role[]).map((r) => (
            <SelectItem key={r} value={r}>
              {ROLE_META[r].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={actor.personId}
        onValueChange={(v) => actions.setActor({ ...actor, personId: v })}
      >
        <SelectTrigger
          className="h-9 min-w-0 max-w-full flex-1 bg-card sm:max-w-[380px]"
          aria-label="Пользователь"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Меню">
                <Menu className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-0 p-0">
              <SheetTitle className="sr-only">Навигация</SheetTitle>
              <Sidebar onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
            <RoleSwitcher />
            <div className="flex items-center gap-2">
              <UserManagementDialog />
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions: right,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-dashed pb-5">
      <div className="max-w-3xl">
        {eyebrow && (
          <div className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
        {description && (
          <p className="mt-2 text-sm text-muted-foreground md:text-base">{description}</p>
        )}
      </div>
      {right && <div className="no-print flex flex-wrap gap-2">{right}</div>}
    </div>
  );
}
