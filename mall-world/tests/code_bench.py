"""The Code Bench (Bentov lab, instrument 07), used by hand at phone and desktop size: slide the wall, judge the fog, two observers with swaps,
bend the cortex, open 24 seals, save each. Usage: python3 mall-world/tests/code_bench.py [site-root-url]   (SHOTS=<dir>)"""
import hashlib, os, sys
from playwright.sync_api import sync_playwright
ROOT, SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/', os.environ.get('SHOTS')
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h in (('phone', 390, 844), ('small', 340, 700), ('desk', 1280, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name != 'desk', is_mobile=name != 'desk', device_scale_factor=2 if name != 'desk' else 1); pg = c.new_page(); errs, outside = [], []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith((ROOT, 'data:', 'blob:')) else None)
        pg.goto(ROOT + 'works/bentov-lab/?test#code'); S = '#inst-code '; pg.wait_for_selector(S); pg.add_style_tag(content='html{scroll-behavior:auto!important}'); pg.wait_for_timeout(500)
        shot = lambda n: SHOTS and pg.screenshot(path=f'{SHOTS}/{name}-{n}.png', full_page=True); st = lambda: pg.evaluate('__lab.made.code.state()'); press = lambda t: (pg.locator(S + 'button:visible', has_text=t).first.click(), pg.wait_for_timeout(40)); say = lambda: pg.locator(S + '.say:visible').first.inner_text(); rd = lambda i: pg.locator(S + 'dl.read:visible dd').nth(i).inner_text(); saved = lambda t: (press('Save this result'), pg.wait_for_function("t=>Object.values(localStorage).join('').includes(t)", arg=t, timeout=3000))
        assert pg.locator('#keys a').count() == 10 and 'Code Bench' in pg.inner_text('#key-code'); assert rd(0) == '0.74′' and abs(float(rd(1)) - 1) < .1, (rd(0), rd(1))
        q = pg.locator(S + 'canvas:visible').bounding_box(); pg.mouse.move(q['x'] + 100, q['y'] + 100); pg.mouse.down(); pg.mouse.move(q['x'] + 160, q['y'] + 100, steps=4); pg.mouse.up(); assert pg.locator(S + 'output:visible').first.inner_text() == '60 right'; shot('light'); saved('Laser speckle')
        press('In the fog'); press('Save this result'); assert 'Finish all' in pg.inner_text('#toast')
        shot('fog'); keys = pg.locator(S + '.glyphs:visible button'); press('Just fog' if not st()['fog']['real'][0] else 'It’s there'); assert keys.nth(5).is_disabled() and st()['fog']['said'] == 1; press('Start again')
        for i in range(60): press('It’s there' if st()['fog']['real'][i] or i % 4 == 0 else 'Just fog')
        assert rd(1) == '15 of 15' and rd(0) == 'Done', (rd(0), rd(1)); assert pg.evaluate('document.activeElement.className') == 'say'; shot('fog-done'); saved('Glyph in the fog')
        press('Two observers'); cv = pg.locator(S + 'canvas:visible')
        for f in range(12):
            cv.scroll_into_view_if_needed(); d = st()['duo']; k = d['order'][d['i']] if d['turn'] else d['i']; off = .3 if d['turn'] and d['swap'][k] else 0; q = cv.bounding_box(); s = min(q['width'], q['height']) - 16; x0, y0 = q['x'] + (q['width'] - s) / 2, q['y'] + (q['height'] - s) / 2
            for j in range(3): pg.mouse.click(x0 + s * (.15 + .2 * j + off), y0 + s * (.65 - .2 * j + off * .9))
            if f == 0:
                shot('pair'); press('Take one back'); cv.focus(); pg.keyboard.press('ArrowLeft'); pg.keyboard.press('Enter'); assert len(st()['duo']['marks'][0][0]) == 3; press('Take one back'); cv.scroll_into_view_if_needed(); y0 += cv.bounding_box()['y'] - q['y']; pg.mouse.click(x0 + s * .55, y0 + s * .25)
            press(['Next field', 'Hand it over', 'Show the swaps'][0 if f % 6 < 5 else 1 + f // 6])
        assert rd(0) == '100 of 100' and rd(2) == '1 of 20' and '1 time in 20' in say(), (rd(0), rd(1), rd(2), say()); pg.wait_for_timeout(150); shot('pair-done'); saved('Two observers')
        press('In the brain')
        for t in ('Tunnel', 'Spiral', 'Rays', 'Cobweb', 'Honeycomb'): press(t); pg.wait_for_timeout(150)
        shot('brain'); press('Let it drift'); pg.wait_for_timeout(400); press('Let it drift'); saved('Waves on the cortex')
        press('Sealed glyphs'); pg.wait_for_function("__lab.made.code.state().sealed"); keys = pg.locator(S + '.glyphs:visible button')
        for i in range(24):
            z = st()['sealed']; assert hashlib.sha256(z['words'].encode()).hexdigest() == z['print'] and z['print'] in pg.locator(S + '.seal:visible').first.inner_text(); keys.nth(i % 8).click(); pg.wait_for_function('n=>{const s=__lab.made.code.state();return s.log.length>n&&(n>22||s.sealed.print)}', arg=i)
            if i == 9: shot('sealed')
            pg.wait_for_timeout(30)
        n = sum(a == g for a, g in st()['log']); assert rd(0) == str(n) and 'Luck alone' in say(), say(); shot('sealed-done'); saved('Sealed glyphs')
        pg.locator(S + 'summary').click(); shot('four')
        assert pg.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0; small = pg.evaluate("[...document.querySelectorAll('#inst-code button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).length"); assert small == 0, small
        pg.evaluate("location.hash='archive'"); pg.wait_for_selector('#inst-archive:not([hidden])'); pg.locator('#inst-archive button', has_text='Laser code').click(); assert pg.locator('#inst-archive .list > li').count() == 4 and pg.locator('#inst-archive button', has_text='instrument 7').count() == 4
        for i in ('pendulum', 'heart', 'head', 'chamber', 'phonon', 'gateway', 'code', 'time'): pg.evaluate(f"location.hash='{i}'"); pg.wait_for_selector(f'#inst-{i}:not([hidden])')
        assert not errs, errs; assert not outside, outside; print('PASS', name, flush=True); c.close()
    b.close()
