"""Sprint 6: feedback analytics with a reply threshold and sentiment (FDBK-03), one deadlines view (ADD-04), full audit."""
import pytest

from helpers import a11y_issues, layout, overflows, pane

# Hand-labelled by the author (not by students). pos / neg / mixed / neutral.
LABELLED = [
    ("Very clear explanations and useful Bloomberg sessions.", "pos"),
    ("Excellent faculty, really helpful.", "pos"),
    ("Loved the hands-on labs, very practical.", "pos"),
    ("Best course this term!", "pos"),
    ("Good examples, assignments were useful.", "pos"),
    ("The case discussions were engaging and well structured.", "pos"),
    ("Not bad at all, I learned a lot.", "pos"),
    ("Sir ka padhana bahut accha hai.", "pos"),
    ("Ma'am explains very well, mast class.", "pos"),
    ("Slides are confusing and classes start late.", "neg"),
    ("Explanations were not clear for beginners.", "neg"),
    ("Too much content, not enough time to practise.", "neg"),
    ("The grading felt unfair and feedback was slow.", "neg"),
    ("Class bahut boring thi.", "neg"),
    ("Kuch samajh nahi aaya, bekar lecture.", "neg"),
    ("I did not find the readings useful.", "neg"),
    ("Never on time and the projector keeps failing.", "neg"),
    ("Good course but the pace is too fast.", "mixed"),
    ("Labs were good but the projector kept failing.", "mixed"),
    ("Interesting topics, however the assignments were too long.", "mixed"),
    ("Helpful faculty, but the quizzes were confusing.", "mixed"),
    ("Nice course.", "pos"),
    ("The course covered portfolio theory and derivatives.", "neutral"),
    ("Classes were held in LH-3 on Mondays and Wednesdays.", "neutral"),
    ("No comments.", "neutral"),
]


def go(page, portal, v):
    page.click(f'nav [data-portal="{portal}"][data-v="{v}"]')


def test_sentiment_accuracy_on_labelled_set(app):
    page = app()
    got = page.evaluate("items => items.map(t => DigiiAnalytics.sentiment(t).label)", [t for t, _ in LABELLED])
    wrong = [(t, want, g) for (t, want), g in zip(LABELLED, got) if want != g]
    accuracy = 1 - len(wrong) / len(LABELLED)
    assert accuracy >= 0.8, wrong


def test_negation_flips_polarity(app):
    page = app()
    s = page.evaluate("['clear','not clear','helpful','never helpful'].map(t => DigiiAnalytics.sentiment(t).label)")
    assert s == ["pos", "neg", "pos", "neg"]


def test_results_hidden_below_five_replies_then_shown_with_sample_size(app):
    page = app()
    go(page, "faculty", "feedback")
    card = pane(page, "faculty").locator('[data-fform="F1"]')
    txt = card.inner_text()
    assert "Results appear once 5 or more students reply" in txt and "4 so far" in txt
    assert "Average" not in txt
    err = page.evaluate("DigiiFeedback.submit('ananya', 'F1', [4,4,5,4], 'Clear and helpful classes.')")
    assert err == ""
    page.evaluate("DigiiCore.rerender()")
    assert "after the form closes" in pane(page, "faculty").locator('[data-fform="F1"]').inner_text()
    pane(page, "faculty").locator('[data-fform="F1"] [data-act="ffCloseNow"]').click()
    txt = pane(page, "faculty").locator('[data-fform="F1"]').inner_text()
    assert "Based on 5 replies" in txt and "Average" in txt
    assert "Machine-suggested" in txt
    assert "Positive" in txt


def test_deadlines_merge_sources_in_due_order(app):
    page = app()
    page.evaluate("DigiiOutpass.book('ananya', {type:'day', date:'2026-11-30', slot:'16:00', returnBy:'20:00', dest:'Electronic City market'})")
    page.evaluate("DigiiCore.rerender()")
    card = pane(page, "student").locator('[data-mod="deadlines"]')
    dues = card.locator("[data-due]").evaluate_all("els => els.map(e => e.dataset.due)")
    assert dues == sorted(dues) and len(dues) >= 6
    txt = card.inner_text()
    for kind in ["Assignment", "Quiz", "Fee", "Feedback form", "Outpass return"]:
        assert kind in txt, kind
    assert "today" in txt.lower()


def test_deadline_links_open_the_right_place(app):
    page = app()
    pane(page, "student").locator('[data-mod="deadlines"] [data-kind="feedback"]').first.click()
    assert "Course feedback" in pane(page, "student").inner_text()
    assert pane(page, "student").locator('[data-form="F1"]').count() == 1


STUDENT_TABS = ["home", "tt", "results", "maint", "mess", "outpass", "place", "profile"]


@pytest.mark.parametrize("width", [375, 1440])
def test_every_tab_accessible_and_fits(app, width):
    page = app(width=width, height=900)
    for lay, portal, tabs in [("student", "student", STUDENT_TABS), ("faculty", "faculty", ["approvals", "notices", "tt", "results", "feedback", "outpass", "place"]), ("maint", "maint", ["queue", "mess", "gate"])]:
        layout(page, lay)
        for t in tabs:
            go(page, portal, t)
            assert a11y_issues(page) == [], (width, portal, t)
            assert not overflows(page), (width, portal, t)
    layout(page, "student")
    go(page, "student", "results")
    pane(page, "student").locator('[data-act="rsSub"][data-v="feedback"]').click()
    assert a11y_issues(page) == [] and not overflows(page)
