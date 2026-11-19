-- =========================================================================
-- Схема базы данных «Школьный журнал посещаемости» (PostgreSQL 15+)
-- Соответствует модели данных EF Core в SchoolAttendance.Infrastructure
-- =========================================================================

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
);

-- Индексы для быстрого поиска в журнале и ведомостях
CREATE INDEX IF NOT EXISTS "IX_Students_ClassId" ON "Students"("SchoolClassId");
CREATE INDEX IF NOT EXISTS "IX_Lessons_Class_Date" ON "Lessons"("SchoolClassId", "Date");
CREATE INDEX IF NOT EXISTS "IX_Lessons_Teacher_Date" ON "Lessons"("TeacherId", "Date");
CREATE INDEX IF NOT EXISTS "IX_Attendance_Student" ON "AttendanceRecords"("StudentId");
CREATE INDEX IF NOT EXISTS "IX_Attendance_Lesson" ON "AttendanceRecords"("LessonId");

-- =========================================================================
-- НАЧАЛЬНЫЕ ДАННЫЕ (SEED DATA)
-- =========================================================================

-- Учитель по умолчанию (Иванова М. П.)
DO $$
DECLARE
    teacher_uuid UUID := '11111111-1111-1111-1111-111111111111';
    class7b_uuid UUID := '22222222-2222-2222-2222-222222222222';
    math_uuid    UUID := '33333333-3333-3333-3333-333333333333';
    rus_uuid     UUID := '44444444-4444-4444-4444-444444444444';
    phys_uuid    UUID := '55555555-5555-5555-5555-555555555555';
    s1_uuid      UUID := 'aaaaaaaa-1111-1111-1111-111111111111';
    s2_uuid      UUID := 'aaaaaaaa-2222-2222-2222-222222222222';
    s3_uuid      UUID := 'aaaaaaaa-3333-3333-3333-333333333333';
    s4_uuid      UUID := 'aaaaaaaa-4444-4444-4444-444444444444';
    s5_uuid      UUID := 'aaaaaaaa-5555-5555-5555-555555555555';
    lesson1_uuid UUID := 'bbbbbbbb-1111-1111-1111-111111111111';
BEGIN
    -- Предметы
    INSERT INTO "Subjects" ("Id", "Name", "ShortName") VALUES
        (math_uuid, 'Математика', 'Мат'),
        (rus_uuid, 'Русский язык', 'Рус'),
        (phys_uuid, 'Физика', 'Физ')
    ON CONFLICT ("Id") DO NOTHING;

    -- Класс 7 «Б»
    INSERT INTO "Classes" ("Id", "Grade", "Letter", "HomeroomTeacherId") VALUES
        (class7b_uuid, 7, 'Б', teacher_uuid)
    ON CONFLICT ("Id") DO NOTHING;

    -- Ученики
    INSERT INTO "Students" ("Id", "LastName", "FirstName", "MiddleName", "SchoolClassId", "ParentUserId") VALUES
        (s1_uuid, 'Морозов', 'Даниил', 'Александрович', class7b_uuid, NULL),
        (s2_uuid, 'Новикова', 'Анна', 'Сергеевна', class7b_uuid, NULL),
        (s3_uuid, 'Павлов', 'Кирилл', 'Дмитриевич', class7b_uuid, NULL),
        (s4_uuid, 'Романова', 'Виктория', 'Игоревна', class7b_uuid, NULL),
        (s5_uuid, 'Семёнов', 'Иван', 'Владимирович', class7b_uuid, NULL)
    ON CONFLICT ("Id") DO NOTHING;

    -- Урок на текущую дату
    INSERT INTO "Lessons" ("Id", "SchoolClassId", "SubjectId", "TeacherId", "Date", "Period", "StartsAt", "EndsAt", "Room") VALUES
        (lesson1_uuid, class7b_uuid, math_uuid, teacher_uuid, CURRENT_DATE, 1, '08:30:00', '09:15:00', '204')
    ON CONFLICT ("Id") DO NOTHING;

    -- Отметки посещаемости
    INSERT INTO "AttendanceRecords" ("Id", "LessonId", "StudentId", "Status", "Comment", "MarkedByUserId", "MarkedAtUtc") VALUES
        (gen_random_uuid(), lesson1_uuid, s1_uuid, 'Present', NULL, teacher_uuid, NOW()),
        (gen_random_uuid(), lesson1_uuid, s2_uuid, 'Present', NULL, teacher_uuid, NOW()),
        (gen_random_uuid(), lesson1_uuid, s3_uuid, 'Late', 'Опоздал на 7 минут', teacher_uuid, NOW()),
        (gen_random_uuid(), lesson1_uuid, s4_uuid, 'Absent', NULL, teacher_uuid, NOW())
    ON CONFLICT ("LessonId", "StudentId") DO NOTHING;
END $$;
