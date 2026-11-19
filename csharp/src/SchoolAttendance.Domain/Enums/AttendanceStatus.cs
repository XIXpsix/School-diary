namespace SchoolAttendance.Domain.Enums;

/// <summary>Статус посещаемости ученика на уроке.</summary>
public enum AttendanceStatus
{
    /// <summary>Присутствует (П).</summary>
    Present = 0,

    /// <summary>Отсутствует без уважительной причины — прогул (Н).</summary>
    Absent = 1,

    /// <summary>Уважительная причина / справка (У).</summary>
    Excused = 2,

    /// <summary>Опоздание более чем на 5 минут (О). Засчитывается как посещение.</summary>
    Late = 3,
}
