"""Student web P1 (docs/design/STUDENT-WEB-PLAN.md): Today bento, rail/dock navigation, theme switch,
command palette and Ask Digii, inside the workbench's Student view."""
import pytest

from helpers import a11y_issues, go, layout, overflows, pane, search


FIT_JS = r"""
() => {
  const out = [];
  const L = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x = x / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const bg = (el) => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(.*,\s*0\)$/.test(c) && c !== 'transparent') return c; el = el.parentElement; } return 'rgb(255,255,255)'; };
  document.querySelectorAll('.sw [data-tile] p, .sw-hero p').forEach(p => {
    if (!p.offsetWidth || !p.textContent.trim()) return;
    const s = getComputedStyle(p), fs = parseFloat(s.fontSize), lh = parseFloat(s.lineHeight) / fs;
    if (fs < 14) out.push('small text ' + fs + ': ' + p.textContent.slice(0, 40));
    if (lh < 1.45) out.push('tight line-height ' + lh.toFixed(2) + ': ' + p.textContent.slice(0, 40));
    if (p.offsetWidth / (fs * 0.5) > 80) out.push('line too long (' + Math.round(p.offsetWidth) + 'px): ' + p.textContent.slice(0, 40));
    const a = L(s.color), b = L(bg(p)), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (r < 4.5) out.push('contrast ' + r.toFixed(2) + ': ' + p.textContent.slice(0, 40));
  });
  return out;
}
"""


def student(app, width=1440, theme=None):
    page = app(width=width)
    layout(page, "student")
    if theme:
        page.click(f'#themeSeg [data-v="{theme}"]')
    return page


def test_today_has_hero_and_short_list(app):
    # Batch 4: Today keeps Right Now, To do and Coming up, and links to Campus for notices and events.
    page = student(app)
    s = page.locator(".sw")
    assert s.locator(".sw-hero h2").inner_text().startswith("Good morning, Ananya")
    assert "class" in s.locator(".sw-hero p").first.inner_text()
    txt = pane(page, "student").inner_text()
    for words in ["Next class", "Coming up", "To do", "Campus"]:
        assert words in txt
    assert page.js_errors == []


def test_campus_events_use_no_primary_buttons(app):
    page = student(app)
    go(page, "student", "campus")
    pane(page, "student").locator('[data-act="cpView"][data-v="events"]').click()
    ev = pane(page, "student").locator(".cp-events")
    assert ev.count() == 1 and ev.locator(".btn-p").count() == 0


def test_wide_portal_has_a_rail_with_every_section(app):
    page = student(app, width=1440)
    nav = page.locator(".sw-nav")
    assert nav.evaluate("e => getComputedStyle(e).flexDirection") == "column"
    for v in ["home", "tt", "maint", "place", "profile", "results", "mess", "outpass"]:
        assert nav.locator(f'[data-v="{v}"]').is_visible(), v
    assert nav.locator('[data-act="swMore"]').is_visible() is False
    assert nav.locator('[aria-current="page"]').get_attribute("data-v") == "home"


@pytest.mark.parametrize("width,lay", [(375, "student"), (1440, "all")])
def test_narrow_portal_has_a_dock_of_four_sections_and_more(app, width, lay):
    page = app(width=width)
    layout(page, lay)
    nav = page.locator('.sw-nav[aria-label="Student sections"]')
    visible = [b for b in nav.locator('[data-act="tab"]').all() if b.is_visible()]
    assert [b.get_attribute("data-v") for b in visible] == ["home", "tt", "maint", "profile"]
    for b in visible + [nav.locator('[data-act="swMore"]')]:
        box = b.bounding_box()
        assert box["width"] >= 44 and box["height"] >= 44
    nav.locator('[data-act="swMore"]').click()
    for v in ["results", "mess", "outpass", "place"]:
        assert nav.locator(f'[data-v="{v}"]').is_visible(), v
    go(page, "student", "mess")
    assert nav.locator('[aria-current="page"]').get_attribute("data-v") == "mess"


