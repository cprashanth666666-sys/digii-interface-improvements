"""Personal timetable from the Term 5 sheet: own periods only, tap-for-details popup, changes, notifications,
and faculty rescheduling to the next free slot. Demo clock: Monday 30 Nov 2026, 09:30 IST."""
from helpers import a11y_issues, go, layout, overflows, pane


def tt_grid(page):
    """Open the timetable in the week grid. Agenda is the default in narrow views (FIX-07); these checks read the whole week."""
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttMode"][data-v="grid"]').click()


def student_day(page, key):
    tt_grid(page)
    return pane(page, "student").locator(f'[data-day="{key}"]').inner_text()


def periods(page, key):
    return pane(page, "student").locator(f'[data-day="{key}"] [data-act="ttOpen"]').evaluate_all("els => els.map(e => e.dataset.unit + ' ' + e.dataset.start)")


# ---------------- student: personal timetable ----------------

def test_shows_only_my_periods_for_my_section_and_electives(app):
    page = app()
    txt = student_day(page, "2026-11-30")
    assert periods(page, "2026-11-30") == ["MA G1 11:45", "IB-B 16:35"]
    assert "ERP" not in txt and "APD" not in txt and "DE&BDA" not in txt
    assert "Section B" in pane(page, "student").inner_text()


def test_view_as_another_student_changes_section_and_electives(app):
    page = app()
    tt_grid(page)
    pane(page, "student").locator("#tt-as").select_option("fatima")
    assert periods(page, "2026-11-30") == ["APD G2 08:00", "APD G2 09:00", "BM&IMC G2 10:25", "ERP 11:45", "MA G2 14:00", "MA G2 15:20", "IB-A 16:35"]


def test_thursday_extended_class_and_placement_talks_are_personal(app):
    page = app()
    tt_grid(page)
    pane(page, "student").locator('[data-act="ttWeek"][data-v="1"]').click()  # Thu 3 Dec is a holiday, use Thu 10 Dec
    s = pane(page, "student")
    mine = periods(page, "2026-12-10")
    assert "MA G1 15:15" in mine
    assert "Placement Talks & Club Activities" not in pane(page, "student").locator('[data-day="2026-12-10"]').inner_text()
    s.locator("#tt-as").select_option("priya")
    s = pane(page, "student")
    assert "Placement Talks & Club Activities" in s.locator('[data-day="2026-12-10"]').inner_text()


def test_holiday_is_labelled_with_no_classes(app):
    page = app()
    txt = student_day(page, "2026-12-03")
    assert "Holiday: Mid-term break" in txt and "No classes" in txt
    assert periods(page, "2026-12-03") == []


def test_tap_a_period_opens_details_popup_and_esc_closes_it(app):
    page = app()
    student_day(page, "2026-11-30")
    btn = pane(page, "student").locator('[data-day="2026-11-30"] [data-act="ttOpen"][data-unit="MA G1"]')
    btn.click()
    dlg = page.locator('[role="dialog"][aria-modal="true"]')
    assert dlg.count() == 1
    txt = dlg.inner_text()
    for want in ["Marketing Analytics", "G1", "Dr. Manoj Kumar", "1st Batch Hall", "11:45", "12:55", "Stream 5"]:
        assert want in txt, want
    assert page.evaluate("document.activeElement.closest('[role=dialog]') !== null")
    page.keyboard.press("Escape")
    assert page.locator('[role="dialog"]').count() == 0
    assert page.evaluate("document.activeElement.dataset.unit") == "MA G1"


def test_popup_shows_the_room_note_for_apd_g1_on_tuesday(app):
    page = app()
    tt_grid(page)
    pane(page, "student").locator("#tt-as").select_option("neha")
    pane(page, "student").locator('[data-day="2026-12-01"] [data-act="ttOpen"][data-unit="APD G1"][data-start="15:20"]').click()
    txt = page.locator('[role="dialog"]').inner_text()
    assert "Agile Product Development" in txt and "G1" in txt and "Held in G1" in txt


