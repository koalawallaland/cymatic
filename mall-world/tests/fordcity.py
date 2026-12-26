# Plays the Connection headless at phone and desk sizes with real keys and buttons: down the escalator on foot, every room, the
# hearing test, a wrong exit, the right one, the car park, every decade, all eight plaques, a reload. Site on :8769; THREE_DIR = folder with three/ and postprocessing/.
import asyncio, os, re, sys
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR'); OUT = os.environ.get('OUT', '/tmp/fordcity-shots'); URL = os.environ.get('URL', 'http://127.0.0.1:8769/mall-world/fordcity.html?debug&hold&px=' + os.environ.get('PX', '.6'))
fails = []
def C(n, ok, x=''): print(('ok   ' if ok else 'FAIL ') + n + (f'  [{x}]' if x != '' else ''), flush=True); ok or fails.append(n)
async def local(r):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', r.request.url.split('?')[0])
    if not m: return await r.continue_()
    await r.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
async def play(b, w, h, tag):
    os.makedirs(OUT, exist_ok=True); pg = await b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 700); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    E = pg.evaluate; shot = lambda n: pg.screenshot(path=f'{OUT}/{tag}-{n}.jpg', type='jpeg', quality=84)
    async def press(): await (pg.click('#use') if w < 700 else pg.keyboard.press('e'))
    async def boot(): await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_function('!!window.__fc', timeout=180000); await E('__fc.men(false)')   # the men have their own playthrough: fordcity_sneak.py
    async def at(x, z, y, tx, tz, ty, n=20): await E(f'(()=>{{const m=__fc.me;Object.assign(m,{{x:{x},z:{z},y:{y}}});m.yaw=Math.atan2(-({tx}-({x})),-({tz}-({z})));m.pitch=Math.atan2({ty}-({y}+1.62),Math.hypot({tx}-({x}),{tz}-({z})));__fc.frame({n},1/30,false);__fc.frame(1)}})()')
    async def walk(*pts): return await E(f'''(()=>{{const m=__fc.me;for(const [x,z] of {[list(p) for p in pts]}){{__fc.keys.add('KeyW');let i=0;for(;i<1500&&Math.hypot(x-m.x,z-m.z)>.25;i++){{m.yaw=Math.atan2(-(x-m.x),-(z-m.z));m.pitch=0;__fc.frame(1,1/30,false)}}__fc.keys.delete('KeyW');if(i>=1500)return [x,z,m.x,m.z,m.y].join(' ')}}return ''}})()''')
    settle = lambda: pg.wait_for_timeout(5600)
    D = -4.6
    await boot(); await E('localStorage.clear()'); await boot(); C(f'{tag} title shows', await pg.is_visible('#start')); await shot('00-title'); await pg.click('#start'); await pg.wait_for_timeout(3600); await E('__fc.frame(2)'); await shot('01-top')
    await at(-5, -13, 0, 2.6, -2, .9); await shot('02-lobby')
    await at(4.4, -12, 0, 4.4, 0, -2); await at(4.4, -8.6, 0, 4.4, 0, -4.2, 1); await shot('02b-ride'); await at(4.4, -12, 0, 4.4, 0, -2); r = await walk((4.4, -9.6), (4.4, 1), (0, 4), (0, 12)); C(f'{tag} down the escalator on foot', not r and await E('__fc.me.y') < -4.5, r)
    await at(0, 5, D, .4, 40, -3.4); await shot('03-tunnel'); r = await walk((1.9, 20), (1.9, 33.2)); C(f'{tag} the directory is in reach', not r and await E('__fc.near()') == 'directory', r); await press(); C(f'{tag} it names the four exits', 'parking-lot stairs' in await pg.inner_text('#say')); await at(.6, 31, D, 2.9, 33.9, -3.3); await shot('04-directory')
    await at(3, 36.5, D, 4.4, 36.5, -3.1); C(f'{tag} the phone', await E('__fc.near()') == 'phone'); await press(); C(f'{tag} it never works', 'tone' in await pg.inner_text('#say')); await shot('05-phone')
    r = await walk((0, 30), (0, 24.6), (-7.2, 24.6)); await at(-6.6, 23.6, D, -10.5, 21.4, -3.6); C(f'{tag} into the hearing room', not r and await E('__fc.near()') == 'headphones', r); await shot('06-hearing'); await press(); await shot('07-test'); await pg.click('#hSee')
    ears = await E('__fc.state().ears'); await pg.click('#earR' if ears[0] == 'L' else '#earL'); C(f'{tag} the wrong ear just repeats', await E('__fc.state().beep') == 0)
    await pg.wait_for_function("document.querySelector('#ears .lit')", timeout=4000); C(f'{tag} it can be played by eye', await pg.is_visible('#ear' + ears[0] + '.lit'))
    for i, e in enumerate(ears): await (pg.click('#ear' + e) if i % 2 else pg.keyboard.press('ArrowLeft' if e == 'L' else 'ArrowRight'))
    C(f'{tag} the test gives a number of lights', await E('__fc.state().tested') and await pg.locator('#hLights i').count() == await E('__fc.G.clue(__fc.state())')); await shot('08-result'); await pg.click('#hC')
    # wander: the shops, the pipe tunnel, the far court, all on foot
    r = await walk((-6, 24.6), (0, 24.6), (1, 39), (2, 47), (7, 47), (2, 47), (1, 60), (-1.6, 68), (-5.6, 70), (-5.6, 82), (-12.6, 82.4), (-13.4, 76)); C(f'{tag} through the sports store to its back door', not r and await E('__fc.near()') == 'sports', r); await at(-13, 81, D, -12, 72, -3.4); await shot('09-sports')
    r = await walk((-12.4, 82.4), (-5.6, 82.4), (-2, 86), (2, 88), (2, 100), (6, 101), (13, 101), (16, 100), (16, 62), (21.6, 62)); C(f'{tag} through the pipe tunnel to the hatch', not r and await E('__fc.near()') == 'service', r); await at(19.4, 61.4, D, 23.9, 62, -3.1); await shot('10-hatch'); await at(16, 44, D, 16, 100, -3.2); await shot('11-pipes')
    r = await walk((16, 62), (16, 22), (8, 22), (2, 22), (2, 40), (1.8, 90), (2.2, 97), (2, 124), (4, 130), (5.6, 135)); C(f'{tag} to the plant at the far end', not r and await E('__fc.near()') == 'plant', r); await at(-3, 126.5, D, 4, 137, -3.5); await shot('12-court')
    r = await walk((4, 128), (2, 122), (2, 97), (2, 91), (1, 62), (-4, 60), (-13.6, 60), (-19.6, 60)); C(f'{tag} up the parking-lot stairs', not r and await E('__fc.near()') == 'stairs' and abs(await E('__fc.me.y')) < .1, r); await at(-14.2, 58.6, 0, -21, 60.6, 1.6); await shot('13-kiosk'); await at(-2, 61, D, -13, 60, -1.6); await shot('14-stairs')
    ans = await E('__fc.state().answer'); wrong = 'plant' if ans != 'plant' else 'sports'
    async def leave(k): u = await E(f'__fc.P.USE.{k}'); s = {'sports': (-13.2, 76), 'service': (22.4, 62), 'plant': (5.6, 135), 'stairs': (-19.6, 60)}[k]; await at(*s, u[2], u[0], u[1], u[2] + 1.4); await press(); await settle(); await E('__fc.frame(1)')
    await leave(wrong); C(f'{tag} a wrong exit is the top of the escalator in 1988', await E('__fc.state().era') == 1 and await E('Math.hypot(__fc.me.x-2.3,__fc.me.z+11.8)') < .5); await shot('15-1988-top'); await at(0, 5, D, .4, 40, -3.4); await shot('16-1988'); await at(-.8, 20, D, 4.4, 31, -3.3); await shot('16b-1988-shops'); await at(-2.2, 91, D, -6, 92, -3.6); await shot('16c-formalwear'); await at(2, 28, D, 6, 28, -3.5); await shot('16d-video')
    ans = await E('__fc.state().answer'); await leave('stairs' if ans != 'stairs' else 'plant'); C(f'{tag} then 1970', await E('__fc.state().era') == 2); await at(0, 9, D, .4, 44, -3.4); await shot('17-1970'); await at(-.6, 5.6, D, -1, -1.4, -3.1); await shot('17b-peacock'); await at(-1.6, 50, D, -6, 50.4, -3.6); await shot('17c-records'); await at(1.6, 80, D, 6, 81, -3.6); await shot('17d-furniture')
    ans = await E('__fc.state().answer'); await leave('service' if ans != 'service' else 'plant'); C(f'{tag} then 1943', await E('__fc.state().era') == 3); await at(1.6, 7.5, D, -.4, 14, -3.4); await shot('18-1943'); await at(-2, 41, D, 1, 60, -3.3); await shot('18b-1943')
    ans = await E('__fc.state().answer'); await leave(ans); C(f'{tag} the right exit gets you out', await E('__fc.state().step') == 'out' and await pg.is_visible('#out')); await shot('19-out'); await pg.click('#decades [data-era="0"]'); await settle(); await E('__fc.frame(1)'); C(f'{tag} decades open', await E('__fc.state().era') == 0); await at(-27, 66, 0, -24, 24, 4); await shot('20-lot'); await at(-31, 66, 0, -17, 59, 1.8); await shot('21-kiosk-outside')
    r = await walk((-24, 60), (-19, 60), (-13, 60), (-3.5, 60), (0, 58)); C(f'{tag} back in through the open door on foot', not r, r)
    for i, f in enumerate(await E('__fc.G.FINDS.map(f=>f.id)')):
        x, z, y, s = await E(f'__fc.P.FIND_AT["{f}"]'); await at(x + (-1 if s == 'e' else 1), z, y, x, z, y + 1.55, 4); await press()
        if i == 1: await shot('22-plaque')
        if not await pg.is_visible('#file'): C(f'{tag} plaque {f}', False, await E('__fc.near()')); continue
        if i == 7: C(f'{tag} all eight plaques', 'all eight' in await pg.inner_text('#file'))
        await pg.keyboard.press('Escape')
    await (pg.click('#menuBtn') if w < 700 else pg.keyboard.press('Escape')); C(f'{tag} the menu can change decade', await pg.is_visible('#menuEra')); await shot('23-menu'); C(f'{tag} nothing behind it can be tabbed to', await E("document.getElementById('hud').inert")); await pg.click('#menuReal'); C(f'{tag} what’s real opens at the top', await E("document.getElementById('real').scrollTop") == 0); await shot('24-real'); await pg.click('#realClose'); await pg.click('#resume')
    top = 0
    for i in range(4): await E(f'__fc.era({i})'); await at(0, 5, D, .4, 60, -3.4, 2); n = await E('__fc.info()'); top = max(top, n['calls']); print('     decade', i, 'draw calls', n['calls'], 'triangles', n['triangles'])
    C(f'{tag} draw calls stay under 200', top < 200, top); C(f'{tag} no sideways scroll', await E('document.documentElement.scrollWidth<=innerWidth')); await boot(); C(f'{tag} the save survives a reload', await E("__fc.state().step") == 'out' and await E('__fc.state().finds.length') == 8); C(f'{tag} no script errors', not errs, '; '.join(errs[:3])); await pg.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); s = os.environ.get('SIZES', 'phone,desk').split(',')
        if 'phone' in s: await play(b, 390, 844, 'phone')
        if 'desk' in s: await play(b, 1280, 800, 'desk')
        await b.close()
    print('FAILED:', fails) if fails else print('all ok'); sys.exit(1 if fails else 0)
asyncio.run(main())
