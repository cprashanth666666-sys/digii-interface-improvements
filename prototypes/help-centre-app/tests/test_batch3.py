"""Batch 3 of the student redesign (Figma page "Redesign · Batch 3"): phone polish (bottom sheets, sticky action bar,
shrinking header, empty states, skeletons), Spaces booking and Private help. Sample data only."""
import pytest

from helpers import a11y_issues, go, layout, overflows, pane
from test_redesign import AUDIT_JS


def student(app, width=1440, theme=None, **kw):
    page = app(width=width, **kw)
    layout(page, "student")
    if theme:
        page.click(f'.sw-theme [data-v="{theme}"]')
    return page


def box(page, sel):
    return page.locator(sel).bounding_box()


# ---------------- bottom sheets on phones ----------------

def test_period_details_are_a_bottom_sheet_on_phones(app):
    page = student(app, width=390, height=844)
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttOpen"][data-unit="MA G1"]').first.click()
    b = box(page, "#tt-dialog")
    assert abs(b["y"] + b["height"] - 844) <= 1 and b["width"] >= 389
    dlg = page.locator("#tt-dialog")
    assert dlg.locator('[data-act="ttCal"]').count() == 1 and dlg.locator('[data-act="ttAtt"]').count() == 1
    dlg.locator('[data-act="ttAtt"]').click()
    assert pane(page, "student").locator('[data-act="ttMode"][data-v="att"]').get_attribute("aria-pressed") == "true"


def test_period_details_stay_a_centred_dialog_on_pc(app):
    page = student(app, width=1440)
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttOpen"]').first.click()
    b = box(page, "#tt-dialog")
    assert b["width"] <= 521 and b["y"] > 50


def test_period_sheet_closes_when_dragged_down(app):
    page = student(app, width=390, height=844)
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttOpen"]').first.click()
    g = box(page, "#tt-dialog .sheet-grab")
    page.mouse.move(g["x"] + g["width"] / 2, g["y"] + g["height"] / 2)
    page.mouse.down()
    page.mouse.move(g["x"] + g["width"] / 2, g["y"] + 200, steps=5)
    page.mouse.up()
    page.wait_for_selector("#tt-dialog", state="detached")


def test_period_calendar_file(app):
    page = student(app)
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttOpen"][data-unit="MA G1"]').first.click()
    with page.expect_download() as dl:
        page.locator('#tt-dialog [data-act="ttCal"]').click()
    text = open(dl.value.path(), encoding="utf-8").read()
    assert "SUMMARY:Marketing Analytics" in text and "DTSTART:20261130T114500" in text


def test_notice_filters_are_a_sheet_on_phones(app):
    page = student(app, width=390, height=844)
    go(page, "student", "campus")  # the notice board moved to Campus in batch 4
    s = pane(page, "student")
    assert s.locator('[data-act="ntFilter"]').first.is_visible() is False
    s.locator('[data-act="ntPrefs"]').click()
    sheet = page.locator("#nt-filters")
    b = sheet.bounding_box()
    assert abs(b["y"] + b["height"] - 844) <= 1
    sheet.locator('[data-act="ntFilter"][data-v="event"]').click()
    page.locator('#nt-filters [data-act="ntDone"]').click()
    assert page.locator("#nt-filters.open").count() == 0
    cats = pane(page, "student").locator('[data-mod="notices"] .post .ctag').all_inner_texts()
    assert cats and all(c.strip() == "Event" for c in cats)


def test_notice_filters_stay_inline_on_pc(app):
    page = student(app, width=1440)
    go(page, "student", "campus")
    assert pane(page, "student").locator('[data-act="ntFilter"]').first.is_visible()


# ---------------- sticky action bar ----------------

def test_get_my_pass_sticks_above_the_dock_on_phones(app):
    page = student(app, width=390, height=844)
    go(page, "student", "outpass")
    s = pane(page, "student")
    s.locator('[data-act="opSlot"][data-v="16:00"]').click()
    s.locator("#op-return").fill("20:30")
    s.locator("#op-dest").fill("City bookshop")
    bar = page.locator(".op-actbar")
    page.evaluate("window.scrollTo(0, 300)")
    b, dock = bar.bounding_box(), box(page, ".sw-nav")
    assert abs((b["y"] + b["height"]) - dock["y"]) <= 2
    assert "16:00" in bar.inner_text() and "20:30" in bar.inner_text() and "City bookshop" in bar.inner_text()


# ---------------- shrinking header ----------------

def test_header_shrinks_after_scrolling_down_on_phones(app):
    page = student(app, width=390, height=844)
    head = page.locator(".sw-head")
    full = head.bounding_box()["height"]
    page.evaluate("window.scrollTo(0, 900); window.dispatchEvent(new Event('scroll'))")
    page.wait_for_function("document.querySelector('.sw').classList.contains('compact')")
    small = head.bounding_box()
    assert small["height"] <= 64 and small["height"] < full and small["y"] <= 1
    assert page.locator(".sw-head .sw-title").inner_text() == "Today"
    assert page.locator('.sw-head [data-act="inbox"]').is_visible()
    page.evaluate("window.scrollTo(0, 0); window.dispatchEvent(new Event('scroll'))")
    page.wait_for_function("!document.querySelector('.sw').classList.contains('compact')")


