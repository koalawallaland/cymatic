# Sneaks through the Connection headless, at phone and desk size, with real keys and buttons: a man sees you, a photo booth hides you,
# a coin sends him off, a scan puts you back at the top, and four files make up the cure. Site on :8769; THREE_DIR = folder with three/ and postprocessing/.
import asyncio, os, re, sys
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR'); OUT = os.environ.get('OUT', '/tmp/fordcity-sneak'); URL = 'http://127.0.0.1:8769/mall-world/fordcity.html?debug&hold&px=' + os.environ.get('PX', '.6'); fails = []
def C(n, ok, x=''): print(('ok   ' if ok else 'FAIL ') + n + (f'  [{x}]' if x != '' else ''), flush=True); ok or fails.append(n)
async def local(r):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', r.request.url.split('?')[0])
    if not m: return await r.continue_()
    await r.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
async def play(b, w, h, tag):
    os.makedirs(OUT, exist_ok=True); pg = await b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 700); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); await pg.route('**/cdn.jsdelivr.net/**', local); E = pg.evaluate
    shot = lambda n: pg.screenshot(path=f'{OUT}/{tag}-{n}.jpg', type='jpeg', quality=86); run = lambda s: E(f'__fc.frame({round(s * 30)},1/30)')
    async def press(): await (pg.click('#use') if w < 700 else pg.keyboard.press('e'))
    async def boot(): await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_function('!!window.__fc', timeout=180000); C(f'{tag} the men loaded', await E('__fc.ready'))
    async def at(x, z, tx, tz, n=1, ty=-3.3): await E(f'(()=>{{const m=__fc.me;Object.assign(m,{{x:{x},z:{z},y:-4.6}});m.yaw=Math.atan2(-({tx}-({x})),-({tz}-({z})));m.pitch=Math.atan2({ty}+2.98,Math.hypot({tx}-({x}),{tz}-({z})));__fc.frame({n})}})()')
    G = lambda i: f"__fc.watch.w.guards.find(g=>g.id==='{i}')"
    async def put(i, x, z, yaw, wait=9): await E(f'(()=>{{const g={G(i)};Object.assign(g,{{x:{x},z:{z},yaw:{yaw},look0:0,st:"patrol",sus:0,wait:{wait},route:null,goal:null}})}})()')
    await boot(); await E('localStorage.clear()'); await boot(); await pg.click('#start'); await pg.wait_for_timeout(3500); await run(.1)
    # seen from the escalator: a man and his light
    await put('north', 0, 13, 3.14); await at(-2.6, 3.4, 0, 14, 3); await shot('01-a-man'); await run(2.2); C(f'{tag} he notices you', await E('__fc.watch.w.level') > .05, await E(G('north') + '.st')); await shot('02-noticed')
    # out of sight behind a post, he gives up
    await put('north', 0, 17, 0); await at(2.3, 27.3, 3.9, 29, 2); C(f'{tag} a photo booth is in reach', await E('__fc.near()') == 'hide', await E('__fc.near()')); await shot('03-booth'); await press(); await run(.2); C(f'{tag} you are hidden', 'Hidden' in await pg.inner_text('#goal'))
    await put('north', 1.4, 23.4, 0, 0); await run(1.2); await shot('04-from-inside'); await run(5); C(f'{tag} he walks past the booth without seeing you', await E(G('north') + '.st') == 'patrol' and await E('__fc.watch.w.seen') == 0, await E(G('north') + '.sus')); await press(); await run(.1); C(f'{tag} and you step out', await E('__fc.watch.w.hide') == -1)
    # a coin
    await put('north', 0, 9, 0); await at(-2.4, 24.6, -2.4, 40, 2); await (pg.click('#coinBtn') if w < 700 else pg.keyboard.press('q')); await run(.5); await shot('05-coin'); C(f'{tag} a coin gets his attention', await E(G('north') + '.st') in ('look', 'search', 'patrol') and await E('__fc.watch.w.coins') == 2)
    # caught
    await put('north', 0, 20, 3.14); await at(0, 14.5, 0, 20, 1); 
    for _ in range(40):
        await run(.2)
        if await E('!!__fc.watch.w.caught'): break
    C(f'{tag} standing in front of him gets you scanned', await E('!!__fc.watch.w.caught')); await run(1.1); await shot('06-scanned'); fnd = await E('__fc.state().intel.length'); await run(1.8); await pg.wait_for_timeout(2600); await run(.1); C(f'{tag} you wake at the top of the escalator', await E('Math.hypot(__fc.me.x-2.3,__fc.me.z+11.8)') < .6, await E('[__fc.me.x,__fc.me.z]')); await shot('07-top')
    # he watched you go in, so he opens the curtain; and nothing of the booth is left on the screen afterwards
    await put('north', 0.6, 25.2, .5, 1e6); await at(2.3, 27.3, 3.9, 29, 1); await E(f'(()=>{{const g={G("north")};Object.assign(g,{{x:.6,z:25.2,yaw:.5,st:"chase",seeing:true,sus:1,last:[2.3,27.3]}});__fc.keys.add("KeyW");document.getElementById("use").click()}})()'); await run(.5); C(f'{tag} running into a booth keeps you in it', await E('__fc.watch.w.hide') == 1 or await E('!!__fc.watch.w.caught')); await E("__fc.keys.clear()")
    for _ in range(30):
        await run(.2)
        if await E('!!__fc.watch.w.caught'): break
    C(f'{tag} he opens the curtain', await E('!!__fc.watch.w.caught')); await run(3); await pg.wait_for_timeout(2600); await run(.1); C(f'{tag} and the curtain is gone when you wake', await E("!document.body.classList.contains('hid')&&__fc.watch.w.hide===-1"))
    # the files
    await E("__fc.watch.w.guards.forEach(g=>{g.wait=1e6})")
    for i, f in enumerate(['tone', 'drawing', 'mill', 'hum']):
        x, z = await E(f"(async()=>(await import('./fordcity-watch.js?v=3')).INTEL.find(i=>i.id==='{f}').at)()"); sx, sz = {'tone': (-10.2, 24.9), 'drawing': (-12.3, 69.7), 'mill': (18.6, 63.7), 'hum': (6.6, 125.4)}[f]; await at(sx, sz, x, z, 2, -4.1); C(f'{tag} file {f} in reach', await E('__fc.near()') == 'intel', await E('__fc.near()')); 
        if i in (0, 2): await shot(f'08-file-{f}')
        await press(); await pg.wait_for_selector('#dos:not([hidden])'); 
        if i in (0, 2, 3): await shot(f'09-card-{f}')
        await pg.click('#dC')
    C(f'{tag} four files, and the cure is remembered for the other levels', await E("JSON.parse(localStorage.getItem('mw-cure')).length") == 4 and await E('__fc.state().intel.length') == 4)
    await (pg.click('#menuBtn') if w < 700 else pg.keyboard.press('Escape')); await shot('10-menu'); await pg.click('#menuMen'); C(f'{tag} the men can be sent home', await E('__fc.state().men') is False); await pg.click('#menuCure'); C(f'{tag} the cure can be read again', 'Find the others' in await pg.inner_text('#dos')); await pg.click('#dC'); await run(.2); C(f'{tag} nobody is about', await E('!__fc.watch.w.on')); await E('__fc.men(true)')
    top = 0
    for x, z, tz in [(0, 5, 40), (0, 60, 90), (0, 124, 134)]: await at(x, z, 0, tz, 2); top = max(top, await E('__fc.info().calls'))
    C(f'{tag} draw calls stay under 380', top < 380, top); C(f'{tag} no page errors', not errs, errs[:3]); await pg.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); s = os.environ.get('SIZES', 'phone,desk').split(',')
        if 'phone' in s: await play(b, 390, 844, 'phone')
        if 'desk' in s: await play(b, 1280, 800, 'desk')
        await b.close()
    print('FAILED:', fails) if fails else print('all ok'); sys.exit(1 if fails else 0)
asyncio.run(main())
