"""Today at a glance (HOME-01, ADD-12, ADD-18). Three review findings, to be confirmed in the usability test:
1. On phones, Right Now was a swipe carousel: only Next class showed, Next meal and Gate pass sat off screen.
2. On phones, the shrunk header showed a search icon while the search box was still on screen.
3. On PC, the greeting was 72 px and pushed the to-do list down."""
import pytest

from helpers import a11y_issues, layout, overflows, pane
from test_redesign import AUDIT_JS


def student(app, width=1440, height=900):
    page = app(width=width, height=height)
    layout(page, "student")
    return page


def scroll_to(page, y):
    page.evaluate(f"window.scrollTo(0, {y}); window.dispatchEvent(new Event('scroll'))")
    page.wait_for_timeout(350)  # the header ignores its own re-anchoring echo for 300 ms
    page.evaluate(f"window.scrollTo(0, {y + 40}); window.dispatchEvent(new Event('scroll'))")


# ---------------- 1. Right Now shows all three tiles on phones ----------------

@pytest.mark.parametrize("width", [375, 390, 768])
def test_right_now_shows_all_three_tiles_without_swiping(app, width):
    page = student(app, width=width, height=844)
    tiles = page.locator(".sw-nowrow .sw-now").all()
    assert len(tiles) == 3
    assert len({round(t.bounding_box()["y"]) for t in tiles}) == 1
    vw = page.evaluate("document.documentElement.clientWidth")
    for t in tiles:
        b = t.bounding_box()
        assert b["x"] >= 0 and b["x"] + b["width"] <= vw and b["height"] >= 44
    assert page.locator('[data-act="carGo"][data-car="now"]').count() == 0
    assert not overflows(page)
    assert page.evaluate(AUDIT_JS, "#board") == []


def test_faculty_right_now_shows_all_three_tiles_on_phones(app):
    page = app(width=390, height=844)
    layout(page, "faculty")
    tiles = pane(page, "faculty").locator("[data-fnow]").all()
    assert len(tiles) == 3
    assert len({round(t.bounding_box()["y"]) for t in tiles}) == 1
    assert page.locator('[data-act="carGo"][data-car="fnow"]').count() == 0
    assert not overflows(page)


def test_mess_meals_still_swipe_on_phones(app):
    """Only Right Now changes; the four-meal carousel on Mess stays."""
    page = student(app, width=390, height=844)
    page.click('[data-act="swMore"]')
    page.click('nav [data-portal="student"][data-v="mess"]')
    assert page.locator('[data-act="carGo"][data-car="meals"]').count() == 4


# ---------------- 2. one search control at a time on phones ----------------

def search_box_on_screen(page):
    return page.evaluate("""() => { const g = document.getElementById('gsearch').getBoundingClientRect(),
        h = document.querySelector('.sw-head').getBoundingClientRect();
        return g.bottom > h.bottom && g.top < innerHeight; }""")


def test_header_search_icon_hides_while_the_search_box_is_on_screen(app):
    page = student(app, width=375, height=812)
    box_top = page.locator("#gsearch").bounding_box()["y"]
    scroll_to(page, int(box_top) - 200)  # far enough to shrink the header, search box still visible
    page.wait_for_function("document.querySelector('.sw').classList.contains('compact')")
    assert search_box_on_screen(page)
    assert not page.locator(".sw-head .sw-srch").is_visible()


def test_header_search_icon_appears_once_the_search_box_scrolls_away(app):
    page = student(app, width=375, height=812)
    scroll_to(page, 1400)
    page.wait_for_function("document.querySelector('.sw').classList.contains('compact')")
    assert not search_box_on_screen(page)
    icon = page.locator(".sw-head .sw-srch")
    assert icon.is_visible()
    icon.click()
    assert page.evaluate("document.activeElement.id") == "gsearch"


# ---------------- 3. a calmer greeting ----------------

@pytest.mark.parametrize("width", [375, 768, 1440])
def test_greeting_is_one_line_and_at_most_44px(app, width):
    page = student(app, width=width)
    h2 = page.locator(".sw-hero h2")
    fs, lh = h2.evaluate("e => [parseFloat(getComputedStyle(e).fontSize), parseFloat(getComputedStyle(e).lineHeight)]")
    assert fs <= 44
    assert h2.bounding_box()["height"] < lh * 1.5


def test_pc_greeting_block_is_shorter(app):
    page = student(app, width=1440, height=900)
    # the date, greeting and summary took 137 px with a 72 px greeting
    assert page.locator(".sw-hero").bounding_box()["height"] <= 115
    assert a11y_issues(page) == []
