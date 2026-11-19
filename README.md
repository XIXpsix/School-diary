# Classbeat Attendance Journal

Создай систему «Школьный журнал посещаемости» (Вариант 16, студент Лебедев).

Требования из задания:

1. Предметная область: Школьный журнал посещаемости.
2. Стейкхолдеры: Учитель-предметник, Классный руководитель, Завуч/Администрация, Родители, Ученик — с отдельными интерфейсами и целями.
3. Функционал:
   - Учет посещаемости по классам, предметам, датам и урокам (статусы: Присутствует, Отсутствует, Уважительная причина / справка, Опоздание).
   - Электронный журнал с сеткой дат и быстрым выставлением отметок.
   - Сводные ведомости и аналитика посещаемости (процент посещаемости, статистика прогулов по классам и ученикам).
   - Расписание занятий и календарь уроков с поддержкой синхронизации с Google Calendar.
4. Требование преподавателя по C#:
   - Встроить в приложение отдельный интерактивный раздел «C# Архитектура и код» с чистым кодом на C# / ASP.NET Core: доменные модели (Student, AttendanceRecord, Lesson, Subject, SchoolClass), интерфейсы репозиториев (IAttendanceRepository), DTO и контроллеры Web API, чтобы преподаватель видел C#-реализацию системы.
5. Интерактивная спецификация требований (SRS) и модель прецедентов (Use Case): описание акторов, сценариев использования и визуализация Use Case диаграммы прямо в приложении.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/492e9bd1-2705-487d-9114-47f98e3e7f81).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
