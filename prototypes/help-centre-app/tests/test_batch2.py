"""Batch 2 of the student redesign (Figma page "Redesign · Batch 2"): Mess and Help dashboards,
what-ifs and smart actions, step-by-step feedback, event RSVPs with calendar files, and Fees. Sample data only."""
import pytest

from helpers import a11y_issues, go, layout, overflows, pane
from test_redesign import AUDIT_JS


def student(app, width=1440, theme=None, **kw):
    page = app(width=width, **kw)
    layout(page, "student")
    if theme:
        page.click(f'.sw-theme [data-v="{theme}"]')
    return page


# ---------------- Mess ----------------

def test_mess_meals_carry_diet_labels_worked_out_from_the_menu(app):
    page = student(app)
    go(page, "student", "mess")
    s = pane(page, "student")
    bf = s.locator('[data-meal="breakfast"]').inner_text()
    assert "Idli, sambar, chutney, coffee" in bf and "Veg" in bf and "Contains dairy" in bf
    dn = s.locator('[data-meal="dinner"]').inner_text()
    assert "Contains gluten" in dn
    assert "check with the mess" in s.inner_text().lower()


def test_served_meal_can_be_rated_once_and_changed(app):
    page = student(app)
    go(page, "student", "mess")
    s = pane(page, "student")
    assert s.locator('[data-meal="lunch"] [data-act="msRate"]').count() == 0
    s.locator('[data-act="msRate"][data-id="breakfast"][data-v="good"]').click()
    bf = pane(page, "student").locator('[data-meal="breakfast"]')
    assert "You rated breakfast Good" in bf.inner_text()
    assert bf.locator('[data-v="good"]').get_attribute("aria-pressed") == "true"
    bf.locator('[data-act="msRate"][data-v="issue"]').click()
    assert "You rated breakfast Issue" in pane(page, "student").locator('[data-meal="breakfast"]').inner_text()


def test_mess_rating_chart_has_seven_days_and_a_readout(app):
    page = student(app)
    go(page, "student", "mess")
    chart = pane(page, "student").locator('[data-chart="mess"]')
    rows = chart.locator("[data-row]")
    assert rows.count() == 7
    rows.nth(5).click()
    out = chart.locator("[data-readout]").inner_text()
    assert "Sat 28" in out and "29 good" in out and "Too spicy" in out


def test_rebate_prompt_counts_the_meals_an_overnight_pass_covers(app):
    page = student(app)
    err = page.evaluate("DigiiOutpass.book('ananya', {type:'overnight', date:'2026-12-04', slot:'18:00', returnDate:'2026-12-06', returnBy:'19:00', dest:'Home, Mysuru'})")
    assert err == ""
    go(page, "student", "mess")
    card = pane(page, "student").locator("[data-rebate]")
    assert "8 meals" in card.inner_text() and "2 nights" in card.inner_text()
    card.locator('[data-act="msRebate"]').click()
    assert "Rebate request sent for 8 meals" in pane(page, "student").inner_text()


def test_no_rebate_prompt_without_a_long_pass(app):
    page = student(app)
    go(page, "student", "mess")
    assert pane(page, "student").locator("[data-rebate]").count() == 0


# ---------------- Help ----------------

def test_open_requests_show_waiting_time_against_target(app):
    page = student(app)
    go(page, "student", "maint")
    s = pane(page, "student")
    w43 = s.locator('[data-wait="HC-1043"]').inner_text()
    assert "On time" in w43 and "target 2 days" in w43
    w41 = s.locator('[data-wait="HC-1041"]').inner_text()
    assert "Due soon" in w41 and "target 3 days" in w41
    assert s.locator('[data-wait="HC-1038"]').count() == 0
    assert "reopen" in s.locator('[data-ticket="HC-1038"]').inner_text()


