namespace SchoolAttendance.Domain.Entities;

/// <summary>Учебный класс, например «7 «Б»».</summary>
public class SchoolClass
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public int Grade { get; private set; }
    public string Letter { get; private set; } = string.Empty;
    public Guid HomeroomTeacherId { get; private set; }

    private readonly List<Student> _students = new();
    public IReadOnlyCollection<Student> Students => _students.AsReadOnly();

    private SchoolClass() { } // для EF Core

    public SchoolClass(int grade, string letter, Guid homeroomTeacherId)
    {
        if (grade is < 1 or > 11)
            throw new ArgumentOutOfRangeException(nameof(grade), "Класс должен быть от 1 до 11.");
        if (string.IsNullOrWhiteSpace(letter))
            throw new ArgumentException("Литера класса обязательна.", nameof(letter));

        Grade = grade;
        Letter = letter.Trim().ToUpperInvariant();
        HomeroomTeacherId = homeroomTeacherId;
    }

    public string Name => $"{Grade} «{Letter}»";

    public void Enroll(Student student)
    {
        if (_students.Any(s => s.Id == student.Id)) return;
        student.MoveToClass(Id);
        _students.Add(student);
    }
}
