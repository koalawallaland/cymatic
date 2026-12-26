"""The Sealed Engines (Bentov lab, instrument 10) at phone and desktop size: answer all fourteen, hear both sounds, reload, save, start over.
Usage: python3 mall-world/tests/sealed_engines.py [site-root-url]   (SHOTS=<dir>)"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT, SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/', os.environ.get('SHOTS')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for name, w, h in (('phone', 390, 844), ('small', 340, 700), ('desk', 1280, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name != 'desk', is_mobile=name != 'desk', device_scale_factor=2 if name != 'desk' else 1); pg = c.new_page(); errs, outside = [], []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith((ROOT, 'data:', 'blob:')) else None)
        S = '#inst-engines '; pg.goto(ROOT + 'works/bentov-lab/?test#engines'); pg.wait_for_selector(S); pg.add_style_tag(content='html{scroll-behavior:auto!important}'); pg.wait_for_timeout(400)
        st = lambda: pg.evaluate('__lab.made.engines.state()'); B = lambda t: pg.locator(S + 'button:visible').get_by_text(t, exact=True).first; shot = lambda n: SHOTS and (pg.wait_for_timeout(150), pg.locator(S).screenshot(path=f'{SHOTS}/{name}-{n}.png'))
        fits = lambda: pg.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0
        assert pg.locator('#keys a').count() == 12 and '10' in pg.inner_text('#key-engines') and pg.locator(S + '.ending').is_hidden(); ans = st()['answers']; assert len(ans) == 14
        for i in range(14):
            assert 'Sealed' in pg.inner_text(S + '.cap') and fits(), i; shot(f'{i + 1:02}')
            if pg.locator(S + '.capsule > button').first.is_visible(): pg.locator(S + '.capsule > button').first.click(); pg.wait_for_timeout(150)
            pg.locator(S + '.opts button').nth(ans[i] if i != 6 else 0).click(); assert st()['picks'][str(i)] == (ans[i] if i != 6 else 0) and ('Not this time' if i == 6 else 'Yes.') in pg.inner_text(S + '.told'); assert pg.locator(S + '.opts button').first.is_disabled()
            pg.wait_for_timeout(700); box = pg.locator(S + 'button.go:visible').first.bounding_box(); assert box['y'] >= 0 and box['y'] + box['height'] <= h, (i, box)
            if i in (6, 7, 8, 13): shot(f'{i + 1:02}-open')
            if i == 3: pg.reload(); pg.wait_for_selector(S); assert st()['i'] == 3 and st()['n'] == 4; B('Back').click(); assert st()['i'] == 2; B('Next capsule').click()
            pg.keyboard.press('Enter') if i == 4 else B('See what ties them together' if i == 13 else 'Next capsule').click(); pg.wait_for_timeout(30)
        s = st(); assert s['over'] and s['right'] == 13 and s['ghost'] == 0 and s['quit'] == 0, s; assert '13 of 14' in pg.inner_text(S) and '99.5%' in pg.inner_text(S) and 'You always knew' in pg.inner_text(S) and fits(); shot('end')
        B('Save my score').click(); pg.wait_for_function("Object.values(localStorage).join('').includes('The sealed engines')", timeout=3000)
        assert pg.evaluate("[...document.querySelectorAll('#inst-engines button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).length") == 0
        B('Start over').click(); assert st()['n'] == 0 and not st()['over']; B('Skip to the ending (gives answers away)').click(); assert pg.locator(S + '.ending').is_visible() and 'haven’t opened a capsule' in pg.inner_text(S)
        pg.evaluate("location.hash='archive'"); pg.wait_for_selector('#inst-archive:not([hidden])'); assert pg.locator('#inst-archive button', has_text='instrument 10').count() == 2
        pg.evaluate("localStorage.setItem('bentov-engines','{\"i\":99,\"picks\":{\"0\":7,\"zz\":1}}')"); pg.goto(ROOT + 'works/bentov-lab/?test&again#engines'); pg.wait_for_selector(S); assert st()['n'] == 0 and st()['i'] == 13
        assert not errs, errs; assert not outside, outside; print('PASS', name, flush=True); c.close()
    b.close()
