"""Batch 1 of the student redesign: the seven fixes, the chart layer and the motion rules.
Design: Figma page "Redesign · Batch 1". Sample data only."""
import pytest

from helpers import a11y_issues, go, layout, overflows, pane

STUDENT_TABS = ["home", "tt", "results", "outpass", "place", "mess", "maint", "profile"]


def student(app, width=1440, theme=None, **kw):
    page = app(width=width, **kw)
    layout(page, "student")
    if theme:
        page.click(f'.sw-theme [data-v="{theme}"]')
    return page


def book(page):
    go(page, "student", "outpass")
    s = pane(page, "student")
    s.locator('[data-act="opSlot"][data-v="16:00"]').click()
    s.locator("#op-return").fill("20:30")
    s.locator("#op-dest").fill("City bookshop")
    s.locator('[data-act="opBook"]').click()


# ---------------- FIX-01: placements work without the college database ----------------

def test_placements_show_sample_drives_without_database(app):
    page = student(app)
    go(page, "student", "place")
    s = pane(page, "student")
    txt = s.inner_text()
    assert "Open this page in Claude" not in txt
    assert "Sample drives with made-up companies" in txt
    for co in ["Northwind Consulting", "Banyan Capital", "Kaveri Analytics"]:
        assert s.locator(f'[data-drive="{co}"]').count() == 1, co
    stages = s.locator("[data-stage]").evaluate_all("els => els.map(e => e.dataset.stage + ' ' + e.dataset.n)")
    assert stages == ["Eligible 3", "Applied 2", "Shortlisted 1", "Interview 1", "Offer 0"]
    assert s.locator(".live").count() == 0  # sample data is never labelled live


def test_interview_reply_works_without_database_and_survives_reload(app):
    page = student(app)
    go(page, "student", "place")
    drive = pane(page, "student").locator('[data-drive="Northwind Consulting"]')
    drive.locator('[data-act="rsvp"][data-v="yes"]').click()
    assert "You replied: I will attend" in drive.inner_text()
    page.reload()
    page.wait_for_selector("#pb-student")
    layout(page, "student")
    go(page, "student", "place")
    assert "You replied: I will attend" in pane(page, "student").inner_text()
    layout(page, "faculty")
    go(page, "faculty", "place")
    assert "Attending 1" in pane(page, "faculty").inner_text()


def test_faculty_shortlist_post_reaches_the_shortlisted_student(app):
    page = app()
    go(page, "faculty", "place")
    f = pane(page, "faculty")
    f.locator("#pu-aud").select_option("shortlist:Northwind Consulting")
    f.locator("#pu-msg").fill("Round 2 moves to 2 pm in Room 3. Bring two copies of your CV.")
    f.locator('[data-act="ppost"]').click()
    go(page, "student", "place")
    assert "Round 2 moves to 2 pm" in pane(page, "student").inner_text()


def test_damaged_saved_placement_data_falls_back_to_the_sample(app):
    page = student(app)
    page.evaluate("localStorage.setItem('hc-pl', '{not json')")
    page.reload()
    page.wait_for_selector("#pb-student")
    layout(page, "student")
    go(page, "student", "place")
    assert "Northwind Consulting" in pane(page, "student").inner_text()


# ---------------- FIX-03: the workbench header does not cover phones ----------------

@pytest.mark.parametrize("width,pos", [(375, "static"), (767, "static"), (1440, "sticky")])
def test_workbench_header_scrolls_away_on_phones(app, width, pos):
    page = app(width=width)
    assert page.locator(".top").evaluate("e => getComputedStyle(e).position") == pos


def test_phone_student_header_is_compact(app):
    page = student(app, width=375)
    assert page.locator(".sw-head").bounding_box()["height"] <= 200
    for sel in ['.sw-theme [data-v="dark"]', '[data-act="askOpen"]', '[data-act="inbox"]']:
        box = page.locator(".sw-head " + sel).bounding_box()
        assert box["width"] >= 44 and box["height"] >= 44, sel


# ---------------- FIX-04: exam schedule ----------------

