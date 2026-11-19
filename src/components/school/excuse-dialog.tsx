import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatLong } from "@/lib/school/dates";
import { BELLS, byId } from "@/lib/school/seed";
import { actions } from "@/lib/school/store";
import type { Lesson } from "@/lib/school/types";

export function ExcuseDialog({
  studentId,
  date,
  lessons,
}: {
  studentId: string;
  date: string;
  lessons: Lesson[];
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Подать справку
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Справка об уважительной причине</DialogTitle>
          <DialogDescription>
            {byId.student(studentId).fullName}, {formatLong(date)}. Классный руководитель рассмотрит
            заявку и заменит отметку «Н» на «У».
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-1 rounded-md border bg-muted/50 p-3 text-sm">
          {lessons.map((l) => (
            <li key={l.id} className="flex justify-between gap-2">
              <span>
                {l.period}. {byId.subject(l.subjectId).name}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {BELLS[l.period]?.start}
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-2">
          <Label htmlFor="reason">Причина отсутствия</Label>
          <Textarea
            id="reason"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Например: болезнь, справка из поликлиники № 3"
          />
          <p className="text-xs text-muted-foreground">
            Минимум 10 символов · {trimmed.length}/500
          </p>
        </div>
        <DialogFooter>
          <Button
            disabled={trimmed.length < 10}
            onClick={() => {
              actions.submitExcuse({
                studentId,
                date,
                lessonIds: lessons.map((l) => l.id),
                reason: trimmed,
              });
              toast.success("Справка отправлена классному руководителю");
              setReason("");
              setOpen(false);
            }}
          >
            Отправить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
