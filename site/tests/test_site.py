"""Smoke tests for the hosted website (site/dist): project page, prototype page, safety rules, phone fit."""
import functools
import http.server
import pathlib
import socketserver
import subprocess
import sys
import threading

import pytest
from playwright.sync_api import sync_playwright

SITE = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SITE.parent / "prototypes" / "help-centre-app" / "tests"))
from helpers import a11y_issues, overflows  # noqa: E402

BANNER = "Not an official XIME or Digii service"


@pytest.fixture(scope="session")
def base_url():
    subprocess.run("npm run build", shell=True, check=True, cwd=SITE)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(SITE / "dist"))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{httpd.server_address[1]}"
    httpd.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def open_page(browser, url, width=1440):
    ctx = browser.new_context(viewport={"width": width, "height": 900}, timezone_id="Asia/Kolkata")
    page = ctx.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    page.js_errors = errors
    return page


def test_project_page_has_banner_noindex_and_links_to_prototype(browser, base_url):
    page = open_page(browser, base_url + "/")
    assert BANNER in page.inner_text("body")
    assert page.locator('meta[name="robots"]').get_attribute("content") == "noindex, nofollow"
    assert page.evaluate("document.compatMode") == "CSS1Compat"
    assert page.locator('a[href="/prototype/?demo=1"]').count() >= 1
    assert page.js_errors == []


def test_prototype_page_runs_in_standards_mode_with_banner(browser, base_url):
    page = open_page(browser, base_url + "/prototype/")
    page.wait_for_selector("#pb-student")
    assert page.evaluate("document.compatMode") == "CSS1Compat"
    assert page.evaluate("document.documentElement.lang") == "en"
    assert BANNER in page.inner_text("body")
    assert page.locator('meta[name="robots"]').get_attribute("content") == "noindex, nofollow"
    assert page.js_errors == []


def test_demo_link_uses_the_sample_week(browser, base_url):
    page = open_page(browser, base_url + "/prototype/?demo=1")
    page.wait_for_selector("#pb-student")
    page.click('nav [data-portal="student"][data-v="tt"]')
    assert "Week of Mon 30 Nov" in page.locator("#pb-student").inner_text()


def test_project_page_fits_a_phone_and_has_labels(browser, base_url):
    page = open_page(browser, base_url + "/", width=375)
    assert not overflows(page)
    assert a11y_issues(page, "body") == []