def test_request_photo_opens_a_viewer_and_esc_returns_focus(app):
    page = student(app)
    go(page, "student", "maint")
    thumb = pane(page, "student").locator('[data-act="photoOpen"][data-id="HC-1043"]')
    thumb.focus()
    page.keyboard.press("Enter")
    dlg = page.locator("#photo-view")
    assert dlg.get_attribute("role") == "dialog" and "HC-1043" in dlg.inner_text()
    assert a11y_issues(page, "body") == [] and not overflows(page)
    page.keyboard.press("Escape")
    assert page.locator("#photo-view").count() == 0
    assert page.evaluate("document.activeElement.dataset.act") == "photoOpen"


def test_hostel_requests_by_category_chart(app):
    page = student(app)
    go(page, "student", "maint")
    chart = pane(page, "student").locator('[data-chart="cats"]')
    assert chart.locator("[data-row]").count() == 5
    chart.locator('[data-row="Furniture"]').click()
    assert "52 h" in chart.locator("[data-readout]").inner_text()


def test_waiting_time_restarts_when_status_changes(app):
    page = student(app)
    page.evaluate("DigiiCore.tickets().find(t => t.id === 'HC-1043').status = 'assigned'; DigiiCore.markStatus('HC-1043'); DigiiCore.rerender()")
    go(page, "student", "maint")
    assert "waited 0 min" in pane(page, "student").locator('[data-wait="HC-1043"]').inner_text()


# ---------------- Results what-if ----------------

def test_what_if_projects_grades_and_tgpa(app):
    page = student(app)
    go(page, "student", "results")
    w = pane(page, "student").locator("[data-whatif]")
    assert w.locator("[data-tgpa]").inner_text().startswith("6.86")
    assert "76.25 · A" in w.locator('[data-proj-row="T5-IB-B"]').inner_text()
    assert "Brand Management" in w.locator("[data-tip]").inner_text() and "47 of 60" in w.locator("[data-tip]").inner_text()
    w.locator("#wi-proj").fill("16")
    w.locator("#wi-end").fill("45")
    assert w.locator("[data-tgpa]").inner_text().startswith("7.00")
    assert "75.00 · A" in w.locator('[data-proj-row="T5-BM-IMC-G1"]').inner_text()
    assert page.evaluate("document.activeElement.id") == "wi-end"


def test_what_if_never_reveals_an_unpublished_mark(app):
    page = student(app)
    go(page, "student", "results")
    w = pane(page, "student").locator("[data-whatif]")
    w.locator("#wi-end").fill("0")
    # Marketing Analytics' entered-but-unpublished end-term (48) must not leak into the projection.
    assert "50.42 ·" in w.locator('[data-proj-row="T5-MA-G1"]').inner_text()


# ---------------- Course feedback, one question at a time ----------------

def feedback(page):
    go(page, "student", "results")
    pane(page, "student").locator('[data-act="rsSub"][data-v="feedback"]').click()
    return pane(page, "student").locator('[data-form="F1"]')


def test_feedback_shows_one_question_and_advances_on_tap(app):
    page = student(app)
    f = feedback(page)
    assert "Question 1 of 4" in f.inner_text() and "The course objectives were clear" in f.inner_text()
    assert f.locator('[data-act="fbRate"]').count() == 5
    f.locator('[data-act="fbRate"][data-q="0"][data-v="4"]').click()
    f = pane(page, "student").locator('[data-form="F1"]')
    assert "Question 2 of 4" in f.inner_text()
    f.locator('[data-act="fbBack"]').click()
    f = pane(page, "student").locator('[data-form="F1"]')
    assert "Question 1 of 4" in f.inner_text()
    assert f.locator('[data-act="fbRate"][data-v="4"]').get_attribute("aria-pressed") == "true"
    assert "Anonymous" in pane(page, "student").inner_text()
    assert "5 or more students" in pane(page, "student").inner_text()


def test_feedback_keyboard_choice_waits_for_next(app):
    page = student(app)
    f = feedback(page)
    f.locator('[data-act="fbRate"][data-q="0"][data-v="3"]').focus()
    page.keyboard.press("Enter")
    f = pane(page, "student").locator('[data-form="F1"]')
    assert "Question 1 of 4" in f.inner_text()
    f.locator('[data-act="fbNext"]').click()
    assert "Question 2 of 4" in pane(page, "student").locator('[data-form="F1"]').inner_text()


