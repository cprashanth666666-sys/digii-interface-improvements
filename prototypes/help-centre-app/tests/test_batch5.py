"""Batch 5 (Figma page "Redesign · Batch 5"): the faculty pane in the student-web shell (Today, week grid,
Approvals split view, Courses), the placements funnel, the maintenance service dashboard, drawn notice art,
and the student timetable fit at mid widths."""
import pytest

from helpers import a11y_issues, go, layout, overflows, pane
from test_redesign import AUDIT_JS

AUDIT_FOR = AUDIT_JS.replace("() => {\n  const p = document.getElementById('pb-student')",
                             "(id) => {\n  const p = document.getElementById(id)")
FACULTY_NAV = ["Today", "Timetable", "Approvals", "Private concerns", "Courses", "Notices", "Outpass", "Placements"]


def faculty(app, width=1440, theme=None, **kw):
    page = app(width=width, **kw)
    if theme:
        layout(page, "student")
        page.click(f'.sw-theme [data-v="{theme}"]')
    layout(page, "faculty")
    return page


def nav_labels(page, portal):
    return page.eval_on_selector_all(f'nav.sw-nav [data-portal="{portal}"][data-act="tab"]',
                                     "els => els.map(e => e.querySelector('span').textContent.trim())")


# ---------------- faculty shell ----------------

def test_faculty_uses_the_rail_and_opens_on_today(app):
    page = faculty(app)
    assert page.locator('section.portal.sw[data-role="faculty"]').count() == 1
    assert nav_labels(page, "faculty") == FACULTY_NAV
    assert page.locator('nav [data-portal="faculty"][data-v="home"]').get_attribute("aria-current") == "page"
    assert "Good morning, Dr. Iyer" in pane(page, "faculty").inner_text()


def test_faculty_dock_on_phones_has_four_sections_and_more(app):
    page = faculty(app, width=390, height=844)
    dock = page.locator('nav.sw-nav[aria-label="Faculty sections"]')
    visible = dock.locator(':scope > [data-act="tab"]')
    assert [visible.nth(i).inner_text().strip() for i in range(visible.count())] == ["Today", "Timetable", "Approvals", "Concerns"]
    go(page, "faculty", "place")
    assert "Final-year pipeline" in pane(page, "faculty").inner_text()


# ---------------- faculty Today ----------------

def test_faculty_today_right_now_and_to_do(app):
    page = faculty(app)
    p = pane(page, "faculty")
    now = p.locator("[data-fnow]")
    assert now.count() == 3
    assert "Next class you teach" in now.nth(0).inner_text()
    assert "2 approvals" in now.nth(1).inner_text()
    assert now.nth(1).get_attribute("data-now") == "wait"
    assert "1 new" in now.nth(2).inner_text()
    todo = p.locator("[data-ftodo] [data-item]")
    assert todo.count() >= 2
    assert "HC-1045" in todo.first.inner_text()
    todo.first.locator("button").first.click()
    assert "Projector flickering" in pane(page, "faculty").locator("[data-detail]").inner_text()


def test_faculty_today_lists_this_weeks_classes(app):
    page = faculty(app)
    wk = pane(page, "faculty").locator("[data-fweek]")
    assert "Teaching this week" in wk.inner_text()
    assert wk.locator("[data-class]").count() >= 1
    wk.locator('[data-act="tab"][data-v="tt"]').click()
    assert page.locator('nav [data-portal="faculty"][data-v="tt"]').get_attribute("aria-current") == "page"


# ---------------- faculty week grid ----------------

def test_faculty_timetable_week_grid_and_change_panel(app):
    page = faculty(app)
    go(page, "faculty", "tt")
    grid = pane(page, "faculty").locator("[data-fgrid]")
    assert grid.count() == 1
    assert grid.locator("[data-gday]").count() == 6
    block = grid.locator('[data-act="ttFacOpen"]').first
    block.click()
    assert pane(page, "faculty").locator("[data-act=\"ttSave\"]").count() == 1
    pane(page, "faculty").locator('[data-act="ttFacView"][data-v="list"]').click()
    assert pane(page, "faculty").get_by_text("Reschedule or cancel").count() >= 1


def test_faculty_week_grid_reaches_next_week(app):
    page = faculty(app)
    go(page, "faculty", "tt")
    p = pane(page, "faculty")
    first = p.locator("[data-gday]").first.get_attribute("data-gday")
    p.locator('[data-act="ttFacWeek"][data-v="1"]').click()
    assert p.locator("[data-gday]").first.get_attribute("data-gday") != first
    assert p.locator('[data-fgrid] [data-act="ttFacOpen"]').count() >= 1


def test_short_sessions_do_not_overlap_in_the_grid(app):
    page = faculty(app)
    go(page, "faculty", "tt")
    tops = pane(page, "faculty").locator('[data-fgrid] .fg-col').evaluate_all(
        "cols => cols.map(c => [...c.querySelectorAll('.fg-b')].map(b => [b.offsetTop, b.offsetTop + b.offsetHeight]))")
    for col in tops:
        col.sort()
        assert all(a[1] <= b[0] + 1 for a, b in zip(col, col[1:]))


def test_faculty_timetable_opens_as_agenda_on_phones(app):
    page = faculty(app, width=390, height=844)
    go(page, "faculty", "tt")
    assert pane(page, "faculty").locator("[data-fgrid]").count() == 0
    assert pane(page, "faculty").get_by_text("Reschedule or cancel").count() >= 1


# ---------------- approvals split view ----------------