def test_exam_schedule_tab(app):
    page = student(app)
    go(page, "student", "results")
    s = pane(page, "student")
    s.locator('[data-act="rsSub"][data-v="exams"]').click()
    txt = s.inner_text()
    for words in ["Mon 14 Dec", "10:00", "International Business", "Tue 15 Dec", "Marketing Analytics",
                  "1st Batch Hall", "Seat B-14", "Sample schedule"]:
        assert words in txt, words
    btn = s.locator('[data-act="rsTicket"]')
    assert btn.get_attribute("aria-expanded") == "false"
    btn.click()
    assert "Not yet issued" in pane(page, "student").inner_text()
    assert pane(page, "student").locator('[data-act="rsTicket"]').get_attribute("aria-expanded") == "true"


# ---------------- FIX-05: active pass wallet card ----------------

def test_active_pass_is_a_wallet_card_with_full_screen_view(app):
    page = student(app)
    book(page)
    card = pane(page, "student").locator("[data-wallet]")
    assert card.count() == 1
    txt = card.inner_text()
    assert "OP-2401" in txt and "City bookshop" in txt and "countdown starts when you leave" in txt
    card.locator('[data-act="opFull"]').click()
    dlg = page.locator("#op-full")
    assert dlg.get_attribute("role") == "dialog" and "OP-2401" in dlg.inner_text()
    assert dlg.locator(".op-bigcode").evaluate("e => parseFloat(getComputedStyle(e).fontSize)") >= 40
    assert a11y_issues(page, "body") == [] and not overflows(page)
    page.keyboard.press("Escape")
    assert page.locator("#op-full").count() == 0
    assert page.evaluate("document.activeElement.dataset.act") == "opFull"


def test_pass_card_counts_down_after_leaving_and_shows_on_today(app):
    page = student(app)
    book(page)
    page.evaluate("window.DIGII_NOW='2026-11-30T16:00:00+05:30'; DigiiOutpass.gate('OP-2401','out'); DigiiCore.rerender()")
    assert "Back in 4 h 30 min" in pane(page, "student").locator("[data-wallet]").inner_text()
    go(page, "student", "home")
    gate = pane(page, "student").locator('[data-now="gate"]')
    assert "OP-2401" in gate.inner_text() and "Back in 4 h 30 min" in gate.inner_text()


def test_pass_history_is_under_my_passes(app):
    page = student(app)
    book(page)
    s = pane(page, "student")
    s.locator('[data-act="opCancel"]').first.click()
    pane(page, "student").locator('[data-act="opView"][data-v="mine"]').click()
    assert "Cancelled" in pane(page, "student").inner_text()


# ---------------- FIX-06: notifications ----------------

def unread(page):
    return page.evaluate("DigiiCore.state().unread.student")


def test_opening_notifications_keeps_the_badge(app):
    page = student(app)
    n = unread(page)
    assert n >= 1
    page.click('.sw [data-act="inbox"]')
    assert unread(page) == n
    panel = page.locator("#notif-panel")
    assert panel.get_attribute("role") == "dialog"
    assert f"{n} new" in panel.inner_text()
    layout(page, "faculty")
    layout(page, "student")
    assert unread(page) == n


def test_mark_all_read_and_close(app):
    page = student(app)
    page.click('.sw [data-act="inbox"]')
    page.click('#notif-panel [data-act="inboxReadAll"]')
    assert unread(page) == 0
    assert page.locator(".sw .bell .count").count() == 0
    assert "0 new" not in page.locator("#notif-panel").inner_text()
    page.click('#notif-panel [data-act="inboxClose"]')
    page.wait_for_selector("#notif-panel", state="detached")


def test_opening_one_notification_marks_only_that_one(app):
    page = student(app)
    page.evaluate("DigiiCore.notify('student', 'Second thing happened', 'go:mess')")
    n = unread(page)
    page.click('.sw [data-act="inbox"]')
    page.locator('#notif-panel [data-act="open"]', has_text="Second thing happened").click()
    assert unread(page) == n - 1
    assert page.locator("#notif-panel").count() == 0


def test_escape_closes_notifications_and_returns_focus(app):
    page = student(app)
    page.locator('.sw [data-act="inbox"]').focus()
    page.keyboard.press("Enter")
    assert page.evaluate("!!document.activeElement.closest('#notif-panel')")
    page.keyboard.press("Escape")
    assert page.locator("#notif-panel").count() == 0
    assert page.evaluate("document.activeElement.dataset.act") == "inbox"


