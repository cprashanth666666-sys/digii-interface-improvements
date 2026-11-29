"""Fixes for the final whole-branch review (Important findings, plus two minors re-graded by effect)."""
from helpers import pane


def go(page, portal, v):
    page.click(f'nav [data-portal="{portal}"][data-v="{v}"]')


def raise_ticket(page):
    go(page, "student", "maint")
    page.click('[data-act="raise"]')
    page.click('[data-act="fcat"][data-v="electrical"]')
    page.fill("#fdesc", "Fan makes a burning smell and stops.")
    page.click('[data-act="submit"]')


def test_maintenance_notification_opens_ticket_even_from_a_module_tab(app):
    page = app()
    go(page, "maint", "mess")
    raise_ticket(page)
    m = pane(page, "maint")
    page.click('[data-act="inbox"][data-portal="maint"]')
    m.locator('[data-act="open"][data-id="HC-1046"]').click()
    txt = pane(page, "maint").inner_text()
    assert "HC-1046" in txt and "Back to list" in txt


def test_feedback_order_does_not_reveal_who_wrote_what(app):
    page = app()
    assert page.evaluate("DigiiFeedback.submit('ananya', 'F1', [4,4,4,4], 'Zebra-striped slides were great.')") == ""
    f = page.evaluate("(() => { const f = DigiiFeedback.form('F1'); return {who: f.respondents.slice(), comments: f.responses.map(r => r.comment)}; })()")
    assert f["who"] == sorted(f["who"])
    assert f["comments"] == sorted(f["comments"], key=str.lower)
    assert f["comments"][-1].startswith("Zebra")


def test_analytics_wait_for_the_form_to_close_and_no_per_reply_alert(app):
    page = app()
    go(page, "student", "results")
    pane(page, "student").locator('[data-act="rsSub"][data-v="feedback"]').click()
    for q in range(4):
        pane(page, "student").locator(f'[data-act="fbRate"][data-id="F1"][data-q="{q}"][data-v="4"]').click()
    before = page.evaluate("DigiiCore.state().unread.faculty")
    pane(page, "student").locator('[data-act="fbSubmit"][data-id="F1"]').click()
    assert page.evaluate("DigiiCore.state().unread.faculty") == before
    go(page, "faculty", "feedback")
    card = pane(page, "faculty").locator('[data-fform="F1"]')
    assert "after the form closes" in card.inner_text() and "Average" not in card.inner_text()
    card.locator('[data-act="ffCloseNow"]').click()
    assert "Average" in pane(page, "faculty").locator('[data-fform="F1"]').inner_text()


def test_query_on_another_faculty_course_does_not_alert_dr_iyer(app):
    page = app()
    go(page, "student", "results")
    s = pane(page, "student")
    s.locator('[data-act="rsTerm"][data-v="t3"]').click()
    s.locator('[data-act="rsAll"]').click()
    before = page.evaluate("DigiiCore.state().unread.faculty")
    pane(page, "student").locator('[data-course="T3-MPI"] [data-act="rqOpen"][data-comp="mid"]').click()
    pane(page, "student").locator("#rq-text").fill("Please recheck question 2 of the mid-term.")
    pane(page, "student").locator('[data-act="rqSend"]').click()
    assert page.evaluate("DigiiCore.state().unread.faculty") == before
    assert "Prof. Joseph Thomas" in pane(page, "student").locator('[data-course="T3-MPI"]').inner_text()


def test_move_that_clashes_with_another_class_is_refused(app):
    page = app()
    go(page, "faculty", "tt")
    f = pane(page, "faculty")
    f.locator('[data-act="ttEdit"][data-key="S7@2026-12-02"]').click()
    f.locator("#tt-date").fill("2026-12-01")
    f.locator("#tt-start").fill("11:00")
    f.locator("#tt-end").fill("12:30")
    f.locator("#tt-reason").fill("Try a clash")
    f.locator('[data-act="ttSave"]').click()
    assert "clash" in pane(page, "faculty").inner_text().lower()
    assert page.evaluate("DigiiTimetable.log().length") == 0


def test_unused_day_pass_expires_and_frees_the_student(app):
    page = app()
    assert page.evaluate("DigiiOutpass.book('ananya', {type:'day', date:'2026-11-30', slot:'10:00', returnBy:'12:00', dest:'Bank'})") == ""
    page.evaluate("window.DIGII_NOW='2026-12-01T09:00:00+05:30'; DigiiCore.rerender()")
    go(page, "student", "outpass")
    s = pane(page, "student")
    assert "Expired" in s.inner_text()
    assert s.locator('[data-act="opBook"]').count() == 1


def test_gate_refuses_exit_outside_the_booked_slot(app):
    page = app()
    page.evaluate("DigiiOutpass.book('ananya', {type:'day', date:'2026-11-30', slot:'16:00', returnBy:'20:00', dest:'Town'})")
    code = page.evaluate("DigiiOutpass.passes().slice(-1)[0].code")
    go(page, "maint", "gate")
    pane(page, "maint").locator("#gate-code").fill(code)
    pane(page, "maint").locator('[data-act="gateCheck"]').click()
    txt = pane(page, "maint").inner_text()
    assert "Too early" in txt and pane(page, "maint").locator('[data-act="gateOut"]').count() == 0
    assert "too early" in page.evaluate(f"DigiiOutpass.gate('{code}', 'out')").lower()


def test_keyboard_focus_stays_on_the_pressed_button(app):
    page = app()
    go(page, "student", "results")
    pane(page, "student").locator('[data-act="rsSub"][data-v="feedback"]').click()
    btn = pane(page, "student").locator('[data-act="fbRate"][data-id="F1"][data-q="0"][data-v="3"]')
    btn.focus()
    page.keyboard.press("Enter")
    got = page.evaluate("(() => { const a = document.activeElement; return [a.dataset.act, a.dataset.q, a.dataset.v, a.getAttribute('aria-pressed')]; })()")
    assert got == ["fbRate", "0", "3", "true"]


def test_search_results_are_announced_in_a_persistent_live_region(app):
    page = app()
    pane(page, "student").locator("#gsearch").fill("wi-fi")
    live = page.locator("#sr-live")
    assert live.count() == 1 and live.get_attribute("aria-live") == "polite"
    page.wait_for_function("document.getElementById('sr-live').textContent.includes('2 results')")
    assert page.locator("#board #sr-live").count() == 0


def test_term_3_courses_show_their_enrolled_students(app):
    page = app()
    go(page, "faculty", "results")
    txt = pane(page, "faculty").inner_text()
    assert "Term 3 · 6 students" in txt and "Term 3 · 0 students" not in txt


def test_browser_runs_in_india_time(app):
    page = app()
    assert page.evaluate("new Date().getTimezoneOffset()") == -330
    assert page.evaluate("Intl.DateTimeFormat().resolvedOptions().timeZone") in ("Asia/Kolkata", "Asia/Calcutta")
