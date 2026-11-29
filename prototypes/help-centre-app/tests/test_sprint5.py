"""Sprint 5: outpass booked like a ticket (OUT-01) and informatory day outings (OUT-02), with gate check and overdue flag."""
from helpers import a11y_issues, layout, overflows, pane


def go(page, portal, v):
    page.click(f'nav [data-portal="{portal}"][data-v="{v}"]')


def book(page, kind="day", slot="16:00", ret="20:30", dest="Electronic City market", rdate=None):
    go(page, "student", "outpass")
    s = pane(page, "student")
    s.locator(f'[data-act="opType"][data-v="{kind}"]').click()
    s.locator(f'[data-act="opSlot"][data-v="{slot}"]').click()
    if rdate:
        pane(page, "student").locator("#op-rdate").fill(rdate)
    pane(page, "student").locator("#op-return").fill(ret)
    pane(page, "student").locator("#op-dest").fill(dest)
    pane(page, "student").locator('[data-act="opBook"]').click()
    return pane(page, "student")


def my_code(page):
    return pane(page, "student").locator("[data-pass]").first.get_attribute("data-code")


def test_day_outing_gets_an_instant_pass_and_informs_the_warden(app):
    page = app()
    before = page.evaluate("DigiiCore.state().unread.faculty")
    s = book(page)
    txt = s.inner_text()
    assert "No approval needed" in txt and "Booked" in txt
    assert my_code(page).startswith("OP-")
    assert "Mr. Suresh Rao" in txt  # guardian informed
    assert page.evaluate("DigiiCore.state().unread.faculty") == before + 1
    go(page, "faculty", "outpass")
    assert "Electronic City market" in pane(page, "faculty").inner_text()


def test_a_full_slot_cannot_be_booked(app):
    page = app()
    go(page, "student", "outpass")
    btn = pane(page, "student").locator('[data-act="opSlot"][data-v="17:00"]')
    assert "Full" in btn.inner_text() and btn.get_attribute("aria-disabled") == "true"
    err = page.evaluate("DigiiOutpass.book('ananya', {type:'day', date:'2026-11-30', slot:'17:00', returnBy:'20:00', dest:'Town'})")
    assert "full" in err.lower()
    assert "2 left" in pane(page, "student").locator('[data-act="opSlot"][data-v="18:00"]').inner_text()


def test_day_outing_must_be_back_by_curfew(app):
    page = app()
    s = book(page, ret="22:00")
    assert "21:00" in s.inner_text()
    assert s.locator("[data-pass]").count() == 0


def test_overnight_needs_warden_approval(app):
    page = app()
    s = book(page, kind="overnight", slot="18:00", rdate="2026-12-01", ret="18:00", dest="Home, Mysuru")
    assert "Waiting for warden approval" in s.inner_text()
    go(page, "faculty", "outpass")
    pane(page, "faculty").locator("[data-pass]", has_text="Ananya Rao").locator('[data-act="opApprove"]').click()
    go(page, "student", "outpass")
    txt = pane(page, "student").inner_text()
    assert "Booked" in txt and "Approved by" in txt


def test_gate_verifies_code_and_logs_exit_and_return(app):
    page = app()
    book(page, slot="10:00", ret="12:00")
    code = my_code(page)
    go(page, "maint", "gate")
    m = pane(page, "maint")
    m.locator("#gate-code").fill(code.lower())
    m.locator('[data-act="gateCheck"]').click()
    assert "Valid" in pane(page, "maint").inner_text() and "Ananya Rao" in pane(page, "maint").inner_text()
    pane(page, "maint").locator('[data-act="gateOut"]').click()
    go(page, "student", "outpass")
    assert "Out since" in pane(page, "student").inner_text()
    go(page, "maint", "gate")
    pane(page, "maint").locator("#gate-code").fill(code)
    pane(page, "maint").locator('[data-act="gateCheck"]').click()
    pane(page, "maint").locator('[data-act="gateIn"]').click()
    go(page, "student", "outpass")
    assert "Returned" in pane(page, "student").inner_text()


def test_unknown_code_is_refused_at_the_gate(app):
    page = app()
    go(page, "maint", "gate")
    pane(page, "maint").locator("#gate-code").fill("OP-0000")
    pane(page, "maint").locator('[data-act="gateCheck"]').click()
    assert "No pass with this code" in pane(page, "maint").inner_text()


def test_late_return_is_flagged_overdue(app):
    page = app(now="2026-11-30T19:45:00+05:30")
    book(page, slot="20:00", ret="20:45")
    code = my_code(page)
    page.evaluate(f"DigiiOutpass.gate('{code}', 'out')")
    page.evaluate("window.DIGII_NOW='2026-11-30T21:15:00+05:30'; DigiiCore.rerender()")
    go(page, "faculty", "outpass")
    f = pane(page, "faculty").inner_text()
    assert "Overdue" in f and "Ananya Rao" in f
    go(page, "student", "outpass")
    assert "Overdue" in pane(page, "student").inner_text()


def test_cancelling_before_leaving_frees_the_seat(app):
    page = app()
    book(page, slot="18:00")
    assert page.evaluate("DigiiOutpass.seatsLeft('2026-11-30', '18:00')") == 1
    assert "once this one is used or cancelled" in pane(page, "student").inner_text()
    assert pane(page, "student").locator('[data-act="opBook"]').count() == 0
    pane(page, "student").locator('[data-act="opCancel"]').click()
    assert "2 left" in pane(page, "student").locator('[data-act="opSlot"][data-v="18:00"]').inner_text()


def test_new_screens_accessible_and_fit_phone(app):
    page = app(width=375, height=800)
    layout(page, "student")
    book(page)
    assert a11y_issues(page) == [] and not overflows(page)
    for portal, tabname in [("faculty", "outpass"), ("maint", "gate")]:
        layout(page, portal)
        go(page, portal, tabname)
        assert a11y_issues(page) == [], tabname
        assert not overflows(page), tabname
