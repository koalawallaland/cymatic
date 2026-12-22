"""Kingyo Hall · 8F inside Mall World: it is on the place menu (last, so no place changes pitch) and on the Resonance map,
travel takes you to the 8F landing, the lily room's door goes down to Lantern Tide and back, all five rooms draw with no page errors, tapping a tank feeds it (pellets fall in
and the fish come to them), tapping a bowl changes its light, a photo mark frames a shot, and the renderer stays inside
the budget (desktop 300 calls / 750k triangles, phone 150 / 300k). Desk 1280x800 and phone 390x844.
Serves the repo root on PORT (default 8772) itself; NODE_MODULES (or THREE_DIR's parent) answers cdn.jsdelivr.net.
  NODE_MODULES=/tmp/pp SHOTS=/tmp/gh-shots flock /tmp/browser.lock python3 mall-world/tests/goldfish_hall.py"""
import asyncio, json, os, pathlib, re, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
PORT = int(os.environ.get('PORT', '8772'))
NM = os.environ.get('NODE_MODULES') or (os.path.dirname(os.environ['THREE_DIR']) if os.environ.get('THREE_DIR') else '/tmp/pp')
SHOTS = os.environ.get('SHOTS', '/tmp/gh-shots'); os.makedirs(SHOTS, exist_ok=True)
SIZES = {'desk': (1280, 800), 'phone': (390, 844)}; SIZES = {k: v for k, v in SIZES.items() if k in os.environ.get('SIZES', 'desk,phone').split(',')}
BUDGET = {'desk': (300, 750_000), 'phone': (150, 300_000)}
ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
GX = 2200
# where to stand in each room and what to look at (hall coordinates)
ROOMS = [('1-landing', 0, 4.2, 0, 1.7, -6), ('2-flower-hall', 0, -4.5, 0, 2.4, -18), ('3-prism-tank', 3.1, -34.2, 0, 1.9, -39.5),
         ('4-lantern-bowl', 0, -51.2, 0, 1.6, -58.5), ('5-bamboo-spiral', -.3, -70.5, 1, 2.3, -81), ('6-spider-lilies', .2, -100.4, -2.6, .6, -98.4)]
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
    # with the mouse captured, moving it turns the view: park it in the middle first (taps there go down/up in place)
    vp = pg.viewport_size; await pg.mouse.move(vp['width'] / 2, vp['height'] / 2)
    await pg.evaluate("""([x,z,lx,ly,lz])=>{const p=__t.player;p.stand?.();p.pos.set(x,1.6,z);p.vel.set(0,0,0);p.keys.clear();
      const dx=lx-x,dy=ly-1.6,dz=lz-z;p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2(dy,Math.hypot(dx,dz));}""", [GX + x, z, GX + lx, ly, lz])

