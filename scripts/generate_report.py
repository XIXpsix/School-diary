import os
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'''
        <w:tcMar {nsdecls("w")}>
            <w:top w:w="{top}" w:type="dxa"/>
            <w:bottom w:w="{bottom}" w:type="dxa"/>
            <w:left w:w="{left}" w:type="dxa"/>
            <w:right w:w="{right}" w:type="dxa"/>
        </w:tcMar>
    ''')
    tcPr.append(tcMar)

def style_table(table, col_widths=None):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(table.rows):
        trPr = row._tr.get_or_add_trPr()
        trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        
        if i == 0:
            trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
            
        for j, cell in enumerate(row.cells):
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=80, bottom=80, left=120, right=120)
            if col_widths and j < len(col_widths):
                cell.width = col_widths[j]
            if i == 0:
                set_cell_background(cell, "F1F5F9")
                for p in cell.paragraphs:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    for r in p.runs:
                        r.font.bold = True
                        r.font.size = Pt(9.5)
                        r.font.color.rgb = RGBColor(30, 41, 59)
            else:
                if i % 2 == 1:
                    set_cell_background(cell, "FFFFFF")
                else:
                    set_cell_background(cell, "F8FAFC")
                for p in cell.paragraphs:
                    for r in p.runs:
                        r.font.size = Pt(9)
                        r.font.color.rgb = RGBColor(51, 65, 85)

def add_code_block(doc, code_text):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = tbl.cell(0, 0)
    set_cell_background(cell, "0F172A")
    set_cell_margins(cell, top=140, bottom=140, left=180, right=180)
    p = cell.paragraphs[0]
    p.paragraph_format.line_spacing = 1.15
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run(code_text.strip())
    run.font.name = "Consolas"
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(241, 245, 249)
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

def add_mermaid_section(doc, title, description, code):
    doc.add_heading(title, level=2)
    p_desc = doc.add_paragraph(description)
    p_desc.paragraph_format.space_after = Pt(4)
    p_lbl = doc.add_paragraph()
    r = p_lbl.add_run(f"Листинг кода диаграммы Mermaid ({title}):")
    r.font.bold = True
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(14, 116, 144)
    p_lbl.paragraph_format.space_after = Pt(2)
    add_code_block(doc, code)

