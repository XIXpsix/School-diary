using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolAttendance.Application.DTOs;
using SchoolAttendance.Application.Services;
using SchoolAttendance.Infrastructure.Data;

namespace SchoolAttendance.Api.Controllers;

/// <summary>Сводные ведомости и аналитика (UC-05, UC-06).</summary>
[ApiController]
[Route("api/reports")]
[Authorize(Roles = "ClassTeacher,Administration")]
public sealed class ReportsController(AttendanceService service, SchoolDbContext db) : ControllerBase
{
    [HttpGet("classes/{classId:guid}")]
    [ProducesResponseType<ClassReportDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ClassReport(Guid classId, [FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken ct)
    {
        var klass = await db.Classes.FindAsync([classId], ct);
        if (klass is null) return NotFound();
        return Ok(await service.GetClassReportAsync(classId, klass.Name, from, to, ct));
    }

    /// <summary>Выгрузка ведомости в CSV (открывается в Excel).</summary>
    [HttpGet("classes/{classId:guid}/csv")]
    public async Task<IActionResult> ClassReportCsv(Guid classId, [FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken ct)
    {
        var klass = await db.Classes.FindAsync([classId], ct);
        if (klass is null) return NotFound();
        var report = await service.GetClassReportAsync(classId, klass.Name, from, to, ct);

        var lines = new List<string> { "Ученик;Присутствовал;Опоздал;Уважит.;Прогул;Всего;%" };
        lines.AddRange(report.Students.Select(s =>
            $"{s.StudentName};{s.Present};{s.Late};{s.Excused};{s.Absent};{s.Total};{s.Percent}"));

        var bytes = System.Text.Encoding.UTF8.GetPreamble()
            .Concat(System.Text.Encoding.UTF8.GetBytes(string.Join('\n', lines))).ToArray();
        return File(bytes, "text/csv; charset=utf-8", $"vedomost-{from:yyyyMMdd}-{to:yyyyMMdd}.csv");
    }
}
