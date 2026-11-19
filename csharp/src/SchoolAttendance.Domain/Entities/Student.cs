namespace SchoolAttendance.Domain.Entities;

/// <summary>Ученик школы.</summary>
public class Student
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public string LastName { get; private set; } = string.Empty;
    public string FirstName { get; private set; } = string.Empty;
    public string? MiddleName { get; private set; }
    public Guid SchoolClassId { get; private set; }
    public Guid? ParentUserId { get; private set; }

    private Student() { } // для EF Core

    public Student(string lastName, string firstName, string? middleName = null, Guid? parentUserId = null)
    {
        LastName = Require(lastName, nameof(lastName));
        FirstName = Require(firstName, nameof(firstName));
        MiddleName = string.IsNullOrWhiteSpace(middleName) ? null : middleName.Trim();
        ParentUserId = parentUserId;
    }

    public string FullName => string.Join(' ', new[] { LastName, FirstName, MiddleName }.Where(x => x is not null));

    internal void MoveToClass(Guid classId) => SchoolClassId = classId;

    private static string Require(string value, string name) =>
        string.IsNullOrWhiteSpace(value) ? throw new ArgumentException("Поле обязательно.", name) : value.Trim();
}
