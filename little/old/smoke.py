"""Browser integration test. Requires Playwright for Python and system Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 640, 'height': 360})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http://localhost/**', lambda route: route.fulfill(
        path='smoke.html', content_type='text/html'))
    page.goto('http://localhost/')
    events = page.evaluate('walkTest()')
    browser.close()
    print(*events, sep='\n')
    assert not errors, errors
    assert events[-2] == '18 phone' and 'Главное меню' in events[-1]
    Path('smoke.html').unlink()
