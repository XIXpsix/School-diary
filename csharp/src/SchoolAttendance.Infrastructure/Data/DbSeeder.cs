using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Infrastructure.Data;

/// <summary>
/// Автоматическое заполнение базы данных демонстрационными данными при первом старте.
/// Позволяет запускать систему локально на SQLite без предварительной ручной настройки.
/// </summary>
public static class DbSeeder
{
    public static void SeedIfEmpty(SchoolDbContext db)
    {
        if (db.Classes.Any()) return;

        var teacherId = Guid.NewGuid();

        // 1. Предметы
        var math = new Subject("Математика", "Мат");
        var rus = new Subject("Русский язык", "Рус");
        var lit = new Subject("Литература", "Лит");
        var eng = new Subject("Английский язык", "Англ");
        var hist = new Subject("История", "Ист");
        var phys = new Subject("Физика", "Физ");
        var bio = new Subject("Биология", "Био");
        var pe = new Subject("Физкультура", "Физк");
        var inf = new Subject("Информатика", "Инф");

        db.Subjects.AddRange(math, rus, lit, eng, hist, phys, bio, pe, inf);

        // 2. Классы
        var class5A = new SchoolClass(5, "А", teacherId);
        var class7B = new SchoolClass(7, "Б", teacherId);
        var class9V = new SchoolClass(9, "В", teacherId);

        db.Classes.AddRange(class5A, class7B, class9V);

        // 3. Ученики для 7 «Б»
        var s1 = new Student("Морозов", "Даниил");
        var s2 = new Student("Новикова", "Анна");
        var s3 = new Student("Павлов", "Кирилл");
        var s4 = new Student("Романова", "Виктория");
        var s5 = new Student("Семёнов", "Иван");
        var s6 = new Student("Тарасова", "Мария");
        var s7 = new Student("Фёдоров", "Максим");
        var s8 = new Student("Хохлова", "Дарья");
        var s9 = new Student("Чернов", "Никита");
        var s10 = new Student("Шестакова", "Ксения");

        class7B.Enroll(s1);
        class7B.Enroll(s2);
        class7B.Enroll(s3);
        class7B.Enroll(s4);
        class7B.Enroll(s5);
        class7B.Enroll(s6);
        class7B.Enroll(s7);
        class7B.Enroll(s8);
        class7B.Enroll(s9);
        class7B.Enroll(s10);

        db.Students.AddRange(s1, s2, s3, s4, s5, s6, s7, s8, s9, s10);

        // 4. Уроки на текущую и прошедшую недели для демонстрации
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var l1 = new Lesson(class7B.Id, math.Id, teacherId, today, 1, new TimeOnly(8, 30), new TimeOnly(9, 15), "204");
        var l2 = new Lesson(class7B.Id, phys.Id, teacherId, today, 2, new TimeOnly(9, 25), new TimeOnly(10, 10), "301");
        var l3 = new Lesson(class7B.Id, rus.Id, teacherId, today, 3, new TimeOnly(10, 30), new TimeOnly(11, 15), "112");

        db.Lessons.AddRange(l1, l2, l3);

        // 5. Демо-отметки на первом уроке
        var r1 = new AttendanceRecord(l1.Id, s1.Id, AttendanceStatus.Present, teacherId, DateTime.UtcNow);
        var r2 = new AttendanceRecord(l1.Id, s2.Id, AttendanceStatus.Present, teacherId, DateTime.UtcNow);
        var r3 = new AttendanceRecord(l1.Id, s3.Id, AttendanceStatus.Late, teacherId, DateTime.UtcNow);
        var r4 = new AttendanceRecord(l1.Id, s4.Id, AttendanceStatus.Absent, teacherId, DateTime.UtcNow);

        db.AttendanceRecords.AddRange(r1, r2, r3, r4);

        db.SaveChanges();
    }
}