def test_header_theme_switch_sets_and_remembers_theme(app):
    page = student(app)
    sw = page.locator(".sw-theme")
    assert [b.inner_text() for b in sw.locator("button").all()] == ["Light", "Dark", "System"]
    sw.locator('[data-v="dark"]').click()
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    assert page.evaluate("localStorage.getItem('hc-theme')") == "dark"
    assert sw.locator('[data-v="dark"]').get_attribute("aria-pressed") == "true"
    assert sw.locator('[data-v="dark"]').bounding_box()["height"] >= 44


def test_ctrl_k_opens_ask_digii_with_actions_and_esc_steps_back(app):
    page = student(app)
    page.locator(".sw-hero h2").click()
    page.keyboard.press("Control+k")
    assert page.evaluate("document.activeElement.id") == "ask-input"
    page.keyboard.type("dark")
    sug = page.locator(".asst-sug")
    assert sug.is_visible()
    assert "Actions" in sug.inner_text() and "Switch to dark mode" in sug.inner_text()
    page.keyboard.press("Escape")  # first Esc clears the box
    assert page.locator(".asst-sug").count() == 0
    assert page.locator("#ask-input").input_value() == ""
    assert page.evaluate("document.activeElement.id") == "ask-input"
    page.keyboard.press("Escape")  # second Esc closes Ask Digii
    assert page.locator("#ask-panel").count() == 0
    assert page.evaluate("document.activeElement.dataset.act") == "askOpen"
    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "ask-input"


def test_palette_action_switches_theme(app):
    page = student(app)
    search(page, "dark")
    page.locator('[data-search-hit="ACT-dark"]').click()
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"


def test_ask_digii_answers_from_mess_data_with_source(app):
    page = student(app)
    page.click('[data-act="askOpen"]')
    panel = page.locator("#ask-panel")
    assert panel.get_attribute("role") == "complementary"  # docked beside the page at 1440 (ASK-02)
    panel.locator('[data-act="askSuggest"][data-q="What is for dinner?"]').click()
    txt = panel.inner_text()
    assert "Dinner" in txt and "Source:" in txt
    assert panel.locator('[data-act="raise"]').count() >= 1
    page.keyboard.press("Escape")
    assert page.locator("#ask-panel").count() == 0
    assert page.evaluate("document.activeElement.dataset.act") == "askOpen"


def test_ask_digii_says_when_it_cannot_answer_and_escapes_typed_text(app):
    page = student(app)
    page.click('[data-act="askOpen"]')
    page.fill("#ask-input", "<b>who won</b> the cricket?")
    page.click('[data-act="askSend"]')
    panel = page.locator("#ask-panel")
    assert "I can't answer that yet" in panel.inner_text()
    assert "<b>who won</b>" in panel.inner_text()
    assert panel.locator("b").count() == 0
    panel.locator('[data-act="raise"]').last.click()
    assert "What is wrong?" in pane(page, "student").inner_text()


@pytest.mark.parametrize("width", [375, 768, 1440])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_today_fits_and_reads_well(app, width, theme):
    page = student(app, width=width, theme=theme)
    assert a11y_issues(page) == []
    assert not overflows(page)
    assert page.evaluate(FIT_JS) == []
    page.click('[data-act="askOpen"]')
    assert a11y_issues(page) == []
    assert not overflows(page)


def test_all_three_layout_still_fits(app):
    page = app(width=1440)
    assert page.locator(".sw:not(.sw-staff)").count() == 1  # batch 5: faculty and maintenance use the shell too
    assert page.locator(".sw-staff").count() == 2
    assert a11y_issues(page) == []
    assert not overflows(page)
    assert page.evaluate(FIT_JS) == []


def test_ask_digii_covers_the_screen_on_phones_and_closes_more(app):
    page = student(app, width=375)
    page.click('[data-act="swMore"]')
    page.click('[data-act="askOpen"]')
    assert page.locator(".sw-nav.open").count() == 0
    box = page.locator("#ask-panel").bounding_box()
    # The panel is on top of everything at its centre, including the workbench top bar.
    top = page.evaluate(
        "([x, y]) => !!document.elementFromPoint(x, y).closest('#ask-panel')",
        [box["x"] + box["width"] / 2, box["y"] + 20],
    )
    assert top
    assert box["y"] <= 1 and box["height"] >= 700 and box["width"] >= 370


