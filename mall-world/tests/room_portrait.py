"""Room Portrait used by hand at phone and desktop size: sizes, rooms, dragging the pearl, tones, sound, views, saving, links.
Usage: python3 mall-world/tests/room_portrait.py [site-root-url]   (SHOTS=<dir>)"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT, SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/', os.environ.get('SHOTS')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for name, w, h in (('phone', 390, 844), ('desk', 1360, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name == 'phone', device_scale_factor=2 if name == 'phone' else 1, accept_downloads=True); pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(ROOT + 'works/room-portrait/?test'); pg.wait_for_function('window.__room'); js = pg.evaluate; E = lambda k: pg.locator(f'[data-el="{k}"]'); btn = lambda t: pg.locator('button', has_text=t).first
        shot = lambda n, full=False: SHOTS and pg.screenshot(path=f'{SHOTS}/{name}-{n}.png', full_page=full)
        pg.wait_for_timeout(8500); assert E('low').inner_text().startswith('43 Hz'), E('low').inner_text(); pg.mouse.move(0, 0); shot('open', True)
        btn('Simplest').click(); assert js('__room.live.length') == 3; btn('Two by three').click(); btn('Simplest').click(); assert 'same loop' in E('verdict').inner_text(); pg.wait_for_timeout(7000); E('canvas').scroll_into_view_if_needed(); shot('loop')
        btn('Bedroom').click(); btn('Long exposure').click(); pg.wait_for_timeout(500); E('canvas').scroll_into_view_if_needed(); shot('long')
        box = E('canvas').bounding_box(); pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.mouse.down(); pg.mouse.move(box['x'] + box['width'] * .3, box['y'] + box['height'] * .35, steps=6); pg.mouse.up(); at = js('[...__room.at]'); assert at[0] < .45 and at[1] < .5, at; pg.wait_for_timeout(300); shot('moved')
        E('play').click(); pg.wait_for_timeout(500); assert 'octave' in E('say').inner_text(); assert js('__room.voices.filter(v=>v.g.gain.value>.01).length') > 2; btn('In the middle').click(); btn('Simplest').click(); pg.wait_for_timeout(500); assert 'Nothing to hear' in E('say').inner_text(); btn('In a corner').click(); pg.wait_for_timeout(500); assert js('__room.voices.filter(v=>v.g.gain.value>.02).length') == 3
        E('real').check(); assert 'true pitch' in E('say').inner_text(); E('play').click(); assert E('play').get_attribute('aria-pressed') == 'false'
        E('all').click(); btn('In the middle').click(); [btn(t).click() or pg.wait_for_timeout(150) for t in ('The long side', 'The end', 'Above')]
        btn('Hallway').click(); pg.wait_for_timeout(500); assert 'back and forth' in E('verdict').inner_text(), E('verdict').inner_text(); E('canvas').scroll_into_view_if_needed(); shot('hall'); btn('Bedroom').click(); [pg.locator('[data-el="tones"] button').nth(i).click() for i in range(10) if i != 2]; btn('Fading').click(); pg.wait_for_timeout(800); E('canvas').scroll_into_view_if_needed(); shot('one'); E('all').click()
        pg.fill('#side-0', '20'); pg.press('#side-0', 'Tab'); assert '#20x10.5x8ft' in pg.url, pg.url; btn('meters').click(); assert pg.input_value('#side-0') == '6.1'
        with pg.expect_download() as d: btn('Save the portrait').click()
        d.value.save_as(f'{SHOTS or "/tmp"}/{name}-print.png'); assert 'room-portrait-6.1' in d.value.suggested_filename
        pg.goto(ROOT + 'works/room-portrait/?test#4x3x2.4m'); pg.reload(); pg.wait_for_function('window.__room'); assert js('__room.size.join()') == '4,3,2.4'
        assert js('document.documentElement.scrollWidth-innerWidth') <= 0; assert not errs, errs; print('PASS', name, flush=True); c.close()
    b.close()