@pytest.mark.parametrize("width", [375, 1440])
def test_notifications_are_a_sheet_on_phones_and_a_popover_on_pc(app, width):
    page = student(app, width=width)
    before = page.locator("#pb-student").bounding_box()["y"]
    page.click('.sw [data-act="inbox"]')
    page.wait_for_timeout(450)
    assert page.locator("#pb-student").bounding_box()["y"] == before  # overlay: content does not move
    box = page.locator("#notif-panel").bounding_box()
    assert box["x"] >= 0 and box["x"] + box["width"] <= width + 1
    if width == 375:
        assert abs((box["y"] + box["height"]) - 1000) <= 1 and box["width"] >= 374
    else:
        bell = page.locator('.sw [data-act="inbox"]').bounding_box()
        assert box["width"] <= 402 and 0 <= box["y"] - (bell["y"] + bell["height"]) <= 24
    assert a11y_issues(page, "body") == [] and not overflows(page)


# ---------------- FIX-07: timetable ----------------

def tt_tabs(page):
    return pane(page, "student").locator('[data-act="ttMode"]')


@pytest.mark.parametrize("width,lay", [(375, "student"), (768, "student"), (1023, "student"), (1440, "all")])
def test_agenda_is_the_default_in_narrow_views(app, width, lay):
    page = app(width=width)
    layout(page, lay)
    go(page, "student", "tt")
    s = pane(page, "student")
    assert [t.strip() for t in tt_tabs(page).all_inner_texts()] == ["Agenda", "Week grid", "Attendance"]
    assert s.locator('[data-act="ttMode"][data-v="list"]').get_attribute("aria-pressed") == "true"
    assert s.locator("table[data-grid]").count() == 0
    wide = s.evaluate("p => [...p.querySelectorAll('*')].filter(e => e.offsetWidth && /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).length")
    assert wide == 0


def test_wide_student_view_defaults_to_the_week_grid_and_follows_resize(app):
    page = student(app, width=1440)
    go(page, "student", "tt")
    assert pane(page, "student").locator("table[data-grid]").count() == 1
    page.set_viewport_size({"width": 800, "height": 900})
    page.wait_for_selector("table[data-grid]", state="detached")


def test_later_today_times_do_not_wrap(app):
    page = student(app, width=375)
    spans = page.locator(".sw-later li .mono")
    assert spans.count() >= 1
    for i in range(spans.count()):
        assert spans.nth(i).evaluate("e => e.getClientRects().length === 1 && e.offsetHeight < 30")


# ---------------- Today: Right Now strip and attendance pulse ----------------

def test_right_now_strip(app):
    page = student(app)
    s = pane(page, "student")
    assert s.locator("[data-now]").count() == 3
    assert "11:45" in s.locator('[data-now="class"]').inner_text()
    assert "Marketing Analytics" in s.locator('[data-now="class"]').inner_text()
    meal = s.locator('[data-now="meal"]').inner_text()
    assert "Lunch" in meal and "12:30–14:30" in meal and "Main mess hall" in meal
    gate = s.locator('[data-now="gate"]').inner_text()
    assert "None" in gate


def test_attendance_pulse_shows_the_three_riskiest(app):
    page = student(app)
    tile = pane(page, "student").locator('[data-tile="pulse"]')
    rows = tile.locator("[data-risk]")
    assert rows.evaluate_all("els => els.map(e => e.dataset.risk)") == ["below", "limit", "ok"]
    txt = tile.inner_text()
    assert "91.1% overall" in txt and "80.0% · attend next 7" in txt and "88.9% · 0 skips left" in txt
    assert "90.0% · 1 skip left" in txt and "4 more courses are on track" in txt
    tile.locator('[data-act="ttAttendance"]').click()
    assert pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').get_attribute("aria-pressed") == "true"


