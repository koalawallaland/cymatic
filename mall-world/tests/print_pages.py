"""Print pages used by hand at phone and desktop size: Room Portrait looks and saving, the Chapter I keepsake (save untouched), Sky Reading.
Usage: python3 mall-world/tests/print_pages.py [site-root-url]"""
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/'
RUN = {'mw-morning-sidequests-v1': {'caches': [0, 1, 2]}, 'mw-drone-workbench-v1': {'seated': [f'part {i}' for i in range(10)], 'checked': True}, 'mw-opening': {'step': 'wire', 'got': ['inverter', 'cable', 'fuse']}, 'mw-bloom': {'street': 1, 'atrium': 1, 'hotel': 1}, 'mw-found-teeth': {'found': list(range(12)), 'claims': 3, 'visits': 3, 'cams': list(range(7))}, 'mw-eyes-above-survey-v1': {'version': 1, 'street': 'Lantern Lane'}, 'mw-lantern-lane-v1': {'version': 1, 'restored': True}, 'mw-depths': {'loops': 2, 'exits': 3, 'ended': True}, 'mallworld-progress': {'reaperAlly': True, 'angelBoss': 'defeated'}}
DUMP = "JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))"
def finished(d):  # a download that finished with real bytes in it
    path = d.value.path(); assert path and os.path.getsize(path) > 1000, d.value.suggested_filename; return d.value.suggested_filename
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for name, w, h in (('phone', 390, 844), ('desk', 1360, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name == 'phone', accept_downloads=True); pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); js = pg.evaluate
        def check(page):
            assert js('document.documentElement.scrollWidth - innerWidth') <= 0, f'{name} {page} scrolls sideways'; assert not errs, (page, errs)
        # Room Portrait: every paper is drawn on the proof, and saving names the paper
        pg.goto(ROOT + 'works/room-portrait/?test'); pg.wait_for_function('window.__room'); pg.locator('button', has_text='Simplest').first.click()
        looks = pg.locator('[data-look]'); ids = [looks.nth(i).get_attribute('data-look') for i in range(looks.count())]; assert len(ids) >= 2, ids
        for i, look in enumerate(ids):
            looks.nth(i).click(); pg.wait_for_function("id => document.querySelector('[data-el=proof]').dataset.look === id", arg=look)
        with pg.expect_download() as d: pg.locator('[data-el=save]').click()
        fn = finished(d); assert fn.startswith('room-portrait-') and fn.endswith(f'-{ids[-1]}.png'), fn
        check('room-portrait')
        # Chapter I keepsake: the sample first, then a saved run, and the save is never written back
        pg.goto(ROOT + 'mall-world/keepsake.html?test'); pg.wait_for_function('window.__keep'); assert js('window.__keep.sample') is True
        pg.evaluate('run => { for (const [k, v] of Object.entries(run)) localStorage.setItem(k, JSON.stringify(v)); }', RUN); seeded = js(DUMP)
        pg.reload(); pg.wait_for_function('window.__keep'); assert js('window.__keep.sample') is False, 'a saved run is still shown as a sample'
        with pg.expect_download() as d: pg.locator('[data-el=save]').click()
        assert finished(d).startswith('after-closing-chapter-one-'), d.value.suggested_filename
        assert js(DUMP) == seeded, 'the keepsake changed the save'
        check('keepsake')
        # Sky Reading: a time with no birth time, a place that is not on the list, a long reading, and the wheel
        pg.goto(ROOT + 'works/sky-reading/?test'); pg.wait_for_function('window.__sky && window.__sky.chart')
        pg.select_option('[data-el=city]', 'London'); pg.fill('[data-el=date]', '2000-01-01'); pg.fill('[data-el=time]', '12:00')
        assert js('window.__sky.chart.list[0].sign') == 'Capricorn', js('window.__sky.chart.list[0].sign')
        pg.check('[data-el=unknown]'); assert js('window.__sky.chart.ring') is None
        pg.select_option('[data-el=city]', value=''); pg.wait_for_function("document.querySelector('[data-el=problem]').textContent.length > 0")
        assert pg.is_disabled('[data-el=save]'), 'save should be off with bad coordinates'
        pg.fill('[data-el=lat]', '25.03'); pg.fill('[data-el=lon]', '121.57'); pg.fill('[data-el=zone]', 'Asia/Taipei')
        pg.wait_for_function("document.querySelector('[data-el=problem]').textContent === ''"); assert not pg.is_disabled('[data-el=save]')
        pg.fill('[data-el=words]', ('The sky is wide and slow, and the planets keep their own time. ' * 60)[:3000]); pg.wait_for_timeout(400)
        assert js("document.querySelector('[data-el=words]').value.length") == 3000
        wheel = pg.locator('[data-el=wheel]'); wheel.scroll_into_view_if_needed(); s = js('window.__sky.spots[0]'); bx = wheel.bounding_box()
        pg.mouse.click(bx['x'] + s['x'], bx['y'] + s['y']); assert js('window.__sky.picked') == s['name'], (s, js('window.__sky.picked'))
        with pg.expect_download() as d: pg.locator('[data-el=save]').click()
        assert finished(d).startswith('sky-reading-'), d.value.suggested_filename
        check('sky-reading')
        print('PASS', name, flush=True); c.close()
    b.close()
