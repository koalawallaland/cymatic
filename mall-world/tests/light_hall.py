"""Plays the Light Hall start to finish at phone and desktop size, headless.
  python3 -m http.server 8769    (repo root)
  THREE_DIR=/path/to/node_modules [SIZES=phone,desk] [OUT=shots] [BASE=http://localhost:8769/] python3 mall-world/tests/light_hall.py"""
import asyncio, os, re
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8769/'); NM = os.environ.get('THREE_DIR', ''); OUT = os.environ.get('OUT'); SIZES = os.environ.get('SIZES', 'phone,desk').split(','); fails = []
def C(name, ok, got=''):
    print('ok  ' if ok else 'FAIL', name, '' if ok else f' -> {got}', flush=True); fails.append(name) if not ok else None
async def cdn(route):
    m = re.search(r'npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', route.request.url.split('?')[0]); f = f'{NM}/{m[1]}/{m[2]}'
    await (route.fulfill(path=f, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if NM and os.path.exists(f) else route.continue_())
async def run(b, size):
    phone = size == 'phone'; c = await b.new_context(viewport={'width': 390, 'height': 844} if phone else {'width': 1280, 'height': 720}, has_touch=phone, is_mobile=phone); await c.route('**/cdn.jsdelivr.net/**', cdn)
    pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    await pg.goto(BASE + 'mall-world/light-hall.html?test'); await pg.wait_for_function('window.__hall', timeout=120000); H = lambda js: pg.evaluate('()=>{const h=window.__hall;' + js + '}'); N = lambda s: f'{size}: {s}'
    async def shot(n):
        if OUT: os.makedirs(OUT, exist_ok=True); await H('h.beat();h.run(.04);h.draw()'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/{size}-{n}.png', timeout=90000)
    tap = pg.tap if phone else pg.click
    await tap('#realBtn'); C(N('the sources open'), await pg.is_visible('#real')); C(N('they fit the screen'), await pg.evaluate("document.querySelector('#real').scrollWidth<=innerWidth")); await shot('real'); await tap('#realClose')
    await tap('#enter'); await H('h.run(1)'); C(N('sits down with one clear next step'), 'sleeping lotus' in await pg.inner_text('#say')); C(N('the bowl waits for all four'), await pg.is_disabled('#keys [data-i="4"]'))
    # a finger on the flower itself, in the 3D room
    p = await H("const v=h.hall.lotus[1].hit.getWorldPosition(new h.hall.lotus[1].g.position.constructor()).project(h.cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]"); await (pg.touchscreen.tap(*p) if phone else pg.mouse.click(*p)); C(N('touching a flower asks it'), await H('return h.g.turn?.i') == 1, await H('return h.g.turn'))
    await H('h.run(7)'); C(N('letting the bar go by costs nothing'), await H('return !h.g.turn && !h.g.awake[1]')); C(N('and says to try again'), 'hear it again' in await pg.inner_text('#say'), await pg.inner_text('#say'))
    for i in range(4):
        await tap(f'#keys [data-i="{i}"]'); await H('h.solve()'); C(N(f'lotus {i} wakes in its own colour'), await H(f'return h.g.awake[{i}]')); await H('h.run(2.5)'); await shot(f'{i + 1}')
    C(N('it saves as you go'), await pg.evaluate("JSON.parse(localStorage.getItem('mw-light-hall')).awake.every(Boolean)")); C(N('the bowl is ready'), await pg.is_enabled('#keys [data-i="4"]')); await tap('#keys [data-i="4"]'); await H('h.solve();h.run(5)'); C(N('one bar together opens the hall'), await H('return h.g.open')); await shot('5-open')
    await H('h.run(3)'); await tap('#keys [data-i="2"]'); C(N('a lotus can rest'), await H('return h.g.muted[2]')); await tap('#keys [data-i="2"]'); C(N('and wake again'), not await H('return h.g.muted[2]'))
    await tap('#menuBtn'); C(N('the menu pauses'), await pg.is_visible('#menu')); C(N('and nothing behind it takes focus'), await pg.evaluate("document.querySelector('#hud').inert")); await tap('#calm'); C(N('gentler lights stay on'), await pg.evaluate("localStorage.getItem('mw-light-hall-calm')") == '1'); await tap('#resume')
    small = await pg.evaluate("[...document.querySelectorAll('#hud button,#top button')].filter(b=>{const r=b.getBoundingClientRect();return r.width<44||r.height<44}).length"); C(N('every button is big enough for a finger'), small == 0, small); C(N('nothing scrolls sideways'), await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    await pg.reload(); await pg.wait_for_function('window.__hall', timeout=120000); C(N('an open hall stays open'), await H('return h.g.open')); C(N('no script errors'), not errs, errs[:3]); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for s in SIZES: await run(b, s)
        await b.close()
    print(f'\n{len(fails)} failed' + (': ' + '; '.join(fails) if fails else '')); raise SystemExit(bool(fails))
asyncio.run(main())
