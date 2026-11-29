"""Shared fixtures: build dist/index.html once, open it in Chromium with a fixed demo clock."""
import pathlib
import subprocess

import pytest
from playwright.sync_api import sync_playwright

APP = pathlib.Path(__file__).resolve().parents[1]
DIST = APP / "dist" / "index.html"
# Monday 30 Nov 2026, 09:30 IST. Every module reads DigiiData.now(), which honours this.
DEMO_NOW = "2026-11-30T09:30:00+05:30"


@pytest.fixture(scope="session")
def built():
    subprocess.run(["node", str(APP / "build.mjs")], check=True, cwd=APP)
    assert DIST.exists()
    return DIST.as_uri()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def _open(browser, url, now=DEMO_NOW, width=1440, height=1000, has_touch=False):
    # Pin the zone: the app works in local time and DEMO_NOW is IST, so results must not depend on the machine.
    ctx = browser.new_context(viewport={"width": width, "height": height}, timezone_id="Asia/Kolkata", has_touch=has_touch)
    ctx.add_init_script(f"window.DIGII_NOW='{now}';")
    # Fonts are cosmetic; skip the network so tests are fast and offline-safe.
    ctx.route("**/fonts.googleapis.com/**", lambda r: r.abort())
    ctx.route("**/fonts.gstatic.com/**", lambda r: r.abort())
    page = ctx.new_page()
    page.set_default_timeout(4000)  # fail fast: the app renders synchronously
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_selector("#pb-student")
    page.js_errors = errors
    return page


@pytest.fixture
def app(browser, built):
    """Opens the app; call app() for defaults or app(now=..., width=...)."""
    pages = []

    def factory(**kw):
        pg = _open(browser, built, **kw)
        pages.append(pg)
        return pg

    yield factory
    for pg in pages:
        assert pg.js_errors == [], pg.js_errors
        pg.context.close()