def test_week_grid_matches_the_sheet(app):
    page = app()
    tt_grid(page)
    s = pane(page, "student")
    grid = s.locator("table[data-grid]")
    assert grid.count() == 1
    heads = grid.locator("thead th").all_inner_texts()
    assert heads[1:] == ["08:00–09:00", "09:00–10:10", "10:25–11:35", "11:45–12:55", "14:00–15:10", "15:20–16:30", "16:35–17:45", "17:50–19:00"]
    rows = grid.locator("tbody tr").evaluate_all("els => els.map(e => e.dataset.day)")
    assert rows == ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
    mon = grid.locator('tr[data-day="2026-11-30"] td').evaluate_all("els => els.map(e => e.innerText.trim().split(String.fromCharCode(10))[0])")
    assert mon == ["", "", "", "MA G1", "", "", "IB", ""]
    sat = s.locator('table[data-grid-sat] tr[data-day="2026-12-05"]').inner_text()
    assert "AIM" in sat and "VA&AI G1" in sat
    assert "Marketing Analytics" in s.locator("[data-key-list]").inner_text()


def test_long_periods_span_their_columns(app):
    page = app()
    tt_grid(page)
    pane(page, "student").locator('[data-act="ttWeek"][data-v="1"]').click()
    cell = pane(page, "student").locator('tr[data-day="2026-12-10"] td', has=page.locator('[data-unit="MA G1"][data-start="15:15"]'))
    assert int(cell.get_attribute("colspan") or 1) >= 2


def test_list_view_is_still_available(app):
    page = app()
    tt_grid(page)
    pane(page, "student").locator('[data-act="ttMode"][data-v="list"]').click()
    s = pane(page, "student")
    assert s.locator("table[data-grid]").count() == 0
    s.locator('[data-act="ttDay"][data-v="2026-11-30"]').click()
    assert pane(page, "student").locator('section[data-day="2026-11-30"] [data-unit="MA G1"]').count() == 1


# ---------------- faculty: reschedule, cancel, add ----------------

def faculty_tt(page):
    go(page, "faculty", "tt")
    return pane(page, "faculty")


def test_faculty_sees_only_their_classes_and_can_switch_teacher(app):
    page = app()
    f = faculty_tt(page)
    assert "Dr. Manoj Kumar" in f.inner_text()
    keys = f.locator('[data-act="ttFacOpen"]').evaluate_all("els => [...new Set(els.map(e => e.dataset.unit))]")
    assert set(keys) <= {"MA G1", "AIM"} and "MA G1" in keys
    f.locator("#fac-persona").select_option("dr-johnsy-mary-johnson")
    keys = pane(page, "faculty").locator('[data-act="ttFacOpen"]').evaluate_all("els => [...new Set(els.map(e => e.dataset.unit))]")
    assert keys == ["FRM G1"]


def test_next_free_slots_avoid_every_class_holidays_and_lunch(app):
    page = app()
    key = page.evaluate("DigiiTimetable.occurrencesFor('dr-manoj-kumar').find(o => o.unit === 'MA G1' && o.date === '2026-12-04').key")
    slots = page.evaluate(f"DigiiTimetable.freeSlots('{key}', 3)")
    assert len(slots) == 3
    assert slots[0] == {"date": "2026-12-04", "start": "17:50", "end": "19:00"}
    for s in slots:
        assert s["date"] != "2026-12-03"
        assert not ("12:55" <= s["start"] < "14:00")
        assert page.evaluate(f"DigiiTimetable.busy('{s['date']}', '{s['start']}', '{s['end']}', '{key}')") is None


def test_move_to_next_free_slot_tells_only_that_group(app):
    page = app()
    before = page.evaluate("DigiiCore.state().unread.student")
    f = faculty_tt(page)
    f.locator('[data-act="ttFacOpen"][data-unit="MA G1"][data-date="2026-12-04"]').click()
    f = pane(page, "faculty")
    f.locator('[data-act="ttChoose"]').first.click()
    pane(page, "faculty").locator("#tt-reason").fill("Faculty at a conference")
    pane(page, "faculty").locator('[data-act="ttSave"]').click()
    log = page.evaluate("DigiiTimetable.log()")
    assert sorted(log[-1]["recipients"]) == ["ananya", "neha"]
    assert page.evaluate("DigiiCore.state().unread.student") == before + 1
    tt_grid(page)
    day = pane(page, "student").locator('[data-day="2026-12-04"]').inner_text()
    assert "Moved" in day and "Moved to Fri 4 Dec, 17:50" in day
    assert "Faculty at a conference" in pane(page, "student").locator("[data-changes]").inner_text()


