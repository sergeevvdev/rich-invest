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
        assert el('#phases input[type="checkbox"]').count()==0
        assert all(el(f'#B{phase}').input_value()=='55 000' for phase in [1,2,3])
        el('#B1').fill('0')
        assert before!=content('#highlights')
        el('#B1').fill('')
        assert before==content('#highlights')
        el('#B1').press('Tab')
        assert el('#B1').input_value()=='55 000'
        el('#B1').fill('0')
        el('#B2').fill('20 000')
        el('#income_prepay').click()
        assert el('#B1').input_value()=='0'
        el('input[name="0"][value=c]').check()
        assert el('#custom-active').is_visible()
        el('#schedule summary').click()
        el('tbody tr').first.wait_for()
        assert el('tbody tr').count()==360
        assert el('#table thead th').count()==8
        assert '46165,00₽' in content('#table tbody tr:first-child')
        el('#table-columns').click()
        assert el('#table thead th').count()==17
        assert '37753,92₽' in content('#table tbody tr:first-child')
        assert el('#table tbody summary').inner_text()=='Погашение'
        el('#table-columns').click()
        assert el('#table thead th').count()==8
        fits()
        graph=el('#chart svg')
        for month, expected in [(14, '1 год 2 мес.'), (66, '5 лет 6 мес.')]:
            x = graph.locator('polyline').first.evaluate(
                '(line, month) => line.points.getItem(month).x', month
            )
            graph.hover(position={'x':x,'y':80})
            assert el('#tip').inner_text().splitlines()[0]==expected
        graph.press('Home')
        assert 'Начало' in content('#tip')
        graph.press('ArrowRight')
        assert el('#tip').inner_text().splitlines()[0]=='1 мес.'
        page.reload()
        assert el('#config').get_attribute('open') is None
        assert el('#B1').input_value()=='0'
        assert el('#B2').input_value()=='20 000'
        el('#B').fill('60 000')
        assert el('#B3').input_value()=='60 000'
        assert el('#B1').input_value()=='0'
        assert el('#B2').input_value()=='20 000'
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
        assert el('#tip').inner_text().splitlines()[0]=='1 мес.'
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
