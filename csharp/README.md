# SchoolAttendance — серверная часть на C# / ASP.NET Core 8

Слоистая архитектура (Clean Architecture):

- `SchoolAttendance.Domain` — сущности и бизнес-правила без зависимостей.
- `SchoolAttendance.Application` — интерфейсы репозиториев, DTO, сервисы сценариев.
- `SchoolAttendance.Infrastructure` — EF Core (`SchoolDbContext`) и реализации репозиториев.
- `SchoolAttendance.Api` — контроллеры Web API, DI, Swagger.
- `tests/SchoolAttendance.Tests` — модульные тесты xUnit для правил посещаемости.

```bash
dotnet test tests/SchoolAttendance.Tests
dotnet run --project src/SchoolAttendance.Api
```
