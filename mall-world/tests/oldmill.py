# Plays the Old Mill headless at phone and desk sizes with real keys and buttons: all seven impressions, the eighth, the stairs,
# the bridge, the directory, a wrong answer, the right one, and a reload. Site on :8769; THREE_DIR = folder with three/ and postprocessing/.
import asyncio, os, re, sys
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR'); OUT = os.environ.get('OUT', '/tmp/oldmill-shots'); URL = os.environ.get('URL', 'http://127.0.0.1:8769/mall-world/oldmill.html?debug&hold&px=' + os.environ.get('PX', '.6'))
fails = []
def C(n, ok, x=''): print(('ok   ' if ok else 'FAIL ') + n + (f'  [{x}]' if x != '' else '')); ok or fails.append(n)
async def local(r):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', r.request.url.split('?')[0])
    if not m: return await r.continue_()
    await r.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
async def play(b, w, h, tag):
    os.makedirs(OUT, exist_ok=True); pg = await b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 700); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    E = pg.evaluate; shot = lambda n: pg.screenshot(path=f'{OUT}/{tag}-{n}.jpg', type='jpeg', quality=82)
    async def press(): await (pg.click('#use') if w < 700 else pg.keyboard.press('e'))
    async def boot(): await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_function('!!window.__om', timeout=180000)
    async def go(u, v, lvl=0): await E(f'Object.assign(__om.me,{{u:{u},v:{v},lvl:{lvl},stair:null}})'); await E('__om.frame(12)')
    async def look(u, y, v, n=34): await E(f'__om.aim({u},{y},{v})'); await E(f'__om.frame({n})')
    async def walk(u, v, n=900): return await E(f'''(()=>{{const m=__om.me;__om.keys.add('KeyW');let i=0;for(;i<{n}&&Math.hypot({u}-m.u,{v}-m.v)>.25;i++){{m.yaw=Math.atan2(-({u}-m.u),-({v}-m.v));m.pitch=0;__om.frame(1,1/30,false)}}__om.keys.delete('KeyW');return i<{n}}})()''')
    await boot(); await E('localStorage.clear()'); await boot(); C(f'{tag} title shows', await pg.is_visible('#start')); await pg.click('#start'); await E('__om.frame(4)'); await shot('0-arrive')
    await go(45, 14.2); await E('__om.me.yaw=0;__om.me.pitch=.02'); await E('__om.frame(4)'); await shot('0b-files'); C(f'{tag} the file wall is in reach', await E('__om.near()') == 'file'); await press(); C(f'{tag} a card opens with its source', 'http' in (await pg.get_attribute('#fA', 'href') or ''))
    for _ in range(7): await pg.click('#fX')
    C(f'{tag} all seven cards read', await E('__om.state().files.length') == 7); await pg.click('#fX'); await shot('0c-card'); await pg.click('#fC'); await go(45, 17)
    got = lambda: E('__om.state().got')
    await look(46, 1.6, 18.7); C(f'{tag} large doors', 'doors' in await got()); await shot('1-doors')
    await go(-3.6, 8.6); await E('__om.aim(-11.4,3.2,-1)'); await E('__om.frame(4)'); await shot('2-wheel'); await look(-11.6, 6.5, -2); C(f'{tag} walls: the tower', 'walls' in await got(), await E('__om.looking()'))
    await go(33.2, 5); await look(26, -.1, 1); C(f'{tag} the pool', 'pool' in await got(), await E('__om.looking()')); await E('__om.aim(4,2,1)'); await E('__om.frame(3)'); await shot('3-pool')
    await go(30, 11.3); await E('__om.me.yaw=Math.PI/2;__om.me.pitch=0'); await E('__om.frame(34)'); C(f'{tag} the walk', 'walk' in await got(), await E('__om.looking()')); await shot('4-walk')
    await E('__om.me.pitch=-1.1'); await E('__om.frame(34)'); C(f'{tag} the floor', 'floor' in await got())
    await E('__om.me.pitch=1.1'); await E('__om.frame(34)'); C(f'{tag} looking up', 'enclosed' in await got())
    for p in [(-33.9, 11.2), (-33.9, -11.2), (33.6, -11.2), (33.6, 3)]: ok = await walk(*p)
    C(f'{tag} all the way round', ok and 'around' in await got()); C(f'{tag} seven found, on to the record', await E('__om.state().step') == 'record'); await pg.wait_for_timeout(3600); await E('__om.frame(3)'); await shot('5-eighth')
    await go(-33.8, 6.7); ok = await walk(-23.2, 6.7) and await walk(-23.2, 11.2) and await walk(-14, 11.2); C(f'{tag} up the stairs to the radio', ok and await E('__om.me.lvl') == 1 and await E('__om.near()') == 'radio'); await press(); await E('__om.aim(-6,4.5,0)'); await E('__om.frame(4)'); await shot('6-gallery'); await press()
    await go(-17.5, 5); ok = await walk(-17.5, -9.2); C(f'{tag} over the footbridge', ok); await go(-17.5, -3); await E('__om.aim(-9,2.2,0)'); await E('__om.frame(4)'); await shot('7-bridge')
    await go(32.6, 0); await E('__om.aim(34.2,1.6,0)'); await E('__om.frame(3)'); C(f'{tag} the directory is in reach', await E('__om.near()') == 'directory'); await shot('8-directory'); await press(); C(f'{tag} eight to choose from', await pg.locator('#recL button').count() == 8); await shot('9-record')
    await pg.keyboard.press('Escape'); C(f'{tag} Escape closes the directory', await pg.is_hidden('#record')); await E('document.activeElement.blur()'); await pg.keyboard.press('Enter'); C(f'{tag} Enter opens it without answering', await pg.is_visible('#record') and await E('__om.state().misses') == 0); C(f'{tag} nothing behind it can be tabbed to', await E("document.getElementById('hud').inert"))
    await pg.click('#recL [data-i=pool]'); C(f'{tag} a true one holds', await E('__om.state().misses') == 1 and await E('__om.state().step') == 'record'); await pg.click('#recL [data-i=cityhall]'); C(f'{tag} the wrong one is struck out', await E('__om.state().done')); await shot('10-done')
    await pg.click('#recReal'); C(f'{tag} what’s real opens at the top', await E("document.getElementById('real').scrollTop") == 0); C(f'{tag} what’s real cites the report', 'R001300040001-4' in await pg.inner_text('#real')); await shot('11-real'); await pg.click('#realClose'); await pg.click('#recClose')
    info = await E('__om.info()'); print('     draw calls', info['calls'], 'triangles', info['triangles']); C(f'{tag} no sideways scroll', await E('document.documentElement.scrollWidth<=innerWidth'))
    await boot(); C(f'{tag} the save survives a reload', await E('__om.state().done')); C(f'{tag} no script errors', not errs, '; '.join(errs[:3])); await pg.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); s = os.environ.get('SIZES', 'phone,desk').split(',')
        if 'phone' in s: await play(b, 390, 844, 'phone')
        if 'desk' in s: await play(b, 1280, 800, 'desk')
        await b.close()
    print('FAILED:', fails) if fails else print('all ok'); sys.exit(1 if fails else 0)
asyncio.run(main())
