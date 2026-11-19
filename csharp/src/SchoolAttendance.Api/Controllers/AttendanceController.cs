using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolAttendance.Application.DTOs;
using SchoolAttendance.Application.Services;

namespace SchoolAttendance.Api.Controllers;

/// <summary>Электронный журнал и отметки посещаемости.</summary>
[ApiController]
[Route("api/attendance")]
[Authorize(Roles = "SubjectTeacher,ClassTeacher,Administration")]
public sealed class AttendanceController(AttendanceService service) : ControllerBase
{
    /// <summary>Поставить или изменить отметки за урок (UC-02).</summary>
    [HttpPost("mark")]
    [ProducesResponseType<IReadOnlyList<AttendanceRecordDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Mark([FromBody] MarkAttendanceRequest request, CancellationToken ct) =>
        Ok(await service.MarkAsync(request, ct));

    /// <summary>«Все присутствуют» — отметить неотмеченных (FR-03).</summary>
    [HttpPost("lessons/{lessonId:guid}/all-present")]
    public async Task<IActionResult> MarkAllPresent(Guid lessonId, CancellationToken ct) =>
        Ok(new { marked = await service.MarkAllPresentAsync(lessonId, ct) });

    /// <summary>Сетка журнала «ученики × даты» (UC-03).</summary>
    [HttpGet("journal")]
    [ProducesResponseType<JournalDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Journal(
        [FromQuery] Guid classId, [FromQuery] Guid subjectId,
        [FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken ct)
    {
        if (to < from) return BadRequest("Дата окончания раньше даты начала.");
        if (to.DayNumber - from.DayNumber > 120) return BadRequest("Период не более 120 дней.");
        return Ok(await service.GetJournalAsync(classId, subjectId, from, to, ct));
    }
}