def test_header_does_not_shrink_on_pc(app):
    page = student(app, width=1440, height=700)
    page.evaluate("window.scrollTo(0, 900); window.dispatchEvent(new Event('scroll'))")
    page.wait_for_timeout(100)
    assert page.locator(".sw-head .sw-title").is_visible() is False


# ---------------- empty states and skeletons ----------------

def test_help_empty_state(app):
    page = student(app)
    page.evaluate("DigiiCore.tickets().forEach(t => { if (t.raisedBy === 'ananya' || t.reporters.includes('ananya')) t.status = 'closed'; }); DigiiCore.rerender()")
    go(page, "student", "maint")
    e = pane(page, "student").locator('[data-empty="help"]')
    assert "Nothing needs fixing" in e.inner_text() and e.locator("svg").count() == 1
    assert e.locator('[data-act="raise"]').count() == 1


def test_passes_empty_state(app):
    page = student(app)
    go(page, "student", "outpass")
    pane(page, "student").locator('[data-act="opView"][data-v="mine"]').click()
    e = pane(page, "student").locator('[data-empty="passes"]')
    assert "No passes yet" in e.inner_text() and e.locator('[data-act="opView"][data-v="book"]').count() == 1


def test_search_empty_state_offers_suggestions(app):
    page = student(app)
    page.locator("#gsearch").fill("projectorzz")
    e = page.locator('[data-empty="search"]')
    assert 'No results for "projectorzz"' in e.inner_text()
    e.locator('[data-act="searchTry"][data-v="wi-fi"]').click()
    assert page.locator("#gsearch").input_value() == "wi-fi"
    assert page.locator('[data-search-hit="ACT-raise-wifi"]').count() == 1


def test_placements_show_skeletons_while_loading(app):
    page = app(width=1440)
    page.evaluate("window.claude = {use: () => new Promise(() => {})}")
    page.reload()
    page.add_init_script("window.claude = {use: () => new Promise(() => {})}")
    page.reload()
    page.wait_for_selector("#pb-student")
    layout(page, "student")
    go(page, "student", "place")
    s = pane(page, "student")
    assert s.locator(".skel").count() >= 5
    assert s.locator('[aria-busy="true"]').count() == 1
    assert "Loading placement updates" in s.inner_text()


# ---------------- Spaces ----------------

def spaces(page):
    go(page, "student", "spaces")
    return pane(page, "student")


def test_spaces_book_a_pod_and_cancel(app):
    page = student(app)
    s = spaces(page)
    assert s.locator('[data-act="spType"]').count() == 4
    slot = s.locator('[data-act="spSlot"][data-v="14:00"]')
    assert "2 left" in slot.inner_text()
    full = s.locator('[data-act="spSlot"][data-v="16:00"]')
    assert full.get_attribute("aria-disabled") == "true" and "Full" in full.inner_text()
    slot.click()
    pane(page, "student").locator('[data-act="spBook"]').click()
    s = pane(page, "student")
    mine = s.locator("[data-booking]")
    assert mine.count() == 1 and "14:00–16:00" in mine.inner_text() and "Pod" in mine.inner_text()
    assert "1 left" in s.locator('[data-act="spSlot"][data-v="14:00"]').inner_text()
    mine.locator('[data-act="spCancel"]').click()
    assert pane(page, "student").locator("[data-booking]").count() == 0


def test_spaces_limit_two_a_day(app):
    page = student(app)
    s = spaces(page)
    for t in ["10:00", "12:00", "18:00"]:
        pane(page, "student").locator(f'[data-act="spSlot"][data-v="{t}"]').click()
        pane(page, "student").locator('[data-act="spBook"]').click()
    s = pane(page, "student")
    assert s.locator("[data-booking]").count() == 2
    assert "2 bookings a day" in s.inner_text()


def test_spaces_other_types_and_chart(app):
    page = student(app)
    s = spaces(page)
    s.locator('[data-act="spType"][data-v="laundry"]').click()
    s = pane(page, "student")
    assert "washing machines" in s.inner_text().lower()
    chart = s.locator('[data-chart="spaces"]')
    assert chart.locator("[data-col]").count() >= 5
    chart.locator("[data-col]").nth(2).click()
    assert "·" in chart.locator("[data-readout]").inner_text()


def test_spaces_calendar_file(app):
    page = student(app)
    s = spaces(page)
    s.locator('[data-act="spSlot"][data-v="14:00"]').click()
    pane(page, "student").locator('[data-act="spBook"]').click()
    with page.expect_download() as dl:
        pane(page, "student").locator('[data-booking] [data-act="spCal"]').click()
    assert "DTSTART:20261130T140000" in open(dl.value.path(), encoding="utf-8").read()


# ---------------- Private help ----------------