def test_moving_onto_a_busy_slot_is_refused(app):
    page = app()
    key = page.evaluate("DigiiTimetable.occurrencesFor('dr-manoj-kumar').find(o => o.unit === 'MA G1' && o.date === '2026-12-04').key")
    err = page.evaluate(f"DigiiTimetable.move('{key}', {{date: '2026-12-01', start: '14:00', end: '15:10'}}, 'Try a busy slot')")
    assert "clash" in err.lower() and "Stream 3" in err
    hol = page.evaluate(f"DigiiTimetable.move('{key}', {{date: '2026-12-03', start: '17:50', end: '19:00'}}, 'Try the holiday')")
    assert "holiday" in hol.lower()


def test_cancel_shows_struck_with_reason(app):
    page = app()
    f = faculty_tt(page)
    f.locator('[data-act="ttFacOpen"][data-unit="MA G1"][data-date="2026-11-30"]').click()
    pane(page, "faculty").locator('[data-act="ttFacMode"][data-v="cancel"]').click()
    pane(page, "faculty").locator("#tt-reason").fill("Faculty unwell")
    pane(page, "faculty").locator('[data-act="ttSave"]').click()
    day = student_day(page, "2026-11-30")
    assert "Cancelled" in day
    pane(page, "student").locator('[data-day="2026-11-30"] [data-act="ttOpen"][data-state="cancelled"]').click()
    assert "Faculty unwell" in page.locator('[role="dialog"]').inner_text()


def test_faculty_adds_a_session_marked_new_and_students_are_told(app):
    page = app()
    before = page.evaluate("DigiiCore.state().unread.student")
    f = faculty_tt(page)
    f.locator("#tt-add-unit").select_option("MA G1")
    first = pane(page, "faculty").locator("#tt-add-slot option").nth(1).get_attribute("value")
    assert first == "2026-11-30|17:50|19:00"
    pane(page, "faculty").locator("#tt-add-slot").select_option(first)
    pane(page, "faculty").locator("#tt-add-reason").fill("Revision before the end-term")
    pane(page, "faculty").locator('[data-act="ttAdd"]').click()
    assert page.evaluate("DigiiCore.state().unread.student") == before + 1
    student_day(page, "2026-11-30")
    assert "MA G1 17:50" in periods(page, "2026-11-30")
    day = pane(page, "student").locator('[data-day="2026-11-30"]').inner_text()
    assert "New" in day
    pane(page, "student").locator('[data-day="2026-11-30"] [data-act="ttOpen"][data-start="17:50"]').click()
    assert "Revision before the end-term" in page.locator('[role="dialog"]').inner_text()


def test_changes_this_week_lists_my_changes_only(app):
    page = app()
    fri = page.evaluate("DigiiTimetable.occurrencesFor('dr-manoj-kumar').find(o => o.unit === 'MA G1' && o.date === '2026-12-04').key")
    assert page.evaluate(f"DigiiTimetable.move('{fri}', {{date: '2026-12-04', start: '17:50', end: '19:00'}}, 'Conference')") == ""
    other = page.evaluate("DigiiTimetable.occurrencesFor('dr-johnsy-mary-johnson').find(o => o.unit === 'FRM G1' && o.date === '2026-12-01').key")
    assert page.evaluate(f"DigiiTimetable.cancel('{other}', 'Faculty travelling')") == ""
    fiss = page.evaluate("DigiiTimetable.occurrencesFor('dr-raju-g').find(o => o.date === '2026-12-02').key")
    assert page.evaluate(f"DigiiTimetable.cancel('{fiss}', 'Not my course')") == ""
    tt_grid(page)
    box = pane(page, "student").locator("[data-changes]").inner_text()
    assert "Marketing Analytics" in box and "Financial Risk Management" in box
    assert "Fixed Income Securities" not in box


# ---------------- home, search, attendance, accessibility ----------------

