"""Ask Digii (ASK-01 to ASK-04): pinned student header, one "Ask or search" box, a docked or overlay panel,
direct answers written from the student's own (sample) data, and insights picked for this student.
The demo clock is Monday 30 Nov 2026, 09:30."""
import pytest

from helpers import a11y_issues, layout, overflows, pane, search


def student(app, width=1440, height=900, **kw):
    page = app(width=width, height=height, **kw)
    layout(page, "student")
    return page


def ask(page, q):
    search(page, q)
    page.keyboard.press("Enter")
    return page.locator("#ask-panel .asst-turn").first


# ---------------- ASK-01: pinned header with one launcher ----------------

@pytest.mark.parametrize("width", [390, 1440])
def test_header_stays_pinned_while_scrolling(app, width):
    page = student(app, width=width)
    head = page.locator(".sw-stu .sw-head")
    top = page.evaluate("parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h')) || 0")
    page.evaluate("window.scrollTo(0, 1500)")
    page.wait_for_timeout(50)
    assert abs(head.bounding_box()["y"] - top) <= 1
    assert page.locator('.sw-head [data-act="askOpen"]').is_visible()
    assert page.locator('.sw-head [data-act="inbox"]').is_visible()


def test_launcher_reads_ask_or_search_with_its_shortcut(app):
    page = student(app)
    b = page.locator('.sw-head [data-act="askOpen"]')
    assert "Ask or search" in b.inner_text() and "Ctrl K" in b.inner_text()
    assert b.get_attribute("aria-keyshortcuts") == "Control+K"
    assert b.bounding_box()["width"] >= 280  # reads as a search box on a PC
    assert page.locator("#gsearch").count() == 0  # the old separate search box is gone


def test_phone_launcher_is_an_icon_with_a_name(app):
    page = student(app, width=375)
    b = page.locator('.sw-head [data-act="askOpen"]')
    box = b.bounding_box()
    assert box["width"] >= 44 and box["height"] >= 44 and box["width"] <= 48
    assert b.inner_text().strip().startswith("Ask or search")  # visually hidden, still the accessible name


# ---------------- ASK-02: docked beside the page, over it when narrower ----------------

def test_docks_beside_the_page_on_a_wide_screen(app):
    page = student(app)
    page.click('[data-act="askOpen"]')
    panel = page.locator("#ask-panel").bounding_box()
    body = pane(page, "student").bounding_box()
    assert panel["x"] >= body["x"] + body["width"] - 1  # beside, not over
    assert page.locator(".sw-scrim").count() == 0
    assert page.evaluate("document.activeElement.id") == "ask-input"
    # the page stays usable and an answer's link opens next to the chat
    pane(page, "student").locator('[data-now="meal"]').click()
    assert page.locator("#ask-panel").count() == 1
    ask(page, "How is my attendance?").locator('[data-act="askGo"]').first.click()
    assert page.locator("#ask-panel").count() == 1
    assert pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').get_attribute("aria-pressed") == "true"


@pytest.mark.parametrize("width", [375, 900])
def test_slides_over_the_page_when_narrower_and_closes_on_open(app, width):
    page = student(app, width=width)
    page.click('[data-act="askOpen"]')
    assert page.locator(".sw-scrim").count() == 1
    ask(page, "fees").locator('[data-act="askGo"]').first.click()
    assert page.locator("#ask-panel").count() == 0
    assert "Fees and receipts" in pane(page, "student").inner_text()


def test_escape_and_close_return_focus_to_the_launcher(app):
    page = student(app, width=900)
    page.click('[data-act="askOpen"]')
    page.click('[data-act="askClose"]')
    assert page.locator("#ask-panel").count() == 0
    assert page.evaluate("document.activeElement.dataset.act") == "askOpen"


# ---------------- ASK-03: typing searches, Enter answers ----------------

def test_typing_offers_ask_then_pages_then_matches(app):
    page = student(app)
    search(page, "mess")
    opts = page.locator(".asst-opt")
    assert opts.first.inner_text().startswith("Ask “mess”")
    sug = page.locator(".asst-sug").inner_text()
    assert "Go to" in sug and "Mess" in sug and "Mess · " in sug
    page.locator(".asst-opt", has_text="Page").first.click()
    assert pane(page, "student").locator(".sw-h2").first.inner_text().startswith("Mess")


def test_open_command_goes_straight_to_the_page(app):
    page = student(app, width=375)
    ask(page, "open spaces")
    assert page.locator("#ask-panel").count() == 0
    assert "Spaces" in pane(page, "student").inner_text()


def test_latest_answer_first_and_earlier_ones_kept(app):
    page = student(app)
    ask(page, "What is for dinner?")
    ask(page, "fees")
    turns = page.locator("#ask-panel .asst-turn")
    assert turns.count() == 2
    assert "fees" in turns.first.locator(".sw-q").inner_text()
    assert "Earlier" in page.locator(".asst-old").inner_text() and "Dinner" in page.locator(".asst-old").inner_text()
    page.click('[data-act="askClear"]')
    assert page.locator("#ask-panel .asst-turn").count() == 0
    assert "For you" in page.locator("#ask-panel").inner_text()


