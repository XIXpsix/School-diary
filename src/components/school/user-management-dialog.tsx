import {
  Check,
  Copy,
  KeyRound,
  LogIn,
  Plus,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_META } from "@/lib/school/permissions";
import { CLASSES, STUDENTS, SUBJECTS } from "@/lib/school/seed";
import { actions, useSchoolState } from "@/lib/school/store";
import type { Role } from "@/lib/school/types";
import { cn } from "@/lib/utils";

export function UserManagementDialog() {
  const [open, setOpen] = useState(false);
  const state = useSchoolState();
  const { customUsers, actor } = state;

  // Форма создания
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<Role>("teacher");
  const [newClassId, setNewClassId] = useState<string>("7b");
  const [newSubjectIds, setNewSubjectIds] = useState<string[]>(["math"]);
  const [newStudentId, setNewStudentId] = useState<string>("7b-s1");

  // Форма активации
  const [loginEmail, setLoginEmail] = useState("");
  const [loginCode, setLoginCode] = useState("");

  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newFullName.trim() || !newEmail.trim()) {
      toast.error("Заполните ФИО и адрес электронной почты");
      return;
    }

    const created = actions.createUser({
      fullName: newFullName.trim(),
      email: newEmail.trim(),
      role: newRole,
      classId: newRole === "classTeacher" || newRole === "student" ? newClassId : undefined,
      subjectIds: newRole === "teacher" ? newSubjectIds : undefined,
      studentId: newRole === "parent" ? newStudentId : undefined,
    });

    toast.success(`Пользователь ${created.fullName} создан. Код: ${created.inviteCode}`);
    setNewFullName("");
    setNewEmail("");
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!loginEmail.trim() || !loginCode.trim()) {
      toast.error("Введите Email и код приглашения");
      return;
    }

    const success = actions.registerWithCode(loginEmail, loginCode);
    if (success) {
      toast.success("Вход выполнен успешно! Роль активирована.");
      setOpen(false);
    } else {
      toast.error("Неверный Email или код приглашения. Проверьте реестр пользователей.");
    }
  }

  function copyInvite(code: string) {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Код ${code} скопирован`);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  function switchToUser(role: Role) {
    const personId =
      role === "teacher" || role === "classTeacher"
        ? "t-ivanova"
        : role === "admin"
          ? "admin"
          : "7b-s1";
    actions.setActor({ role, personId });
    toast.success(`Переключено на роль: ${ROLE_META[role].label}`);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 gap-1.5 bg-card text-xs">
          <Users className="size-3.5 text-primary" />
          <span>Пользователи и роли</span>
          <Badge variant="secondary" className="ml-1 px-1.5 py-0 font-mono text-[10px]">
            {customUsers.length}
          </Badge>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl sm:max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Shield className="size-5 text-primary" /> Управление пользователями и регистрация
          </DialogTitle>
          <DialogDescription className="text-xs">
            В школьной системе регистрация контролируется администратором: завуч создаёт профиль,
            назначает роль (учитель, родитель, ученик) и выдаёт код активации.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="list" className="mt-2 space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="list" className="text-xs">
              Реестр ({customUsers.length})
            </TabsTrigger>
            <TabsTrigger value="create" className="text-xs">
              Создать пользователя
            </TabsTrigger>
            <TabsTrigger value="login" className="text-xs">
              Вход по инвайт-коду
            </TabsTrigger>
          </TabsList>

          {/* ВКЛАДКА 1: СПИСОК ПОЛЬЗОВАТЕЛЕЙ */}
          <TabsContent value="list" className="space-y-3">
            <div className="rounded-lg border divide-y max-h-80 overflow-y-auto">
              {customUsers.map((u) => {
                const isCurrent = actor.role === u.role;
                return (
                  <div key={u.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground truncate">{u.fullName}</span>
                        <Badge variant="outline" className="text-[10px] shrink-0">
                          {ROLE_META[u.role].label}
                        </Badge>
                        {isCurrent && (
                          <Badge className="bg-primary/15 text-primary border-primary/20 text-[10px]">
                            Вы здесь
                          </Badge>
                        )}
                      </div>
                      <div className="text-muted-foreground flex items-center gap-2 truncate text-[11px]">
                        <span>{u.email}</span>
                        <span>·</span>
                        <span className="font-mono text-primary font-semibold">
                          Код: {u.inviteCode}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => copyInvite(u.inviteCode)}
                        title="Скопировать инвайт-код"
                      >
                        {copiedCode === u.inviteCode ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant={isCurrent ? "outline" : "default"}
                        className="h-7 text-xs px-2.5"
                        onClick={() => switchToUser(u.role)}
                      >
                        Войти
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* ВКЛАДКА 2: СОЗДАНИЕ ПОЛЬЗОВАТЕЛЯ АДМИНОМ */}
          <TabsContent value="create">
            <form onSubmit={handleCreate} className="space-y-3 rounded-lg border p-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="fullname" className="text-xs">
                    ФИО пользователя
                  </Label>
                  <Input
                    id="fullname"
                    placeholder="Например: Смирнова Ольга Павловна"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email" className="text-xs">
                    Электронная почта (логин)
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="smirnova@gimnaziya16.school"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="text-xs h-8"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Назначаемая роль</Label>
                  <Select value={newRole} onValueChange={(v) => setNewRole(v as Role)}>
                    <SelectTrigger className="text-xs h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="teacher">Учитель-предметник</SelectItem>
                      <SelectItem value="classTeacher">Классный руководитель</SelectItem>
                      <SelectItem value="admin">Завуч / Администрация</SelectItem>
                      <SelectItem value="parent">Родитель</SelectItem>
                      <SelectItem value="student">Ученик</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Привязки в зависимости от роли */}
                {(newRole === "classTeacher" || newRole === "student") && (
                  <div className="space-y-1">
                    <Label className="text-xs">Закреплённый класс</Label>
                    <Select value={newClassId} onValueChange={setNewClassId}>
                      <SelectTrigger className="text-xs h-8">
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
                )}

                {newRole === "teacher" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Преподаваемый предмет</Label>
                    <Select
                      value={newSubjectIds[0] ?? "math"}
                      onValueChange={(v) => setNewSubjectIds([v])}
                    >
                      <SelectTrigger className="text-xs h-8">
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
                )}

                {newRole === "parent" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Привязка к ребёнку (ученику)</Label>
                    <Select value={newStudentId} onValueChange={setNewStudentId}>
                      <SelectTrigger className="text-xs h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STUDENTS.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.fullName} ({s.classId.toUpperCase()})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" size="sm" className="gap-1.5 text-xs">
                  <UserPlus className="size-3.5" /> Зарегистрировать пользователя
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* ВКЛАДКА 3: ВХОД ПО ИНВАЙТ-КОДУ */}
          <TabsContent value="login">
            <form onSubmit={handleLogin} className="space-y-3 rounded-lg border p-4 text-xs">
              <div className="space-y-1">
                <Label htmlFor="login-email" className="text-xs">
                  Ваш Email
                </Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="name@school16.ru"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="text-xs h-8"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="login-code" className="text-xs">
                  Код приглашения от школы (инвайт-код)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="login-code"
                    placeholder="например: T-IVAN-26"
                    value={loginCode}
                    onChange={(e) => setLoginCode(e.target.value)}
                    className="font-mono text-xs uppercase h-8"
                  />
                  <Button type="submit" size="sm" className="gap-1.5 text-xs h-8">
                    <LogIn className="size-3.5" /> Войти
                  </Button>
                </div>
              </div>

              <div className="rounded bg-muted/60 p-2.5 text-[11px] text-muted-foreground space-y-1">
                <div className="font-semibold text-foreground">Демо-коды для быстрой проверки:</div>
                <div className="grid grid-cols-2 gap-1 font-mono">
                  <div>
                    Учитель: <span className="text-primary font-bold">T-IVAN-26</span>
                  </div>
                  <div>
                    Классрук: <span className="text-primary font-bold">CT-SMIR-26</span>
                  </div>
                  <div>
                    Завуч: <span className="text-primary font-bold">ADM-BEL-26</span>
                  </div>
                  <div>
                    Родитель: <span className="text-primary font-bold">P-MOROZ-26</span>
                  </div>
                </div>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
