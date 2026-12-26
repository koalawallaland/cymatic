"""The Doubling Chain (Bentov lab, instrument 08), used by hand at phone and desktop size: play it, break it, mend it, read every slip, the peaks and the beat.
Usage: python3 mall-world/tests/doubling_chain.py [site-root-url]   (SHOTS=<dir>)"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT, SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/', os.environ.get('SHOTS')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for name, w, h in (('phone', 390, 844), ('small', 340, 700), ('desk', 1280, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name != 'desk', is_mobile=name != 'desk', device_scale_factor=2 if name != 'desk' else 1); pg = c.new_page(); errs, outside = [], []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith((ROOT, 'data:', 'blob:')) else None)
        pg.goto(ROOT + 'works/bentov-lab/?test#chain'); S = '#inst-chain '; pg.wait_for_selector(S); pg.add_style_tag(content='html{scroll-behavior:auto!important}'); pg.wait_for_timeout(400)
        shot = lambda n: SHOTS and (pg.wait_for_timeout(150), pg.screenshot(path=f'{SHOTS}/{name}-{n}.png', full_page=True)); st = lambda: pg.evaluate('__lab.made.chain.state()'); press = lambda t: (pg.locator(S + 'button:visible').get_by_text(t, exact=True).first.click(), pg.wait_for_timeout(50)); say = lambda: pg.locator(S + '.say:visible').first.inner_text(); rd = lambda i: pg.locator(S + 'dl.read:visible dd').nth(i).inner_text(); saved = lambda t: (press('Save this result'), pg.wait_for_function("t=>Object.values(localStorage).join('').includes(t)", arg=t, timeout=3000))
        assert pg.locator('#keys a').count() == 11 and '08' in pg.inner_text('#key-chain') and pg.inner_text('#key-archive').startswith('11')
        press('Next broken line'); s = st(); assert (s['n'], s['rest'], s['loop']) == (18, 60, 6), s; assert '1,310,720' in say() and '1,000 too high' in say(), say(); shot('slip')
        press('Next broken line'); s = st(); assert (s['n'], s['rest'], s['loop']) == (19, 4, 18) and 'long pattern is back' in say(), (s, say())
        for k, t in ((80, 'A digit has gone missing'), (81, 'Should be 12,098,943,'), (82, '200,000,000 too low'), (85, 'This line is right')): pg.locator(S + 'input[aria-label="Line"]').fill(str(k)); assert t in say(), (k, say())
        press('First slip only'); assert st()['loop'] == 6 and st()['bad'] == 1; press('No slips'); assert st()['bad'] == 0; press('Next broken line'); assert 'no broken lines' in pg.inner_text('#toast')
        press('Make your own'); pg.locator(S + 'input[aria-label="Line"]').fill('18')
        for t, L in (('+1', 6), ('+10', 6), ('+100', 6), ('+1,000', 6), ('+3', 18), ('−1,000', 18)): press(t); assert st()['loop'] == L, (t, st())
        press('+1,000'); press('Put it right'); assert st()['bad'] == 2; shot('mine')
        press('As printed'); pg.locator(S + 'input[aria-label="Line"]').fill('1'); press('Play'); pg.wait_for_timeout(1500); s = st(); assert s['playing'] and 3 <= s['n'] <= 8, s; press('Stop'); assert not st()['playing']; saved('The doubling chain')
        press('Side by side'); assert st()['roots'] == [7, 7, 7], st(); press('Next line'); assert st()['roots'] == [5, 6, 6]; shot('beside'); press('Next line'); assert st()['roots'] == [1, 3, 4] and 'drops back to 4' in say(), (st(), say()); pg.locator(S + 'input[aria-label="Line to compare"]').fill('90'); assert st()['roots'][2] == 9 and 'line 88' in say(), say(); shot('nines'); press('Play'); pg.wait_for_timeout(1200); assert st()['rolling'] and st()['m'] > 90; press('Every broken line'); assert not st()['rolling']
        assert pg.locator(S + '.slips li').count() == 21; shot('list')
        press('The prism'); assert rd(1) == '0.00' and rd(2) == '0.08', (rd(1), rd(2)); shot('prism'); press('Six random numbers'); press('The six from the post'); saved('Peaks in six numbers')
        press('The breath'); assert (rd(0), rd(1), rd(2)) == ('4.10 s', '2.05 s', '4.10 s'), (rd(0), rd(1), rd(2)); press('Hear it'); pg.wait_for_timeout(300); assert st()['sounding']; shot('breath'); press('The posts’ 0.256'); assert rd(0) == '3.91 s'; press('One in each ear'); assert st()['sounding']; saved('Two close tones')
        assert pg.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0; small = pg.evaluate("[...document.querySelectorAll('#inst-chain button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).length"); assert small == 0, small
        pg.evaluate("location.hash='archive'"); pg.wait_for_selector('#inst-archive:not([hidden])'); assert not st()['sounding']; pg.locator('#inst-archive button', has_text='Number codes').click(); assert pg.locator('#inst-archive .list > li').count() == 5 and pg.locator('#inst-archive button', has_text='instrument 8').count() == 4; shot('archive')
        for i in ('pendulum', 'heart', 'head', 'chamber', 'phonon', 'gateway', 'code', 'chain', 'tritone', 'time'): pg.evaluate(f"location.hash='{i}'"); pg.wait_for_selector(f'#inst-{i}:not([hidden])')
        assert not errs, errs; assert not outside, outside; print('PASS', name, flush=True); c.close()
    b.close()
