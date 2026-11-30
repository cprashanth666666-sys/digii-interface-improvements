"""Sprint 2: notice board (HOME-01/02), notification preferences (ADD-06), common search (SRCH-01), phone layout."""
from helpers import a11y_issues, go, layout, overflows, pane, search


def open_faculty_notices(page):
    go(page, "faculty", "notices")  # batch 5: under More when the faculty pane is narrow


def publish(page, cat, title, body, audience="all", urgent=False):
    open_faculty_notices(page)
    f = pane(page, "faculty")
    f.locator("#nt-cat").select_option(cat)
    f.locator("#nt-title").fill(title)
    f.locator("#nt-body").fill(body)
    f.locator("#nt-aud").select_option(audience)
    if urgent:
        f.locator("#nt-urgent").check()
    f.locator('[data-act="ntPublish"]').click()


def student_home(page):
    # Batch 4 moved the notice board from Today to Campus.
    go(page, "student", "campus")
    return pane(page, "student").inner_text()


def test_home_shows_seeded_categories_with_publisher(app):
    page = app()
    txt = student_home(page)
    assert "Notice board" in txt
    for word in ["Official", "News", "Achievement", "Event"]:
        assert word in txt
    assert "Office of the Dean (Academics)" in txt


def test_targeted_post_reaches_only_its_audience(app):
    page = app()
    publish(page, "official", "Year 1 orientation for electives", "All first-year students meet in LH-4 on Friday.", "year:1")
    assert "Year 1 orientation for electives" not in student_home(page)
    assert page.evaluate("DigiiNotices.visibleTo('karthik').some(p => p.title === 'Year 1 orientation for electives')")
    publish(page, "official", "Year 2 project viva schedule", "Viva slots are published on the board outside LH-3.", "year:2")
    assert "Year 2 project viva schedule" in student_home(page)


def test_duplicate_post_within_seven_days_is_refused(app):
    page = app()
    publish(page, "news", "Library open late this week", "The library stays open until midnight from Monday to Friday.")
    publish(page, "news", "library open LATE this week ", "Same message posted again by mistake.")
    assert "already posted" in pane(page, "faculty").inner_text().lower()
    assert page.evaluate("DigiiNotices.posts().filter(p => p.title.toLowerCase().trim() === 'library open late this week').length") == 1


def test_official_cannot_be_muted_but_news_can(app):
    page = app()
    student_home(page)
    s = pane(page, "student")
    s.locator('[data-act="ntPrefs"]').click()
    assert s.locator("#mute-official").is_disabled()
    news_title = page.evaluate("DigiiNotices.visibleTo('ananya').find(p => p.cat === 'news').title")
    assert news_title in s.inner_text()
    s.locator("#mute-news").uncheck()
    assert news_title not in pane(page, "student").inner_text()


def test_only_urgent_posts_notify(app):
    page = app()
    before = page.evaluate("DigiiCore.state().unread.student")
    publish(page, "news", "Cricket finals on Sunday", "Come and support Hostel B at the main ground.")
    assert page.evaluate("DigiiCore.state().unread.student") == before
    publish(page, "official", "Water supply off tonight", "No water in Hostel B from 10 pm to 2 am for repairs.", urgent=True)
    assert page.evaluate("DigiiCore.state().unread.student") == before + 1


def test_search_groups_results_and_opens_a_ticket(app):
    page = app()
    s = pane(page, "student")
    search(page, "wi-fi")
    txt = page.locator("#ask-panel").inner_text()  # since ASK-01 results show in Ask Digii
    assert "Notices · 1" in txt
    assert "Maintenance tickets · 1" in txt
    page.locator('[data-search-hit="HC-1038"]').click()
    assert "Wi-Fi keeps dropping in the reading room" in pane(page, "student").inner_text()
    assert page.locator("#ask-input").input_value() == ""


def test_search_says_when_nothing_matches(app):
    page = app()
    search(page, "zebra crossing")
    assert "No results for" in page.locator("#ask-panel").inner_text()


def test_new_screens_accessible_and_fit_phone(app):
    page = app(width=375, height=800)
    for lay in ["all", "student"]:
        layout(page, lay)
        student_home(page)
        pane(page, "student").locator('[data-act="ntPrefs"]').click()
        assert a11y_issues(page) == []
        assert not overflows(page), lay
        page.keyboard.press("Escape")  # on phones the filters are a modal sheet (batch 3); close it first
        search(page, "hostel")
        assert a11y_issues(page) == []
        assert not overflows(page), lay
        page.keyboard.press("Escape")  # clears the box
        page.keyboard.press("Escape")  # closes Ask Digii
    layout(page, "faculty")
    open_faculty_notices(page)
    assert a11y_issues(page) == []
    assert not overflows(page)
