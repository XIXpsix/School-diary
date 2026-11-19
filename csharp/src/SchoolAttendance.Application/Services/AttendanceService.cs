using SchoolAttendance.Application.DTOs;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Domain.Enums;
using SchoolAttendance.Domain.Services;

namespace SchoolAttendance.Application.Services;

public sealed class AccessDeniedException(string message) : Exception(message);
public sealed class NotFoundException(string message) : Exception(message);

/// <summary>Сценарии UC-02 «Отметить посещаемость», UC-03 «Журнал», UC-05 «Ведомость».</summary>
public sealed class AttendanceService(
    IAttendanceRepository attendance,
    ILessonRepository lessons,
    IStudentRepository students,
    ICurrentUser user,
    IClock clock)
{
    public async Task<IReadOnlyList<AttendanceRecordDto>> MarkAsync(MarkAttendanceRequest request, CancellationToken ct = default)
    {
        var lesson = await lessons.GetAsync(request.LessonId, ct)
                     ?? throw new NotFoundException("Урок не найден.");

        EnsureCanEdit(lesson);

        var classStudents = (await students.GetByClassAsync(lesson.SchoolClassId, ct)).ToDictionary(s => s.Id);
        var result = new List<AttendanceRecordDto>(request.Items.Count);

        foreach (var item in request.Items)
        {
            if (!classStudents.TryGetValue(item.StudentId, out var student))
                throw new NotFoundException($"Ученик {item.StudentId} не учится в этом классе.");

            EnsureCanSetStatus(item.Status);

            var record = await attendance.FindAsync(lesson.Id, student.Id, ct);
            if (record is null)
            {
                record = new AttendanceRecord(lesson.Id, student.Id, item.Status, user.UserId, clock.UtcNow);
                await attendance.AddAsync(record, ct);
            }
            else
            {
                record.ChangeStatus(item.Status, user.UserId, clock.UtcNow, item.Comment);
            }

            result.Add(new AttendanceRecordDto(lesson.Id, student.Id, student.FullName,
                record.Status, record.Status.ToLabel(), record.MarkedAtUtc));
        }

        await attendance.SaveChangesAsync(ct);
        return result;
    }

    /// <summary>Отметить всех неотмеченных учеников присутствующими (FR-03).</summary>
    public async Task<int> MarkAllPresentAsync(Guid lessonId, CancellationToken ct = default)
    {
        var lesson = await lessons.GetAsync(lessonId, ct) ?? throw new NotFoundException("Урок не найден.");
        EnsureCanEdit(lesson);

        var marked = (await attendance.GetByLessonAsync(lessonId, ct)).Select(r => r.StudentId).ToHashSet();
        var toMark = (await students.GetByClassAsync(lesson.SchoolClassId, ct)).Where(s => !marked.Contains(s.Id)).ToList();

        foreach (var s in toMark)
            await attendance.AddAsync(new AttendanceRecord(lessonId, s.Id, AttendanceStatus.Present, user.UserId, clock.UtcNow), ct);

        await attendance.SaveChangesAsync(ct);
        return toMark.Count;
    }

    public async Task<JournalDto> GetJournalAsync(Guid classId, Guid subjectId, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var lessonList = await lessons.GetForClassAsync(classId, subjectId, from, to, ct);
        var records = await attendance.GetByClassAsync(classId, from, to, subjectId, ct);
        var byKey = records.ToDictionary(r => (r.LessonId, r.StudentId));

        var rows = (await students.GetByClassAsync(classId, ct))
            .OrderBy(s => s.LastName).ThenBy(s => s.FirstName)
            .Select(s =>
            {
                var cells = lessonList
                    .OrderBy(l => l.Date).ThenBy(l => l.Period)
                    .Select(l => new JournalCellDto(l.Id, l.Date, l.Period,
                        byKey.TryGetValue((l.Id, s.Id), out var r) ? r.Status : null))
                    .ToList();
                var counts = AttendanceCalculator.Count(cells.Where(c => c.Status.HasValue).Select(c => c.Status!.Value));
                return new JournalRowDto(s.Id, s.FullName, cells, AttendanceCalculator.Percent(counts));
            })
            .ToList();

        return new JournalDto(classId, subjectId, from, to, rows);
    }

    public async Task<ClassReportDto> GetClassReportAsync(Guid classId, string className, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        if (user.Role == UserRole.ClassTeacher && user.HomeroomClassId != classId)
            throw new AccessDeniedException("Классный руководитель видит ведомость только своего класса.");

        var records = await attendance.GetByClassAsync(classId, from, to, null, ct);
        var byStudent = records.GroupBy(r => r.StudentId).ToDictionary(g => g.Key, g => g.Select(r => r.Status));

        var summaries = (await students.GetByClassAsync(classId, ct))
            .Select(s =>
            {
                var c = AttendanceCalculator.Count(byStudent.GetValueOrDefault(s.Id) ?? Enumerable.Empty<AttendanceStatus>());
                return new StudentAttendanceSummaryDto(s.Id, s.FullName, c.Present, c.Late, c.Excused, c.Absent,
                    c.Total, AttendanceCalculator.Percent(c), AttendanceCalculator.IsAtRisk(c));
            })
            .OrderBy(x => x.Percent)
            .ToList();

        var total = AttendanceCalculator.Count(records.Select(r => r.Status));
        return new ClassReportDto(classId, className, from, to, AttendanceCalculator.Percent(total), total.Absent, summaries);
    }

    private void EnsureCanEdit(Lesson lesson)
    {
        if (!lesson.CanBeMarkedOn(clock.Today))
            throw new AccessDeniedException("Нельзя отмечать посещаемость будущего урока.");

        var allowed = user.Role switch
        {
            UserRole.Administration => true,
            UserRole.ClassTeacher => lesson.SchoolClassId == user.HomeroomClassId || lesson.TeacherId == user.UserId,
            UserRole.SubjectTeacher => lesson.TeacherId == user.UserId,
            _ => false,
        };
        if (!allowed) throw new AccessDeniedException("Нет прав на изменение отметок этого урока.");
    }

    private void EnsureCanSetStatus(AttendanceStatus status)
    {
        if (status == AttendanceStatus.Excused && user.Role is not (UserRole.ClassTeacher or UserRole.Administration))
            throw new AccessDeniedException("«Уважительную причину» ставит классный руководитель по справке.");
    }
}