def test_arrow_keys_walk_the_suggestions_and_enter_opens_one(app):
    page = student(app)
    search(page, "wi")
    assert page.locator(".asst-sug").count() == 1
    page.keyboard.press("ArrowDown")  # 0 is "Ask"
    page.keyboard.press("ArrowDown")
    on = page.locator(".asst-opt.on")
    assert on.count() == 1 and on.get_attribute("aria-selected") == "true"
    assert page.locator("#ask-input").get_attribute("aria-activedescendant") == on.get_attribute("id")
    page.keyboard.press("Enter")
    assert page.locator(".asst-sug").count() == 0
    assert page.locator("#ask-input").input_value() == ""


def test_more_button_carries_a_badge_from_a_section_inside_it(app):
    page = app(width=375)
    layout(page, "student")
    page.evaluate("""() => DigiiCore.register({id:'probe', tabs:{student:[['probe','Probe',95,
        () => ' <span class="dot" aria-label="1 new"></span>']]}, render: () => '<p>probe</p>'})""")
    assert page.locator('[data-act="swMore"] .dot').count() == 1


def test_ask_mess_after_dinner_points_to_tomorrow(app):
    page = app(now="2026-11-30T22:30:00+05:30")
    layout(page, "student")
    page.click('[data-act="askOpen"]')
    page.fill("#ask-input", "Is the mess open?")
    page.click('[data-act="askSend"]')
    txt = page.locator("#ask-panel").inner_text()
    assert "tomorrow" in txt and "finished for today" not in txt


def test_ask_repair_question_is_not_answered_with_a_class(app):
    page = student(app)
    page.click('[data-act="askOpen"]')
    page.fill("#ask-input", "The fan in my room is broken")
    page.click('[data-act="askSend"]')
    txt = page.locator("#ask-panel").inner_text()
    assert "next class" not in txt and "raise a request" in txt.lower()


def test_ctrl_k_is_handled_while_ask_is_open(app):
    page = student(app)
    page.click('[data-act="askOpen"]')
    prevented = page.evaluate("""() => { const e = new KeyboardEvent('keydown', {key: 'k', ctrlKey: true, bubbles: true, cancelable: true});
        document.activeElement.dispatchEvent(e); return e.defaultPrevented; }""")
    assert prevented
    assert page.locator("#ask-panel").count() == 1


def test_ask_is_modal_only_when_it_covers_the_page(app):
    page = app(width=1440)
    page.click('[data-act="askOpen"]')  # a workbench column: over the column, the other portals stay usable
    assert page.locator("#ask-panel").get_attribute("aria-modal") is None
    page.keyboard.press("Escape")
    layout(page, "student")
    page.click('[data-act="askOpen"]')  # docked beside the page
    assert page.locator("#ask-panel").get_attribute("aria-modal") is None
    assert page.locator("#ask-panel").get_attribute("role") == "complementary"
    page.keyboard.press("Escape")
    page.set_viewport_size({"width": 900, "height": 900})
    page.click('[data-act="askOpen"]')  # over the page
    assert page.locator("#ask-panel").get_attribute("aria-modal") == "true"
    assert page.locator("#ask-panel").get_attribute("role") == "dialog"


@pytest.mark.parametrize("width", [375, 1440])
def test_today_has_no_text_under_14px(app, width):
    page = student(app, width=width)
    small = page.evaluate("""() => [...document.querySelectorAll('.sw-head *, .sw-nav *, .sw-hero *, .sw-bento *')]
        .filter(e => e.offsetWidth && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
        .filter(e => parseFloat(getComputedStyle(e).fontSize) < 14)
        .map(e => e.className + ': ' + e.textContent.trim().slice(0, 30))""")
    assert small == []


@pytest.mark.parametrize("width", [768, 1440])
def test_line_length_holds_when_the_web_font_does_not_load(app, width):
    page = student(app, width=width)
    # CI has no Geist and falls back to a wide font; "65ch" alone then measures over 75 characters.
    page.add_style_tag(content=".sw{font-family:Verdana,'DejaVu Sans',sans-serif!important}")
    assert page.evaluate(FIT_JS) == []
