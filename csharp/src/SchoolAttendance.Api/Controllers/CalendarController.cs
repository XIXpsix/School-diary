using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolAttendance.Infrastructure.Data;

namespace SchoolAttendance.Api.Controllers;

/// <summary>Лента iCalendar (RFC 5545) для подписки в Google Calendar (UC-08).</summary>
[ApiController]
[Route("api/public/calendar")]
public sealed class CalendarController(SchoolDbContext db) : ControllerBase
{
    [HttpGet("{classId:guid}.ics")]
    [Produces("text/calendar")]
    public async Task<IActionResult> ClassFeed(Guid classId, CancellationToken ct)
    {
        var from = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-7);
        var lessons = await db.Lessons.AsNoTracking()
            .Include(l => l.Subject)
            .Where(l => l.SchoolClassId == classId && l.Date >= from)
            .OrderBy(l => l.Date).ThenBy(l => l.Period)
            .ToListAsync(ct);

        var sb = new StringBuilder()
            .AppendLine("BEGIN:VCALENDAR")
            .AppendLine("VERSION:2.0")
            .AppendLine("PRODID:-//Gimnaziya16//AttendanceJournal//RU");

        foreach (var l in lessons)
        {
            sb.AppendLine("BEGIN:VEVENT")
              .AppendLine($"UID:{l.Id}@gimnaziya16.school")
              .AppendLine($"DTSTAMP:{DateTime.UtcNow:yyyyMMdd'T'HHmmss'Z'}")
              .AppendLine($"DTSTART:{l.Date:yyyyMMdd}T{l.StartsAt:HHmmss}")
              .AppendLine($"DTEND:{l.Date:yyyyMMdd}T{l.EndsAt:HHmmss}")
              .AppendLine($"SUMMARY:{l.Period}. {l.Subject?.Name}")
              .AppendLine($"LOCATION:{l.Room}")
              .AppendLine("END:VEVENT");
        }

        sb.AppendLine("END:VCALENDAR");
        return Content(sb.ToString(), "text/calendar; charset=utf-8");
    }
}