def test_attendance_tab_sorted_by_risk_with_what_if(app):
    page = student(app)
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').click()
    s = pane(page, "student")
    pcts = s.locator("[data-risk]").evaluate_all("els => els.map(e => +e.dataset.pct)")
    assert len(pcts) == 7 and pcts == sorted(pcts)
    s.locator('[data-act="ttMiss"][data-v="1"]').click()
    s = pane(page, "student")
    txt = s.inner_text()
    assert "84.2%" in txt
    assert s.locator("[data-whatif]").inner_text().count("below the 85% line") == 1
    assert s.locator('[data-act="ttMiss"][data-v="1"]').get_attribute("aria-pressed") == "true"


# ---------------- Results charts ----------------

def test_term5_chart_matches_the_marks(app):
    page = student(app)
    go(page, "student", "results")
    chart = pane(page, "student").locator('[data-chart="t5"]')
    shown = chart.locator("[data-row]").evaluate_all("els => els.map(e => [e.dataset.row, e.dataset.value])")
    real = page.evaluate("DigiiResults.all().filter(c => c.term === 't5').map(c => [c.id, DigiiResults.totals(c).total.toFixed(2)])")
    assert shown == real and len(real) == 7
    row = chart.locator("[data-row]").first
    row.focus()
    out = chart.locator("[data-readout]").inner_text()
    assert "Quiz 8.00" in out and "Assignment 13.00" in out and "Mid-term exam 16.00" in out
    chart.locator('[data-seg="asg"]').nth(1).click()
    assert "Assignment" in chart.locator("[data-readout]").inner_text()
    assert "14 of 15 marks" in chart.locator("[data-readout]").inner_text()


def test_term5_chart_has_a_table_view(app):
    page = student(app)
    go(page, "student", "results")
    s = pane(page, "student")
    s.locator('[data-act="rsView"][data-v="table"]').click()
    table = pane(page, "student").locator('[data-chart="t5"] table')
    assert table.locator("tbody tr").count() == 7
    assert "37.00" in table.inner_text()


def test_term3_chart_is_ranked_and_shows_tgpa(app):
    page = student(app)
    go(page, "student", "results")
    pane(page, "student").locator('[data-act="rsTerm"][data-v="t3"]').click()
    chart = pane(page, "student").locator('[data-chart="t3"]')
    assert "TGPA 6.77 of 8" in chart.inner_text()
    totals = chart.locator("[data-row]").evaluate_all("els => els.map(e => +e.dataset.value)")
    assert len(totals) == 8 and totals == sorted(totals, reverse=True)


# ---------------- Gate traffic chart ----------------

def test_gate_traffic_chart_scrubs_by_slider_and_pointer(app):
    page = student(app)
    go(page, "student", "outpass")
    chart = pane(page, "student").locator('[data-chart="gate"]')
    assert chart.locator("[data-col]").count() == 15
    chart.locator('input[type="range"]').fill("18")
    assert "18:00 · 2 seats left" in chart.locator("[data-readout]").inner_text()
    chart.locator('[data-col="17"]').click()
    assert "17:00 · Full" in chart.locator("[data-readout]").inner_text()
    assert chart.locator('input[type="range"]').input_value() == "17"
    chart.locator('[data-col="07"]').click()
    assert "07:00 · Past" in chart.locator("[data-readout]").inner_text()
    assert chart.locator("[data-plot]").evaluate("e => getComputedStyle(e).touchAction") == "pan-y"
    chart.locator("summary").click()
    assert chart.locator("table tbody tr").count() == 15


# ---------------- Colours ----------------

@pytest.mark.parametrize("theme,teal,rose", [("light", "#0d9488", "#e11d48"), ("dark", "#0f9f8f", "#e8486b")])
def test_chart_colour_tokens(app, theme, teal, rose):
    page = student(app, theme=theme)
    get = "v => getComputedStyle(document.documentElement).getPropertyValue(v).trim().toLowerCase()"
    assert page.evaluate(get, "--viz-teal") == teal
    assert page.evaluate(get, "--viz-rose") == rose


def test_primary_buttons_stay_signal_red(app):
    page = student(app)
    go(page, "student", "outpass")
    bg = pane(page, "student").locator('[data-act="opBook"]').evaluate("e => getComputedStyle(e).backgroundColor")
    assert bg == "rgb(180, 35, 24)"


