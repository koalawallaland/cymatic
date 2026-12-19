"""Plays the Council Room (edelweiss.html) at phone and desktop size: a real held hand, a pushing hand, the keyboard,
then the clock (?debug) to finish all three sittings, the notebook, What's real and a reload.
Serve the repo root on 8769 first. SHOTS=folder keeps pictures."""
import asyncio, os, re
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR')   # a folder with three/ and postprocessing/: the 3D room runs offline
async def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    if not m: return await route.continue_()
    base = NM if os.path.isdir(f'{NM}/{m[1]}') else os.path.dirname(NM.rstrip('/'))
    await route.fulfill(path=f'{base}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
BASE = os.environ.get('BASE', 'http://127.0.0.1:8769/mall-world/edelweiss.html'); SHOTS = os.environ.get('SHOTS')

async def hold(pg, sec, jiggle=False, until=None):
    box = await pg.locator('#hand').bounding_box(); x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    await pg.mouse.move(x, y); await pg.mouse.down()
    for i in range(int(sec * 20)):
        if jiggle: await pg.mouse.move(x + (120 if i % 2 else -120), y + (30 if i % 3 else -30))
        await pg.wait_for_timeout(50)
        if until and i % 10 == 9 and await pg.evaluate(until): break
    await pg.mouse.up()

async def play(b, name, w, h, touch):
    c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if touch else 1, has_touch=touch, is_mobile=touch)
    pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    async def shot(n):
        if SHOTS: await pg.screenshot(path=f'{SHOTS}/ew-{name}-{n}.jpg', type='jpeg', quality=80)
    st = lambda k: pg.evaluate(f'window.__ew.state().{k}')
    await pg.goto(BASE + '?debug', wait_until='load')
    if NM: await pg.wait_for_function('window.__ew.three()', timeout=60000)
    await pg.wait_for_timeout(1500); await shot('title')
    assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'sideways scroll'
    await pg.click('#sit'); await pg.wait_for_timeout(400); await shot('table')
    small = await pg.evaluate("[...document.querySelectorAll('button,.btn')].filter(b=>b.offsetParent&&(b.offsetHeight<44||b.offsetWidth<44)).map(b=>b.id||b.textContent)"); assert not small, small
    assert 'Hold the button' in await pg.inner_text('#say')
    p0 = await st('pos'); await hold(pg, 20, until='window.__ew.state().got>=1'); got = await st('got'); assert got >= 1, f'a still hand spelled nothing (pos {p0} -> {await st("pos")})'
    assert (await pg.inner_text('#word')).replace('\n', '').strip().startswith('L'), await pg.inner_text('#word')
    slips = await st('slips'); await hold(pg, 3, jiggle=True); assert await st('slips') > slips, 'pushing did not register'
    await shot('pushed'); assert await st('got') == got, 'a pushing hand spelled a letter'
    await pg.evaluate("(()=>{for(let i=0;i<120&&window.__ew.state().stage!=='draw';i++)window.__ew.run(.5)})()"); assert await st('stage') == 'draw'; await pg.evaluate('window.__ew.run(4)'); await pg.wait_for_timeout(300); await shot('drawing')
    assert 'notebook' in (await pg.inner_text('#goalT')).lower()
    await pg.evaluate('window.__ew.run(200)'); assert await st('done'); await pg.wait_for_selector('#end:not([hidden])', timeout=5000); await pg.wait_for_timeout(1800); await shot('lookup')
    await pg.click('#endBook'); await pg.wait_for_timeout(200); assert await pg.locator('.page:not(.blank)').count() == 3; await shot('notebook'); await pg.click('#bookClose')
    await pg.click('#endReal'); await pg.wait_for_timeout(200); assert 'ideomotor' in await pg.inner_text('#real'); await shot('real'); await pg.click('#realClose')
    # the fourth sitting: remote viewing
    await pg.click('#endView'); await pg.click('[data-a="seal"]'); await pg.wait_for_selector('#vSketch'); await shot('view-sketch')
    b = await pg.locator('#vSketch').bounding_box(); await pg.mouse.move(b['x'] + 40, b['y'] + 60); await pg.mouse.down()
    for k in range(12): await pg.mouse.move(b['x'] + 40 + k * 15, b['y'] + 60 + (k % 4) * 20)
    await pg.mouse.up(); await pg.click('[data-a="ask"]')
    for q, v in (('day', 'n'), ('red', 'y'), ('far', 'y')): await pg.click(f'[data-q="{q}"][data-v="{v}"]')
    assert await pg.get_attribute('[data-q="red"][data-v="y"]', 'aria-pressed') == 'true'; await shot('view-ask')
    await pg.click('[data-a="reveal"]'); await pg.wait_for_selector('.verdict'); v = await pg.inner_text('.verdict'); assert 'of 3' in v and 'came' in v, v
    assert await pg.locator('.pair img').count() == 2, 'target or sketch missing'; await pg.wait_for_timeout(300); await shot('view-reveal')
    log = await pg.evaluate("JSON.parse(localStorage.getItem('cymatic-research-v1')||'null')"); recs = [r for s_ in (log or {}).get('sessions', []) for r in s_['records'] if r['source'] == 'viewing']
    assert len(recs) == 1, 'the session did not reach the research log'; assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-edelweiss-views')).length") == 1
    await pg.click('[data-a="close"]'); assert await pg.is_hidden('#view')
    await pg.reload(wait_until='load'); await pg.wait_for_timeout(400); assert await pg.inner_text('#sit') == 'Look up again', 'the notebook was not kept'
    if not touch:   # the keyboard is a perfectly still hand
        await pg.click('#menuBtn'); await pg.click('#restart'); assert await st('sit') == 0 and not await st('done'); await pg.focus('#hand')
        await pg.keyboard.down(' ')
        for _ in range(40):
            await pg.wait_for_timeout(500)
            if await st('got') >= 1: break
        await pg.keyboard.up(' '); assert await st('got') >= 1, 'Space did not hold the trolley'
    assert not errs, errs; await c.close(); print(f'{name}: ok')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        await play(b, 'phone', 390, 844, True); await play(b, 'desk', 1280, 800, False); await b.close()
asyncio.run(main())
