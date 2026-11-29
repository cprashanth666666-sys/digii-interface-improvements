"""Batch 4 of the student redesign (Figma page "Redesign · Batch 4"): Me settings, a shorter Today with Campus,
the staff private inbox, satisfying feedback (drawn check, toast line, sliding tab, pull to refresh), and phone carousels."""
import pytest

from helpers import a11y_issues, go, layout, overflows, pane
from test_redesign import AUDIT_JS


def student(app, width=1440, theme=None, **kw):
    page = app(width=width, **kw)
    layout(page, "student")
    if theme:
        page.click(f'.sw-theme [data-v="{theme}"]')
    return page


# ---------------- Me settings ----------------

def test_me_has_appearance_notifications_and_private_help(app):
    page = student(app)
    go(page, "student", "profile")
    s = pane(page, "student")
    for words in ["Appearance", "Notifications", "Private help", "Display name"]:
        assert words in s.inner_text(), words
    assert s.locator("#pref-urgent").is_checked() and s.locator("#pref-urgent").is_disabled()
    s.locator('.me-theme [data-v="dark"]').click()
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"


def test_turning_off_mess_changes_stops_those_notifications(app):
    page = student(app)
    go(page, "student", "profile")
    pane(page, "student").locator("#pref-mess").uncheck()
    before = page.evaluate("DigiiCore.state().unread.student")
    page.evaluate("DigiiCore.notify('student', 'Dinner moves to the lawn', 'go:mess')")
    assert page.evaluate("DigiiCore.state().unread.student") == before
    page.evaluate("DigiiCore.notify('student', 'Urgent · Water off tonight', 'go:home')")
    assert page.evaluate("DigiiCore.state().unread.student") == before + 1


def test_private_help_defaults_flow_into_the_form(app):
    page = student(app)
    go(page, "student", "profile")
    s = pane(page, "student")
    s.locator("#pref-anon").check()
    pane(page, "student").locator("#pref-reader").select_option("counsellor")
    go(page, "student", "maint")
    pane(page, "student").locator('[data-act="hcView"][data-v="private"]').click()
    s = pane(page, "student")
    assert s.locator("#pc-anon").is_checked()
    assert s.locator('input[name="pc-to"][value="counsellor"]').is_checked()


def test_campus_categories_set_in_me(app):
    page = student(app)
    go(page, "student", "profile")
    pane(page, "student").locator('[data-act="meCat"][data-v="news"]').click()
    go(page, "student", "campus")
    tags = pane(page, "student").locator('[data-mod="notices"] .post .ctag').all_inner_texts()
    assert tags and "News" not in [t.strip() for t in tags]


# ---------------- shorter Today and Campus ----------------

def test_today_keeps_right_now_to_do_and_coming_up(app):
    page = student(app)
    s = pane(page, "student")
    assert s.locator("[data-now]").count() == 3
    assert s.locator('[data-mod="deadlines"]').count() == 1
    assert s.locator("[data-tile]").count() == 0
    link = s.locator("[data-campus-link]")
    assert "Campus" in link.inner_text() and "notices" in link.inner_text()
    link.locator('[data-act="tab"]').click()
    assert pane(page, "student").locator('[data-act="cpView"]').count() == 2


def test_campus_has_notices_and_events(app):
    page = student(app)
    go(page, "student", "campus")
    s = pane(page, "student")
    assert "Notice board" in s.inner_text()
    s.locator('[data-act="cpView"][data-v="events"]').click()
    assert pane(page, "student").locator('[data-event="Bloomberg terminal workshop"]').count() == 1


# ---------------- staff private inbox ----------------

def send_concern(page, topic, text, anon=True):
    go(page, "student", "maint")
    pane(page, "student").locator('[data-act="hcView"][data-v="private"]').click()
    pane(page, "student").locator(f'[data-act="pcTopic"][data-v="{topic}"]').click()
    if anon:
        pane(page, "student").locator("#pc-anon").check()
    pane(page, "student").locator("#pc-text").fill(text)
    pane(page, "student").locator('[data-act="pcSend"]').click()


def test_warden_reads_only_concerns_sent_to_the_warden(app):
    page = app()
    send_concern(page, "unsafe", "Someone keeps knocking on my door late at night.")
    send_concern(page, "harassment", "This one is for the Internal Committee only.")
    go(page, "faculty", "concerns")
    f = pane(page, "faculty")
    text = f.inner_text()
    assert "Private concerns" in text and "Internal Committee only" not in text
    f.locator('[data-act="pcOpen"]').first.click()
    d = pane(page, "faculty").locator("#pc-detail")
    assert "Name hidden by the student" in d.inner_text() and "knocking" in d.inner_text()
    assert "Ananya" not in d.inner_text()


