"""Plays the Pendulum Room by following its own prompts, then walks to every case.
Usage: THREE_DIR=.../node_modules python3 mall-world/tests/bentov_room.py [site-root-url]   (SHOTS=<dir>)"""
import os, re, sys
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/'
NM, SHOTS = os.environ.get('THREE_DIR'), os.environ.get('SHOTS')
def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    for name, w, h in (('phone', 390, 844), ('desk', 1280, 860)):
        c = b.new_context(viewport=dict(width=w, height=h), ignore_https_errors=True); pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type in ('error', 'warning') and '3D' in m.text and errs.append(m.text))
        if NM: pg.route('**/cdn.jsdelivr.net/**', local)
        shot = lambda n: SHOTS and pg.screenshot(path=f'{SHOTS}/room-{name}-{n}.png')
        pg.goto(ROOT + 'mall-world/bentov-room.html?test'); pg.wait_for_function('window.__room'); pg.wait_for_selector('#load', state='detached', timeout=60000); pg.wait_for_timeout(1500); shot('0-dark')
        assert pg.evaluate('__room.state.state') == 'wait'; pg.click('#quiet'); presses = 0
        while (a := pg.evaluate('__room.advice()')) and presses < 60:
            pg.locator('#bobs button').nth(a['i']).click(); pg.click('#longer' if a['fast'] else '#shorter'); presses += 1
        assert a is None and presses > 3, presses; shot('1-close')
        pg.evaluate("for(let i=0;i<3000&&__room.state.state==='play';i++)__room.step(.02)"); st = pg.evaluate('__room.state'); assert st['state'] == 'open', st
        pg.wait_for_timeout(9000); shot('2-open')
        for i in range(5):
            pg.click('#next'); pg.wait_for_timeout(5000 if SHOTS else 200); shot(f'3-case{i}')
        assert pg.get_attribute('#use', 'href').endswith('#archive'); assert pg.is_disabled('#next')
        pg.reload(); pg.wait_for_function('window.__room'); assert pg.evaluate('__room.state.state') == 'open', 'the room stays unlocked'
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'); d = pg.evaluate('window.__THREE_GAME_DIAGNOSTICS__'); print(name, 'solved in', presses, 'presses', d, 'errors', errs); assert not errs
    b.close()
