using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using SchoolAttendance.Api;
using SchoolAttendance.Application.Interfaces;
using SchoolAttendance.Application.Services;
using SchoolAttendance.Infrastructure.Data;
using SchoolAttendance.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

// Выбор провайдера БД: PostgreSql (единая СУБД) или Sqlite (локальный файл .db)
var provider = builder.Configuration.GetValue<string>("DatabaseProvider") ?? "PostgreSql";
var connectionString = builder.Configuration.GetConnectionString("School")
    ?? (provider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase)
        ? "Data Source=school_attendance.db"
        : "Host=localhost;Port=5432;Database=school_attendance;Username=school;Password=school_password");

builder.Services.AddDbContext<SchoolDbContext>(o =>
{
    if (provider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
    {
        o.UseSqlite(connectionString);
    }
    else
    {
        o.UseNpgsql(connectionString);
    }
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

// Инициализация БД и посев демо-данных
using (var scope = app.Services.CreateScope())
{
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var db = scope.ServiceProvider.GetRequiredService<SchoolDbContext>();
    try
    {
        db.Database.EnsureCreated();
        DbSeeder.SeedIfEmpty(db);
        logger.LogInformation("База данных ({Provider}) успешно инициализирована.", provider);
    }
    catch (Exception ex)
    {
        logger.LogWarning(ex, "Не удалось подключиться к базе данных {Provider}. Запустите PostgreSQL командой: docker compose up -d", provider);
    }
}

// Доменные исключения → HTTP-коды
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

app.Run();
