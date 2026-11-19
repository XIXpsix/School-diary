using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Domain.Services;

/// <summary>Счётчики отметок за период.</summary>
public readonly record struct AttendanceCounts(int Present, int Late, int Excused, int Absent)
{
    public int Total => Present + Late + Excused + Absent;
}

/// <summary>Бизнес-правила расчёта посещаемости (см. SRS FR-09, FR-12).</summary>
public static class AttendanceCalculator
{
    /// <summary>Порог группы риска, %.</summary>
    public const double RiskThresholdPercent = 85.0;

    /// <summary>Порог опоздания в минутах (SRS, проблема A-02).</summary>
    public const int LateThresholdMinutes = 5;

    public static AttendanceCounts Count(IEnumerable<AttendanceStatus> statuses)
    {
        int present = 0, late = 0, excused = 0, absent = 0;
        foreach (var s in statuses)
        {
            switch (s)
            {
                case AttendanceStatus.Present: present++; break;
                case AttendanceStatus.Late: late++; break;
                case AttendanceStatus.Excused: excused++; break;
                case AttendanceStatus.Absent: absent++; break;
            }
        }
        return new AttendanceCounts(present, late, excused, absent);
    }

    /// <summary>(Присутствовал + Опоздал) / Все отметки × 100, округление до 0,1. Без отметок — 100 %.</summary>
    public static double Percent(AttendanceCounts c) =>
        c.Total == 0 ? 100.0 : Math.Round((c.Present + c.Late) * 100.0 / c.Total, 1);

    public static bool IsAtRisk(AttendanceCounts c) => c.Total > 0 && Percent(c) < RiskThresholdPercent;

    /// <summary>Определяет статус по времени прихода относительно звонка.</summary>
    public static AttendanceStatus ByArrival(TimeOnly lessonStart, TimeOnly lessonEnd, TimeOnly? arrivedAt)
    {
        if (arrivedAt is null) return AttendanceStatus.Absent;
        var middle = lessonStart.AddMinutes((lessonEnd - lessonStart).TotalMinutes / 2);
        if (arrivedAt > middle) return AttendanceStatus.Absent;
        return arrivedAt > lessonStart.AddMinutes(LateThresholdMinutes) ? AttendanceStatus.Late : AttendanceStatus.Present;
    }
}
