"""Sprint 3: timetable auto-update (TT-01), holidays (TT-02), attendance (ADD-03), mess (MESS-01/02)."""
from helpers import a11y_issues, go, layout, overflows, pane, search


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


def test_attendance_below_85_says_how_many_classes_are_needed(app):
    page = app()
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').click()
    txt = pane(page, "student").inner_text()
    assert "80.0%" in txt and "Attend the next 7 classes" in txt and "85%" in txt
    assert "can miss" in txt.lower()


def test_home_academics_uses_real_data(app):
    # Batch 4: Today shows the next class in Right Now; the attendance detail lives in Timetable › Attendance.
    page = app()
    assert "Next class" in pane(page, "student").locator('[data-now="class"]').inner_text()
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').click()
    assert "Below 85%" in pane(page, "student").inner_text()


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
    go(page, "student", "campus")  # the notice board moved from Today to Campus in batch 4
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
    search(page, "marketing analytics")
    assert "Timetable · " in page.locator("#ask-panel").inner_text()
    search(page, "paneer")
    assert "Mess · " in page.locator("#ask-panel").inner_text()


def test_new_screens_accessible_and_fit_phone(app):
    page = app(width=375, height=800)
    for portal, tabname in [("student", "tt"), ("student", "mess"), ("faculty", "tt"), ("maint", "mess")]:
        layout(page, portal)
        go(page, portal, tabname)
        if portal == "faculty":
            pane(page, "faculty").locator('[data-act="ttFacOpen"]').first.click()
        assert a11y_issues(page) == [], (portal, tabname)
        assert not overflows(page), (portal, tabname)
