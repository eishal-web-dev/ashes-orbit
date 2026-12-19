"""Start python -m http.server 8012 --directory dist first. Requires Playwright."""
from playwright.sync_api import sync_playwright

with sync_playwright() as driver:
    browser = driver.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto("http://localhost:8012")
    page.click("#detect")
    page.locator("[data-review]").first.select_option(label="Rejected")
    page.locator("[data-review]").nth(1).select_option(label="Keep for review")
    page.click("#next")
    snapshot = """() => [frames[0].p[123],current,candidates,shifts,scanSettings,tracks.length]"""
    before = page.evaluate(snapshot)
    page.click(".savedLab summary")
    page.fill("#saveName", "Night 1")
    page.click("#saveLab")
    page.wait_for_function("document.querySelector('#savedList').value.endsWith('Night 1')")
    page.reload()
    page.click(".savedLab summary")
    page.click("#openLab")
    page.wait_for_function("scanDone")
    assert page.evaluate(snapshot) == before
    page.click("#deleteLab")
    page.wait_for_function("!document.querySelector('#savedList').value")
    assert page.evaluate(snapshot) == before
    assert not errors, errors
    print("Review survived reload and deletion of saved copy")
    browser.close()
