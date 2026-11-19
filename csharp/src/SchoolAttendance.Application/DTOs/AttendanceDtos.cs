using System.ComponentModel.DataAnnotations;
using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Application.DTOs;

/// <summary>Одна отметка в запросе.</summary>
public sealed record MarkItemDto(
    [property: Required] Guid StudentId,
    [property: EnumDataType(typeof(AttendanceStatus))] AttendanceStatus Status,
    [property: MaxLength(200)] string? Comment);

/// <summary>Запрос на отметку посещаемости урока (пакетно, «быстрое выставление»).</summary>
public sealed record MarkAttendanceRequest(
    [property: Required] Guid LessonId,
    [property: Required, MinLength(1)] IReadOnlyList<MarkItemDto> Items);

public sealed record AttendanceRecordDto(
    Guid LessonId,
    Guid StudentId,
    string StudentName,
    AttendanceStatus Status,
    string StatusLabel,
    DateTime MarkedAtUtc);

public sealed record JournalCellDto(Guid LessonId, DateOnly Date, int Period, AttendanceStatus? Status);

public sealed record JournalRowDto(Guid StudentId, string StudentName, IReadOnlyList<JournalCellDto> Cells, double Percent);

/// <summary>Сетка электронного журнала «ученики × даты».</summary>
public sealed record JournalDto(Guid ClassId, Guid SubjectId, DateOnly From, DateOnly To, IReadOnlyList<JournalRowDto> Rows);

/// <summary>Строка сводной ведомости.</summary>
public sealed record StudentAttendanceSummaryDto(
    Guid StudentId,
    string StudentName,
    int Present,
    int Late,
    int Excused,
    int Absent,
    int Total,
    double Percent,
    bool AtRisk);

public sealed record ClassReportDto(
    Guid ClassId,
    string ClassName,
    DateOnly From,
    DateOnly To,
    double Percent,
    int Truancies,
    IReadOnlyList<StudentAttendanceSummaryDto> Students);

/// <summary>Справка об уважительной причине от родителя.</summary>
public sealed record SubmitExcuseRequest(
    [property: Required] Guid StudentId,
    [property: Required] DateOnly Date,
    [property: Required, StringLength(500, MinimumLength = 10)] string Reason);

public static class AttendanceStatusLabels
{
    public static string ToLabel(this AttendanceStatus status) => status switch
    {
        AttendanceStatus.Present => "Присутствует",
        AttendanceStatus.Absent => "Отсутствует",
        AttendanceStatus.Excused => "Уважительная причина / справка",
        AttendanceStatus.Late => "Опоздание",
        _ => status.ToString(),
    };
}
