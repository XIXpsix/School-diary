import {
  STATUS_META,
  STATUS_ORDER,
  attendancePercent,
  RISK_THRESHOLD,
} from "@/lib/school/attendance";
import type { AttendanceStatus, StatusCounts } from "@/lib/school/types";
import { cn } from "@/lib/utils";

export const STATUS_CLASSES: Record<AttendanceStatus, string> = {
  present: "bg-status-present-soft text-status-present",
  absent: "bg-status-absent-soft text-status-absent",
  excused: "bg-status-excused-soft text-status-excused",
  late: "bg-status-late-soft text-status-late",
};

export const STATUS_DOT: Record<AttendanceStatus, string> = {
  present: "bg-status-present",
  absent: "bg-status-absent",
  excused: "bg-status-excused",
  late: "bg-status-late",
};

export function StatusBadge({
  status,
  className,
}: {
  status: AttendanceStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        STATUS_CLASSES[status],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", STATUS_DOT[status])} />
      {STATUS_META[status].label}
    </span>
  );
}

export function StatusLegend({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground", className)}>
      {STATUS_ORDER.map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              "grid size-5 place-items-center rounded font-mono text-[11px] font-semibold",
              STATUS_CLASSES[s],
            )}
          >
            {STATUS_META[s].mark}
          </span>
          {STATUS_META[s].label}
        </span>
      ))}
    </div>
  );
}

export function PercentPill({ counts, className }: { counts: StatusCounts; className?: string }) {
  const p = attendancePercent(counts);
  const tone =
    counts.total === 0
      ? "text-muted-foreground"
      : p < RISK_THRESHOLD
        ? "text-status-absent"
        : p < 93
          ? "text-status-late"
          : "text-status-present";
  return (
    <span className={cn("font-mono text-sm font-semibold tabular-nums", tone, className)}>
      {counts.total === 0 ? "—" : `${p.toFixed(1)}%`}
    </span>
  );
}

export function StatusBar({ counts, className }: { counts: StatusCounts; className?: string }) {
  if (counts.total === 0) return <div className={cn("h-2 rounded-full bg-muted", className)} />;
  return (
    <div className={cn("flex h-2 overflow-hidden rounded-full bg-muted", className)}>
      {STATUS_ORDER.map((s) => (
        <div
          key={s}
          className={STATUS_DOT[s]}
          style={{ width: `${(counts[s] / counts.total) * 100}%` }}
        />
      ))}
    </div>
  );
}