# ---------------- Ctrl+K actions ----------------

def test_palette_offers_to_book_the_next_open_slot(app):
    page = student(app)
    page.locator("#gsearch").fill("out")
    hit = page.locator('[data-search-hit="ACT-book-16:00"]')
    assert "11 seats left" in hit.inner_text()
    hit.click()
    s = pane(page, "student")
    assert s.locator('[data-act="opSlot"][data-v="16:00"]').get_attribute("aria-pressed") == "true"


def test_palette_raises_a_wifi_request(app):
    page = student(app)
    page.locator("#gsearch").fill("wi-fi")
    page.locator('[data-search-hit="ACT-raise-wifi"]').click()
    s = pane(page, "student")
    assert "What is wrong?" in s.inner_text()
    assert s.locator('[data-act="fcat"][data-v="wifi"]').get_attribute("aria-pressed") == "true"


def test_palette_jumps_to_a_course(app):
    page = student(app)
    page.locator("#gsearch").fill("FRM")
    hit = page.locator('[data-search-hit="ACT-course-FRM G1"]')
    assert "88.9%" in hit.inner_text() and "39.33" in hit.inner_text()
    hit.click()
    assert pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').get_attribute("aria-pressed") == "true"


# ---------------- Placements eligibility ----------------

def test_drives_are_checked_against_my_record(app):
    page = student(app)
    go(page, "student", "place")
    s = pane(page, "student")
    lumen = s.locator('[data-drive="Lumen Retail"]').inner_text()
    assert "Not eligible" in lumen and "TGPA 6.77 · needs 7.00" in lumen
    assert "Attendance 91.1% · needs 75%" in s.locator('[data-drive="Northwind Consulting"]').inner_text()
    s.locator('[data-act="plFilter"][data-v="no"]').click()
    names = pane(page, "student").locator("[data-drive]").evaluate_all("els => els.map(e => e.dataset.drive)")
    assert names == ["Lumen Retail"]
    stages = pane(page, "student").locator("[data-stage]").evaluate_all("els => els.map(e => e.dataset.stage + ' ' + e.dataset.n)")
    assert stages[0] == "Eligible 3"


def test_apply_to_an_eligible_drive_moves_it_along(app):
    page = student(app)
    go(page, "student", "place")
    pane(page, "student").locator('[data-drive="Kaveri Analytics"] [data-act="plApply"]').click()
    s = pane(page, "student")
    assert "Applied" in s.locator('[data-drive="Kaveri Analytics"]').inner_text()
    assert s.locator('[data-stage="Applied"]').get_attribute("data-n") == "3"


# ---------------- Events and calendar files ----------------

def test_event_rsvp_and_calendar_file(app):
    page = student(app)
    go(page, "student", "campus")  # events moved from Today to Campus in batch 4
    pane(page, "student").locator('[data-act="cpView"][data-v="events"]').click()
    ev = pane(page, "student").locator('[data-event="Bloomberg terminal workshop"]')
    before = ev.inner_text()
    assert "23 going" in before
    ev.locator('[data-act="evGo"]').click()
    ev = pane(page, "student").locator('[data-event="Bloomberg terminal workshop"]')
    assert "You and 23 others are going" in ev.inner_text()
    assert ev.locator('[data-act="evGo"]').get_attribute("aria-pressed") == "true"
    with page.expect_download() as dl:
        ev.locator('[data-act="evCal"]').click()
    d = dl.value
    assert d.suggested_filename.endswith(".ics")
    text = open(d.path(), encoding="utf-8").read()
    assert "BEGIN:VEVENT" in text and "DTSTART:20261204T173000" in text and "SUMMARY:Bloomberg terminal workshop" in text