def test_warden_replies_and_asks_for_the_name(app):
    page = app()
    send_concern(page, "unsafe", "Someone keeps knocking on my door late at night.")
    go(page, "faculty", "concerns")
    pane(page, "faculty").locator('[data-act="pcOpen"]').first.click()
    pane(page, "faculty").locator("#pc-reply").fill("Thank you. Security will check your corridor tonight.")
    pane(page, "faculty").locator('[data-act="pcReply"]').click()
    pane(page, "faculty").locator('[data-act="pcAskName"]').click()
    go(page, "student", "maint")
    pane(page, "student").locator('[data-act="hcView"][data-v="private"]').click()
    item = pane(page, "student").locator("[data-concern]").first
    assert "Security will check your corridor" in item.inner_text()
    assert "asked for your name" in item.inner_text()
    item.locator('[data-act="pcShare"]').click()
    go(page, "faculty", "concerns")
    pane(page, "faculty").locator('[data-act="pcOpen"]').first.click()
    assert "Ananya Rao" in pane(page, "faculty").locator("#pc-detail").inner_text()


def test_warden_cannot_ask_again_after_student_keeps_name_hidden(app):
    page = app()
    send_concern(page, "unsafe", "Someone keeps knocking on my door late at night.")
    go(page, "faculty", "concerns")
    pane(page, "faculty").locator('[data-act="pcOpen"]').first.click()
    pane(page, "faculty").locator('[data-act="pcAskName"]').click()
    go(page, "student", "maint")
    pane(page, "student").locator('[data-act="hcView"][data-v="private"]').click()
    pane(page, "student").locator("[data-concern]").first.locator('[data-act="pcKeep"]').click()
    go(page, "faculty", "concerns")
    pane(page, "faculty").locator('[data-act="pcOpen"]').first.click()
    d = pane(page, "faculty").locator("#pc-detail")
    assert d.locator('[data-act="pcAskName"]').count() == 0
    assert "chose to keep their name hidden" in d.inner_text()


def test_concern_topic_tag_is_not_styled_urgent(app):
    page = app()
    go(page, "faculty", "concerns")
    pane(page, "faculty").locator('[data-act="pcOpen"]').first.click()
    assert pane(page, "faculty").locator("#pc-detail .ctag.urgent").count() == 0


def test_warden_can_resolve_and_filter(app):
    page = app()
    go(page, "faculty", "concerns")
    f = pane(page, "faculty")
    n_open = f.locator("[data-pcrow]").count()
    f.locator('[data-act="pcOpen"]').first.click()
    pane(page, "faculty").locator('[data-act="pcResolve"]').click()
    assert pane(page, "faculty").locator("[data-pcrow]").count() == n_open - 1
    pane(page, "faculty").locator('[data-act="pcFilter"][data-v="closed"]').click()
    assert pane(page, "faculty").locator("[data-pcrow]").count() >= 1


def test_warden_reply_text_is_escaped(app):
    page = app()
    go(page, "faculty", "concerns")
    pane(page, "faculty").locator('[data-act="pcOpen"]').first.click()
    pane(page, "faculty").locator("#pc-reply").fill("<i>hello</i> there, we will help")
    pane(page, "faculty").locator('[data-act="pcReply"]').click()
    d = pane(page, "faculty").locator("#pc-detail")
    assert "<i>hello</i>" in d.inner_text() and d.locator("i").count() == 0


# ---------------- satisfying feedback ----------------

def test_success_toast_draws_a_check_and_shows_a_progress_line(app):
    page = student(app)
    pane(page, "student").locator('[data-act="confirmQuick"]').first.click()
    t = page.locator("#toast-student")
    assert t.locator(".toast-check.draw").count() == 1
    assert t.locator(".toast-line").count() == 1


def test_keyboard_success_shows_the_check_without_drawing(app):
    page = student(app)
    pane(page, "student").locator('[data-act="confirmQuick"]').first.focus()
    page.keyboard.press("Enter")
    t = page.locator("#toast-student")
    assert t.locator(".toast-check").count() == 1 and t.locator(".toast-check.draw").count() == 0


