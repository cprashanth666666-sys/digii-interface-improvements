"""Sprint 4: transparent results (RES-01/02), marks queries (ADD-05), feedback forms with rating and window (FDBK-01/02)."""
from helpers import a11y_issues, layout, overflows, pane


def go(page, portal, v):
    page.click(f'nav [data-portal="{portal}"][data-v="{v}"]')


def results(page, term=None, sub="marks", expand=True):
    go(page, "student", "results")
    s = pane(page, "student")
    if sub == "feedback":
        s.locator('[data-act="rsSub"][data-v="feedback"]').click()
    elif term:
        s.locator(f'[data-act="rsTerm"][data-v="{term}"]').click()
        if expand and pane(page, "student").locator('[data-act="rsAll"][aria-pressed="false"]').count():
            pane(page, "student").locator('[data-act="rsAll"]').click()
    return pane(page, "student")


def test_every_course_weights_sum_to_100_with_end_term_at_most_40(app):
    page = app()
    bad = page.evaluate("""() => DigiiResults.all().flatMap(c => {
      const w = c.components.reduce((a, x) => a + x.weight, 0), end = c.components.find(x => x.id === 'end');
      return (w !== 100 || !end || end.weight > 40) ? [c.term + ' ' + c.name + ' ' + w] : [];
    })""")
    assert bad == []


def test_weighted_components_add_up_to_the_total(app):
    page = app()
    s = results(page, "t3")
    cards = s.locator("[data-total]")
    assert cards.count() == 8
    for i in range(cards.count()):
        card = cards.nth(i)
        ws = [float(x) for x in card.locator("[data-w]").evaluate_all("els => els.map(e => e.dataset.w)")]
        assert abs(sum(ws) - float(card.get_attribute("data-total"))) < 0.05
    txt = s.inner_text()
    assert "TGPA" in txt and "Grade" in txt and "Corporate Finance" in txt


def test_unpublished_end_term_stays_hidden_until_published(app):
    page = app()
    s = results(page, "t5")
    card = s.locator('[data-course="T5-MA-G1"]')
    assert "Not yet published" in card.inner_text()
    assert card.locator('[data-comp="end"][data-w]').count() == 0
    go(page, "faculty", "results")
    pane(page, "faculty").locator('[data-act="rsPublish"][data-id="T5-MA-G1"]').click()
    s = results(page, "t5")
    card = s.locator('[data-course="T5-MA-G1"]')
    assert card.locator('[data-comp="end"][data-w]').count() == 1
    assert "Grade" in card.inner_text()


def test_marks_query_is_answered_and_revised_mark_updates_total(app):
    page = app()
    page.evaluate("DigiiData.setPersona('meera')")  # Corporate Finance (Term 3) is taught by Dr. Meera Iyer in the sample
    s = results(page, "t3")
    card = s.locator('[data-course="T3-CFN"]')
    before = float(card.get_attribute("data-total"))
    card.locator('[data-act="rqOpen"][data-comp="mid"]').click()
    pane(page, "student").locator("#rq-text").fill("Question 4 was marked wrong; my answer matches the key.")
    pane(page, "student").locator('[data-act="rqSend"]').click()
    assert "Query sent" in pane(page, "student").inner_text()
    f_unread = page.evaluate("DigiiCore.state().unread.faculty")
    assert f_unread >= 1
    go(page, "faculty", "results")
    f = pane(page, "faculty")
    assert "Question 4 was marked wrong" in f.inner_text()
    f.locator("#ra-mark-Q1").fill("27")
    f.locator("#ra-text-Q1").fill("Rechecked: question 4 deserves full marks.")
    f.locator('[data-act="raUphold"][data-id="Q1"]').click()
    card = results(page, "t3").locator('[data-course="T3-CFN"]')
    assert float(card.get_attribute("data-total")) > before
    assert "Revised after your query" in card.inner_text()


def test_feedback_form_window_is_enforced(app):
    page = app()
    s = results(page, sub="feedback")
    txt = s.inner_text()
    assert "Opens Wed 2 Dec" in txt and "Closed on" in txt
    up = page.evaluate("DigiiFeedback.submit('ananya', 'F2', [5,5,5,5], '')")
    closed = page.evaluate("DigiiFeedback.submit('ananya', 'F3', [5,5,5,5], '')")
    assert "not open yet" in up.lower() and "closed" in closed.lower()


def test_open_form_takes_one_rated_response_per_student(app):
    page = app()
    s = results(page, sub="feedback")
    s.locator('[data-act="fbSubmit"][data-id="F1"]').click()
    assert "Rate every question" in pane(page, "student").inner_text()
    for q in range(4):
        pane(page, "student").locator(f'[data-act="fbRate"][data-id="F1"][data-q="{q}"][data-v="4"]').click()
    pane(page, "student").locator("#fb-comment-F1").fill("Clear explanations, but the pace was fast.")
    pane(page, "student").locator('[data-act="fbSubmit"][data-id="F1"]').click()
    assert "recorded anonymously" in pane(page, "student").inner_text()
    again = page.evaluate("DigiiFeedback.submit('ananya', 'F1', [5,5,5,5], '')")
    assert "already" in again.lower()


def test_faculty_sets_the_submission_window(app):
    page = app()
    go(page, "faculty", "feedback")
    f = pane(page, "faculty")
    f.locator("#ff-course").select_option("AIM")
    f.locator("#ff-title").fill("Financial Derivatives: end-of-course feedback")
    f.locator("#ff-opens").fill("2026-11-30T09:00")
    f.locator("#ff-closes").fill("2026-11-29T09:00")
    f.locator('[data-act="ffCreate"]').click()
    assert "must close after it opens" in pane(page, "faculty").inner_text()
    f.locator("#ff-closes").fill("2026-12-04T18:00")
    f.locator('[data-act="ffCreate"]').click()
    s = results(page, sub="feedback")
    assert "Financial Derivatives: end-of-course feedback" in s.inner_text()
    assert "Closes Fri 4 Dec, 18:00" in s.inner_text()


def test_new_screens_accessible_and_fit_phone(app):
    page = app(width=375, height=800)
    layout(page, "student")
    for term in ["t5", "t3"]:
        results(page, term)
        assert a11y_issues(page) == [], term
        assert not overflows(page), term
    pane(page, "student").locator('[data-act="rqOpen"]').first.click()
    assert a11y_issues(page) == []
    results(page, sub="feedback")
    assert a11y_issues(page) == [] and not overflows(page)
    for tabname in ["results", "feedback"]:
        layout(page, "faculty")
        go(page, "faculty", tabname)
        assert a11y_issues(page) == [], tabname
        assert not overflows(page), tabname


def test_courses_start_collapsed_with_total_and_grade(app):
    page = app()
    s = results(page, "t3", expand=False)
    card = s.locator('[data-course="T3-BST"]')
    assert card.locator("[data-w]").count() == 0
    assert "Grade A" in card.inner_text() and "76.75" in card.inner_text()
    card.locator('[data-act="rsToggle"]').click()
    assert pane(page, "student").locator('[data-course="T3-BST"] [data-w]').count() == 5
