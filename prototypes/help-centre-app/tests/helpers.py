"""Page helpers and lightweight accessibility checks (no axe-core: see ledger ruling)."""

A11Y_JS = r"""
(rootSel) => {
  const root = document.querySelector(rootSel) || document.body;
  const out = [];
  const name = (el) => {
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) return lb.split(/\s+/).map(i => (document.getElementById(i)||{}).textContent||'').join(' ').trim();
    if (el.id) { const l = document.querySelector('label[for="'+CSS.escape(el.id)+'"]'); if (l) return l.textContent.trim(); }
    const wrap = el.closest('label'); if (wrap) return wrap.textContent.trim();
    if (el.tagName === 'BUTTON' || el.tagName === 'A') return el.textContent.trim();
    if (el.getAttribute('title')) return el.getAttribute('title');
    return '';
  };
  const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && !el.closest('.vh');
  root.querySelectorAll('input:not([type=hidden]),select,textarea,button,a[href]').forEach(el => {
    if (el.type === 'file') return;
    if (!visible(el)) return;
    if (!name(el)) out.push('no accessible name: ' + el.outerHTML.slice(0, 90));
  });
  root.querySelectorAll('img').forEach(el => { if (!el.hasAttribute('alt')) out.push('img without alt: ' + el.outerHTML.slice(0, 90)); });
  const ids = {}; document.querySelectorAll('[id]').forEach(el => { ids[el.id] = (ids[el.id]||0) + 1; });
  Object.keys(ids).forEach(k => { if (ids[k] > 1) out.push('duplicate id: ' + k); });
  // New-module controls must be at least 44px tall (DESIGN.md); older Help Centre controls are a known, deferred gap.
  root.querySelectorAll('[data-mod] button, [data-mod] select, [data-mod] input:not([type=checkbox]):not([type=radio]):not([type=file])').forEach(el => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    if (r.height < 43.5) out.push('target under 44px (' + Math.round(r.height) + '): ' + el.outerHTML.slice(0, 90));
  });
  return out;
}
"""


def a11y_issues(page, root="#board"):
    return page.evaluate(A11Y_JS, root)


def overflows(page):
    return page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")


def layout(page, v):
    page.click(f'#layoutSeg [data-v="{v}"]')


def go(page, portal, v):
    """Open a portal section. In a narrow view some sections sit under More; faculty Marks and Feedback sit in Courses."""
    sel = f'nav [data-portal="{portal}"][data-v="{v}"]'
    if portal == "faculty" and v in ("results", "feedback") and not page.locator(sel).first.is_visible():
        go(page, "faculty", "courses")  # batch 5: Marks and Feedback sit inside Courses
    more = page.locator(f'nav [data-act="swMore"][data-portal="{portal}"]')
    if not page.locator(sel).first.is_visible() and more.count() and more.is_visible():
        more.click()
    page.click(sel)


def tab(page, portal, v):
    go(page, portal, v)


def pane(page, portal):
    return page.locator(f"#pb-{portal}")


def search(page, text):
    """Type into Ask Digii's box, the portal's one search since ASK-01, opening the panel first if it is closed."""
    if page.locator("#ask-input").count() == 0:
        page.locator('.sw-stu [data-act="askOpen"]').click()
    page.fill("#ask-input", text)
