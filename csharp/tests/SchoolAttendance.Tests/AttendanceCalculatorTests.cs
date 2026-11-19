using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Domain.Enums;
using SchoolAttendance.Domain.Services;
using Xunit;

namespace SchoolAttendance.Tests;

public class AttendanceCalculatorTests
{
    [Fact]
    public void Percent_CountsLateAsAttended_AndExcusedAsMissed()
    {
        var c = AttendanceCalculator.Count(new[]
        {
            AttendanceStatus.Present, AttendanceStatus.Late, AttendanceStatus.Excused, AttendanceStatus.Absent,
        });

        Assert.Equal(50.0, AttendanceCalculator.Percent(c));
    }

    [Fact]
    public void Percent_WithoutMarks_Is100() =>
        Assert.Equal(100.0, AttendanceCalculator.Percent(new AttendanceCounts(0, 0, 0, 0)));

    [Theory]
    [InlineData(6, 1, false)] // 85,7 %
    [InlineData(5, 2, true)]  // 71,4 %
    public void IsAtRisk_BelowEightyFivePercent(int present, int absent, bool expected) =>
        Assert.Equal(expected, AttendanceCalculator.IsAtRisk(new AttendanceCounts(present, 0, 0, absent)));

    [Theory]
    [InlineData("08:33", AttendanceStatus.Present)]
    [InlineData("08:36", AttendanceStatus.Late)]
    [InlineData("08:55", AttendanceStatus.Absent)]
    public void ByArrival_UsesFiveMinuteThreshold(string arrived, AttendanceStatus expected) =>
        Assert.Equal(expected, AttendanceCalculator.ByArrival(new TimeOnly(8, 30), new TimeOnly(9, 15), TimeOnly.Parse(arrived)));

    [Fact]
    public void Excuse_OnlyFromAbsent()
    {
        var record = new AttendanceRecord(Guid.NewGuid(), Guid.NewGuid(), AttendanceStatus.Late, Guid.NewGuid(), DateTime.UtcNow);
        Assert.Throws<InvalidOperationException>(() => record.Excuse(Guid.NewGuid(), DateTime.UtcNow, "Справка"));
    }

    [Fact]
    public void Lesson_InFuture_CannotBeMarked()
    {
        var lesson = new Lesson(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), new DateOnly(2026, 11, 20), 1,
            new TimeOnly(8, 30), new TimeOnly(9, 15), "204");
        Assert.False(lesson.CanBeMarkedOn(new DateOnly(2026, 11, 19)));
        Assert.True(lesson.CanBeMarkedOn(new DateOnly(2026, 11, 20)));
    }
}