def test_segmented_tab_pill_slides_on_pointer_only(app):
    page = student(app)
    go(page, "student", "results")
    pane(page, "student").locator('[data-act="rsSub"][data-v="exams"]').click()
    assert page.locator(".sw-seg .seg-ghost").count() == 1
    page.wait_for_timeout(400)
    assert page.locator(".sw-seg .seg-ghost").count() == 0
    pane(page, "student").locator('[data-act="rsSub"][data-v="marks"]').focus()
    page.keyboard.press("Enter")
    assert page.locator(".sw-seg .seg-ghost").count() == 0


# Real phones send touch events; the browser cancels the pointer stream as soon as it starts panning.
PULL = """([y0, y1]) => { const el = document.getElementById('pb-student');
  const ev = (t, y) => { const tc = new Touch({identifier: 7, target: el, clientX: 200, clientY: y});
    el.dispatchEvent(new TouchEvent(t, {touches: t === 'touchend' ? [] : [tc], changedTouches: [tc], bubbles: true, cancelable: true})); };
  ev('touchstart', y0);
  el.dispatchEvent(new PointerEvent('pointercancel', {pointerType: 'touch', bubbles: true, pointerId: 7}));
  ev('touchmove', (y0 + y1) / 2); ev('touchmove', y1); }"""
END = "y => { const el = document.getElementById('pb-student'); const tc = new Touch({identifier: 7, target: el, clientX: 200, clientY: y}); el.dispatchEvent(new TouchEvent('touchend', {touches: [], changedTouches: [tc], bubbles: true})); }"


def test_pull_to_refresh_on_phones(app):
    page = student(app, width=390, height=844, has_touch=True)
    page.evaluate(PULL, [200, 420])
    assert page.locator("#ptr.ready").count() == 1
    page.evaluate(END, 420)
    assert "Checked just now" in page.locator("#toast-student").inner_text()
    assert page.locator("#ptr.ready").count() == 0


def test_short_pull_does_nothing(app):
    page = student(app, width=390, height=844, has_touch=True)
    page.evaluate(PULL, [200, 240])
    page.evaluate(END, 240)
    assert page.locator("#toast-student").count() == 0


def test_browser_pull_to_refresh_is_off_on_phones(app):
    page = student(app, width=390, height=844)
    assert page.evaluate("getComputedStyle(document.documentElement).overscrollBehaviorY") == "contain"


# ---------------- phone carousels ----------------

def test_right_now_is_a_carousel_on_phones(app):
    page = student(app, width=390, height=844)
    row = page.locator(".sw-nowrow")
    assert row.evaluate("e => getComputedStyle(e).scrollSnapType").startswith("x")
    dots = page.locator('[data-act="carGo"][data-car="now"]')
    assert dots.count() == 3
    dots.nth(2).click()
    page.wait_for_function("document.querySelector('.sw-nowrow').scrollLeft > 100")
    page.wait_for_function("document.querySelector('[data-act=\"carGo\"][data-car=\"now\"][data-i=\"2\"]').getAttribute('aria-current') === 'true'")


def test_no_carousel_dots_on_pc(app):
    page = student(app, width=1440)
    assert page.locator('[data-act="carGo"]').first.is_visible() is False


def test_mess_meals_swipe_on_phones(app):
    page = student(app, width=390, height=844)
    go(page, "student", "mess")
    assert page.locator('[data-act="carGo"][data-car="meals"]').count() == 4
    grid = page.locator(".ms-grid")
    assert grid.evaluate("e => getComputedStyle(e).overflowX") == "auto"


# ---------------- fit ----------------

@pytest.mark.parametrize("theme", ["light", "dark"])
@pytest.mark.parametrize("width", [375, 768, 1440])
def test_batch4_screens_fit_and_read(app, width, theme):
    page = student(app, width=width, theme=theme)
    page.emulate_media(reduced_motion="reduce")
    problems = []
    for tab in ["home", "profile", "campus", "mess"]:
        go(page, "student", tab)
        page.wait_for_timeout(150)
        problems += [f"{tab}: {x}" for x in a11y_issues(page) + page.evaluate(AUDIT_JS) + (["page overflow"] if overflows(page) else [])]
    layout(page, "faculty")
    go(page, "faculty", "concerns")
    pane(page, "faculty").locator('[data-act="pcOpen"]').first.click()
    problems += ["staff: " + x for x in a11y_issues(page) + (["page overflow"] if overflows(page) else [])]
    assert problems == []
