from playwright.sync_api import sync_playwright
import re, os

url = os.getenv('APP_URL','http://127.0.0.1:5173')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width in [1440,360]:
        page = browser.new_page(viewport={'width': width, 'height': 970})
        page.set_default_timeout(3000)
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
        page.goto(url)
        el = page.locator
        def content(selector):
            return re.sub(r'\s','',el(selector).inner_text())
        def fits():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        assert '113665720,23₽' in content('#highlights')
        assert 'раньшеобычногографика' in content('#highlights')
        assert el('#config').get_attribute('open') is None
        assert el('#custom').is_visible()
        assert el('#presets').bounding_box()['y'] < el('#parameters').bounding_box()['y']
        if width == 360:
            assert el('#highlights').bounding_box()['y'] < el('#parameters').bounding_box()['y']
        fits()
        el('#capital_growth').click()
        assert el('#example-guide').is_visible()
        before=content('#highlights')
        el('#custom').press('Enter')
        el('#inherit1').uncheck()
        el('#B1').fill('0')
        assert before!=content('#highlights')
        el('#income_prepay').click()
        assert el('#B1').input_value()=='0'
        el('input[name="0"][value=c]').check()
        assert el('#custom-active').is_visible()
        el('#schedule summary').click()
        el('tbody tr').first.wait_for()
        assert el('tbody tr').count()==360
        fits()
        graph=el('#chart svg')
        graph.hover()
        assert el('#tip').is_visible()
        graph.press('Home')
        assert 'Начало' in content('#tip')
        graph.press('ArrowRight')
        assert 'Месяц1' in content('#tip')
        page.reload()
        assert el('#config').get_attribute('open') is None
        assert el('#B1').input_value()=='0'
        for i in [1,2,3]:
            el('.tabs button').nth(i).click()
            fits()
        el('#P').fill('500')
        assert el('#warning').is_visible() and not el('#output').is_visible()
        el('#P').fill('')
        page.reload()
        assert el('#P').input_value()==''
        el('#P').fill('46 165')
        el('#unit').select_option('months')
        el('#H').fill('1')
        el('#y').fill('0')
        el('#B').fill('0')
        el('.tabs button').last.click()
        assert 'равен0₽' in content('#chart')
        assert 'Недостигнута' in content('#highlights')
        el('.tabs button').nth(1).click()
        graph.press('Home')
        assert 'Месяц1' in content('#tip')
        el('#D').fill('0')
        el('#P').fill('0')
        assert 'Ипотекаужепогашена' in content('#highlights')
        page.on('dialog',lambda dialog:dialog.accept())
        el('#reset').click()
        assert page.evaluate('localStorage.length')==0
        assert '113665720,23₽' in content('#highlights')
        assert el('#example-guide').is_visible()
        el('a[href="#parameters"]').press('Enter')
        assert page.evaluate('document.activeElement.id') == 'parameters'
        if width == 360:
            el('a[href="#overview"]').press('Enter')
            assert page.evaluate('document.activeElement.id') == 'overview'
        assert not errors,errors
        print(width,'OK')
        page.close()
    browser.close()