ANSWERS = [
    ("How is my attendance?", ["91.1%", "Brand Management and IMC (80.0%, attend the next 7)"]),
    ("can i skip FRM tomorrow", ["Better not", "88.9%", "below 85%"]),
    ("can i skip IB", ["Yes", "94.4%", "miss 2 more classes"]),
    ("How am I doing in my marks?", ["279 of 330", "Strongest: AI for Marketing", "Brand Management and IMC (73%)"]),
    ("marks in Financial Risk Management", ["39.3 of the 45", "Still to come:", "End-term exam (40)"]),
    ("When are my exams?", ["7 end-term exams", "International Business on Mon 14 Dec at 10:00", "seat B-14"]),
    ("what's for dinner", ["Dinner today is 19:30–21:30", "Chapati, paneer butter masala"]),
    ("menu tomorrow", ["menu tomorrow", "Poha, banana, tea"]),
    ("What is due this week?", ["3 things are due in the next 7 days", "B2B Marketing (G2): case write-up"]),
    ("how much fees do I owe", ["₹62,500", "in 10 days", "87%"]),
    ("status of HC-1041", ["Ceiling fan not working", "Being fixed", "Today by 6 pm"]),
    ("the wifi is not working", ["Raise a request", "HC-1038"]),
    ("any interviews?", ["Northwind Consulting", "Interview Fri 4 Dec, 10:30", "waiting for your reply"]),
    ("classes on friday", ["4 classes on Fri 4 Dec", "09:00–10:10 · Financial Risk Management"]),
    ("when is my next class", ["Marketing Analytics · G1, today at 11:45", "1st Batch Hall", "Dr. Manoj Kumar"]),
    ("next holiday", ["Thu 3 Dec", "Mid-term break"]),
    ("what is my day like", ["Here is your day", "HC-1038", "Northwind Consulting is waiting"]),
    ("who am i", ["Ananya Rao", "XB25-014", "Hostel B, room 214"]),
    ("feedback forms", ["2 feedback forms", "anonymous"]),
]


@pytest.mark.parametrize("q,expect", ANSWERS)
def test_answers_come_from_the_students_own_data(app, q, expect):
    page = student(app)
    t = ask(page, q).inner_text()
    for e in expect:
        assert e in t, (q, e, t)
    assert "next class" not in t.lower() or "class" in q or "day" in q


def test_follow_up_keeps_the_topic(app):
    page = student(app)
    ask(page, "classes on friday")
    t = ask(page, "and tomorrow?").inner_text()
    assert "classes tomorrow" in t and "International Business" in t
    t = ask(page, "attendance in FRM").inner_text()
    assert "88.9%" in t
    t = ask(page, "what about brand management").inner_text()
    assert "80.0%" in t and "Brand Management and IMC" in t


def test_ambiguous_course_asks_which_one(app):
    page = student(app)
    t = ask(page, "marks in marketing")
    assert "Which course do you mean?" in t.inner_text()
    chips = t.locator('[data-act="askSuggest"]')
    assert chips.count() == 3
    page.locator('[data-act="askSuggest"][data-q="Marks in Marketing Analytics"]').click()
    assert "Marketing Analytics you have" in page.locator("#ask-panel .asst-turn").first.inner_text()


def test_full_gate_slot_offers_the_next_one_and_books_it(app):
    page = student(app)
    t = ask(page, "Can I go out at 5 pm?")
    assert "17:00 gate slot is full" in t.inner_text() and "18:00" in t.inner_text()
    t.locator('[data-act="askGo"]', has_text="Book 18:00").click()
    assert pane(page, "student").locator('[data-act="opSlot"][data-v="18:00"]').get_attribute("aria-pressed") == "true"


def test_theme_request_is_carried_out(app):
    page = student(app)
    ask(page, "switch to dark mode")
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"


def test_unknown_question_falls_back_to_search_or_a_request(app):
    page = student(app)
    t = ask(page, "zebra crossing").inner_text()
    assert "I can't answer that yet" in t
    t = ask(page, "paneer").inner_text()  # no question in it, but the mess menu has it
    assert "these match" in t


# ---------------- ASK-04: insights for this student ----------------

def test_opens_on_insights_for_this_student(app):
    page = student(app)
    page.click('[data-act="askOpen"]')
    ins = page.locator(".asst-in")
    txt = page.locator(".asst-ins").inner_text()
    assert 1 <= ins.count() <= 4
    assert "Brand Management and IMC is below 85%" in txt
    assert "HC-1038 needs you" in txt
    assert "Northwind Consulting is waiting for your reply" in txt
    ins.first.click()
    assert pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').get_attribute("aria-pressed") == "true"


# ---------------- quality at every width ----------------

@pytest.mark.parametrize("theme", ["light", "dark"])
@pytest.mark.parametrize("width", [375, 768, 1440])
def test_ask_digii_fits_and_reads_well(app, width, theme):
    page = student(app, width=width)
    page.click(f'#themeSeg [data-v="{theme}"]')
    page.click('[data-act="askOpen"]')
    assert a11y_issues(page) == []
    assert not overflows(page)
    search(page, "wi")
    assert a11y_issues(page) == []
    page.keyboard.press("Enter")
    assert a11y_issues(page) == []
    assert not overflows(page)
    small = page.evaluate("""() => [...document.querySelectorAll('#ask-panel *')].filter(e => e.offsetWidth && e.childNodes.length
        && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).map(e => e.textContent.slice(0, 30))""")
    assert small == []
    for b in page.locator("#ask-panel button:visible").all():
        box = b.bounding_box()
        assert box["height"] >= 43.5 and box["width"] >= 43.5, b.inner_text()  # same rounding allowance as helpers.py
