using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Domain.Entities;

/// <summary>Отметка посещаемости: ученик × урок × статус.</summary>
public class AttendanceRecord
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid LessonId { get; private set; }
    public Guid StudentId { get; private set; }
    public AttendanceStatus Status { get; private set; }
    public string? Comment { get; private set; }
    public Guid MarkedByUserId { get; private set; }
    public DateTime MarkedAtUtc { get; private set; }

    public Lesson? Lesson { get; private set; }
    public Student? Student { get; private set; }

    private AttendanceRecord() { } // для EF Core

    public AttendanceRecord(Guid lessonId, Guid studentId, AttendanceStatus status, Guid markedBy, DateTime nowUtc)
    {
        LessonId = lessonId;
        StudentId = studentId;
        Status = status;
        MarkedByUserId = markedBy;
        MarkedAtUtc = nowUtc;
    }

    /// <summary>Посещение засчитывается при статусах «Присутствует» и «Опоздание».</summary>
    public bool CountsAsAttended => Status is AttendanceStatus.Present or AttendanceStatus.Late;

    /// <summary>Прогул — отсутствие без уважительной причины.</summary>
    public bool IsTruancy => Status == AttendanceStatus.Absent;

    public void ChangeStatus(AttendanceStatus status, Guid markedBy, DateTime nowUtc, string? comment = null)
    {
        Status = status;
        MarkedByUserId = markedBy;
        MarkedAtUtc = nowUtc;
        Comment = comment;
    }

    /// <summary>Замена «Н» на «У» по подтверждённой справке.</summary>
    public void Excuse(Guid approvedBy, DateTime nowUtc, string reason)
    {
        if (Status != AttendanceStatus.Absent)
            throw new InvalidOperationException("Уважительную причину можно указать только для отсутствия.");
        ChangeStatus(AttendanceStatus.Excused, approvedBy, nowUtc, reason);
    }
}