# ---------------- Motion ----------------

RUNNING = "() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest('#board')).map(a => ({cls: String(a.effect.target.className.baseVal ?? a.effect.target.className), props: [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(p => !['offset','easing','composite','computedOffset'].includes(p)), ms: a.effect.getTiming().duration, name: a.animationName || ''})).filter(a => !a.cls.includes('dot') && !a.cls.includes('node') && a.name !== 'blink' && a.name !== 'pulse')"


def test_search_palette_has_no_animation(app):
    page = student(app)
    page.wait_for_timeout(700)
    page.keyboard.press("Control+k")
    page.keyboard.type("dark")
    assert page.locator(".hits.palette").evaluate("e => getComputedStyle(e).animationName") == "none"
    assert page.evaluate(RUNNING) == []


def test_pointer_tab_change_moves_content_but_keyboard_does_not(app):
    page = student(app)
    page.wait_for_timeout(700)
    page.click('.sw-nav [data-v="mess"]')
    page.wait_for_function("document.querySelector('#pb-student').getAnimations({subtree:true}).length > 0", timeout=1000)
    page.wait_for_timeout(700)
    page.locator('.sw-nav [data-v="profile"]').focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    assert page.evaluate(RUNNING) == []


def test_chart_bars_grow_once(app):
    page = student(app)
    page.wait_for_timeout(700)
    go(page, "student", "results")
    page.wait_for_function("[...document.querySelectorAll('[data-chart=\"t5\"] [data-grow]')].some(e => e.getAnimations().length)", timeout=1000)
    page.wait_for_timeout(700)
    pane(page, "student").locator('[data-act="rsAll"]').click()
    page.wait_for_timeout(60)
    assert page.evaluate("[...document.querySelectorAll('[data-chart=\"t5\"] [data-grow]')].every(e => !e.getAnimations().length)")


def test_reduced_motion_only_fades(app):
    page = app()
    page.emulate_media(reduced_motion="reduce")
    layout(page, "student")
    for tab in ["results", "outpass", "home"]:
        page.click(f'.sw-nav [data-v="{tab}"]')
        page.wait_for_timeout(30)
        for a in page.evaluate(RUNNING):
            assert a["props"] == ["opacity"] and a["ms"] <= 160, a
    page.click('.sw [data-act="inbox"]')
    page.wait_for_timeout(30)
    moving = page.evaluate("() => document.getAnimations().flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))).filter(p => p === 'transform').length")
    assert moving == 0


def test_buttons_scale_on_press(app):
    page = student(app)
    b = page.locator('.sw [data-act="askOpen"]')
    box = b.bounding_box()
    page.mouse.move(box["x"] + 10, box["y"] + 10)
    page.mouse.down()
    page.wait_for_timeout(200)
    assert b.evaluate("e => getComputedStyle(e).transform").startswith("matrix(0.97")
    page.mouse.up()


# ---------------- Every student screen fits ----------------

AUDIT_JS = r"""() => {
  const p = document.getElementById('pb-student'), out = [];
  const vis = e => e.offsetWidth && e.offsetHeight && !e.closest('.vh,[hidden]') && getComputedStyle(e).visibility !== 'hidden';
  const L = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const bg = el => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c; el = el.parentElement; } return 'rgb(255,255,255)'; };
  p.querySelectorAll('.vz, .vz *, [data-now], [data-now] *, [data-wallet], [data-wallet] *, [data-drive], [data-drive] *').forEach(e => {
    if (!vis(e) || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    if (e.closest('[aria-disabled="true"], :disabled')) return;
    const s = getComputedStyle(e), fs = parseFloat(s.fontSize);
    if (s.color.startsWith('color(') || bg(e).startsWith('color(')) return;
    const a = L(s.color), b = L(bg(e)), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (fs < 14) out.push('small ' + fs + ': ' + e.textContent.trim().slice(0, 30));
    if (r < 4.5) out.push('contrast ' + r.toFixed(2) + ': ' + e.textContent.trim().slice(0, 30));
  });
  p.querySelectorAll('button, summary, select, input:not([type=checkbox]):not([type=radio]):not([type=file])').forEach(e => {
    if (!vis(e) || !e.closest('.vz, [data-mod]')) return;
    const r = e.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) out.push('target ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + (e.textContent || e.id || e.type).trim().slice(0, 30));
  });
  const vw = document.documentElement.clientWidth;
  p.querySelectorAll('*').forEach(e => {
    if (!vis(e) || e.closest('.scrollx, .tbl-wrap, .tabs, .stepper')) return;
    if (e.getBoundingClientRect().right > vw + 1) out.push('past edge: ' + e.tagName + '.' + e.className);
    const o = getComputedStyle(e).overflowX;
    if (o === 'hidden' && e.scrollWidth > e.clientWidth + 1) out.push('clipped: ' + e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 30));
  });
  return out;
}"""


