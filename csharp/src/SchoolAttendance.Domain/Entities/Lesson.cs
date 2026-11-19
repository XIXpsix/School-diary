namespace SchoolAttendance.Domain.Entities;

/// <summary>Конкретный урок: класс + предмет + дата + номер урока.</summary>
public class Lesson
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid SchoolClassId { get; private set; }
    public Guid SubjectId { get; private set; }
    public Guid TeacherId { get; private set; }
    public DateOnly Date { get; private set; }
    public int Period { get; private set; }
    public TimeOnly StartsAt { get; private set; }
    public TimeOnly EndsAt { get; private set; }
    public string Room { get; private set; } = string.Empty;

    public SchoolClass? SchoolClass { get; private set; }
    public Subject? Subject { get; private set; }

    private Lesson() { } // для EF Core

    public Lesson(Guid classId, Guid subjectId, Guid teacherId, DateOnly date, int period,
                  TimeOnly startsAt, TimeOnly endsAt, string room)
    {
        if (period is < 1 or > 8)
            throw new ArgumentOutOfRangeException(nameof(period), "Номер урока: от 1 до 8.");
        if (endsAt <= startsAt)
            throw new ArgumentException("Урок должен заканчиваться позже начала.", nameof(endsAt));

        SchoolClassId = classId;
        SubjectId = subjectId;
        TeacherId = teacherId;
        Date = date;
        Period = period;
        StartsAt = startsAt;
        EndsAt = endsAt;
        Room = room;
    }

    /// <summary>Отметки нельзя ставить на будущие уроки.</summary>
    public bool CanBeMarkedOn(DateOnly today) => Date <= today;
}
