using SchoolAttendance.Domain.Entities;

namespace SchoolAttendance.Application.Interfaces;

public interface ILessonRepository
{
    Task<Lesson?> GetAsync(Guid lessonId, CancellationToken ct = default);

    Task<IReadOnlyList<Lesson>> GetForClassAsync(
        Guid classId, Guid subjectId, DateOnly from, DateOnly to, CancellationToken ct = default);

    Task<IReadOnlyList<Lesson>> GetForTeacherOnDateAsync(Guid teacherId, DateOnly date, CancellationToken ct = default);
}

public interface IStudentRepository
{
    Task<Student?> GetAsync(Guid studentId, CancellationToken ct = default);

    Task<IReadOnlyList<Student>> GetByClassAsync(Guid classId, CancellationToken ct = default);
}

/// <summary>Текущий пользователь (из JWT-токена).</summary>
public interface ICurrentUser
{
    Guid UserId { get; }
    Domain.Enums.UserRole Role { get; }
    Guid? HomeroomClassId { get; }
}

/// <summary>Абстракция времени — для детерминированных тестов.</summary>
public interface IClock
{
    DateTime UtcNow { get; }
    DateOnly Today { get; }
}
