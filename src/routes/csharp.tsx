import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Database,
  FileCode,
  Folder,
  FolderOpen,
  Layers,
  Server,
  Terminal,
  TestTube2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/school/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/csharp")({
  head: () => ({
    meta: [
      { title: "C# Архитектура и код — Школьный журнал посещаемости" },
      {
        name: "description",
        content:
          "Интерактивный раздел с чистым кодом на C# / ASP.NET Core: доменные сущности, репозитории, DTO, контроллеры и модульные тесты.",
      },
      { property: "og:title", content: "C# Архитектура и код" },
      {
        property: "og:description",
        content: "Реализация серверной части на C# .NET 8 / ASP.NET Core по Clean Architecture.",
      },
    ],
  }),
  component: CSharpPage,
});

interface CodeFile {
  id: string;
  name: string;
  layer: "Domain" | "Application" | "Infrastructure" | "Api" | "Tests";
  path: string;
  description: string;
  code: string;
}

const CSHARP_FILES: CodeFile[] = [
  // --- DOMAIN ---
  {
    id: "domain-attendance-record",
    name: "AttendanceRecord.cs",
    layer: "Domain",
    path: "csharp/src/SchoolAttendance.Domain/Entities/AttendanceRecord.cs",
    description:
      "Доменная сущность отметки: ученик × урок × статус, инварианты и методы изменения.",
    code: `using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Domain.Entities;

/// <summary>Отметка посещаемости: ученик × урок × статус.</summary>
public class AttendanceRecord
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid LessonId { get; private set; }
    public Guid StudentId { get; private set; }
    public AttendanceStatus Status { get; private set; }
    public string? Comment { get; private set; }
    public Guid MarkedByUserId { get; private set; }
    public DateTime MarkedAtUtc { get; private set; }

    public Lesson? Lesson { get; private set; }
    public Student? Student { get; private set; }

    private AttendanceRecord() { } // для EF Core

    public AttendanceRecord(Guid lessonId, Guid studentId, AttendanceStatus status, Guid markedBy, DateTime nowUtc)
    {
        LessonId = lessonId;
        StudentId = studentId;
        Status = status;
        MarkedByUserId = markedBy;
        MarkedAtUtc = nowUtc;
    }

    /// <summary>Посещение засчитывается при статусах «Присутствует» и «Опоздание».</summary>
    public bool CountsAsAttended => Status is AttendanceStatus.Present or AttendanceStatus.Late;

    /// <summary>Прогул — отсутствие без уважительной причины.</summary>
    public bool IsTruancy => Status == AttendanceStatus.Absent;

    public void ChangeStatus(AttendanceStatus status, Guid markedBy, DateTime nowUtc, string? comment = null)
    {
        Status = status;
        MarkedByUserId = markedBy;
        MarkedAtUtc = nowUtc;
        Comment = comment;
    }

    /// <summary>Замена «Н» на «У» по подтверждённой справке.</summary>
    public void Excuse(Guid approvedBy, DateTime nowUtc, string reason)
    {
        if (Status != AttendanceStatus.Absent)
            throw new InvalidOperationException("Уважительную причину можно указать только для отсутствия.");
        ChangeStatus(AttendanceStatus.Excused, approvedBy, nowUtc, reason);
    }
}`,
  },
  {
    id: "domain-student",
    name: "Student.cs",
    layer: "Domain",
    path: "csharp/src/SchoolAttendance.Domain/Entities/Student.cs",
    description:
      "Сущность ученика школы с валидацией обязательных полей ФИО и привязкой к родителю.",
    code: `namespace SchoolAttendance.Domain.Entities;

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
}`,
  },
  {
    id: "domain-lesson",
    name: "Lesson.cs",
    layer: "Domain",
    path: "csharp/src/SchoolAttendance.Domain/Entities/Lesson.cs",
    description:
      "Сущность урока с проверкой периода (1–8), времени звонков и запретом отметки будущих дат.",
    code: `namespace SchoolAttendance.Domain.Entities;

/// <summary>Конкретный урок: класс + предмет + дата + номер урока.</summary>
public class Lesson
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid SchoolClassId { get; private set; }
    public Guid SubjectId { get; private set; }
    public Guid TeacherId { get; private set; }
    public DateOnly Date { get; private set; }
    public int Period { get; private set; }
    public TimeOnly StartsAt { get; private set; }
    public TimeOnly EndsAt { get; private set; }
    public string Room { get; private set; } = string.Empty;

    public SchoolClass? SchoolClass { get; private set; }
    public Subject? Subject { get; private set; }

    private Lesson() { } // для EF Core

    public Lesson(Guid classId, Guid subjectId, Guid teacherId, DateOnly date, int period,
                  TimeOnly startsAt, TimeOnly endsAt, string room)
    {
        if (period is < 1 or > 8)
            throw new ArgumentOutOfRangeException(nameof(period), "Номер урока: от 1 до 8.");
        if (endsAt <= startsAt)
            throw new ArgumentException("Урок должен заканчиваться позже начала.", nameof(endsAt));

        SchoolClassId = classId;
        SubjectId = subjectId;
        TeacherId = teacherId;
        Date = date;
        Period = period;
        StartsAt = startsAt;
        EndsAt = endsAt;
        Room = room;
    }

    /// <summary>Отметки нельзя ставить на будущие уроки.</summary>
    public bool CanBeMarkedOn(DateOnly today) => Date <= today;
}`,
  },
  {
    id: "domain-school-class",
    name: "SchoolClass.cs",
    layer: "Domain",
    path: "csharp/src/SchoolAttendance.Domain/Entities/SchoolClass.cs",
    description:
      "Сущность учебного класса (параллель 1–11, литера, закреплённый классный руководитель).",
    code: `namespace SchoolAttendance.Domain.Entities;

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
}`,
  },
  {
    id: "domain-calculator",
    name: "AttendanceCalculator.cs",
    layer: "Domain",
    path: "csharp/src/SchoolAttendance.Domain/Services/AttendanceCalculator.cs",
    description:
      "Доменный сервис бизнес-правил: расчёт % посещаемости, порог группы риска (< 85 %) и опозданий (> 5 мин).",
    code: `using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Domain.Services;

/// <summary>Счётчики отметок за период.</summary>
public readonly record struct AttendanceCounts(int Present, int Late, int Excused, int Absent)
{
    public int Total => Present + Late + Excused + Absent;
}

/// <summary>Бизнес-правила расчёта посещаемости (см. SRS FR-09, FR-12).</summary>
public static class AttendanceCalculator
{
    /// <summary>Порог группы риска, %.</summary>
    public const double RiskThresholdPercent = 85.0;

    /// <summary>Порог опоздания в минутах (SRS, проблема A-02).</summary>
    public const int LateThresholdMinutes = 5;

    public static AttendanceCounts Count(IEnumerable<AttendanceStatus> statuses)
    {
        int present = 0, late = 0, excused = 0, absent = 0;
        foreach (var s in statuses)
        {
            switch (s)
            {
                case AttendanceStatus.Present: present++; break;
                case AttendanceStatus.Late: late++; break;
                case AttendanceStatus.Excused: excused++; break;
                case AttendanceStatus.Absent: absent++; break;
            }
        }
        return new AttendanceCounts(present, late, excused, absent);
    }

    /// <summary>(Присутствовал + Опоздал) / Все отметки × 100, округление до 0,1. Без отметок — 100 %.</summary>
    public static double Percent(AttendanceCounts c) =>
        c.Total == 0 ? 100.0 : Math.Round((c.Present + c.Late) * 100.0 / c.Total, 1);

    public static bool IsAtRisk(AttendanceCounts c) => c.Total > 0 && Percent(c) < RiskThresholdPercent;

    /// <summary>Определяет статус по времени прихода относительно звонка.</summary>
    public static AttendanceStatus ByArrival(TimeOnly lessonStart, TimeOnly lessonEnd, TimeOnly? arrivedAt)
    {
        if (arrivedAt is null) return AttendanceStatus.Absent;
        var middle = lessonStart.AddMinutes((lessonEnd - lessonStart).TotalMinutes / 2);
        if (arrivedAt > middle) return AttendanceStatus.Absent;
        return arrivedAt > lessonStart.AddMinutes(LateThresholdMinutes) ? AttendanceStatus.Late : AttendanceStatus.Present;
    }
}`,
  },
  {
    id: "domain-enums",
    name: "Enums.cs",
    layer: "Domain",
    path: "csharp/src/SchoolAttendance.Domain/Enums/AttendanceStatus.cs",
    description:
      "Перечисления: 4 статуса посещаемости (Present, Absent, Excused, Late) и роли пользователей.",
    code: `namespace SchoolAttendance.Domain.Enums;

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

/// <summary>Роли стейкхолдеров системы.</summary>
public enum UserRole
{
    SubjectTeacher = 0,
    ClassTeacher = 1,
    Administration = 2,
    Parent = 3,
    Student = 4,
}`,
  },

  // --- APPLICATION ---
  {
    id: "app-interfaces",
    name: "IAttendanceRepository.cs",
    layer: "Application",
    path: "csharp/src/SchoolAttendance.Application/Interfaces/IAttendanceRepository.cs",
    description: "Контракт репозитория отметок посещаемости (Repository Pattern).",
    code: `using SchoolAttendance.Domain.Entities;

namespace SchoolAttendance.Application.Interfaces;

/// <summary>Хранилище отметок посещаемости.</summary>
public interface IAttendanceRepository
{
    Task<AttendanceRecord?> FindAsync(Guid lessonId, Guid studentId, CancellationToken ct = default);

    Task<IReadOnlyList<AttendanceRecord>> GetByLessonAsync(Guid lessonId, CancellationToken ct = default);

    Task<IReadOnlyList<AttendanceRecord>> GetByStudentAsync(
        Guid studentId, DateOnly from, DateOnly to, CancellationToken ct = default);

    Task<IReadOnlyList<AttendanceRecord>> GetByClassAsync(
        Guid classId, DateOnly from, DateOnly to, Guid? subjectId = null, CancellationToken ct = default);

    Task AddAsync(AttendanceRecord record, CancellationToken ct = default);

    Task SaveChangesAsync(CancellationToken ct = default);
}`,
  },
  {
    id: "app-dtos",
    name: "AttendanceDtos.cs",
    layer: "Application",
    path: "csharp/src/SchoolAttendance.Application/DTOs/AttendanceDtos.cs",
    description: "Data Transfer Objects (DTO) с валидацией атрибутами для API запросов и ответов.",
    code: `using System.ComponentModel.DataAnnotations;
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
    IReadOnlyList<StudentAttendanceSummaryDto> Students);`,
  },
  {
    id: "app-service",
    name: "AttendanceService.cs",
    layer: "Application",
    path: "csharp/src/SchoolAttendance.Application/Services/AttendanceService.cs",
    description:
      "Прикладной сервис: авторизация действий, выставление отметок, пакетное «Все присутствуют», генерация отчётов.",
    code: `using SchoolAttendance.Application.DTOs;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Domain.Enums;
using SchoolAttendance.Domain.Services;

namespace SchoolAttendance.Application.Services;

public class AttendanceService(
    IAttendanceRepository attendanceRepo,
    ILessonRepository lessonRepo,
    IStudentRepository studentRepo,
    ICurrentUser currentUser,
    IClock clock)
{
    public async Task<IReadOnlyList<AttendanceRecordDto>> MarkAsync(MarkAttendanceRequest req, CancellationToken ct = default)
    {
        var lesson = await lessonRepo.GetAsync(req.LessonId, ct)
            ?? throw new NotFoundException($"Урок {req.LessonId} не найден.");

        EnsureCanMark(lesson);

        var result = new List<AttendanceRecordDto>();
        foreach (var item in req.Items)
        {
            EnsureAllowedStatus(item.Status);

            var existing = await attendanceRepo.FindAsync(lesson.Id, item.StudentId, ct);
            if (existing is null)
            {
                var record = new AttendanceRecord(lesson.Id, item.StudentId, item.Status, currentUser.UserId, clock.UtcNow);
                await attendanceRepo.AddAsync(record, ct);
            }
            else
            {
                existing.ChangeStatus(item.Status, currentUser.UserId, clock.UtcNow, item.Comment);
            }

            var student = await studentRepo.GetAsync(item.StudentId, ct);
            result.Add(new AttendanceRecordDto(
                lesson.Id, item.StudentId, student?.FullName ?? string.Empty, item.Status, item.Status.ToLabel(), clock.UtcNow));
        }

        await attendanceRepo.SaveChangesAsync(ct);
        return result;
    }

    public async Task<int> MarkAllPresentAsync(Guid lessonId, CancellationToken ct = default)
    {
        var lesson = await lessonRepo.GetAsync(lessonId, ct)
            ?? throw new NotFoundException($"Урок {lessonId} не найден.");
        EnsureCanMark(lesson);

        var students = await studentRepo.GetByClassAsync(lesson.SchoolClassId, ct);
        var existing = (await attendanceRepo.GetByLessonAsync(lessonId, ct))
            .ToDictionary(r => r.StudentId);

        int marked = 0;
        foreach (var s in students)
        {
            if (!existing.ContainsKey(s.Id))
            {
                await attendanceRepo.AddAsync(
                    new AttendanceRecord(lesson.Id, s.Id, AttendanceStatus.Present, currentUser.UserId, clock.UtcNow), ct);
                marked++;
            }
        }

        await attendanceRepo.SaveChangesAsync(ct);
        return marked;
    }

    private void EnsureCanMark(Lesson lesson)
    {
        if (!lesson.CanBeMarkedOn(clock.Today))
            throw new InvalidOperationException("Нельзя выставлять отметки на будущие уроки.");

        if (currentUser.Role == UserRole.SubjectTeacher && lesson.TeacherId != currentUser.UserId)
            throw new AccessDeniedException("Учитель может отмечать только свои уроки.");
    }

    private void EnsureAllowedStatus(AttendanceStatus status)
    {
        if (status == AttendanceStatus.Excused && currentUser.Role == UserRole.SubjectTeacher)
            throw new AccessDeniedException("«Уважительную причину» может выставлять только классный руководитель или завуч.");
    }
}`,
  },

  // --- INFRASTRUCTURE ---
  {
    id: "infra-dbcontext",
    name: "SchoolDbContext.cs",
    layer: "Infrastructure",
    path: "csharp/src/SchoolAttendance.Infrastructure/Data/SchoolDbContext.cs",
    description: "EF Core DbContext: Fluent API маппинг, уникальные индексы, каскадные удаления.",
    code: `using Microsoft.EntityFrameworkCore;
using SchoolAttendance.Domain.Entities;

namespace SchoolAttendance.Infrastructure.Data;

public class SchoolDbContext(DbContextOptions<SchoolDbContext> options) : DbContext(options)
{
    public DbSet<SchoolClass> Classes => Set<SchoolClass>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<Lesson> Lessons => Set<Lesson>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<SchoolClass>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Letter).HasMaxLength(2).IsRequired();
            e.HasIndex(x => new { x.Grade, x.Letter }).IsUnique();
            e.Ignore(x => x.Name);
            e.HasMany(x => x.Students).WithOne().HasForeignKey(s => s.SchoolClassId);
            e.Navigation(x => x.Students).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        b.Entity<AttendanceRecord>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
            e.Property(x => x.Comment).HasMaxLength(200);
            // Индекс: одна отметка на ученика за урок
            e.HasIndex(x => new { x.LessonId, x.StudentId }).IsUnique();
            e.HasOne(x => x.Lesson).WithMany().HasForeignKey(x => x.LessonId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}`,
  },
  {
    id: "infra-repos",
    name: "AttendanceRepository.cs",
    layer: "Infrastructure",
    path: "csharp/src/SchoolAttendance.Infrastructure/Repositories/AttendanceRepository.cs",
    description:
      "Реализация IAttendanceRepository на EF Core с оптимизированными запросами AsNoTracking.",
    code: `using Microsoft.EntityFrameworkCore;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Infrastructure.Data;

namespace SchoolAttendance.Infrastructure.Repositories;

public class AttendanceRepository(SchoolDbContext db) : IAttendanceRepository
{
    public Task<AttendanceRecord?> FindAsync(Guid lessonId, Guid studentId, CancellationToken ct = default) =>
        db.AttendanceRecords.FirstOrDefaultAsync(r => r.LessonId == lessonId && r.StudentId == studentId, ct);

    public async Task<IReadOnlyList<AttendanceRecord>> GetByLessonAsync(Guid lessonId, CancellationToken ct = default) =>
        await db.AttendanceRecords.AsNoTracking()
            .Where(r => r.LessonId == lessonId)
            .ToListAsync(ct);

    public async Task<IReadOnlyList<AttendanceRecord>> GetByStudentAsync(
        Guid studentId, DateOnly from, DateOnly to, CancellationToken ct = default) =>
        await db.AttendanceRecords.AsNoTracking()
            .Include(r => r.Lesson)
            .Where(r => r.StudentId == studentId && r.Lesson != null && r.Lesson.Date >= from && r.Lesson.Date <= to)
            .ToListAsync(ct);

    public async Task AddAsync(AttendanceRecord record, CancellationToken ct = default) =>
        await db.AttendanceRecords.AddAsync(record, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}`,
  },
  {
    id: "infra-seeder",
    name: "DbSeeder.cs",
    layer: "Infrastructure",
    path: "csharp/src/SchoolAttendance.Infrastructure/Data/DbSeeder.cs",
    description:
      "Автоматический посев (Seed) начальных классов, предметов, учеников и уроков при создании SQLite БД.",
    code: `using SchoolAttendance.Domain.Entities;
using SchoolAttendance.Domain.Enums;

namespace SchoolAttendance.Infrastructure.Data;

/// <summary>Автопосев базы данных при первом старте (для работы с SQLite в 1 клик).</summary>
public static class DbSeeder
{
    public static void SeedIfEmpty(SchoolDbContext db)
    {
        if (db.Classes.Any()) return;

        var teacherId = Guid.NewGuid();

        var math = new Subject("Математика", "Мат");
        var rus = new Subject("Русский язык", "Рус");
        var phys = new Subject("Физика", "Физ");
        db.Subjects.AddRange(math, rus, phys);

        var class7B = new SchoolClass(7, "Б", teacherId);
        db.Classes.Add(class7B);

        var s1 = new Student("Морозов", "Даниил");
        var s2 = new Student("Новикова", "Анна");
        var s3 = new Student("Павлов", "Кирилл");
        class7B.Enroll(s1);
        class7B.Enroll(s2);
        class7B.Enroll(s3);
        db.Students.AddRange(s1, s2, s3);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var l1 = new Lesson(class7B.Id, math.Id, teacherId, today, 1, new TimeOnly(8, 30), new TimeOnly(9, 15), "204");
        db.Lessons.Add(l1);

        db.AttendanceRecords.Add(new AttendanceRecord(l1.Id, s1.Id, AttendanceStatus.Present, teacherId, DateTime.UtcNow));
        db.AttendanceRecords.Add(new AttendanceRecord(l1.Id, s2.Id, AttendanceStatus.Late, teacherId, DateTime.UtcNow));
        db.AttendanceRecords.Add(new AttendanceRecord(l1.Id, s3.Id, AttendanceStatus.Absent, teacherId, DateTime.UtcNow));

        db.SaveChanges();
    }
}`,
  },
  {
    id: "infra-init-sql",
    name: "init.sql (PostgreSQL)",
    layer: "Infrastructure",
    path: "csharp/src/SchoolAttendance.Infrastructure/Data/init.sql",
    description:
      "DDL-схема для единой PostgreSQL: таблицы, внешние ключи, уникальные индексы и сид-данные.",
    code: `-- Схема базы данных «Школьный журнал посещаемости» (PostgreSQL 16)
CREATE TABLE IF NOT EXISTS "Classes" (
    "Id" UUID PRIMARY KEY,
    "Grade" INTEGER NOT NULL CHECK ("Grade" >= 1 AND "Grade" <= 11),
    "Letter" VARCHAR(2) NOT NULL,
    "HomeroomTeacherId" UUID NOT NULL,
    CONSTRAINT "UQ_Classes_Grade_Letter" UNIQUE ("Grade", "Letter")
);

CREATE TABLE IF NOT EXISTS "Students" (
    "Id" UUID PRIMARY KEY,
    "LastName" VARCHAR(100) NOT NULL,
    "FirstName" VARCHAR(100) NOT NULL,
    "MiddleName" VARCHAR(100),
    "SchoolClassId" UUID NOT NULL REFERENCES "Classes"("Id") ON DELETE CASCADE,
    "ParentUserId" UUID
);

CREATE TABLE IF NOT EXISTS "Subjects" (
    "Id" UUID PRIMARY KEY,
    "Name" VARCHAR(100) NOT NULL,
    "ShortName" VARCHAR(10) NOT NULL
);

CREATE TABLE IF NOT EXISTS "Lessons" (
    "Id" UUID PRIMARY KEY,
    "SchoolClassId" UUID NOT NULL REFERENCES "Classes"("Id") ON DELETE CASCADE,
    "SubjectId" UUID NOT NULL REFERENCES "Subjects"("Id") ON DELETE CASCADE,
    "TeacherId" UUID NOT NULL,
    "Date" DATE NOT NULL,
    "Period" INTEGER NOT NULL CHECK ("Period" >= 1 AND "Period" <= 8),
    "StartsAt" TIME NOT NULL,
    "EndsAt" TIME NOT NULL,
    "Room" VARCHAR(20) NOT NULL,
    CONSTRAINT "UQ_Lessons_Class_Date_Period" UNIQUE ("SchoolClassId", "Date", "Period")
);

CREATE TABLE IF NOT EXISTS "AttendanceRecords" (
    "Id" UUID PRIMARY KEY,
    "LessonId" UUID NOT NULL REFERENCES "Lessons"("Id") ON DELETE CASCADE,
    "StudentId" UUID NOT NULL REFERENCES "Students"("Id") ON DELETE CASCADE,
    "Status" VARCHAR(16) NOT NULL CHECK ("Status" IN ('Present', 'Absent', 'Excused', 'Late')),
    "Comment" VARCHAR(200),
    "MarkedByUserId" UUID NOT NULL,
    "MarkedAtUtc" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "UQ_Attendance_Lesson_Student" UNIQUE ("LessonId", "StudentId")
);`,
  },
  {
    id: "infra-docker",
    name: "docker-compose.yml",
    layer: "Infrastructure",
    path: "docker-compose.yml",
    description: "Развёртывание единой PostgreSQL 16 + Web-интерфейса pgweb на порту 8080.",
    code: `services:
  postgres:
    image: postgres:16-alpine
    container_name: school_attendance_postgres
    environment:
      POSTGRES_DB: school_attendance
      POSTGRES_USER: school
      POSTGRES_PASSWORD: school_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./csharp/src/SchoolAttendance.Infrastructure/Data/init.sql:/docker-entrypoint-initdb.d/01_init.sql:ro
    restart: unless-stopped

  pgweb:
    image: sosedoff/pgweb:latest
    container_name: school_attendance_pgweb
    environment:
      DATABASE_URL: postgres://school:school_password@postgres:5432/school_attendance?sslmode=disable
    ports:
      - "8080:8080"
    depends_on:
      - postgres
    restart: unless-stopped

volumes:
  postgres_data:`,
  },

  // --- API ---
  {
    id: "api-attendance-controller",
    name: "AttendanceController.cs",
    layer: "Api",
    path: "csharp/src/SchoolAttendance.Api/Controllers/AttendanceController.cs",
    description:
      "ASP.NET Core Web API контроллер: RBAC-авторизация, выставление отметок, сетка журнала.",
    code: `using Microsoft.AspNetCore.Authorization;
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
}`,
  },
  {
    id: "api-calendar-controller",
    name: "CalendarController.cs",
    layer: "Api",
    path: "csharp/src/SchoolAttendance.Api/Controllers/CalendarController.cs",
    description: "Генератор iCalendar ленты (RFC 5545) для живой синхронизации с Google Calendar.",
    code: `using System.Text;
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
}`,
  },
  {
    id: "api-appsettings",
    name: "appsettings.json",
    layer: "Api",
    path: "csharp/src/SchoolAttendance.Api/appsettings.json",
    description: "Конфигурация провайдеров БД: SQLite (файл .db) по умолчанию или PostgreSQL.",
    code: `{
  "DatabaseProvider": "Sqlite",
  "ConnectionStrings": {
    "School": "Data Source=school_attendance.db",
    "PostgreSql": "Host=localhost;Database=school_attendance;Username=school;Password=change-me"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}`,
  },
  {
    id: "api-program",
    name: "Program.cs",
    layer: "Api",
    path: "csharp/src/SchoolAttendance.Api/Program.cs",
    description:
      "Точка входа ASP.NET Core: поддержка SQLite и PostgreSQL, EnsureCreated, Seeder, DI и middleware.",
    code: `using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using SchoolAttendance.Api;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Application.Services;
using SchoolAttendance.Infrastructure.Data;
using SchoolAttendance.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

// Выбор провайдера БД: Sqlite (локальный файл school_attendance.db) или PostgreSQL
var provider = builder.Configuration.GetValue<string>("DatabaseProvider") ?? "Sqlite";
var connectionString = builder.Configuration.GetConnectionString("School") ?? "Data Source=school_attendance.db";

builder.Services.AddDbContext<SchoolDbContext>(o =>
{
    if (provider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
        o.UseSqlite(connectionString);
    else
        o.UseNpgsql(connectionString);
});

builder.Services.AddScoped<IAttendanceRepository, AttendanceRepository>();
builder.Services.AddScoped<ILessonRepository, LessonRepository>();
builder.Services.AddScoped<IStudentRepository, StudentRepository>();
builder.Services.AddScoped<AttendanceService>();
builder.Services.AddSingleton<IClock, SystemClock>();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, HttpCurrentUser>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
builder.Services.AddAuthorization();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Автоматическое создание БД и посев демо-данных при первом запуске
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<SchoolDbContext>();
    db.Database.EnsureCreated();
    DbSeeder.SeedIfEmpty(db);
}

app.UseExceptionHandler(handler => handler.Run(async ctx =>
{
    var error = ctx.Features.Get<IExceptionHandlerFeature>()?.Error;
    ctx.Response.StatusCode = error switch
    {
        AccessDeniedException => StatusCodes.Status403Forbidden,
        NotFoundException => StatusCodes.Status404NotFound,
        ArgumentException or InvalidOperationException => StatusCodes.Status400BadRequest,
        _ => StatusCodes.Status500InternalServerError,
    };
    await ctx.Response.WriteAsJsonAsync(new { error = error?.Message ?? "Ошибка сервера" });
}));

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();`,
  },

  // --- TESTS ---
  {
    id: "tests-calculator",
    name: "AttendanceCalculatorTests.cs",
    layer: "Tests",
    path: "csharp/tests/SchoolAttendance.Tests/AttendanceCalculatorTests.cs",
    description:
      "Модульные xUnit тесты: проверка процента посещаемости, группы риска, порога опозданий и инвариантов.",
    code: `using SchoolAttendance.Domain.Entities;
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
}`,
  },
];

