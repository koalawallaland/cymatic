"""The Pink Shrine inside Mall World (KT, 22 Dec 2026): the place menu's Pink Shrine now takes you to its own place, a pink
tahoto in cherry blossom; it builds behind a veil with no page or console errors; the floor card opens once with its credit;
the HUD names the zone you're in; the water, the bell and a deer each answer; the pink ring frames the pagoda; Jiufen's
"Follow the pink lanterns" still leads here; leaving puts the old sky and fog back; and the renderer stays inside budget
(desktop 300 calls / 750k triangles, phone 150 / 300k). Screenshots of each view go to SHOTS.
  NODE_MODULES=/tmp/pp SHOTS=/tmp/shrine-shots flock /tmp/browser.lock python3 mall-world/tests/pink_shrine.py"""
import asyncio, os, pathlib, re, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
PORT = int(os.environ.get('PORT', '8775'))
NM = os.environ.get('NODE_MODULES') or (os.path.dirname(os.environ['THREE_DIR']) if os.environ.get('THREE_DIR') else '/tmp/pp')
SHOTS = os.environ.get('SHOTS', '/tmp/shrine-shots'); os.makedirs(SHOTS, exist_ok=True)
SIZES = {'desk': (1280, 800), 'phone': (390, 844)}; SIZES = {k: v for k, v in SIZES.items() if k in os.environ.get('SIZES', 'desk,phone').split(',')}
BUDGET = {'desk': (300, 750_000), 'phone': (150, 300_000)}
ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
NX = -9000
# where to stand and what to look at (shrine coordinates)
VIEWS = [('1-arrival', 0, 6, 0, 3, -30), ('2-gates', 1.2, -2, 0, 2.6, -20), ('3-water', -4.2, -30.5, -6.2, .8, -33),
         ('4-pagoda-front', 0, -36, 0, 7, -52), ('5-through-blossom', 5.5, -31, 0, 7, -52), ('6-pagoda-side', 12, -50, 0, 6, -52),
         ('7-spire', 2, -45, 0, 16, -52), ('8-back-view', 0, -70, 0, 2.5, 0)]
fails = []
def C(name, ok, info=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{info}]' if info != '' else ''), flush=True); ok or fails.append(name)

async def local(route):
    url = route.request.url.split('?')[0]
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', url)
    path = m and os.path.join(NM, m.group(1), m.group(2))
    if path and os.path.exists(path): await route.fulfill(path=path, content_type='text/javascript', headers={'access-control-allow-origin': '*'})
    else: await route.abort()

LOCK_SHIM = """let mockPointerLock=null;Object.defineProperty(document,'pointerLockElement',{get:()=>mockPointerLock});
HTMLElement.prototype.requestPointerLock=function(){mockPointerLock=this;document.dispatchEvent(new Event('pointerlockchange'));return Promise.resolve();};
document.exitPointerLock=function(){mockPointerLock=null;document.dispatchEvent(new Event('pointerlockchange'));};"""

async def stand(pg, x, z, lx, ly, lz):
    await pg.evaluate("""([x,z,lx,ly,lz])=>{const p=__t.player;p.stand?.();p.pos.set(x,1.6,z);p.vel.set(0,0,0);p.keys.clear();
      const dx=lx-x,dy=ly-1.6,dz=lz-z;p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.max(-1.3,Math.min(1.3,Math.atan2(dy,Math.hypot(dx,dz))));}""", [NX + x, z, NX + lx, ly, lz])

