"""Sprint 1: shared data model, module API, build, and the existing flows still working."""
from helpers import a11y_issues, layout, overflows, pane, tab


def test_data_model_integrity(app):
    page = app()
    r = page.evaluate("""() => {
      const D = window.DigiiData, bad = [];
      const course = id => D.courses.find(c => c.id === id);
      const student = id => D.students.find(s => s.id === id);
      D.enrolments.forEach(e => { if (!course(e.course)) bad.push('enrol course ' + e.course); if (!student(e.student)) bad.push('enrol student ' + e.student); });
      D.sessions.forEach(s => { const c = course(s.course); if (!c) bad.push('session course ' + s.course); else if (s.faculty !== c.faculty) bad.push('session faculty ' + s.id); });
      return {bad, courses: D.courses.length, mine: D.coursesOf('ananya').length, students: D.studentsOf(D.courses[0].id).length};
    }""")
    assert r["bad"] == []
    assert r["courses"] >= 6
    assert r["mine"] == 6
    assert r["students"] >= 2


def test_clock_override(app):
    page = app()
    assert page.evaluate("DigiiData.now().toISOString()") == "2026-11-30T04:00:00.000Z"
    assert page.evaluate("DigiiData.weekStart(DigiiData.now()).getDay()") == 1


def test_module_api_adds_a_student_tab(app):
    page = app()
    page.evaluate("""() => DigiiCore.register({id:'probe', tabs:{student:[['probe','Probe']]},
       render:(role, t) => '<p id="probe-ok">module rendered for '+role+'</p>'})""")
    page.click('#pb-student >> xpath=.. >> nav [data-v="probe"]')
    assert pane(page, "student").locator("#probe-ok").inner_text() == "module rendered for student"


def test_raise_ticket_still_validates_and_confirms(app):
    page = app()
    layout(page, "student")
    page.click('nav [data-portal="student"][data-v="maint"]')
    page.click('[data-act="raise"]')
    page.click('[data-act="submit"]')
    assert "Choose a category." in pane(page, "student").inner_text()
    page.click('[data-act="fcat"][data-v="electrical"]')
    page.fill("#fdesc", "Fan makes a burning smell and stops.")
    page.click('[data-act="submit"]')
    assert "Request submitted." in pane(page, "student").inner_text()
    assert "HC-1046" in pane(page, "student").inner_text()


def test_placements_tab_renders_without_database(app):
    page = app()
    page.click('nav [data-portal="student"][data-v="place"]')
    assert "Placements" in pane(page, "student").inner_text()


def test_student_home_accessible_and_fits_phone(app):
    page = app(width=375, height=800)
    layout(page, "student")
    assert a11y_issues(page) == []
    assert not overflows(page)
