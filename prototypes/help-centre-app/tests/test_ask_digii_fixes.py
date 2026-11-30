"""Fixes from the review of Ask Digii (PRD ASK-02, ASK-03). The demo clock is Monday 30 Nov 2026, 09:30."""
import pytest

from helpers import layout, pane, search


def student(app, width=1440, height=900):
    page = app(width=width, height=height)
    layout(page, "student")
    return page


def answer(page, q):
    return page.evaluate("q => { const a = DigiiAsk.answer(q); return a.text + ' | ' + a.acts.map(x => x.label).join(', ') }", q)


# ---------------- Esc belongs to whatever has focus ----------------

def test_esc_on_the_page_leaves_a_docked_panel_open(app):
    page = student(app)
    page.click('[data-act="askOpen"]')
    page.click('.sw-stu [data-act="inbox"]')
    assert page.locator("#notif-panel").count() == 1
    page.keyboard.press("Escape")
    page.wait_for_function("!document.getElementById('notif-panel')")
    assert page.locator("#ask-panel").count() == 1
    page.focus("#ask-input")  # with focus inside the panel, Esc still closes it
    page.keyboard.press("Escape")
    assert page.locator("#ask-panel").count() == 0


# ---------------- the specific topic beats the day summary and the greeting ----------------

@pytest.mark.parametrize("q,expect", [
    ("what's on the menu tomorrow", "menu tomorrow"),
    ("attendance summary", "Overall you are at"),
    ("summary of my marks", "published marks"),
    ("what's on today", "Here is your day"),
    ("summarise my day", "Here is your day"),
    ("how am i doing overall", "Here is your day"),
    ("hi, when is my next class?", "Your next class is"),
    ("good morning, what's for dinner", "Dinner today"),
    ("hello", "Hi Ananya!"),
    ("thanks so much", "Hi Ananya!"),
])
def test_questions_reach_the_right_topic(app, q, expect):
    page = student(app)
    assert expect in answer(page, q)


# ---------------- the day asked about is respected ----------------

def test_next_monday_asked_on_a_monday_means_a_week_away(app):
    page = student(app)
    a = answer(page, "classes next monday")
    assert "Mon 7 Dec" in a and "today" not in a
    assert "today" in answer(page, "classes on monday")


def test_outpass_for_tomorrow_checks_and_books_tomorrow(app):
    page = student(app)
    search(page, "can I go out tomorrow at 5 pm?")
    page.keyboard.press("Enter")
    turn = page.locator("#ask-panel .asst-turn").first
    assert "17:00 gate slot tomorrow has 20 places left" in turn.inner_text()
    turn.locator('[data-act="askGo"]', has_text="Book 17:00").click()
    s = pane(page, "student")
    assert s.locator("#op-date").input_value() == "2026-12-01"
    assert s.locator('[data-act="opSlot"][data-v="17:00"]').get_attribute("aria-pressed") == "true"


def test_outpass_beyond_the_booking_window_says_so(app):
    page = student(app)
    a = answer(page, "can I go out yesterday at 5 pm?")
    assert "within the next 7 days" in a and "Book " not in a


def test_exam_question_about_a_day_answers_for_that_day(app):
    page = student(app)
    a = answer(page, "do I have an exam tomorrow?")
    assert a.startswith("You have no end-term exam tomorrow") and "Mon 14 Dec" in a


# ---------------- request category ----------------

@pytest.mark.parametrize("q,label", [
    ("the timetable is not working", "Raise a request"),
    ("my mac charger is broken", "Raise a request"),
    ("the AC is not working", "Raise a electrical request"),
    ("the study table is broken", "Raise a furniture request"),
    ("taps are leaking", "Raise a plumbing request"),
])
def test_request_category_matches_whole_words(app, q, label):
    page = student(app)
    assert label in answer(page, q).split(" | ")[1].split(", ")


# ---------------- suggestions never hide a whole group ----------------

def test_every_matching_group_is_shown_and_the_rest_is_counted(app):
    page = student(app)
    search(page, "in")
    found = page.evaluate("DigiiSearch.hits('in').map(g => [g.name, g.items.length])")
    shown = page.locator(".asst-opt[data-search-hit]").count()
    sug = page.locator(".asst-sug").inner_text()
    for name, n in found:
        assert f"{name} · {n}" in sug, name
    assert shown <= 14
    more = [int(t.split()[0]) for t in page.locator(".asst-more").all_inner_texts()]
    assert sum(more) == sum(n for _, n in found) - shown


# ---------------- pinned header offset ----------------

def test_header_offset_follows_a_resize(app):
    page = student(app, width=1440)
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("""() => {
        const bar = document.querySelector('.top');
        const want = getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0;
        return parseFloat(document.documentElement.style.getPropertyValue('--top-h')) === want;
    }""")