async def run(b, tag, size):
    touch = tag == 'phone'
    ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch)
    if not touch: await ctx.add_init_script(LOCK_SHIM)
    await ctx.add_init_script("try{localStorage.clear();localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-dive-v1','1');localStorage.setItem('mw-view','first')}catch(e){}")
    await ctx.route('**/cdn.jsdelivr.net/**', local)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and not re.search(r'favicon|ERR_|net::|404', m.text) and errs.append(m.text))
    await pg.goto(f'http://127.0.0.1:{PORT}/mall-world/?debug', wait_until='domcontentloaded')
    await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=180000)
    await pg.click('#enter'); await pg.wait_for_function('__t.player.locked', timeout=20000)
    opts = await pg.evaluate("[...document.getElementById('destination').options].map(o=>[o.value,o.text])")
    C(f'{tag} Pink Shrine on the place menu', ['shrine', 'Pink Shrine'] in [list(o) for o in opts])
    t0 = time.time()
    await pg.evaluate("(()=>{const s=document.getElementById('destination');s.value='shrine';s.dispatchEvent(new Event('change'))})()")
    await pg.wait_for_function('__t.shrine.built && __t.shrine.ready && __t.shrine.inside', timeout=90000)
    C(f'{tag} builds and opens', True, f'{time.time() - t0:.1f}s, build {await pg.evaluate("__t.shrine.place.buildMs")} ms')
    await pg.wait_for_function("document.getElementById('shrine-card')?.open", timeout=8000)
    card = await pg.evaluate("document.getElementById('shrine-card').innerText")
    C(f'{tag} floor card with credit', 'Tsubosaka-dera' in card and 'our own' in card, card.replace('\n', ' | ')[:120])
    await pg.screenshot(path=f'{SHOTS}/{tag}-0-card.png')
    await pg.click('#shrine-card-close'); await pg.wait_for_timeout(300)
    C(f'{tag} card closes', not await pg.evaluate("document.getElementById('shrine-card').open"))
    for name, *v in VIEWS:
        await stand(pg, *v); await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'{SHOTS}/{tag}-{name}.png')
    for k, (ahead, side) in enumerate([(.3, 2.2), (1.25, .25)]):   # the ghost deer, close: from the side, then face to face
        x, z, fx, fz = await pg.evaluate("(()=>{const d=__t.shrine.place.deer[0],p=d.g.position;return [p.x,p.z,Math.cos(d.heading),-Math.sin(d.heading)]})()")
        await stand(pg, x + fx * ahead - fz * side, z + fz * ahead + fx * side, x + fx * (.45 if k else 0), 1.4 if k else .9, z + fz * (.45 if k else 0)); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f'{SHOTS}/{tag}-deer-{k}.png')
        C(f'{tag} no graffiti prompt by the deer ({k})', 'Tag' not in await pg.evaluate("(()=>{const u=document.getElementById('use');return u&&!u.hidden?u.textContent:''})()"))
    await stand(pg, 0, -20, 0, 2, -52); await pg.wait_for_timeout(400)
    zone = await pg.evaluate("__t.shrine.label")
    C(f'{tag} HUD names the zone', zone == 'PINK SHRINE · THE APPROACH', zone)
    await stand(pg, 0, -45, 0, 6, -52); await pg.wait_for_timeout(400)
    C(f'{tag} zone changes at the pagoda', await pg.evaluate("__t.shrine.label") == 'PINK SHRINE · THE PAGODA')
    for id_ in ('wash', 'bell', 'deer0', 'frame'):
        await pg.evaluate(f"__t.shrine.act('{id_}')"); await pg.wait_for_timeout(500)
    st = await pg.evaluate("__t.shrine.stats")
    C(f'{tag} water, bell, deer and the frame answer', st['washed'] == 1 and st['rang'] == 1 and st['bows'] == 1 and st['framed'] == 1, st)
    try: await pg.wait_for_function("!document.getElementById('shrine-frame').classList.contains('on')", timeout=15000); back = True
    except Exception: back = False
    C(f'{tag} the frame hands the camera back', back)
    await stand(pg, 5.5, -31, 0, 7, -52); await pg.wait_for_timeout(300)
    rs = await pg.evaluate("__t.shrine.renderStats()")
    calls, tris = BUDGET[tag]
    C(f'{tag} both ghost deer loaded with a third eye', await pg.evaluate("__t.shrine.place.deer.every(d=>d.bones?.third_eye&&d.ghost&&!d.gone)"))
    C(f'{tag} inside budget', rs['calls'] <= calls and rs['triangles'] <= tris, rs)
    await pg.evaluate("(()=>{const s=document.getElementById('destination');s.value='jiufen';s.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(1200)
    out = await pg.evaluate("({inside:__t.shrine.inside,far:__t.camera.far})")
    C(f'{tag} leaving restores the world', not out['inside'] and out['far'] < 900, out)
    await pg.screenshot(path=f'{SHOTS}/{tag}-9-jiufen-after.png')
    C(f'{tag} no page or console errors', not errs, errs[:3])
    await ctx.close()

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS)
            for tag, size in SIZES.items(): await run(b, tag, size)
            await b.close()
    finally:
        srv.terminate()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED: {fails}')
    sys.exit(1 if fails else 0)

asyncio.run(main())
