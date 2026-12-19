"""The mushroom network end to end: walk the trail, get a note wrong, play the notes back, wake the web, read the live map,
port to the world, unlock a place by touching its mushrooms, port to a scene page and back, and survive a reload.
Usage: THREE_DIR=... python3 mall-world/tests/spores.py [base-url]   (SHOTS=<dir> saves screenshots)"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
from quest_log import ARGS, THREE_DIR
import re
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/mall-world/'
SHOTS = os.environ.get('SHOTS'); fails = []
def check(name, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {got}'), flush=True)
    if not ok: fails.append(name)
async def routes(c):
    if not THREE_DIR: return
    mods = os.path.dirname(THREE_DIR)
    async def r(q):
        m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/([^?]*)', q.request.url); p = m and os.path.join(mods, m[1], m[2])
        await (q.fulfill(path=p, content_type='text/javascript') if p and os.path.exists(p) else q.abort())
    await c.route(re.compile(r'cdn\.jsdelivr\.net/npm/'), r)
async def run(b, name, vp, touch):
    c = await b.new_context(viewport=vp, has_touch=touch, is_mobile=touch); await routes(c); errs = []; pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    n = [0]
    async def shot(t):
        n[0] += 1
        if SHOTS: await pg.screenshot(path=f'{SHOTS}/{name}-{n[0]:02d}-{t}.png')
    C = lambda t, ok, got='': check(f'{name}: {t}', ok, got)
    # before the network wakes, nothing shows anywhere
    await pg.goto(BASE + 'angel-machine.html'); await pg.wait_for_timeout(800)
    C('no mushrooms on a scene before the trail', await pg.locator('.spore-here').count() == 0)
    # the trail
    await pg.goto(BASE + 'unreal/mushroom-trail/index.html?test'); await pg.wait_for_function("!document.getElementById('start').disabled", timeout=90000)
    await pg.click('#start'); await pg.click('#auto'); await pg.wait_for_selector('#spore-play', timeout=180000)
    C('three caps heard, then the notes can be played back', await pg.evaluate("document.getElementById('app').dataset.cues") == '3')
    await pg.wait_for_function('__spores.turn', timeout=20000); await shot('play')
    await pg.click('#spore-play .pads button:nth-child(3)')
    C('a wrong note replays the tune', 'Not that one' in await pg.inner_text('#spore-play .say'), await pg.inner_text('#spore-play .say'))
    for rd in (0, 1):
        await pg.wait_for_function(f'__spores.turn && __spores.round==={rd}', timeout=30000)
        for i in await pg.evaluate('__spores.tune'): await pg.click(f'#spore-play .pads button:nth-child({i+1})'); await pg.wait_for_timeout(60)
    await pg.wait_for_selector('.spore-open', timeout=10000); await pg.wait_for_timeout(1600); await shot('awake')
    w = await pg.evaluate("JSON.parse(localStorage.getItem('mw-spores'))")
    C('the right notes wake the network with trail, Tokyo and home', sorted(w['rooted']) == ['condo', 'tokyo', 'trail'], w)
    await pg.click('.spore-open'); await pg.wait_for_selector('#spore-map[open]'); await pg.wait_for_timeout(500); await shot('map')
    C('map counts the unlocked places', '3 of 32' in await pg.inner_text('#spore-map .sp-count'), await pg.inner_text('#spore-map .sp-count'))
    C('the map never scrolls sideways', await pg.evaluate("(()=>{const d=document.getElementById('spore-map');return d.scrollWidth<=d.clientWidth})()"))
    await pg.click('#spore-map button[data-id=hotel]'); C('a locked place cannot be ported to', await pg.locator('#spore-map .sp-go').is_disabled())
    await pg.click('#spore-map button[data-id=tokyo]'); await pg.click('#spore-map .sp-go')
    # the world
    await pg.wait_for_url(re.compile('index.html')); u = pg.url
    if 'debug' not in u:   # reload with the debug handle; the port itself already happened, so ask for it again
        await pg.wait_for_function("!document.getElementById('enter').disabled", timeout=120000)
        C('the port address is tidied away', 'spore=' not in pg.url, pg.url)
        await pg.goto(BASE + 'index.html?debug&spore=tokyo')
    await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=120000)
    C('porting lands in Tokyo', await pg.evaluate('__t.spores.arrived') == 'tokyo' and await pg.evaluate('__t.spores.here()') == 'tokyo')
    await pg.click('#enter'); await pg.wait_for_timeout(900); await pg.evaluate("__t.player.locked=true")
    async def face(i): await pg.evaluate("""i=>{const c=__t.spores.clusters.get(i),p=__t.player;const a=c.g.position;const dx=p.pos.x-a.x,dz=p.pos.z-a.z,d=Math.hypot(dx,dz)||1;p.pos.set(a.x+dx/d*1.7,p.pos.y,a.z+dz/d*1.7);p.vel.set(0,0,0);p.yaw=Math.atan2(dx,dz);p.pitch=-.35}""", i)
    await face('tokyo'); await pg.wait_for_timeout(2600); await shot('tokyo')
    bad = await pg.evaluate("""()=>{const o=[];for(const [id,c] of __t.spores.clusters){for(const b of __t.player.world.colliders){const x=c.g.position.x,z=c.g.position.z;if(Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ))<.3){o.push(id);break}}}return o}""")
    C('no mushrooms stand inside a wall', not bad, bad)
    C('25 places in the world have mushrooms', await pg.evaluate('__t.spores.clusters.size') == 25)
    await pg.evaluate("__t.player.stand?.()"); await pg.evaluate("document.getElementById('destination').value='hotel';document.getElementById('destination').onchange()"); await pg.wait_for_timeout(400)
    await face('hotel'); await pg.wait_for_function("!document.getElementById('use').hidden && document.getElementById('use').textContent.includes('Touch the mushrooms')", timeout=15000); await shot('hotel-before')
    await pg.evaluate("document.getElementById('use').click()"); await pg.wait_for_timeout(2600); await shot('hotel-after')
    C('touching the mushrooms unlocks the place', 'hotel' in await pg.evaluate("JSON.parse(localStorage.getItem('mw-spores')).rooted"))
    await pg.evaluate("document.getElementById('spore-btn').click()"); await pg.wait_for_selector('#spore-map[open]'); await pg.wait_for_timeout(1200); await shot('live')
    C('the live map shows where KT is, with the floor plan', 'You are here' in await pg.inner_text('#spore-map .sp-st') and await pg.locator('#spore-map canvas').is_visible())
    await pg.evaluate("__t.port.drones.enemy"); await pg.click('#spore-map button[data-id=condo]'); await pg.click('#spore-map .sp-go'); await pg.wait_for_timeout(700)
    C('porting inside the world is instant and play goes on', await pg.evaluate("__t.spores.here()==='condo' && document.getElementById('intro').hidden && !document.querySelector('dialog[open]')"))
    await pg.wait_for_timeout(2600); await shot('condo')
    # on to a scene with its own page
    await pg.evaluate("__t.spores.open('trail')"); await pg.wait_for_selector('#spore-map[open]'); await pg.click('#spore-map .sp-go'); await pg.wait_for_url(re.compile('mushroom-trail'))
    C('porting reaches a scene with its own page', True)
    for page, sel in (('angel-machine.html', 'angel'), ('reaper-chase.html', 'night'), ('moon-relay.html', 'relay'), ('lantern-lane-preview.html', 'lantern'), ('reaper-drive.html', 'night')):
        await pg.goto(BASE + page); await pg.wait_for_selector('.spore-here', timeout=30000); await pg.wait_for_timeout(1500); await shot(page[:6]); await pg.evaluate("document.querySelector('.spore-here').click()"); await pg.wait_for_selector('#spore-map[open]')
        C(f'{page}: its mushrooms unlock it and open the map', sel in await pg.evaluate("JSON.parse(localStorage.getItem('mw-spores')).rooted") and 'You are here' in await pg.inner_text('#spore-map .sp-st'))
        C(f'{page}: no sideways scroll', await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), await pg.evaluate("document.documentElement.scrollWidth"))
    await shot('end'); C('no script errors', not errs, errs[:4]); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS + ['--autoplay-policy=no-user-gesture-required'])
        only = os.environ.get('ONLY')
        if only != 'desktop': await run(b, 'phone', {'width': 390, 'height': 844}, True)
        if only != 'phone': await run(b, 'desktop', {'width': 1280, 'height': 800}, False)
        await b.close()
    print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED: ' + '; '.join(fails)); sys.exit(1 if fails else 0)
if __name__ == '__main__': asyncio.run(main())
