"""Today at a glance (HOME-01, ADD-18). Two review findings, to be confirmed in the usability test:
1. On phones, Right Now was a swipe carousel: only Next class showed, Next meal and Gate pass sat off screen.
2. On PC, the greeting was 72 px and pushed the to-do list down."""
import pytest

from helpers import a11y_issues, layout, overflows, pane
from test_redesign import AUDIT_JS


def student(app, width=1440, height=900):
    page = app(width=width, height=height)
    layout(page, "student")
    return page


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


# ---------------- 2. a calmer greeting ----------------

@pytest.mark.parametrize("width,lines", [(375, 2), (768, 1), (1440, 1)])
def test_greeting_is_at_most_44px_and_short(app, width, lines):
    """One line on a tablet or PC. On a phone the fallback font (CI has no web font) is wider, so two lines are allowed."""
    page = student(app, width=width)
    h2 = page.locator(".sw-hero h2")
    fs, lh = h2.evaluate("e => [parseFloat(getComputedStyle(e).fontSize), parseFloat(getComputedStyle(e).lineHeight)]")
    assert fs <= 44
    assert h2.bounding_box()["height"] < lh * (lines + 0.5)


def test_pc_greeting_block_is_shorter(app):
    page = student(app, width=1440, height=900)
    # the date, greeting and summary took 137 px with a 72 px greeting
    assert page.locator(".sw-hero").bounding_box()["height"] <= 115
    assert a11y_issues(page) == []