async def run(b, tag, size):
    touch = tag == 'phone'
    ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch)
    if not touch: await ctx.add_init_script(LOCK_SHIM)
    # after closing: the night phase, past the morning's wake-up (as in roof.py); VIEW=third shows KT over the shoulder
    await ctx.add_init_script("try{localStorage.clear();localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-view','%s')}catch(e){}" % os.environ.get('VIEW', 'first'))
    await ctx.route('**/cdn.jsdelivr.net/**', local)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(f'http://127.0.0.1:{PORT}/mall-world/?debug', wait_until='domcontentloaded')
    await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=180000)
    await pg.click('#enter'); await pg.wait_for_function('__t.player.locked', timeout=20000)
    opts = await pg.evaluate("[...document.getElementById('destination').options].map(o=>[o.value,o.text])")
    C(f'{tag} on the place menu, last', opts[-1][0] == 'goldfish', opts[-1])
    # the Resonance map builds its stations from the same menu; the hall is the last station
    atlas = await pg.evaluate("[...document.querySelectorAll('#atlas *')].some(e=>e.children.length===0&&/Kingyo Hall/.test(e.textContent))||[...document.querySelectorAll('#atlas option,#atlas li,#atlas button')].map(e=>e.textContent).join('|')")
    C(f'{tag} on the Resonance map', atlas is True or 'Kingyo' in str(atlas), str(atlas)[:80] if atlas is not True else '')
    # the place menu is folded away during the morning, so pick the option the way the menu does
    await pg.evaluate("(()=>{const s=document.getElementById('destination');s.value='goldfish';s.dispatchEvent(new Event('change'))})()")
    await pg.wait_for_function('__t.kingyo.built && __t.kingyo.ready && __t.kingyo.inside', timeout=60000)
    await pg.wait_for_timeout(2500)
    zone = await pg.evaluate("document.getElementById('zone').textContent")
    C(f'{tag} travel lands on the 8F landing', 'KINGYO HALL' in zone and '8F LANDING' in zone, zone)
    worst = {'calls': 0, 'triangles': 0}
    for name, x, z, lx, ly, lz in ROOMS:
        await stand(pg, x, z, lx, ly, lz); await pg.wait_for_timeout(2800)
        await pg.screenshot(path=f'{SHOTS}/{tag}-{name}.jpg', type='jpeg', quality=84)
        st = await pg.evaluate('__t.kingyo.stats()')
        worst = {k: max(worst[k], st[k]) for k in worst}
        print(f'     {tag} {name}: {json.dumps(st)}', flush=True)
    calls, tris = BUDGET[tag]
    C(f'{tag} draw calls within budget', worst['calls'] <= calls, f"worst {worst['calls']} of {calls}")
    C(f'{tag} triangles within budget', worst['triangles'] <= tris, f"worst {worst['triangles']} of {tris}")
    # tap the prism tank: pellets fall in and the school comes to them
    await stand(pg, 2.6, -34.6, 0, 1.6, -39.5); await pg.wait_for_timeout(800)
    before = await pg.evaluate("(()=>{const s=__t.kingyo.hall.prism.school;return {pel:__t.kingyo.hall.fish.pellets.length}})()")
    pt = await pg.evaluate("__t.kingyo.where('prism')")
    C(f'{tag} the prism tank is on screen', pt is not None, pt)
    if pt:
        if touch: await pg.touchscreen.tap(pt['x'], pt['y'])
        else: await pg.mouse.down(); await pg.mouse.up()   # the captured mouse aims with the centre of the screen
        await pg.wait_for_timeout(300)
        fed = await pg.evaluate("(()=>{const s=__t.kingyo.hall.prism.school;return {pel:__t.kingyo.hall.fish.pellets.length,hungry:s.hungry,d:s.meanDistanceTo(s.rush),rush:[s.rush.x,s.rush.y,s.rush.z]}})()")
        C(f'{tag} a tap on the tank drops pellets', fed['pel'] > before['pel'], fed['pel'])
        await pg.wait_for_timeout(3500)
        after = await pg.evaluate("(()=>{const s=__t.kingyo.hall.prism.school,f=__t.kingyo.hall.fish;const near=[...Array(s.n).keys()].filter(i=>f.pellets.some(p=>p.s===s&&Math.hypot(s.px[i]-p.p.x,s.py[i]-p.p.y,s.pz[i]-p.p.z)<.35)).length;return {d:s.meanDistanceTo(s.rush),eaten:f.eaten,near,n:s.n}})()")
        C(f'{tag} the fish gather to the food', after['d'] < fed['d'] or after['eaten'] > 0, f"mean distance {fed['d']:.2f} -> {after['d']:.2f}, eaten {after['eaten']}, near food {after['near']}/{after['n']}")
        await pg.screenshot(path=f'{SHOTS}/{tag}-7-feeding.jpg', type='jpeg', quality=84)
    # tap a bowl in the flower hall: its light changes
    await stand(pg, -2.6, -15, -4.2, 1.2, -15); await pg.wait_for_timeout(600)
    bt = await pg.evaluate("__t.kingyo.where('bowl2')")
    if bt:
        i0 = await pg.evaluate("__t.kingyo.hall.bowls[2].index")
        if touch: await pg.touchscreen.tap(bt['x'], bt['y'])
        else: await pg.mouse.down(); await pg.mouse.up()
        await pg.wait_for_timeout(1200)
        i1 = await pg.evaluate("__t.kingyo.hall.bowls[2].index")
        C(f'{tag} a tap on a bowl changes its light', i1 != i0, f'{i0} -> {i1}')
        await pg.screenshot(path=f'{SHOTS}/{tag}-8-bowl-light.jpg', type='jpeg', quality=84)
    else: C(f'{tag} the bowl is on screen', False)
    # keyboard and button access: the E / use button names the action beside a tank, and a photo mark frames a shot
    await stand(pg, 0, -96.2, 0, 1.6, -97); await pg.evaluate("__t.player.pos.set(%f,1.6,-97.5)" % (GX - 1.4))
    await pg.wait_for_function("!document.getElementById('use').hidden && /Feed the lily tank/.test(document.getElementById('use').textContent)", timeout=8000)
    C(f'{tag} the use button names the tank', True)
    await pg.evaluate("__t.player.pos.set(%f,1.6,-100.6)" % GX)
    await pg.wait_for_function("/Frame the shot/.test(document.getElementById('use').textContent)", timeout=8000)
    await pg.evaluate("document.getElementById('use').click()"); await pg.wait_for_timeout(1200)
    on = await pg.evaluate("document.getElementById('kingyo-frame').classList.contains('on')")
    C(f'{tag} a photo mark frames the shot', on)
    await pg.screenshot(path=f'{SHOTS}/{tag}-9-photo-mark.jpg', type='jpeg', quality=84)
    # KT's door: the back corner of the lily room goes down to Lantern Tide, and its exit climbs back up here
    await pg.wait_for_function("!document.getElementById('kingyo-frame').classList.contains('on')", timeout=30000)   # let the framing finish (game time runs slow in swiftshader)
    await stand(pg, 4.6, -107.6, 7.86, .9, -109.4); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f'{SHOTS}/{tag}-11-tide-door.jpg', type='jpeg', quality=84)
    await stand(pg, 7.0, -109.4, 7.86, 1.0, -109.4)
    await pg.wait_for_function("/Lantern Tide/.test(document.getElementById('use').textContent) && !document.getElementById('use').hidden", timeout=8000)
    await pg.evaluate("document.getElementById('use').click()")
    await pg.wait_for_function('__t.aquarium.inside', timeout=15000); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f'{SHOTS}/{tag}-12-lantern-tide.jpg', type='jpeg', quality=84)
    C(f'{tag} the lily-room door goes down to Lantern Tide', await pg.evaluate('__t.aquarium.inside && !__t.kingyo.inside'))
    await pg.evaluate('__t.aquarium.leave()'); await pg.wait_for_timeout(800)
    C(f'{tag} Lantern Tide\'s exit climbs back up to the hall', await pg.evaluate('__t.kingyo.inside && !__t.aquarium.inside'))
    # the floor card carries the credit
    await pg.evaluate("__t.kingyo.card.open()"); await pg.wait_for_timeout(300)
    credit = await pg.evaluate("document.querySelector('#kingyo-card .credit').textContent")
    C(f'{tag} the floor card credits the real place', 'Art Aquarium Museum GINZA' in credit and 'Hidetomo Kimura' in credit, credit)
    await pg.screenshot(path=f'{SHOTS}/{tag}-10-floor-card.jpg', type='jpeg', quality=84)
    await pg.evaluate("__t.kingyo.card.close()")
    # Reduced effects: the flowers stop swaying
    await pg.evaluate("document.getElementById('dream-quiet').checked=true"); await pg.wait_for_timeout(500)
    C(f'{tag} reduced effects stills the flowers', await pg.evaluate('__t.kingyo.hall.sway') == 0)
    await pg.evaluate("document.getElementById('dream-quiet').checked=false")
    C(f'{tag} no page errors', not errs, errs[:3])
    await ctx.close()

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
            for tag, size in SIZES.items(): await run(b, tag, size)
            await b.close()
    finally:
        srv.terminate(); srv.wait()
    print('FAILED: ' + ', '.join(fails) if fails else 'PASS goldfish hall', flush=True)
    sys.exit(1 if fails else 0)
asyncio.run(main())
