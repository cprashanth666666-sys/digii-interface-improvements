"""Sprint 3: timetable auto-update (TT-01), holidays (TT-02), attendance (ADD-03), mess (MESS-01/02)."""
from helpers import a11y_issues, layout, overflows, pane


def go(page, portal, v):
    page.click(f'nav [data-portal="{portal}"][data-v="{v}"]')


def reschedule(page, key, action="move", date="", start="", end="", room="", reason=""):
    go(page, "faculty", "tt")
    f = pane(page, "faculty")
    f.locator(f'[data-act="ttEdit"][data-key="{key}"]').click()
    f.locator("#tt-action").select_option(action)
    if action == "move":
        f.locator("#tt-date").fill(date)
        f.locator("#tt-start").fill(start)
        f.locator("#tt-end").fill(end)
        f.locator("#tt-room").fill(room)
    f.locator("#tt-reason").fill(reason)
    f.locator('[data-act="ttSave"]').click()


def day_card(page, label):
    return pane(page, "student").locator(f'[data-day="{label}"]').inner_text()


def test_reschedule_reaches_only_enrolled_students(app):
    page = app()
    before = page.evaluate("DigiiCore.state().unread.student")
    reschedule(page, "S15@2026-12-07", date="2026-12-08", start="15:00", end="16:30", room="LH-4", reason="Guest lecture clash")
    log = page.evaluate("DigiiTimetable.log()")
    assert "karthik" in log[-1]["recipients"] and "ananya" not in log[-1]["recipients"]
    assert page.evaluate("DigiiCore.state().unread.student") == before

    reschedule(page, "S7@2026-12-02", date="2026-12-04", start="16:00", end="17:30", room="LH-1", reason="Faculty at a conference")
    assert page.evaluate("DigiiCore.state().unread.student") == before + 1
    go(page, "student", "tt")
    fri = day_card(page, "2026-12-04")
    assert "Investment Analysis and Portfolio Management" in fri and "Changed" in fri and "Faculty at a conference" in fri
    assert "Moved to Fri 4 Dec" in day_card(page, "2026-12-02")


def test_cancelled_class_is_shown_struck_with_reason(app):
    page = app()
    reschedule(page, "S4@2026-12-01", action="cancel", reason="Faculty unwell")
    go(page, "student", "tt")
    tue = day_card(page, "2026-12-01")
    assert "Cancelled" in tue and "Faculty unwell" in tue


def test_move_onto_a_holiday_is_refused(app):
    page = app()
    reschedule(page, "S7@2026-12-02", date="2026-12-03", start="15:00", end="16:30", room="LH-1", reason="Try holiday")
    assert "holiday" in pane(page, "faculty").inner_text().lower()


def test_holiday_is_labelled_and_its_classes_are_not_shown(app):
    page = app()
    go(page, "student", "tt")
    thu = day_card(page, "2026-12-03")
    assert "Holiday: Mid-term break" in thu and "No classes" in thu
    assert "Financial Derivatives" not in thu
    assert "Today" in day_card(page, "2026-11-30")


def test_attendance_below_85_says_how_many_classes_are_needed(app):
    page = app()
    go(page, "student", "tt")
    txt = pane(page, "student").inner_text()
    assert "80.0%" in txt and "Attend the next 7 classes" in txt and "85%" in txt
    assert "can miss" in txt.lower()


def test_home_academics_uses_real_data(app):
    page = app()
    txt = pane(page, "student").inner_text()
    assert "sample data" not in txt.split("Notice board")[0].split("Academics")[-1][:40]
    assert "Next class" in txt and "Below 85%" in txt


def test_mess_meals_show_time_and_venue(app):
    page = app()
    go(page, "student", "mess")
    txt = pane(page, "student").inner_text()
    for meal, slot in [("Breakfast", "07:30–09:30"), ("Lunch", "12:30–14:30"), ("Snacks", "16:30–17:30"), ("Dinner", "19:30–21:30")]:
        assert meal in txt and slot in txt
    assert "Main mess hall" in txt
    assert "Next: Lunch at 12:30" in txt


def test_mess_change_is_announced(app):
    page = app()
    go(page, "maint", "mess")
    m = pane(page, "maint")
    m.locator("#ms-meal").select_option("dinner")
    m.locator("#ms-venue").fill("Mess lawn")
    m.locator("#ms-reason").fill("Hall flooring repair")
    m.locator('[data-act="msSave"]').click()
    go(page, "student", "mess")
    txt = pane(page, "student").inner_text()
    assert "Mess lawn" in txt and "Changed" in txt and "Hall flooring repair" in txt
    go(page, "student", "home")
    assert "Dinner moves" in pane(page, "student").inner_text()


def test_special_event_shows_time_and_place(app):
    page = app()
    go(page, "maint", "mess")
    m = pane(page, "maint")
    m.locator("#me-title").fill("Onam sadhya lunch")
    m.locator("#me-date").fill("2026-12-05")
    m.locator("#me-time").fill("12:00")
    m.locator("#me-place").fill("Mess lawn")
    m.locator("#me-details").fill("Traditional meal on banana leaf for all residents.")
    m.locator('[data-act="meSave"]').click()
    go(page, "student", "mess")
    txt = pane(page, "student").inner_text()
    assert "Onam sadhya lunch" in txt and "Sat 5 Dec" in txt and "12:00" in txt and "Mess lawn" in txt
    go(page, "student", "home")
    assert "Onam sadhya lunch" in pane(page, "student").inner_text()


def test_search_finds_a_class_and_a_meal(app):
    page = app()
    s = pane(page, "student")
    s.locator("#gsearch").fill("portfolio")
    assert "Timetable · " in s.inner_text()
    s.locator("#gsearch").fill("paneer")
    assert "Mess · " in pane(page, "student").inner_text()


def test_new_screens_accessible_and_fit_phone(app):
    page = app(width=375, height=800)
    for portal, tabname in [("student", "tt"), ("student", "mess"), ("faculty", "tt"), ("maint", "mess")]:
        layout(page, portal)
        go(page, portal, tabname)
        if portal == "faculty":
            pane(page, "faculty").locator('[data-act="ttEdit"]').first.click()
        assert a11y_issues(page) == [], (portal, tabname)
        assert not overflows(page), (portal, tabname)
