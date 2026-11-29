"""The interaction choices are decided (2026-11-29): fixed in the build, and the "Decide the interaction" panel is gone."""
from helpers import pane

CHOSEN = {"approval": "tap", "routing": "rules", "journey": "timeline", "update": "chips", "close": "auto", "alerts": "both"}


def test_decision_panel_is_not_shown(app):
    page = app()
    assert page.locator("#decide").count() == 0
    assert "Decide the interaction" not in page.inner_text("body")
    assert page.locator('[data-act="decideToggle"]').count() == 0


def test_the_chosen_interaction_is_fixed(app):
    page = app()
    assert page.evaluate("DigiiCore.decisions()") == CHOSEN


def test_faculty_approve_with_one_tap_not_a_signature(app):
    page = app()
    page.click('[data-act="inbox"][data-portal="faculty"]')
    pane(page, "faculty").locator('[data-act="open"][data-id="HC-1043"]').first.click()
    f = pane(page, "faculty")
    assert f.locator("#sign-HC-1043").count() == 0
    assert f.locator("canvas[data-pad]").count() == 0
    f.locator('[data-act="tapask"]').first.click()
    f = pane(page, "faculty")
    assert "It is recorded with your name and the time" in f.inner_text()
    f.locator('[data-act="approve"][data-id="HC-1043"]').click()
    assert "One-tap approval" in pane(page, "faculty").inner_text() or "Approved" in pane(page, "faculty").inner_text()