@pytest.mark.parametrize("theme", ["light", "dark"])
@pytest.mark.parametrize("width", [375, 390, 768, 937, 1440])
def test_every_student_screen_fits_and_reads(app, width, theme):
    page = student(app, width=width, theme=theme)
    page.emulate_media(reduced_motion="reduce")
    problems = []
    views = [(t, None) for t in STUDENT_TABS] + [
        ("tt", '[data-act="ttMode"][data-v="att"]'), ("results", '[data-act="rsSub"][data-v="exams"]'),
        ("results", '[data-act="rsTerm"][data-v="t3"]'), ("results", '[data-act="rsView"][data-v="table"]')]
    for tab, click in views:
        go(page, "student", tab)
        if click:
            if "rsTerm" in click or "rsView" in click:
                pane(page, "student").locator('[data-act="rsSub"][data-v="marks"]').click()
            if "rsView" in click:
                pane(page, "student").locator('[data-act="rsTerm"][data-v="t5"]').click()
            pane(page, "student").locator(click).click()
        page.wait_for_timeout(200)
        found = a11y_issues(page) + page.evaluate(AUDIT_JS) + (["page overflow"] if overflows(page) else [])
        problems += [f"{tab} {click or ''}: {x}" for x in found]
    assert problems == []


def test_wide_fallback_font_does_not_clip_the_new_screens(app):
    page = student(app, width=375)
    page.add_style_tag(content=".sw,.sw *{font-family:Verdana,'DejaVu Sans',sans-serif!important}")
    for tab in ["home", "tt", "results", "outpass", "place"]:
        go(page, "student", tab)
        assert page.evaluate(AUDIT_JS) == [], tab
        assert not overflows(page), tab


def test_new_screens_have_one_page_heading_at_level_two(app):
    page = student(app)
    for tab in ["tt", "results", "outpass", "place"]:
        go(page, "student", tab)
        levels = pane(page, "student").evaluate("p => [...p.querySelectorAll('h1,h2,h3,h4')].filter(h => h.offsetWidth).map(h => +h.tagName[1])")
        assert levels[0] == 2 and levels.count(2) == 1, (tab, levels)
        assert all(b - a <= 1 for a, b in zip(levels, levels[1:])), (tab, levels)


# ---------------- review fixes ----------------

def test_today_does_not_show_a_code_before_approval(app):
    page = student(app)
    page.evaluate("DigiiOutpass.book('ananya', {type:'overnight', date:'2026-12-01', slot:'07:00', returnDate:'2026-12-02', returnBy:'19:00', dest:'Home, Mysuru'})")
    page.evaluate("DigiiCore.rerender()")
    gate = pane(page, "student").locator('[data-now="gate"]').inner_text()
    assert "OP-" not in gate and "Waiting for warden approval" in gate


def test_clicking_search_while_notifications_are_open_keeps_focus_there(app):
    page = student(app)
    page.click('.sw [data-act="inbox"]')
    page.click("#gsearch")
    assert page.locator("#notif-panel").count() == 0
    assert page.evaluate("document.activeElement.id") == "gsearch"


def test_reset_restores_sample_placements(app):
    page = student(app)
    go(page, "student", "place")
    pane(page, "student").locator('[data-drive="Northwind Consulting"] [data-act="rsvp"][data-v="yes"]').click()
    page.click('[data-act="reset"]')
    go(page, "student", "place")
    assert "You replied" not in pane(page, "student").inner_text()
