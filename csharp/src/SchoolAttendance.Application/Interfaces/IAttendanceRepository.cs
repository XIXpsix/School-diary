using SchoolAttendance.Domain.Entities;

namespace SchoolAttendance.Application.Interfaces;

/// <summary>Хранилище отметок посещаемости.</summary>
public interface IAttendanceRepository
{
    Task<AttendanceRecord?> FindAsync(Guid lessonId, Guid studentId, CancellationToken ct = default);

    Task<IReadOnlyList<AttendanceRecord>> GetByLessonAsync(Guid lessonId, CancellationToken ct = default);

    Task<IReadOnlyList<AttendanceRecord>> GetByStudentAsync(
        Guid studentId, DateOnly from, DateOnly to, CancellationToken ct = default);

    Task<IReadOnlyList<AttendanceRecord>> GetByClassAsync(
        Guid classId, DateOnly from, DateOnly to, Guid? subjectId = null, CancellationToken ct = default);

    Task AddAsync(AttendanceRecord record, CancellationToken ct = default);

    Task SaveChangesAsync(CancellationToken ct = default);
}
