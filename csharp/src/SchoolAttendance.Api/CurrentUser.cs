using System.Security.Claims;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Api;

public sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private ClaimsPrincipal Principal => accessor.HttpContext?.User ?? new ClaimsPrincipal();

    public Guid UserId => Guid.TryParse(Principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;

    public UserRole Role => Enum.TryParse<UserRole>(Principal.FindFirstValue(ClaimTypes.Role), out var r) ? r : UserRole.Student;

    public Guid? HomeroomClassId => Guid.TryParse(Principal.FindFirstValue("homeroom_class"), out var id) ? id : null;
}

public sealed class SystemClock : IClock
{
    public DateTime UtcNow => DateTime.UtcNow;
    public DateOnly Today => DateOnly.FromDateTime(DateTime.Now);
}
