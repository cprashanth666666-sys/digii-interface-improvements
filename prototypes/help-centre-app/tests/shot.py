"""Manual visual check (not a test): python tests/shot.py OUT.png WIDTH LAYOUT PORTAL TAB [JS]"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

out, width, lay, portal, tab = sys.argv[1:6]
js = sys.argv[6] if len(sys.argv) > 6 else ""
url = (pathlib.Path(__file__).resolve().parents[1] / "dist" / "index.html").as_uri()
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": int(width), "height": 900})
    pg.add_init_script("window.DIGII_NOW='2026-11-30T09:30:00+05:30';")
    pg.goto(url)
    pg.click(f'#layoutSeg [data-v="{lay}"]')
    pg.click('[data-act="decideToggle"]')
    pg.click(f'nav [data-portal="{portal}"][data-v="{tab}"]')
    if js:
        pg.evaluate(js)
    pg.wait_for_timeout(200)
    pg.screenshot(path=out, full_page=True)
    b.close()
