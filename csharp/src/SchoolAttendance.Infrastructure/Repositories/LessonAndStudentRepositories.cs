using Microsoft.EntityFrameworkCore;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Infrastructure.Data;

namespace SchoolAttendance.Infrastructure.Repositories;

public sealed class LessonRepository(SchoolDbContext db) : ILessonRepository
{
    public Task<Lesson?> GetAsync(Guid lessonId, CancellationToken ct = default) =>
        db.Lessons.FirstOrDefaultAsync(l => l.Id == lessonId, ct);

    public async Task<IReadOnlyList<Lesson>> GetForClassAsync(
        Guid classId, Guid subjectId, DateOnly from, DateOnly to, CancellationToken ct = default) =>
        await db.Lessons.AsNoTracking()
            .Where(l => l.SchoolClassId == classId && l.SubjectId == subjectId && l.Date >= from && l.Date <= to)
            .OrderBy(l => l.Date).ThenBy(l => l.Period)
            .ToListAsync(ct);

    public async Task<IReadOnlyList<Lesson>> GetForTeacherOnDateAsync(Guid teacherId, DateOnly date, CancellationToken ct = default) =>
        await db.Lessons.AsNoTracking()
            .Include(l => l.Subject).Include(l => l.SchoolClass)
            .Where(l => l.TeacherId == teacherId && l.Date == date)
            .OrderBy(l => l.Period)
            .ToListAsync(ct);
}

public sealed class StudentRepository(SchoolDbContext db) : IStudentRepository
{
    public Task<Student?> GetAsync(Guid studentId, CancellationToken ct = default) =>
        db.Students.FirstOrDefaultAsync(s => s.Id == studentId, ct);

    public async Task<IReadOnlyList<Student>> GetByClassAsync(Guid classId, CancellationToken ct = default) =>
        await db.Students.AsNoTracking().Where(s => s.SchoolClassId == classId).ToListAsync(ct);
}