def test_attendance_uses_my_units_against_85(app):
    page = app()
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').click()
    txt = pane(page, "student").inner_text()
    assert "Brand Management and IMC · G1" in txt and "80.0%" in txt and "Attend the next 7 classes" in txt


def test_home_next_class_and_search(app):
    page = app()
    txt = pane(page, "student").inner_text()
    assert "Next class" in txt and "11:45" in txt and "Marketing Analytics" in txt
    pane(page, "student").locator("#gsearch").fill("marketing analytics")
    assert "Timetable · " in pane(page, "student").inner_text()


def test_timetable_screens_accessible_and_fit_phone(app):
    page = app(width=375, height=800)
    layout(page, "student")
    tt_grid(page)
    assert a11y_issues(page) == [] and not overflows(page)
    pane(page, "student").locator('[data-day="2026-11-30"] [data-act="ttOpen"]').first.click()
    assert a11y_issues(page, "body") == [] and not overflows(page)
    page.keyboard.press("Escape")
    pane(page, "student").locator('[data-act="ttMode"][data-v="list"]').click()
    assert a11y_issues(page) == [] and not overflows(page)
    layout(page, "faculty")
    go(page, "faculty", "tt")
    pane(page, "faculty").locator('[data-act="ttFacOpen"]').first.click()
    assert a11y_issues(page) == [] and not overflows(page)


def test_international_business_shows_my_section_room_and_faculty(app):
    page = app()
    student_day(page, "2026-11-30")
    pane(page, "student").locator('[data-day="2026-11-30"] [data-act="ttOpen"][data-unit="IB-B"]').click()
    txt = page.locator('[role="dialog"]').inner_text()
    assert "1st Batch Hall" in txt and "Prof. Krishna Kumar" in txt and "Section B" in txt
    assert page.evaluate("DigiiData.template.filter(t => t.unit && !t.room).length") == 0


# ---------------- review fixes ----------------

def ma_key(page, date):
    return page.evaluate(f"DigiiTimetable.occurrencesFor('dr-manoj-kumar').find(o => o.unit === 'MA G1' && o.date === '{date}').key")


def test_same_day_move_popup_shows_the_new_time(app):
    page = app()
    key = ma_key(page, "2026-11-30")
    assert page.evaluate(f"DigiiTimetable.move('{key}', {{date: '2026-11-30', start: '17:50', end: '19:00'}}, 'Room clash')") == ""
    student_day(page, "2026-11-30")
    pane(page, "student").locator('[data-day="2026-11-30"] [data-act="ttOpen"][data-start="17:50"]').click()
    txt = page.locator('[role="dialog"]').inner_text()
    assert "17:50" in txt and "Moved from" in txt and "11:45–12:55" not in txt


def test_cancelling_a_moved_class_shows_it_cancelled_at_the_new_time(app):
    page = app()
    key = ma_key(page, "2026-11-30")
    page.evaluate(f"DigiiTimetable.move('{key}', {{date: '2026-11-30', start: '17:50', end: '19:00'}}, 'Room clash')")
    assert page.evaluate(f"DigiiTimetable.cancel('{key}', 'Faculty unwell')") == ""
    assert "Mon 30 Nov 17:50 cancelled" in page.evaluate("DigiiTimetable.log().slice(-1)[0].text")
    student_day(page, "2026-11-30")
    late = pane(page, "student").locator('[data-day="2026-11-30"] [data-act="ttOpen"][data-start="17:50"]')
    assert "Cancelled" in late.inner_text()
    late.click()
    assert "Faculty unwell" in page.locator('[role="dialog"]').inner_text()


def test_a_class_is_never_moved_into_a_shorter_slot(app):
    page = app()
    key = ma_key(page, "2026-12-04")
    for s in page.evaluate(f"DigiiTimetable.freeSlots('{key}', 6)"):
        h1, m1 = map(int, s["start"].split(":")); h2, m2 = map(int, s["end"].split(":"))
        assert (h2 * 60 + m2) - (h1 * 60 + m1) >= 70, s
    err = page.evaluate(f"DigiiTimetable.move('{key}', {{date: '2026-12-08', start: '08:00', end: '09:00'}}, 'Try a short slot')")
    assert "shorter" in err.lower()
