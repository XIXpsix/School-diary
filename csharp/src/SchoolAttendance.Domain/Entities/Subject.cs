namespace SchoolAttendance.Domain.Entities;

/// <summary>Учебный предмет.</summary>
public class Subject
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public string Name { get; private set; } = string.Empty;
    public string ShortName { get; private set; } = string.Empty;

    private Subject() { } // для EF Core

    public Subject(string name, string shortName)
    {
        Name = string.IsNullOrWhiteSpace(name) ? throw new ArgumentException("Название обязательно.", nameof(name)) : name.Trim();
        ShortName = shortName.Trim();
    }
}