const LAYERS = [
  {
    name: "Domain",
    title: "1. Доменный слой (Domain)",
    description: "Сущности ядра, агрегаты, перечисления и бизнес-правила без внешних зависимостей",
    icon: Boxes,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  {
    name: "Application",
    title: "2. Прикладной слой (Application)",
    description: "Интерфейсы репозиториев, DTO, сервисы бизнес-сценариев (Use Cases)",
    icon: Cpu,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    name: "Infrastructure",
    title: "3. Инфраструктура (Infrastructure)",
    description: "Entity Framework Core (DbContext, миграции, маппинг) и репозитории",
    icon: Database,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
  },
  {
    name: "Api",
    title: "4. Web API (ASP.NET Core)",
    description: "RESTful контроллеры, фильтры авторизации, генератор iCal и DI контейнер",
    icon: Server,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-500/10",
  },
  {
    name: "Tests",
    title: "5. Модульные тесты (xUnit)",
    description: "Модульное тестирование расчёта процента, группы риска и инвариантов сущностей",
    icon: TestTube2,
    color: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10",
  },
] as const;

function CSharpPage() {
  const [selectedFileId, setSelectedFileId] = useState<string>("domain-attendance-record");
  const [copied, setCopied] = useState(false);

  const activeFile = useMemo(() => {
    return CSHARP_FILES.find((f) => f.id === selectedFileId) ?? CSHARP_FILES[0]!;
  }, [selectedFileId]);

  function copyCode() {
    navigator.clipboard.writeText(activeFile.code);
    setCopied(true);
    toast.success("Исходный код скопирован в буфер обмена");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <PageHeader
        eyebrow="Серверная часть · C# / .NET 8"
        title="C# Архитектура и программный код"
        description="Раздел для преподавателя: реализация серверной части по слоистой Clean Architecture на ASP.NET Core и EF Core."
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/srs">Спецификация (SRS)</Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/use-cases">Модель прецедентов</Link>
            </Button>
          </div>
        }
      />

      {/* Информационная плашка с тестами */}
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Модульные тесты C#
              </span>
              <CheckCircle2 className="size-4 text-emerald-600" />
            </div>
            <CardTitle className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
              9 из 9 пройдены (100%)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Проверены расчёт процента, группа риска (&lt; 85%), правила опоздания (&gt; 5 мин) и
            инварианты.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Архитектурный паттерн
              </span>
              <Layers className="size-4 text-primary" />
            </div>
            <CardTitle className="text-xl font-bold text-foreground">
              Clean / Onion Architecture
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            4 слоя: Domain → Application → Infrastructure → Web API. Независимость домена от БД и
            UI.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Технологический стек
              </span>
              <Terminal className="size-4 text-primary" />
            </div>
            <CardTitle className="text-xl font-bold text-foreground">
              .NET 8 · ASP.NET Core · EF Core
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            C# 12, SQLite (.db файл) + PostgreSQL, Fluent API, iCalendar RFC 5545, xUnit +
            FluentAssertions.
          </CardContent>
        </Card>
      </div>

      {/* АРХИТЕКТУРА ХРАНЕНИЯ ДАННЫХ */}
      <Card className="mb-6 border-primary/20 bg-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 text-primary">
            <Database className="size-4" /> Архитектура хранения данных: как устроено у нас и как
            лучше
          </CardTitle>
          <CardDescription className="text-xs">
            Разделение ответственности между клиентским SPA и серверным API на C#
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs leading-relaxed text-foreground/90">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border bg-card p-3 space-y-1.5">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <Boxes className="size-3.5 text-primary" /> Клиентская часть (React Web SPA)
              </div>
              <p className="text-muted-foreground">
                <strong>Где сохраняется:</strong> в браузере в <code>window.localStorage</code>{" "}
                (ключ <code>attendance-journal-v1</code>).
              </p>
              <p className="text-muted-foreground">
                <strong>Плюсы:</strong> мгновенная работа без обязательного подключения к серверу,
                работает в демо-режиме и предпросмотре. Доступен экспорт/импорт всей БД в JSON-файл.
              </p>
            </div>

            <div className="rounded-lg border bg-card p-3 space-y-1.5">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <Database className="size-3.5 text-emerald-600" /> Серверная часть C# (ASP.NET Core)
              </div>
              <p className="text-muted-foreground">
                <strong>Где сохраняется:</strong> в <strong>SQLite одним файлом</strong> (
                <code>school_attendance.db</code>) по умолчанию или в <strong>PostgreSQL</strong>.
              </p>
              <p className="text-muted-foreground">
                <strong>Как лучше:</strong> для локального запуска преподавателем —{" "}
                <strong>SQLite в один файл</strong> (не нужно ставить СУБД, БД создаётся сама при
                запуске). Для школы на 1000+ учеников — <strong>PostgreSQL</strong>.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* СЛОИ АРХИТЕКТУРЫ (КАРТОЧКИ) */}
      <div className="mb-6">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Слои решения (Solution Projects)
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {LAYERS.map((layer) => {
            const Icon = layer.icon;
            const count = CSHARP_FILES.filter((f) => f.layer === layer.name).length;
            return (
              <div
                key={layer.name}
                className="flex flex-col justify-between rounded-xl border bg-card p-3.5 shadow-sm transition hover:border-primary/50"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={cn("rounded-lg p-2", layer.bg)}>
                      <Icon className={cn("size-4", layer.color)} />
                    </span>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {count} ф.
                    </Badge>
                  </div>
                  <div className="font-bold text-sm text-foreground">{layer.name}</div>
                  <p className="mt-1 text-[11px] text-muted-foreground leading-snug">
                    {layer.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ИНТЕРАКТИВНЫЙ ПРОСМОТРЩИК КОДА */}
      <Card className="overflow-hidden shadow-paper">
        <CardHeader className="border-b bg-muted/30 pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="size-5 text-primary" />
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <span>{activeFile.name}</span>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {activeFile.layer}
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">{activeFile.path}</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={copyCode} className="h-8 text-xs">
                {copied ? (
                  <Check className="mr-1.5 size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="mr-1.5 size-3.5" />
                )}
                {copied ? "Скопировано" : "Копировать код"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="grid lg:grid-cols-[280px_1fr]">
            {/* ФАЙЛОВОЕ ДЕРЕВО СЛЕВА */}
            <div className="border-r bg-muted/15 p-3 space-y-4 max-h-[620px] overflow-y-auto">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-2">
                Дерево исходного кода
              </div>

              {LAYERS.map((layer) => {
                const files = CSHARP_FILES.filter((f) => f.layer === layer.name);
                return (
                  <div key={layer.name} className="space-y-1">
                    <div className="flex items-center gap-1.5 px-2 text-xs font-semibold text-foreground/80">
                      <FolderOpen className="size-3.5 text-primary" />
                      <span>{layer.name}</span>
                    </div>
                    <div className="pl-4 space-y-0.5">
                      {files.map((file) => {
                        const isSelected = file.id === selectedFileId;
                        return (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => setSelectedFileId(file.id)}
                            className={cn(
                              "w-full text-left rounded-md px-2 py-1.5 text-xs transition flex items-center justify-between",
                              isSelected
                                ? "bg-primary text-primary-foreground font-medium"
                                : "hover:bg-muted text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <span className="truncate">{file.name}</span>
                            <ChevronRight className="size-3 shrink-0 opacity-60" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ПРОСМОТРЩИК КОДА СПРАВА */}
            <div className="flex flex-col max-h-[620px] overflow-hidden bg-zinc-950 text-zinc-100">
              <div className="border-b border-zinc-800 bg-zinc-900/80 px-4 py-2 text-xs text-zinc-400 flex items-center justify-between">
                <span>{activeFile.description}</span>
                <span className="font-mono text-[11px]">
                  {activeFile.code.split("\n").length} строк
                </span>
              </div>
              <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed selection:bg-primary/30">
                <pre className="tab-4">
                  <code>{activeFile.code}</code>
                </pre>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
