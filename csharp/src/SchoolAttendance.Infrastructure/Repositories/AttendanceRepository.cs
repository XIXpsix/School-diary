using Microsoft.EntityFrameworkCore;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Infrastructure.Data;

namespace SchoolAttendance.Infrastructure.Repositories;

public sealed class AttendanceRepository(SchoolDbContext db) : IAttendanceRepository
{
    public Task<AttendanceRecord?> FindAsync(Guid lessonId, Guid studentId, CancellationToken ct = default) =>
        db.AttendanceRecords.FirstOrDefaultAsync(r => r.LessonId == lessonId && r.StudentId == studentId, ct);

    public async Task<IReadOnlyList<AttendanceRecord>> GetByLessonAsync(Guid lessonId, CancellationToken ct = default) =>
        await db.AttendanceRecords.Where(r => r.LessonId == lessonId).ToListAsync(ct);

    public async Task<IReadOnlyList<AttendanceRecord>> GetByStudentAsync(
        Guid studentId, DateOnly from, DateOnly to, CancellationToken ct = default) =>
        await db.AttendanceRecords
            .AsNoTracking()
            .Include(r => r.Lesson)
            .Where(r => r.StudentId == studentId && r.Lesson!.Date >= from && r.Lesson.Date <= to)
            .OrderBy(r => r.Lesson!.Date).ThenBy(r => r.Lesson!.Period)
            .ToListAsync(ct);

    public async Task<IReadOnlyList<AttendanceRecord>> GetByClassAsync(
        Guid classId, DateOnly from, DateOnly to, Guid? subjectId = null, CancellationToken ct = default)
    {
        var query = db.AttendanceRecords
            .AsNoTracking()
            .Where(r => r.Lesson!.SchoolClassId == classId && r.Lesson.Date >= from && r.Lesson.Date <= to);

        if (subjectId is { } sid)
            query = query.Where(r => r.Lesson!.SubjectId == sid);

        return await query.ToListAsync(ct);
    }

    public async Task AddAsync(AttendanceRecord record, CancellationToken ct = default) =>
        await db.AttendanceRecords.AddAsync(record, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
