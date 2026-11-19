using Microsoft.EntityFrameworkCore;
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

        b.Entity<Student>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.LastName).HasMaxLength(100).IsRequired();
            e.Property(x => x.FirstName).HasMaxLength(100).IsRequired();
            e.Property(x => x.MiddleName).HasMaxLength(100);
            e.Ignore(x => x.FullName);
        });

        b.Entity<Subject>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(100).IsRequired();
            e.Property(x => x.ShortName).HasMaxLength(10);
        });

        b.Entity<Lesson>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Room).HasMaxLength(20);
            e.HasIndex(x => new { x.SchoolClassId, x.Date, x.Period }).IsUnique();
            e.HasOne(x => x.SchoolClass).WithMany().HasForeignKey(x => x.SchoolClassId);
            e.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId);
        });

        b.Entity<AttendanceRecord>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
            e.Property(x => x.Comment).HasMaxLength(200);
            // Одна отметка на ученика за урок
            e.HasIndex(x => new { x.LessonId, x.StudentId }).IsUnique();
            e.HasOne(x => x.Lesson).WithMany().HasForeignKey(x => x.LessonId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