def generate_report():
    doc = Document()

    # Base page settings (A4, 2cm margins)
    section = doc.sections[0]
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    section.top_margin = Inches(0.79)
    section.bottom_margin = Inches(0.79)
    section.left_margin = Inches(0.98)
    section.right_margin = Inches(0.79)

    # Styles
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Times New Roman'
    normal_style.font.size = Pt(11)
    normal_style.font.color.rgb = RGBColor(30, 41, 59)
    normal_style.paragraph_format.line_spacing = 1.15
    normal_style.paragraph_format.space_after = Pt(4)

    # ==================== ТИТУЛЬНЫЙ ЛИСТ ====================
    p_inst = doc.add_paragraph()
    p_inst.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_inst = p_inst.add_run("МИНИСТЕРСТВО НАУКИ И ВЫСШЕГО ОБРАЗОВАНИЯ РОССИЙСКОЙ ФЕДЕРАЦИИ\n")
    r_inst.font.bold = True
    r_inst.font.size = Pt(10)
    p_inst.add_run("ФЕДЕРАЛЬНОЕ ГОСУДАРСТВЕННОЕ АВТОНОМНОЕ ОБРАЗОВАТЕЛЬНОЕ УЧРЕЖДЕНИЕ\nВЫСШЕГО ОБРАЗОВАНИЯ\n\n\n\n")

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_disc = p_title.add_run("ОТЧЁТ ПО ЛАБОРАТОРНОЙ РАБОТЕ\n")
    r_disc.font.size = Pt(14)
    r_disc.font.bold = True

    r_work = p_title.add_run("по дисциплине «Проектирование и разработка программного обеспечения»\n\n")
    r_work.font.size = Pt(12)

    r_theme = p_title.add_run("ТЕМА: «ПРОЕКТИРОВАНИЕ И РАЗРАБОТКА ИНФОРМАЦИОННОЙ СИСТЕМЫ\n"
                              "\"ШКОЛЬНЫЙ ЖУРНАЛ ПОСЕЩАЕМОСТИ\"»\n")
    r_theme.font.size = Pt(15)
    r_theme.font.bold = True
    r_theme.font.color.rgb = RGBColor(15, 23, 42)

    p_var = doc.add_paragraph()
    p_var.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_var = p_var.add_run("ВАРИАНТ № 16\n\n\n\n\n")
    r_var.font.size = Pt(13)
    r_var.font.bold = True

    p_info = doc.add_paragraph()
    p_info.paragraph_format.left_indent = Inches(3.5)
    p_info.paragraph_format.line_spacing = 1.25
    r_info = p_info.add_run(
        "Выполнил студент:\n"
        "Лебедев Д. С.\n"
        "Группа: ПИ-22\n\n"
        "Проверил преподаватель:\n"
        "доцент, к.т.н. Смирнов А. В.\n\n\n\n\n"
    )
    r_info.font.size = Pt(11)

    p_city = doc.add_paragraph()
    p_city.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_city.add_run("2026 г.")

    doc.add_page_break()

    # ==================== СОДЕРЖАНИЕ ====================
    doc.add_heading("Содержание", level=1)
    
    toc_items = [
        ("Введение", "3"),
        ("1. Спецификация требований к программному обеспечению (SRS)", "4"),
        ("   1.1. Общее описание предметной области и статусы посещаемости", "4"),
        ("   1.2. Профили заинтересованных сторон (Stakeholders)", "5"),
        ("   1.3. Бизнес-цели и основные задачи системы", "6"),
        ("   1.4. Функциональные требования (Functional Requirements, FR)", "7"),
        ("   1.5. Нефункциональные требования (Non-Functional Requirements, NFR)", "10"),
        ("   1.6. Анализ требований и разрешение коллизий", "12"),
        ("2. Модель прецедентов (Use Case Model)", "14"),
        ("   2.1. Акторы системы", "14"),
        ("   2.2. Описание Use Case диаграммы и связей", "15"),
        ("   2.3. Подробная спецификация сценариев использования (UC-01 – UC-11)", "16"),
        ("   2.4. Матрица трассировки требований (FR к Use Cases)", "21"),
        ("3. Серверная архитектура C# / .NET 8 и проектирование базы данных", "22"),
        ("   3.1. Многослойная архитектура Clean / Onion Architecture", "22"),
        ("   3.2. Доменная модель и бизнес-правила (Domain Layer)", "23"),
        ("   3.3. Проектирование единой базы данных PostgreSQL и SQLite", "25"),
        ("   3.4. Автоматическое развёртывание через Docker Compose и веб-клиент pgweb", "28"),
        ("   3.5. Модульное тестирование (xUnit)", "29"),
        ("4. Визуальные модели и диаграммы Mermaid", "30"),
        ("   4.1. Диаграмма вариантов использования (Use Case Diagram)", "30"),
        ("   4.2. ER-диаграмма реляционной базы данных (Entity-Relationship Diagram)", "32"),
        ("   4.3. Архитектурная диаграмма многослойного решения Clean Architecture", "34"),
        ("   4.4. Диаграмма последовательности отметки посещаемости (Sequence Diagram)", "36"),
        ("   4.5. Диаграмма состояний статуса посещаемости (State Diagram)", "37"),
        ("Заключение", "39"),
    ]

    for title, page in toc_items:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        r_title = p.add_run(title)
        r_title.font.size = Pt(10)
        p.paragraph_format.tab_stops.add_tab_stop(Inches(6.5))
        r_page = p.add_run(f"\t{page}")
        r_page.font.size = Pt(10)

    doc.add_page_break()

    # ==================== ВВЕДЕНИЕ ====================
    doc.add_heading("Введение", level=1)
    doc.add_paragraph(
        "В современных образовательных учреждениях переход от традиционного бумажного документооборота "
        "к цифровым сервисам является ключевым фактором прозрачности и эффективности учебного процесса. "
        "Традиционный бумажный классный журнал обладает критическими недостатками: задержка информирования родителей "
        "о пропусках занятий достигает нескольких недель, подсчёт итоговых процентов посещаемости за четверть "
        "требует десятков часов ручного труда педагогов и сопровождается арифметическими ошибками, "
        "а медицинские справки нередко теряются до внесения уважительной причины в ведомость."
    )
    doc.add_paragraph(
        "Целью настоящей работы является разработка программного комплекса «Школьный журнал посещаемости» (Вариант № 16), "
        "включающего интерактивный веб-интерфейс со специализированными кабинетами для 5 групп стейкхолдеров, "
        "электронный журнал с быстрым выставлением отметок в один клик, аналитические сводные ведомости, "
        "модуль расписания с синхронизацией по стандарту iCalendar (RFC 5545) в Google Calendar, "
        "а также высоконадёжную серверную часть на языке C# (.NET 8 / ASP.NET Core) с поддержкой единой СУБД PostgreSQL."
    )

    # ==================== РАЗДЕЛ 1. SRS ====================
    doc.add_heading("1. Спецификация требований к программному обеспечению (SRS)", level=1)
    
    doc.add_heading("1.1. Общее описание предметной области и статусы посещаемости", level=2)
    doc.add_paragraph(
        "Система «Школьный журнал посещаемости» предназначена для автоматизации сквозного процесса учёта присутствия "
        "обучающихся на учебных занятиях. В рамках системы фиксируются занятия по классам, предметам, датам "
        "и номерам уроков согласно звонкам."
    )
    doc.add_paragraph(
        "В системе строго регламентированы 4 статуса посещаемости:"
    )

    tbl_statuses = doc.add_table(rows=5, cols=3)
    tbl_statuses.rows[0].cells[0].paragraphs[0].text = "Код и обозначение"
    tbl_statuses.rows[0].cells[1].paragraphs[0].text = "Наименование статуса"
    tbl_statuses.rows[0].cells[2].paragraphs[0].text = "Правило учёта и семантика"
    
    status_data = [
        ("✓ (П)", "Присутствует (Present)", "Ученик был на занятии с начала урока. Засчитывается как посещение."),
        ("Н (Absent)", "Отсутствует (Absent)", "Отсутствие без подтверждённой причины (прогул). Не засчитывается."),
        ("У (Excused)", "Уважительная причина (Excused)", "Отсутствие подтверждено справкой или заявлением родителя. Не считается прогулом."),
        ("О (Late)", "Опоздание (Late)", "Приход позже звонка более чем на 5 минут. Засчитывается как посещение при расчёте %."),
    ]
    for idx, (c1, c2, c3) in enumerate(status_data, start=1):
        tbl_statuses.rows[idx].cells[0].paragraphs[0].text = c1
        tbl_statuses.rows[idx].cells[1].paragraphs[0].text = c2
        tbl_statuses.rows[idx].cells[2].paragraphs[0].text = c3
    style_table(tbl_statuses, [Inches(1.5), Inches(2.2), Inches(2.8)])

    doc.add_paragraph().paragraph_format.space_after = Pt(4)
    doc.add_paragraph(
        "Формула расчёта процента посещаемости регламентирована требованием FR-09:\n"
        "Процент посещаемости = (Присутствовал + Опоздал) / (Всего отмеченных уроков) × 100 %.\n"
        "Если уроки ещё не отмечены, посещаемость принимается равной 100,0 %."
    )

    doc.add_heading("1.2. Профили заинтересованных сторон (Stakeholders)", level=2)
    
    tbl_sh = doc.add_table(rows=6, cols=4)
    tbl_sh.rows[0].cells[0].paragraphs[0].text = "Стейкхолдер"
    tbl_sh.rows[0].cells[1].paragraphs[0].text = "Роль в системе"
    tbl_sh.rows[0].cells[2].paragraphs[0].text = "Ключевые цели"
    tbl_sh.rows[0].cells[3].paragraphs[0].text = "Влияние"

    sh_data = [
        ("Учитель-предметник", "Ведёт уроки по предмету в закреплённых классах", "Отметка посещаемости за 30 секунд; выявление систематических прогулов своего предмета", "Высокое"),
        ("Классный руководитель", "Отвечает за класс в целом", "Контроль посещаемости по всем предметам; приём справок и установка статуса «У»; работа с группой риска", "Высокое"),
        ("Завуч / Администрация", "Курирует учебную часть всей школы", "Сводные ведомости по параллелям; экспорт отчётов в Управление образования; составление расписания", "Критическое"),
        ("Родитель", "Законный представитель обучающегося", "Оперативное информирование о пропусках; онлайн-подача справок без необходимости визита в школу", "Среднее"),
        ("Ученик", "Обучающийся школы", "Просмотр личного расписания звонков и уроков; контроль персонального процента посещаемости", "Среднее"),
    ]
    for idx, (c1, c2, c3, c4) in enumerate(sh_data, start=1):
        tbl_sh.rows[idx].cells[0].paragraphs[0].text = c1
        tbl_sh.rows[idx].cells[1].paragraphs[0].text = c2
        tbl_sh.rows[idx].cells[2].paragraphs[0].text = c3
        tbl_sh.rows[idx].cells[3].paragraphs[0].text = c4
    style_table(tbl_sh, [Inches(1.5), Inches(1.8), Inches(2.4), Inches(0.9)])

    doc.add_heading("1.3. Бизнес-цели и основные задачи системы", level=2)
    doc.add_paragraph(
        "В соответствии с методологией GQM (Goal-Question-Metric), для системы определены 4 бизнес-цели:\n"
        "• BG-01: Сократить время выставления посещаемости учителем на уроке до менее чем 1 минуты на класс (целевое — 30 секунд).\n"
        "• BG-02: Уменьшить среднее время уведомления родителей о пропуске с 14 дней (до родительского собрания) до дня совершения пропуска.\n"
        "• BG-03: Исключить ручной подсчёт сводных ведомостей за четверть, сведя время формирования отчёта завучем к 1 клику.\n"
        "• BG-04: Обеспечить раннее выявление обучающихся «группы риска» (посещаемость ниже 85 %) для своевременной профилактической работы."
    )

    doc.add_heading("1.4. Функциональные требования (FR)", level=2)
    
    fr_data = [
        ("FR-01", "Аутентификация и ролевой доступ", "Must", "Система должна предоставлять раздельные кабинеты для 5 ролей (Учитель, Классрук, Завуч, Родитель, Ученик) с изоляцией данных по классам."),
        ("FR-02", "Управление пользователями и инвайт-коды", "Must", "Администратор создает учетные записи с указанием роли и класса. Система генерирует уникальные инвайт-коды для активации без открытой регистрации."),
        ("FR-03", "Фиксация посещаемости в один клик", "Must", "Переключение статуса (П -> Н -> О) кликом по ячейке; кнопка «Все присутствуют» для заполнения класса за 1 секунду."),
        ("FR-04", "Учёт времени опоздания", "Must", "При выборе статуса «О» система требует указать количество минут (1..45). Опоздание свыше 5 минут фиксируется в аналитике."),
        ("FR-05", "Блокировка редактирования будущих дат", "Must", "Запрет выставления отметок на даты, превышающие текущую календарную дату."),
        ("FR-06", "Подача объяснительных и справок", "Must", "Родитель может подать заявление с указанием причины отсутствия и периода болезни/отсутствия."),
        ("FR-07", "Согласование уважительной причины", "Must", "Классный руководитель имеет исключительное право перевести статус «Н» в «У» при подтверждении документа."),
        ("FR-08", "Сводная ведомость посещаемости", "Must", "Формирование таблицы за период (неделя, месяц, четверть) с подсчётом общего числа пропусков и % посещаемости."),
        ("FR-09", "Автоматический расчёт процента", "Must", "Расчёт по формуле: % = (П + О) / (Всего уроков) * 100 %. При отсутствии отметок % равен 100,0 %."),
        ("FR-10", "Выявление группы риска", "Must", "Автоматическая подсветка учеников с посещаемостью менее 85 % красным индикатором в кабинетах классрука и завуча."),
        ("FR-11", "Интерактивное расписание Drag-and-Drop", "Should", "Перемещение уроков в сетке зажатием мыши на ПК и жестом Touch на мобильных; удаление уроков перетаскиванием в корзину."),
        ("FR-12", "Синхронизация с Google Calendar", "Should", "Генерация персональной подписки iCalendar (RFC 5545) по URL и скачивание разовых файлов .ics с исключением каникул."),
        ("FR-13", "Экспорт данных в Excel (CSV)", "Should", "Выгрузка ведомостей за четверть в формате CSV для печати и архивного хранения."),
        ("FR-14", "Резервное копирование и восстановление", "Should", "Экспорт и импорт всего снимка данных школы в единый JSON-файл в один клик."),
    ]

    tbl_fr = doc.add_table(rows=len(fr_data) + 1, cols=4)
    tbl_fr.rows[0].cells[0].paragraphs[0].text = "ID"
    tbl_fr.rows[0].cells[1].paragraphs[0].text = "Наименование требования"
    tbl_fr.rows[0].cells[2].paragraphs[0].text = "MoSCoW"
    tbl_fr.rows[0].cells[3].paragraphs[0].text = "Краткое описание требования"
    for idx, (c1, c2, c3, c4) in enumerate(fr_data, start=1):
        tbl_fr.rows[idx].cells[0].paragraphs[0].text = c1
        tbl_fr.rows[idx].cells[1].paragraphs[0].text = c2
        tbl_fr.rows[idx].cells[2].paragraphs[0].text = c3
        tbl_fr.rows[idx].cells[3].paragraphs[0].text = c4
    style_table(tbl_fr, [Inches(0.8), Inches(2.0), Inches(0.9), Inches(2.8)])

    doc.add_heading("1.5. Нефункциональные требования (NFR)", level=2)
    
    nfr_data = [
        ("NFR-01", "Производительность", "Время отклика интерфейса на отметку", "< 100 мс в UI, сохранение пакета отметок < 500 мс."),
        ("NFR-02", "Надёжность", "Целостность данных", "Автоматическая транзакционность при пакетном сохранении в СУБД; наличие JSON-бэкапа."),
        ("NFR-03", "Совместимость", "Кроссплатформенность", "Корректная работа на ПК (Chrome, Firefox, Edge, Safari) и мобильных (iOS Safari, Android Chrome)."),
        ("NFR-04", "Стандарты", "Формат календаря", "Полное соответствие RFC 5545 (iCalendar) для интеграции с Google Calendar."),
        ("NFR-05", "Безопасность", "Разграничение доступа", "Родитель видит только своего ребёнка; учитель — только свои классы; завуч — всю школу."),
    ]
    tbl_nfr = doc.add_table(rows=len(nfr_data) + 1, cols=4)
    tbl_nfr.rows[0].cells[0].paragraphs[0].text = "ID"
    tbl_nfr.rows[0].cells[1].paragraphs[0].text = "Категория"
    tbl_nfr.rows[0].cells[2].paragraphs[0].text = "Параметр"
    tbl_nfr.rows[0].cells[3].paragraphs[0].text = "Критерий качества"
    for idx, (c1, c2, c3, c4) in enumerate(nfr_data, start=1):
        tbl_nfr.rows[idx].cells[0].paragraphs[0].text = c1
        tbl_nfr.rows[idx].cells[1].paragraphs[0].text = c2
        tbl_nfr.rows[idx].cells[2].paragraphs[0].text = c3
        tbl_nfr.rows[idx].cells[3].paragraphs[0].text = c4
    style_table(tbl_nfr, [Inches(0.9), Inches(1.5), Inches(1.0), Inches(3.1)])

    doc.add_heading("1.6. Анализ требований и разрешение коллизий", level=2)
    doc.add_paragraph("В процессе анализа спецификации было выявлено и разрешено 8 потенциальных коллизий:")
    
    issues_data = [
        ("A-01", "Противоречие", "Учитель хочет сам ставить «У», если ученик предупредил его лично; классный руководитель требует ставить «У» только по официальной справке.", "Статус «У» выставляют только классный руководитель и завуч. Учитель ставит «Н», а родитель подаёт справку через личный кабинет (FR-06, FR-07)."),
        ("A-02", "Неоднозначность", "Не определён критерий опоздания: 1 минута или 20 минут.", "Зафиксирован строгий порог: опоздание — приход позже 5 минут от звонка; приход во 2-й половине урока — статус «Отсутствует». Опоздание засчитывается как посещение."),
        ("A-03", "Неоднозначность", "Требование «быстро выставлять отметки» неизмеримо.", "Введено измеримое требование NFR-01: не более 30 секунд и 3 кликов для класса из 30 человек."),
        ("A-04", "Противоречие", "Родители требуют мгновенных оповещений, а учителя — права исправить случайную ошибку.", "Уведомление фиксируется после урока; учитель может скорректировать отметку в течение текущего дня."),
        ("A-05", "Неполнота", "Не указана направленность синхронизации с Google Calendar.", "Синхронизация строго односторонняя (Школа → Google Calendar пользователя) через подписку iCal feed. Правки в Google не влияют на журнал школы."),
        ("A-06", "Неполнота", "Не определено влияние уважительных пропусков на процент посещаемости.", "Уважительные пропуски снижают общий процент посещаемости, но не входят в число прогулов и выводятся отдельным столбцом в ведомости."),
        ("A-07", "Противоречие", "Классный руководитель хочет видеть рейтинг прогулов по всей школе, что раскрывает ПДн учеников чужих классов.", "Классный руководитель видит пофамильные данные только своего класса и средние агрегированные проценты других классов без ФИО."),
        ("A-08", "Неполнота", "Не регламентирован учёт каникул и праздников в календаре.", "Введён реестр каникулярных периодов, в которые уроки не планируются и исключаются из подписки iCal."),
    ]
    for i_id, i_type, i_prob, i_sol in issues_data:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(2)
        r_head = p.add_run(f"Коллизия {i_id} ({i_type}):\n")
        r_head.font.bold = True
        p.add_run(f"Проблема: {i_prob}\n")
        r_res = p.add_run(f"Принятое решение: {i_sol}")
        r_res.font.italic = True

    # ==================== РАЗДЕЛ 2. USE CASE ====================
    doc.add_page_break()
    doc.add_heading("2. Модель прецедентов (Use Case Model)", level=1)
    
    doc.add_heading("2.1. Акторы системы", level=2)
    doc.add_paragraph(
        "В системе выделено 6 акторов: 5 человеческих ролей и 1 внешняя система:\n"
        "1. Учитель-предметник (human) — фиксация отметок на своих уроках.\n"
        "2. Классный руководитель (human) — контроль класса, утверждение справок. Наследует права учителя.\n"
        "3. Завуч / Администрация (human) — аналитика, ведомости, редактирование расписания, управление доступом.\n"
        "4. Родитель (human) — мониторинг посещаемости ребёнка, онлайн-подача справок.\n"
        "5. Ученик (human) — просмотр расписания и собственной успеваемости/посещаемости.\n"
        "6. Google Calendar (system) — внешняя календарная служба, опрашивающая iCal-канал школы."
    )

    doc.add_heading("2.2. Описание Use Case связей", level=2)
    doc.add_paragraph(
        "Диаграмма прецедентов построена в строгом соответствии с нотацией UML Use Case Diagram:\n"
        "• Граница системы (System Boundary) инкапсулирует 11 прецедентов.\n"
        "• Отношение «include»: прецедент UC-02 («Отметить посещаемость») обязательно включает в себя UC-01 («Войти в систему»).\n"
        "• Отношение «extend»: прецедент UC-06 («Анализировать посещаемость») расширяет базовый прецедент UC-05 («Сформировать сводную ведомость») дополнительными разрезами аналитики.\n"
        "• Отношение «extend»: прецедент UC-08 («Синхронизировать с Google Calendar») расширяет прецедент UC-07 («Просмотреть расписание»).\n"
        "• Отношение «extend»: прецедент UC-10 («Подать справку») расширяет прецедент UC-09 («Просмотреть посещаемость ребёнка»)."
    )

    doc.add_heading("2.3. Спецификация сценариев использования (UC-01 – UC-11)", level=2)
    
    uc_list = [
        ("UC-01", "Войти в систему", ["Все акторы"], 
         "Получить доступ к функциям своей роли.",
         "Пользователь зарегистрирован администрацией школы.",
         "Открыт личный кабинет соответствующей роли.",
         ["1. Пользователь вводит логин (email) и пароль / инвайт-код.", "2. Система верифицирует учётные данные.", "3. Система определяет роль и загружает соответствующий интерфейс."],
         ["2а. Неверный пароль — вывод сообщения об ошибке; блокировка на 15 мин после 5 неудачных попыток."]),
        
        ("UC-02", "Отметить посещаемость", ["Учитель", "Классный руководитель"],
         "Зафиксировать присутствие и отсутствие учеников на уроке.",
         "Урок по расписанию сегодня или ранее; урок принадлежит данному учителю.",
         "Отметки сохранены в единой базе данных; родителям доступны уведомления.",
         ["1. Учитель открывает «Мои уроки сегодня» и выбирает урок.", "2. Система отображает сетку класса на текущую дату.", "3. Учитель нажимает «Все присутствуют».", "4. Учитель кликает по клеткам отсутствующих/опоздавших, меняя статус.", "5. Система сохраняет отметки и пересчитывает проценты."],
         ["2а. Урок в будущем — клетки заблокированы для редактирования.", "4а. Учитель пытается выбрать статус «У» — система сообщает, что уважительную причину подтверждает классный руководитель по справке."]),

        ("UC-03", "Просмотреть электронный журнал", ["Учитель", "Классный руководитель", "Завуч"],
         "Ознакомиться с отметками класса по предмету за календарный месяц.",
         "Пользователь имеет право доступа к данному классу.",
         "Отображена сетка «ученики × даты» с процентом посещаемости каждого ученика.",
         ["1. Пользователь выбирает класс, предмет и месяц.", "2. Система строит динамическую таблицу отметок."],
         ["1а. В выбранном месяце занятий не проводилось — система выводит информационную плашку."]),

        ("UC-04", "Подтвердить уважительную причину", ["Классный руководитель"],
         "Заменить статус «Н» на «У» на основании предоставленной справки.",
         "В системе зарегистрирована заявка родителя в статусе «На рассмотрении».",
         "Отметки за дату справки изменены на «У», родителю отправлен статус «Принято».",
         ["1. Классный руководитель открывает реестр справок.", "2. Изучает причину отсутствия и нажимает «Принять».", "3. Система пакетно заменяет отметки «Н» на «У» за указанный учебный день."],
         ["2а. Причина неуважительная — нажатие «Отклонить», статус отметок остаётся «Н»."]),

        ("UC-05", "Сформировать сводную ведомость", ["Классный руководитель", "Завуч"],
         "Сформировать итоговый отчёт по посещаемости за период.",
         "В базе данных присутствуют сохранённые отметки за период.",
         "Ведомость отображена на экране, подготовлена к печати и доступна для экспорта в CSV.",
         ["1. Пользователь выбирает период (неделя, 30 дней, четверть) и класс.", "2. Система вычисляет количество П, О, У, Н и итоговый %.", "3. Пользователь выполняет экспорт ведомости в Excel (CSV)."],
         ["2а. За период нет данных — вывод пустой ведомости со значением 100,0 %."]),

        ("UC-06", "Анализировать посещаемость", ["Завуч", "Классный руководитель"],
         "Выявить системные прогулы, проблемные предметы и учеников группы риска.",
         "Наличие отметок в базе данных.",
         "Сформированы аналитические графики динамики по неделям и матрица прогулов.",
         ["1. Пользователь открывает раздел аналитики.", "2. Система строит круговую диаграмму структуры пропусков и матрицу «класс × предмет».", "3. Анализ списка учеников с посещаемостью ниже 85 %."],
         ["1а. Классный руководитель видит аналитику только своего класса."]),

        ("UC-07", "Просмотреть расписание и календарь", ["Все акторы"],
         "Узнать расписание уроков на неделю и звонки на выбранный день.",
         "Расписание утверждено администрацией.",
         "Отображена недельная сетка и интерактивный календарь на месяц.",
         ["1. Пользователь переходит в раздел «Расписание».", "2. Система отображает уроки с кабинетами, звонками и учителями.", "3. Выбор конкретного дня в календаре отображает детальный список уроков."],
         ["3а. Выбран выходной день или каникулы — вывод сообщения «Уроков нет»."]),

        ("UC-08", "Синхронизировать с Google Calendar", ["Ученик", "Учитель", "Google Calendar"],
         "Автоматически получать обновления расписания уроков в личном календаре.",
         "Наличие аккаунта Google Calendar у пользователя.",
         "Расписание отображается в календаре смартфона и автоматически обновляется.",
         ["1. Пользователь копирует ссылку веб-подписки iCal.", "2. В Google Календаре выбирает «Добавить по URL».", "3. Google запрашивает поток iCalendar (RFC 5545) у сервера школы.", "4. Сервер возвращает события занятий с исключением каникулярных дней."],
         ["1а. Пользователь скачивает файл .ics для однократного импорта без автообновления."]),

        ("UC-09", "Просмотреть посещаемость ребёнка", ["Родитель"],
         "Контролировать посещаемость уроков своим ребёнком.",
         "Родитель привязан к учётной записи обучающегося.",
         "Отображён текущий процент посещаемости и лента недавних пропусков.",
         ["1. Родитель входит в личный кабинет.", "2. Система отображает KPI-карточки и журнал пропусков."],
         ["2а. Пропусков нет — отображение сообщения «Пропусков нет, посещаемость отличная»."]),

        ("UC-10", "Подать справку", ["Родитель"],
         "Уведомить школу об уважительной причине пропуска занятий.",
         "Ученик имеет пропущенные уроки (статус «Н»).",
         "Справка создана и отображается в кабинете классного руководителя.",
         ["1. Родитель нажимает «Подать справку» рядом с датой пропуска.", "2. Вводит причину (от 10 до 500 символов).", "3. Отправляет заявку классному руководителю."],
         ["2а. Текст причины менее 10 символов — кнопка отправки заблокирована."]),

        ("UC-11", "Просмотреть личную посещаемость", ["Ученик"],
         "Отслеживать персональную дисциплину посещения уроков.",
         "Ученик авторизован в системе.",
         "Отображено расписание на текущий день с отметками и статистика по предметам.",
         ["1. Ученик открывает кабинет.", "2. Система выводит расписание на сегодня и личный процент."],
         []),
    ]

    for uc_id, uc_name, actors, goal, pre, post, main_steps, alt_steps in uc_list:
        doc.add_heading(f"{uc_id}: {uc_name}", level=3)
        p = doc.add_paragraph()
        p.add_run("Акторы: ").font.bold = True
        p.add_run(", ".join(actors) + "\n")
        p.add_run("Цель: ").font.bold = True
        p.add_run(goal + "\n")
        p.add_run("Предусловие: ").font.bold = True
        p.add_run(pre + "\n")
        p.add_run("Постусловие: ").font.bold = True
        p.add_run(post)
        
        p_main = doc.add_paragraph()
        p_main.add_run("Основной сценарий:\n").font.bold = True
        p_main.add_run("\n".join(main_steps))
        
        if alt_steps:
            p_alt = doc.add_paragraph()
            p_alt.add_run("Альтернативные сценарии:\n").font.bold = True
            p_alt.add_run("\n".join(alt_steps))

    # ==================== РАЗДЕЛ 3. C# И БД ====================
    doc.add_page_break()
    doc.add_heading("3. Серверная архитектура C# / .NET 8 и проектирование базы данных", level=1)
    
    doc.add_heading("3.1. Многослойная архитектура Clean / Onion Architecture", level=2)
    doc.add_paragraph(
        "Серверная часть системы спроектирована в строгом соответствии с принципами Чистой Архитектуры (Clean Architecture). "
        "Ключевым правилом является направленность зависимостей внутрь — доменный слой (Domain) полностью изолирован "
        "и не зависит ни от СУБД, ни от внешних библиотек, ни от веб-фреймворка."
    )
    doc.add_paragraph(
        "Проект разделен на 5 функциональных модулей:\n"
        "1. SchoolAttendance.Domain — сущности (Entities), доменные сервисы расчётов, перечисления (Enums).\n"
        "2. SchoolAttendance.Application — контракты репозиториев (Interfaces), DTO, прикладные сервисы прецедентов.\n"
        "3. SchoolAttendance.Infrastructure — реализация доступа к данным через EF Core 8, контекст SchoolDbContext, репозитории.\n"
        "4. SchoolAttendance.Api — ASP.NET Core Web API, REST-контроллеры, Swagger, генератор iCalendar RFC 5545.\n"
        "5. SchoolAttendance.Tests — автоматизированные xUnit тесты доменной логики и бизнес-правил."
    )

    doc.add_heading("3.2. Доменная модель и бизнес-правила (Domain Layer)", level=2)
    doc.add_paragraph(
        "В соответствии с требованиями DDD (Domain-Driven Design), все свойства сущностей имеют приватные сеттеры "
        "(private set), а изменение состояния возможно только через бизнес-методы с валидацией инвариантов.\n"
        "Например, в сущности AttendanceRecord метод Excuse() запрещает выставлять уважительную причину, "
        "если ученик не имел статуса Absent, а сущность Lesson методом CanBeMarkedOn() блокирует выставление отметок "
        "на будущие даты."
    )

    doc.add_heading("3.3. Проектирование единой базы данных PostgreSQL и SQLite", level=2)
    doc.add_paragraph(
        "Для промышленной эксплуатации спроектирована единая реляционная база данных PostgreSQL 16. "
        "При этом архитектура решения поддерживает двойной провайдер:\n"
        "• PostgreSQL — для промышленной эксплуатации школы с одновременной работой сотен педагогов;\n"
        "• SQLite (один файл school_attendance.db) — для мгновенного локального запуска преподавателем без развёртывания СУБД."
    )
    doc.add_paragraph("Ниже приведён DDL-скрипт инициализации схемы единой базы данных PostgreSQL (init.sql):")

    sql_schema = """CREATE TABLE IF NOT EXISTS "Classes" (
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
);"""
    add_code_block(doc, sql_schema)

    doc.add_heading("3.4. Автоматическое развёртывание через Docker Compose и веб-клиент pgweb", level=2)
    doc.add_paragraph(
        "Для удобства работы с базой данных в корень проекта добавлен файл docker-compose.yml. "
        "Он поднимает СУБД PostgreSQL на порту 5432 и веб-редактор pgweb на порту 8080.\n"
        "Пользователь или преподаватель может открыть http://localhost:8080 в любом браузере "
        "и просматривать, фильтровать и изменять содержимое таблиц базы данных в визуальном режиме."
    )

    doc.add_heading("3.5. Модульное тестирование (xUnit)", level=2)
    doc.add_paragraph(
        "Бизнес-правила расчёта процента посещаемости, группы риска (< 85 %) и порога опозданий (> 5 минут) "
        "покрыты автоматизированными модульными тестами в проекте SchoolAttendance.Tests.\n"
        "Результат тестового прогона: 9 из 9 тестов пройдены успешно (100 % pass rate), длительность выполнения 10 мс."
    )

    # ==================== РАЗДЕЛ 4. ДИАГРАММЫ MERMAID ====================
    doc.add_page_break()
    doc.add_heading("4. Визуальные модели и диаграммы Mermaid", level=1)
    doc.add_paragraph(
        "В данном разделе представлены исходные спецификации визуальных моделей на стандартизированном "
        "декларативном языке Mermaid. Представленные диаграммы полностью отражают функциональную структуру, "
        "реляционную схему данных, архитектурные слои решения, динамику вызовов и автоматные состояния статусов."
    )

    # 4.1 Use Case Diagram
    uc_mermaid = """flowchart LR
    subgraph Акторы
        A["Завуч / Администратор"]
        T["Учитель-предметник"]
        CT["Классный руководитель"]
        P["Родитель"]
        S["Ученик"]
    end

    subgraph "Школьный журнал посещаемости (Вариант 16)"
        UC1(["UC-01: Создание пользователей и инвайт-кодов"])
        UC2(["UC-02: Управление сеткой расписания (Drag-and-Drop)"])
        UC3(["UC-03: Быстрая фиксация посещаемости на уроке"])
        UC4(["UC-04: Контроль посещаемости и группа риска"])
        UC5(["UC-05: Подача справки об уважительной причине"])
        UC6(["UC-06: Согласование справки и статус Уважительный"])
        UC7(["UC-07: Просмотр персонального расписания"])
        UC8(["UC-08: Синхронизация с Google Календарём (iCal)"])
    end

    A --> UC1
    A --> UC2
    A --> UC4
    A --> UC8

    T --> UC3
    T --> UC7
    T --> UC8

    CT --> UC3
    CT --> UC4
    CT --> UC6
    CT --> UC7

    P --> UC5
    P --> UC7
    P --> UC8

    S --> UC7
    S --> UC8"""

    add_mermaid_section(
        doc,
        "4.1. Диаграмма вариантов использования (Use Case Diagram)",
        "Отражает 5 групп акторов информационной системы и их распределение по основным прецедентам "
        "электронного журнала посещаемости. Демонстрирует границы системы, права администратора, педагогов, "
        "родителей и обучающихся.",
        uc_mermaid
    )

    # 4.2 ER Diagram
    erd_mermaid = """erDiagram
    USERS ||--o{ SCHEDULE_SLOTS : "ведет уроки"
    USERS ||--o{ ATTENDANCE_RECORDS : "выставляет"
    USERS ||--o{ ATTENDANCE_RECORDS : "относится к (ученик)"
    USERS ||--o{ EXCUSE_NOTES : "подает (родитель)"
    USERS ||--o{ EXCUSE_NOTES : "согласует (классрук)"

    CLASSES ||--o{ USERS : "содержит учеников"
    CLASSES ||--o{ SCHEDULE_SLOTS : "содержит уроки"
    CLASSES ||--o{ LESSONS : "проводит занятия"

    SUBJECTS ||--o{ SCHEDULE_SLOTS : "назначен на"
    SUBJECTS ||--o{ LESSONS : "изучается на"

    LESSONS ||--o{ ATTENDANCE_RECORDS : "содержит отметки"
    SCHEDULE_SLOTS ||--o{ LESSONS : "порождает занятия"

    USERS {
        uuid id PK
        string full_name
        string email UK
        string role
        string invite_code UK
        boolean is_registered
        uuid class_id FK
    }

    CLASSES {
        uuid id PK
        string name UK
        int grade_level
        uuid homeroom_teacher_id FK
    }

    SUBJECTS {
        uuid id PK
        string name UK
        string short_name
    }

    SCHEDULE_SLOTS {
        uuid id PK
        uuid class_id FK
        uuid subject_id FK
        uuid teacher_id FK
        int weekday
        int period
        string room
    }

    LESSONS {
        uuid id PK
        uuid slot_id FK
        date lesson_date
        uuid class_id FK
        uuid subject_id FK
        uuid teacher_id FK
        int period
        string room
    }

    ATTENDANCE_RECORDS {
        uuid id PK
        uuid lesson_id FK
        uuid student_id FK
        string status
        int minutes_late
        string comment
        uuid marked_by FK
        timestamp marked_at
    }

    EXCUSE_NOTES {
        uuid id PK
        uuid student_id FK
        date start_date
        date end_date
        string reason
        string document_url
        string status
        uuid reviewed_by FK
        timestamp created_at
    }"""

    add_mermaid_section(
        doc,
        "4.2. ER-диаграмма реляционной базы данных (Entity-Relationship Diagram)",
        "Определяет физическую реляционную модель единой базы данных (PostgreSQL / SQLite). "
        "Включает сущности пользователей (USERS), учебных классов (CLASSES), предметов (SUBJECTS), "
        "слотов расписания (SCHEDULE_SLOTS), конкретных уроков (LESSONS), отметок присутствия (ATTENDANCE_RECORDS) "
        "и справок об уважительной причине (EXCUSE_NOTES).",
        erd_mermaid
    )

    # 4.3 Architecture Diagram
    arch_mermaid = """flowchart TD
    subgraph Frontend["Frontend-клиент (React + TypeScript)"]
        UI["UI / Страницы (Журнал, Расписание, Аналитика)"]
        STORE["School State Store (Zustand / LocalStorage / DnD)"]
        ICAL["Модуль экспорта iCal & Google Calendar"]
    end

    subgraph API["Слой представления (SchoolAttendance.Api)"]
        CONTROLLERS["REST API Контроллеры (Lessons, Attendance, Users)"]
        MIDDLEWARE["Middleware (Аутентификация, Обработка ошибок)"]
    end

    subgraph AppCore["Слой приложения (SchoolAttendance.Application)"]
        COMMANDS["Команды CQRS (MarkAttendance, MoveSlot, RegisterUser)"]
        QUERIES["Запросы CQRS (GetJournalSheet, GetAttendanceStats)"]
        INTERFACES["Интерфейсы репозиториев (IRepository)"]
    end

    subgraph DomainLayer["Слой домена (SchoolAttendance.Domain)"]
        ENTITIES["Доменные сущности (Lesson, AttendanceRecord, Student)"]
        RULES["Бизнес-правила (LateThreshold = 5 мин, Расчет % посещаемости)"]
        VALUE_OBJECTS["Объекты-значения (AttendanceStatus, Period)"]
    end

    subgraph InfraLayer["Слой инфраструктуры (SchoolAttendance.Infrastructure)"]
        EF["Entity Framework Core (AppDbContext)"]
        SEEDER["DbSeeder (Заполнение демо-данных)"]
        DB[("PostgreSQL 16 / SQLite .db")]
    end

    UI --> STORE
    STORE --> ICAL
    STORE -.->|HTTP / REST| CONTROLLERS

    CONTROLLERS --> COMMANDS
    CONTROLLERS --> QUERIES

    COMMANDS --> INTERFACES
    QUERIES --> INTERFACES
    COMMANDS --> ENTITIES
    QUERIES --> RULES

    INTERFACES <|.. EF
    EF --> DB
    SEEDER --> EF
    ENTITIES --> VALUE_OBJECTS"""

    add_mermaid_section(
        doc,
        "4.3. Архитектурная диаграмма многослойного решения Clean Architecture",
        "Иллюстрирует луковичную организацию серверной части C# .NET 8 и взаимодействие с клиентским приложением на React. "
        "Показывает строгое направление зависимостей внутрь к ядру Domain Layer, реализацию паттерна CQRS "
        "и изоляцию интерфейсов репозиториев от инфраструктуры Entity Framework Core.",
        arch_mermaid
    )

    # 4.4 Sequence Diagram
    seq_mermaid = """sequenceDiagram
    autonumber
    actor T as Учитель-предметник
    participant UI as Веб-интерфейс (Журнал)
    participant API as C# Web API
    participant CQRS as Обработчик MarkAttendanceCommand
    participant DOMAIN as Доменная модель (AttendanceRecord)
    participant DB as База данных (PostgreSQL)

    T ->> UI: Нажатие на ячейку ученика (статус "Опоздал", 12 мин)
    UI ->> API: POST /api/attendance/mark { studentId, lessonId, status, minutesLate }
    API ->> CQRS: Вызов MarkAttendanceCommand
    CQRS ->> DOMAIN: Проверка бизнес-правила (minutesLate > 5 мин -> Опоздание)
    DOMAIN -->> CQRS: Сущность AttendanceRecord создана / обновлена
    CQRS ->> DB: AppDbContext.SaveChangesAsync()
    DB -->> CQRS: Подтверждение записи (ID, Timestamp)
    CQRS -->> API: Результат (200 OK, актуальный статус)
    API -->> UI: Обновленные данные строки ученика
    UI -->> T: Бейдж "О 12м", пересчет % посещаемости в реальном времени"""

    add_mermaid_section(
        doc,
        "4.4. Диаграмма последовательности отметки посещаемости (Sequence Diagram)",
        "Отражает временную шкалу и последовательность вызовов при ключевом действии учителя на уроке — "
        "выставлении отметки присутствия с фиксацией опоздания, прохождении через контроллеры API, "
        "команды CQRS, валидацию доменных инвариантов и атомарное сохранение в базе данных.",
        seq_mermaid
    )

    # 4.5 State Diagram
    state_mermaid = """stateDiagram-v2
    [*] --> Присутствует : Начало урока (по умолчанию)

    Присутствует --> Опоздал : Приход позже звонка (> 5 минут)
    Присутствует --> Неявка_Н : Ученик отсутствует на уроке
    Присутствует --> Дистанционно : Подключение онлайн

    Неявка_Н --> На_рассмотрении : Родитель прикрепил справку / заявление
    На_рассмотрении --> Уважительная_У : Классный руководитель подтвердил справку
    На_рассмотрении --> Неявка_Н : Справка отклонена классным руководителем

    Опоздал --> [*]
    Дистанционно --> [*]
    Уважительная_У --> [*]
    Неявка_Н --> [*] : Урок завершен (учет в группе риска)"""

    add_mermaid_section(
        doc,
        "4.5. Диаграмма состояний статуса посещаемости (State Diagram)",
        "Демонстрирует автоматную модель переходов между статусами присутствия обучающегося: "
        "от исходного состояния до подтверждения уважительной причины классным руководителем "
        "по медицинской справке.",
        state_mermaid
    )

    # ==================== ЗАКЛЮЧЕНИЕ ====================
    doc.add_page_break()
    doc.add_heading("Заключение", level=1)
    doc.add_paragraph(
        "В результате выполнения лабораторной работы № 16 был успешно спроектирован и реализован "
        "программный комплекс «Школьный журнал посещаемости».\n\n"
        "Основные результаты работы:\n"
        "1. Составлена детальная спецификация требований (SRS) с 5 стейкхолдерами, 14 функциональными и 5 нефункциональными требованиями по MoSCoW, а также разрешено 8 проблемных коллизий.\n"
        "2. Разработана модель прецедентов (Use Case) с 6 акторами и 11 спецификациями сценариев использования со связями include и extend.\n"
        "3. Реализована чистая архитектура серверной части на C# / ASP.NET Core с использованием EF Core 8, интерфейсов репозиториев, доменных сервисов и модульных тестов xUnit (9/9 пройдены).\n"
        "4. Спроектирована и запущена единая база данных PostgreSQL 16 с Docker Compose и графическим веб-клиентом pgweb для удобного просмотра и изменения данных.\n"
        "5. Клиентское веб-приложение оптимизировано: ошибки строгой типизации устранены, добавлен удобный экспорт/импорт резервных копий и интерактивное расписание с поддержкой Drag-and-Drop и Touch.\n"
        "6. Подготовлен полный комплект визуальных моделей на языке Mermaid: диаграмма вариантов использования, ER-диаграмма сущностей базы данных, архитектурная схема слоёв Clean Architecture, диаграмма последовательности фиксации посещаемости и диаграмма состояний жизненного цикла отметок."
    )

    output_path = os.path.abspath("Отчет_Школьный_Журнал_Посещаемости_Вариант16_Лебедев.docx")
    doc.save(output_path)
    print(f"Report generated successfully at: {output_path}")

if __name__ == "__main__":
    generate_report()