def private(page):
    go(page, "student", "maint")
    pane(page, "student").locator('[data-act="hcView"][data-v="private"]').click()
    return pane(page, "student")


def test_private_help_has_emergency_contacts(app):
    page = student(app)
    s = private(page)
    call = s.locator('a[href="tel:112"]')
    assert call.count() == 1 and "112" in call.inner_text()
    assert "samples" in s.inner_text()


def test_private_concern_suggests_a_reader_and_stays_out_of_repairs(app):
    page = student(app)
    s = private(page)
    s.locator('[data-act="pcTopic"][data-v="harassment"]').click()
    s = pane(page, "student")
    assert s.locator('input[name="pc-to"][value="ic"]').is_checked()
    s.locator("#pc-anon").check()
    s.locator("#pc-text").fill("Seniors in Hostel A keep ordering us around at night.")
    maint_before = page.evaluate("DigiiCore.state().unread.maint")
    s.locator('[data-act="pcSend"]').click()
    s = pane(page, "student")
    assert "Sent privately to the Internal Committee" in s.inner_text()
    item = s.locator("[data-concern]").first
    assert "name hidden" in item.inner_text()
    assert page.evaluate("DigiiCore.state().unread.maint") == maint_before
    assert page.evaluate("DigiiCore.tickets().every(t => !/Seniors in Hostel A/.test(t.desc))")
    page.locator("#gsearch").fill("Seniors")
    assert page.locator('[data-search-hit]').count() == 0


def test_private_concern_needs_a_topic_and_some_words(app):
    page = student(app)
    s = private(page)
    s.locator('[data-act="pcSend"]').click()
    assert "Choose what it is about" in pane(page, "student").inner_text()
    pane(page, "student").locator('[data-act="pcTopic"][data-v="health"]').click()
    pane(page, "student").locator("#pc-text").fill("short")
    pane(page, "student").locator('[data-act="pcSend"]').click()
    assert "at least 10 characters" in pane(page, "student").inner_text()


def test_private_text_is_escaped(app):
    page = student(app)
    s = private(page)
    s.locator('[data-act="pcTopic"][data-v="other"]').click()
    pane(page, "student").locator("#pc-text").fill("<b>bold</b> attempt here please")
    pane(page, "student").locator('[data-act="pcSend"]').click()
    s = pane(page, "student")
    assert "<b>bold</b>" in s.inner_text() and s.locator("[data-concern] b").count() == 0


# ---------------- fit ----------------

@pytest.mark.parametrize("theme", ["light", "dark"])
@pytest.mark.parametrize("width", [375, 768, 1440])
def test_batch3_screens_fit_and_read(app, width, theme):
    page = student(app, width=width, theme=theme)
    page.emulate_media(reduced_motion="reduce")
    problems = []
    for tab, click in [("spaces", None), ("maint", '[data-act="hcView"][data-v="private"]'), ("outpass", None), ("home", None)]:
        go(page, "student", tab)
        if click:
            pane(page, "student").locator(click).click()
        page.wait_for_timeout(150)
        problems += [f"{tab}: {x}" for x in a11y_issues(page) + page.evaluate(AUDIT_JS) + (["page overflow"] if overflows(page) else [])]
    go(page, "student", "tt")
    pane(page, "student").locator('[data-act="ttOpen"]').first.click()
    problems += ["period: " + x for x in a11y_issues(page, "body") + (["page overflow"] if overflows(page) else [])]
    assert problems == []


def test_batch3_headings_are_in_order(app):
    page = student(app)
    for tab, click in [("spaces", None), ("maint", '[data-act="hcView"][data-v="private"]')]:
        go(page, "student", tab)
        if click:
            pane(page, "student").locator(click).click()
        levels = pane(page, "student").evaluate("p => [...p.querySelectorAll('h1,h2,h3,h4')].filter(h => h.offsetWidth).map(h => +h.tagName[1])")
        assert levels[0] == 2 and levels.count(2) == 1, (tab, levels)
        assert all(b - a <= 1 for a, b in zip(levels, levels[1:])), (tab, levels)


def test_filter_sheet_takes_focus_on_phones(app):
    page = student(app, width=390, height=844)
    go(page, "student", "campus")
    pane(page, "student").locator('[data-act="ntPrefs"]').click()
    assert page.evaluate("!!document.activeElement.closest('#nt-filters')")


def test_warden_notification_does_not_promise_a_missing_inbox(app):
    page = student(app)
    go(page, "student", "maint")
    s = pane(page, "student")
    s.locator('[data-act="hcView"][data-v="private"]').click()
    pane(page, "student").locator('[data-act="pcTopic"][data-v="unsafe"]').click()
    pane(page, "student").locator("#pc-text").fill("Someone keeps knocking on my door late at night.")
    pane(page, "student").locator('[data-act="pcSend"]').click()
    text = page.evaluate("DigiiCore.state().inbox.faculty[0].text")
    # Batch 4 built the warden's inbox: the notice names the concern but never its content.
    assert "private concern" in text and "warden" in text and "knocking" not in text
