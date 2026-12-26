"""The Tritone Torus (Bentov lab, instrument 09) at phone and desktop size: play, vote, undo, finish a run, read the circle, join a pretend tally, save.
Usage: python3 mall-world/tests/tritone_torus.py [site-root-url]   (SHOTS=<dir>)"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT, SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/', os.environ.get('SHOTS')
FAKE = "window.__sent=[];window.__tally=async(n,b)=>{__sent.push([n,b]);if(window.__broken)throw Error('down');return {runs:n==='tritone_add'?41:40,added:n==='tritone_add',up:[31,12,20,25,8,19,22,30,17,11,28,21]}}"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for name, w, h in (('phone', 390, 844), ('small', 340, 700), ('desk', 1280, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name != 'desk', is_mobile=name != 'desk', device_scale_factor=2 if name != 'desk' else 1); pg = c.new_page(); errs, outside = [], []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith((ROOT, 'data:', 'blob:')) else None)
        pg.goto(ROOT + 'works/bentov-lab/?test#tritone'); S = '#inst-tritone '; pg.wait_for_selector(S); pg.add_style_tag(content='html{scroll-behavior:auto!important}'); pg.wait_for_timeout(500)
        st = lambda: pg.evaluate('__lab.made.tritone.state()'); B = lambda t: pg.locator(S + 'button:visible').get_by_text(t, exact=True).first; press = lambda t: B(t).click(); shot = lambda n: SHOTS and (pg.wait_for_timeout(200), pg.screenshot(path=f'{SHOTS}/{name}-{n}.png', full_page=True)); heard = lambda: pg.wait_for_function("__lab.made.tritone.state().state==='heard'", timeout=5000); still = lambda: pg.wait_for_function('!__lab.made.tritone.state().turning', timeout=5000)
        assert pg.locator('#keys a').count() == 11 and '09' in pg.inner_text('#key-tritone') and st()['top'] == 'level'; assert B('It went up').is_disabled(); shot('start')
        press('Everyone'); pg.wait_for_timeout(100); assert 'Finish your twelve pairs first' in pg.inner_text(S); press('Your circle'); pg.evaluate(FAKE)
        press('Play the pair'); pg.wait_for_timeout(300); shot('sounding'); heard(); press('It went up'); still(); assert st()['top'] == 'F♯' and st()['n'] == 1; press('Undo'); assert st()['n'] == 0 and st()['top'] == 'level'
        press('Play the pair'); heard(); press('It went down'); still(); assert st()['top'] == 'C'; press('Next pair'); press('Undo'); assert st()['n'] == 0 and st()['state'] == 'ready', st()
        high = {10, 11, 0, 1, 2, 3}
        for i in range(12):
            s = st(); press('Play the pair' if i == 0 else 'Next pair'); heard(); s = st(); assert s['top'] == 'level', s
            up = s['start'] not in high; press('It went up' if up else 'It went down')
            if i == 4: pg.wait_for_timeout(450); shot('turning')
            still(); assert st()['n'] == i + 1
        s = st()['circle']; assert s['clear'] and abs(s['peak'] - .5) < 1e-6, s; assert 'Your circle peaks between C and C♯' in pg.inner_text(S) and 'fewer than 1 of 100' in pg.inner_text(S); shot('circle'); pg.keyboard.press('Space'); pg.wait_for_timeout(100); assert st()['n'] == 12
        pg.evaluate('__broken=true'); press('Add my run to the tally'); pg.wait_for_timeout(100); assert B('Add my run to the tally').is_visible(); pg.evaluate('__broken=false'); press('Add my run to the tally'); pg.wait_for_timeout(150); assert pg.evaluate('__sent.at(-1)') == ['tritone_add', {'p_votes': 'dddduuuuuudd'}], pg.evaluate('__sent'); assert '41 runs so far' in pg.inner_text(S) and pg.locator(S + 'button:visible', has_text='Add my run').count() == 0; shot('everyone')
        press('Save this run'); pg.wait_for_function("Object.values(localStorage).join('').includes('The tritone torus')", timeout=3000)
        assert pg.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0; small = pg.evaluate("[...document.querySelectorAll('#inst-tritone button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).length"); assert small == 0, small
        press('Run it again'); assert st()['n'] == 0; press('Play the pair'); pg.wait_for_timeout(200); pg.evaluate("location.hash='archive'"); pg.wait_for_selector('#inst-archive:not([hidden])'); assert st()['state'] == 'ready'; assert pg.locator('#inst-archive button', has_text='instrument 9').count() == 3
        assert not errs, errs; assert not outside, outside; print('PASS', name, flush=True); c.close()
    b.close()