def test_deadlines_export_to_one_calendar_file(app):
    page = student(app)
    with page.expect_download() as dl:
        pane(page, "student").locator('[data-act="dlCal"]').click()
    text = open(dl.value.path(), encoding="utf-8").read()
    n = page.evaluate("DigiiDeadlines.items().length")
    assert n >= 5 and text.count("BEGIN:VEVENT") == n and "B2B Marketing" in text


def test_calendar_text_is_escaped(app):
    page = student(app)
    out = page.evaluate("DigiiUI.ics([{title: 'A, B; C\\nD', start: new Date(2026, 11, 4, 17, 30), mins: 60, place: 'Lab'}])")
    assert "SUMMARY:A\\, B\\; C\\nD" in out


# ---------------- Fees ----------------

def test_fees_tab_shows_due_amount_and_instalments(app):
    page = student(app)
    go(page, "student", "fees")
    s = pane(page, "student")
    txt = s.inner_text()
    assert "₹62,500" in txt and "Thu 10 Dec" in txt and "Sample amounts" in txt
    assert s.locator("[data-instalment]").count() == 3
    assert "87% paid" in txt
    with page.expect_download() as dl:
        s.locator('[data-act="feeReceipt"]').first.click()
    assert "SAMPLE" in open(dl.value.path(), encoding="utf-8").read()


def test_fee_deadline_opens_fees(app):
    page = student(app)
    pane(page, "student").locator('[data-mod="deadlines"] [data-kind="fee"]').click()
    assert "Fees and receipts" in pane(page, "student").inner_text()


# ---------------- fit ----------------

VIEWS = [("mess", None), ("maint", None), ("results", None), ("results", '[data-act="rsSub"][data-v="feedback"]'), ("place", None), ("fees", None), ("home", None)]


@pytest.mark.parametrize("theme", ["light", "dark"])
@pytest.mark.parametrize("width", [375, 768, 1440])
def test_batch2_screens_fit_and_read(app, width, theme):
    page = student(app, width=width, theme=theme)
    page.emulate_media(reduced_motion="reduce")
    problems = []
    for tab, click in VIEWS:
        go(page, "student", tab)
        if click:
            pane(page, "student").locator(click).click()
        page.wait_for_timeout(150)
        problems += [f"{tab} {click or ''}: {x}" for x in a11y_issues(page) + page.evaluate(AUDIT_JS) + (["page overflow"] if overflows(page) else [])]
    go(page, "student", "maint")
    pane(page, "student").locator('[data-act="photoOpen"]').first.click()
    problems += ["photo: " + x for x in a11y_issues(page, "body") + (["page overflow"] if overflows(page) else [])]
    assert problems == []


def test_batch2_headings_are_in_order(app):
    page = student(app)
    for tab in ["mess", "maint", "fees", "place"]:
        go(page, "student", tab)
        levels = pane(page, "student").evaluate("p => [...p.querySelectorAll('h1,h2,h3,h4')].filter(h => h.offsetWidth).map(h => +h.tagName[1])")
        assert levels[0] == 2 and levels.count(2) == 1, (tab, levels)
        assert all(b - a <= 1 for a, b in zip(levels, levels[1:])), (tab, levels)


def test_calendar_file_uses_utc_stamp_and_folds_long_lines(app):
    page = student(app)
    out = page.evaluate("DigiiUI.ics([{title: 'Event', start: new Date(2026, 11, 4, 17, 30), mins: 60, note: 'x'.repeat(200)}])")
    stamp = [l for l in out.split("\r\n") if l.startswith("DTSTAMP:")][0]
    assert stamp.endswith("Z")
    assert all(len(l) <= 75 for l in out.split("\r\n"))


def test_photo_opens_from_the_faculty_view(app):
    page = app()
    layout(page, "faculty")
    page.evaluate("DigiiCore.state().p.faculty.tab = 'approvals'; DigiiCore.state().p.faculty.view = 'detail'; DigiiCore.state().p.faculty.sel = 'HC-1043'; DigiiCore.rerender()")
    pane(page, "faculty").locator('[data-act="photoOpen"]').click()
    assert page.locator("#photo-view").count() == 1
