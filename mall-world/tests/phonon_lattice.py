"""The Phonon Lattice (Bentov lab, instrument 05), used by hand at phone and desktop size: drag an atom, play patterns, offer packets, name all
three crystals from the light, field report, save. Usage: python3 mall-world/tests/phonon_lattice.py [site-root-url]   (SHOTS=<dir>)"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT, SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/', os.environ.get('SHOTS')
PEAK = dict(diamond=572.6, silicon=547.2, germanium=540.7); NAME = dict(diamond='Diamond', silicon='Silicon', germanium='Germanium')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for name, w, h in (('phone', 390, 844), ('small', 340, 700), ('desk', 1280, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name != 'desk', is_mobile=name != 'desk', device_scale_factor=2 if name != 'desk' else 1); pg = c.new_page(); errs, outside = [], []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith((ROOT, 'data:', 'blob:')) else None)
        pg.goto(ROOT + 'works/bentov-lab/?test#phonon'); S = '#inst-phonon '; pg.wait_for_selector(S); shot = lambda n, full=False: SHOTS and pg.screenshot(path=f'{SHOTS}/{name}-{n}.png', full_page=full)
        st = lambda: pg.evaluate('__lab.made.phonon.state()'); button = lambda t: pg.locator(S + 'button:visible', has_text=t).first; say = lambda: pg.inner_text(S + '.say'); rd = lambda i: pg.locator(S + 'dl.read:visible dd').nth(i).inner_text(); press = lambda t: (button(t).click(), pg.wait_for_timeout(120))
        assert pg.locator('#keys a').count() == 12
        cv = pg.locator(S + 'canvas').first; cv.scroll_into_view_if_needed(); bx = cv.bounding_box(); x = bx['x'] + 30 + (bx['width'] - 60) * 3 / 9; y = bx['y'] + bx['height'] * .5
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y - 60, steps=6); pg.wait_for_timeout(80); shot('drag'); pg.mouse.up(); pg.wait_for_timeout(250)
        assert 'patterns at once' in say(), say(); assert st()['voices'] > 3; shot('pluck', True)
        press('Pluck the middle'); pg.locator(S + 'input[type=range]:visible').nth(1).fill('8'); press('Play one pattern'); assert 'against its neighbors' in say() and st()['voices'] == 1; assert rd(0) == '39.3 trillion Hz' and rd(2) == '35 octaves', (rd(0), rd(2)); shot('top')
        press('Sound: on'); press('Play one pattern'); assert st()['voices'] == 0; press('Sound: off')
        press('Count the packets'); assert st()['n'] == 1; assert rd(2).startswith('1.1%') or rd(2).startswith('1.0%'), rd(2); press('Offer half a packet'); pg.wait_for_timeout(700); assert st()['n'] == 1 and 'no rung halfway' in say()
        for _ in range(2): press('Offer one packet'); pg.wait_for_timeout(600)
        assert st()['n'] == 3, st()['n']; shot('packets', True)
        for _ in range(3): press('Take one out'); pg.wait_for_timeout(600)
        assert st()['n'] == 0; press('Take one out'); assert 'already empty' in say()
        press('Shine light on it'); press('Diamond ·'); assert 'Send some light first' in say(); seen = set()
        for turn in range(12):
            k = st()['hid']; [press('Send green light') for _ in range(3)]; pg.wait_for_timeout(500); pg.locator(S + 'input[type=range]:visible').first.fill(f'{round(PEAK[k] / .2) * .2:.1f}')
            if not seen: shot('light', True); wrong = next(q for q in PEAK if q != k); press(NAME[wrong] + ' ·'); assert 'would put its small peak at' in say() and not st()['solved'], say()
            press(NAME[k] + ' ·'); assert st()['solved'] and say().startswith('Yes, ' + k), say(); seen.add(k)
            if len(seen) == 1: press('Not sure yet'); press('Into one packet'); pg.wait_for_timeout(200); shot('report', True)
            if len(seen) == 3: break
            press('Another crystal'); assert not st()['solved'] and st()['sent'] == 0
        assert len(seen) == 3, seen; b2 = pg.locator(S + 'canvas').nth(1); b2.scroll_into_view_if_needed(); q = b2.bounding_box(); pg.mouse.click(q['x'] + 14 + (q['width'] - 28) * (550 - 495) / 85, q['y'] + 90); assert abs(st()['read'] - 550) < .5, st()['read']
        press('Save this result'); pg.wait_for_timeout(200); assert pg.evaluate("Object.values(localStorage).join('').includes('Crystal read by light')"), 'nothing saved'
        wide = pg.evaluate('document.documentElement.scrollWidth-innerWidth'); assert wide <= 0, wide; small = pg.evaluate("[...document.querySelectorAll('#inst-phonon button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).length"); assert small == 0, small
        pg.evaluate("location.hash='archive'"); pg.wait_for_selector('#inst-archive:not([hidden])'); pg.locator('#inst-archive button', has_text='Sound and light').click(); assert pg.locator('#inst-archive .list > li').count() == 13; assert pg.locator('#inst-archive button', has_text='instrument 5').count() == 8
        for i in ('pendulum', 'heart', 'head', 'chamber', 'phonon', 'gateway', 'time'): pg.evaluate(f"location.hash='{i}'"); pg.wait_for_selector(f'#inst-{i}:not([hidden])')
        assert not errs, errs; assert not outside, outside; print('PASS', name, flush=True); c.close()
    b.close()