def test_approvals_show_list_and_detail_side_by_side(app):
    page = faculty(app)
    go(page, "faculty", "approvals")
    p = pane(page, "faculty")
    p.locator('[data-act="open"][data-id="HC-1045"]').first.click()
    split = p.locator(".ap-split")
    assert split.locator(".ap-list").is_visible() and split.locator("[data-detail]").is_visible()
    assert p.locator('.ap-list [data-id="HC-1045"][aria-current="true"]').count() == 1


def test_waiting_on_you_tile_opens_the_list_not_an_old_request(app):
    page = faculty(app)
    go(page, "faculty", "approvals")
    pane(page, "faculty").locator('[data-act="open"][data-id="HC-1045"]').first.click()
    go(page, "faculty", "home")
    pane(page, "faculty").locator('[data-fnow="wait"]').click()
    assert pane(page, "faculty").locator("[data-detail]").count() == 0


# ---------------- courses ----------------

def test_courses_bring_marks_and_feedback_together(app):
    page = faculty(app)
    go(page, "faculty", "courses")
    p = pane(page, "faculty")
    cards = p.locator("[data-course]")
    assert cards.count() >= 1
    assert "Mid-term feedback" in cards.first.inner_text()
    go(page, "faculty", "results")
    assert "Marks and queries" in pane(page, "faculty").inner_text()
    go(page, "faculty", "feedback")
    assert page.locator('nav.sw-nav [data-portal="faculty"][data-v="courses"]').get_attribute("aria-current") == "page"


# ---------------- placements funnel ----------------

def test_placements_funnel_and_package_histogram(app):
    page = faculty(app)
    go(page, "faculty", "place")
    p = pane(page, "faculty")
    steps = p.locator("[data-step]")
    assert [steps.nth(i).get_attribute("data-step") for i in range(steps.count())] == ["Eligible", "Applied", "Shortlisted", "Interview", "Offer"]
    assert "80% of eligible" in steps.nth(1).inner_text()
    assert p.locator("[data-bin]").count() == 5
    p.locator('[data-act="plTable"]').first.click()
    assert p.locator("table[data-funnel-table] tbody tr").count() == 5
    assert p.locator("[data-drive]").count() == 3
    assert "Student records" in p.inner_text()


# ---------------- maintenance dashboard ----------------

def test_maintenance_dashboard_counts_add_up(app):
    page = app()
    layout(page, "maint")
    go(page, "maint", "dash")
    p = pane(page, "maint")
    cats = [int(x) for x in p.locator("[data-cat]").evaluate_all("els => els.map(e => e.dataset.n)")]
    cells = [int(x) for x in p.locator("[data-cell]").evaluate_all("els => els.map(e => e.dataset.n)")]
    total = int(p.locator("[data-total]").get_attribute("data-total"))
    assert sum(cats) == total == sum(cells)
    assert p.locator("[data-cell]").count() == 42
    assert p.locator("[data-cell]").first.get_attribute("aria-label")
    p.locator('[data-act="mdTable"]').first.click()
    assert p.locator("table[data-heat-table]").count() == 1


def test_maintenance_still_opens_on_the_queue(app):
    page = app()
    layout(page, "maint")
    assert page.locator('nav [data-portal="maint"][data-v="queue"]').get_attribute("aria-current") == "page"


# ---------------- notice art ----------------

def test_campus_notices_have_drawn_art_but_official_ones_do_not(app):
    page = app()
    layout(page, "student")
    go(page, "student", "campus")
    p = pane(page, "student")
    art = p.locator("[data-art]")
    assert art.count() >= 2
    assert all(a == "true" for a in art.evaluate_all("els => els.map(e => e.getAttribute('aria-hidden'))"))
    official = p.locator('[data-cat="official"] [data-art]')
    assert official.count() == 0


# ---------------- student timetable fit ----------------

def test_student_grid_scrolls_to_later_periods(app):
    page = app(width=1100)
    layout(page, "student")
    go(page, "student", "tt")
    page.click('[data-act="ttMode"][data-v="grid"]')
    wrap = page.locator(".tt-gridwrap").first
    later = page.locator('[data-act="ttScroll"][data-v="1"]')
    assert later.count() == 1
    later.click()
    page.wait_for_function("document.querySelector('.tt-gridwrap').scrollLeft > 0")
    assert wrap.evaluate("e => getComputedStyle(e.querySelector('th.tt-day')).position") == "sticky"


def test_student_timetable_opens_as_agenda_below_1024(app):
    page = app(width=768)
    layout(page, "student")
    go(page, "student", "tt")
    assert page.locator(".tt-grid").count() == 0


# ---------------- fit ----------------

@pytest.mark.parametrize("theme", ["light", "dark"])
@pytest.mark.parametrize("width", [375, 768, 1440])
def test_batch5_screens_fit_and_read(app, width, theme):
    page = faculty(app, width=width, theme=theme)
    page.emulate_media(reduced_motion="reduce")
    problems = []
    for tab in ["home", "tt", "approvals", "courses", "place"]:
        go(page, "faculty", tab)
        page.wait_for_timeout(120)
        problems += [f"{tab}: {x}" for x in a11y_issues(page) + page.evaluate(AUDIT_FOR, "pb-faculty") + (["page overflow"] if overflows(page) else [])]
    layout(page, "maint")
    go(page, "maint", "dash")
    problems += ["dash: " + x for x in a11y_issues(page) + page.evaluate(AUDIT_FOR, "pb-maint") + (["page overflow"] if overflows(page) else [])]
    assert problems == []
