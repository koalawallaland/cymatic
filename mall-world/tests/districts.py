"""Headless playtest of the real-map districts: load, walk to a piece of public art and read it, drive, map view.
Run from the repo root with a server on 8769: THREE_DIR=/path/to/node_modules python3 mall-world/tests/districts.py
AREAS (comma list) and SIZES (phone,desk) narrow it. Screenshots go to OUT (default /tmp/district-shots)."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR')
OUT = os.environ.get('OUT', '/tmp/district-shots')
AREAS = os.environ.get('AREAS', 'shibuya,beverly-hills,nagasaki-peace').split(',')
SIZES = {'phone': (390, 844), 'desk': (1280, 720)}
SIZES = {k: v for k, v in SIZES.items() if k in os.environ.get('SIZES', 'phone,desk').split(',')}
fails = []

def C(name, ok, info=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{info}]' if info != '' else '')); ok or fails.append(name)

async def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    if not m: return await route.continue_()
    await route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})

async def run(b, tag, size, area):
    pg = await b.new_page(viewport={'width': size[0], 'height': size[1]}, has_touch=tag == 'phone')
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    await pg.goto(f'http://127.0.0.1:8769/mall-world/district.html?debug&a={area}')
    await pg.wait_for_function('window.__dt', timeout=120000)
    C(f'{tag} {area} title shows', await pg.is_visible('#title'))
    n = await pg.evaluate('__dt.map.art.length')
    if not n: C(f'{tag} {area} says there is no art to find', 'No public art' in await pg.inner_text('#placeHow'))
    await pg.click('#start'); await pg.evaluate('__dt.step(2)')
    if n: await art(pg, tag, area)
    else: C(f'{tag} {area} goal says to explore', 'Explore' in await pg.inner_text('#goal'))
    await drive(pg, tag, area, errs)

async def art(pg, tag, area):
    # walk up to the first artwork and read it
    await pg.evaluate('(()=>{const a=__dt.map.art[0]; __dt.place(a.x+2, a.z+2); __dt.step(2);})()')
    C(f'{tag} {area} art is in reach', 'art' in await pg.evaluate('__dt.near().map(n=>n.kind)'))
    # on a desk the pointer is locked to the view, so read with E; on a phone tap the button
    if tag == 'phone': await pg.click('#use')
    else: await pg.keyboard.press('e')
    await pg.wait_for_timeout(200)
    C(f'{tag} {area} the art card opens with its source', await pg.is_visible('#art') and (await pg.get_attribute('#artLink', 'href')).startswith('https://'))
    await pg.screenshot(path=f'{OUT}/{tag}-{area}-1-art.jpg', type='jpeg', quality=78, timeout=90000)
    await pg.click('#artClose')
    C(f'{tag} {area} the find is counted', '1 of' in await pg.inner_text('#goal'))

async def drive(pg, tag, area, errs):
    # the car: back to it, drive forward
    await pg.evaluate('(()=>{__dt.place(__dt.carS.x+1.5, __dt.carS.z); __dt.toggleCar();})()')
    x0 = await pg.evaluate('[__dt.carS.x,__dt.carS.z]')
    await pg.evaluate("__dt.keys.add('KeyW')"); await pg.evaluate('__dt.step(90, 1/30)'); await pg.evaluate("__dt.keys.delete('KeyW')")
    x1 = await pg.evaluate('[__dt.carS.x,__dt.carS.z]')
    C(f'{tag} {area} the car drives', ((x1[0] - x0[0]) ** 2 + (x1[1] - x0[1]) ** 2) ** .5 > 5, round(((x1[0] - x0[0]) ** 2 + (x1[1] - x0[1]) ** 2) ** .5, 1))
    await pg.screenshot(path=f'{OUT}/{tag}-{area}-2-drive.jpg', type='jpeg', quality=78, timeout=90000)
    await pg.evaluate('__dt.overview(true)'); await pg.evaluate('__dt.step(1)')
    await pg.screenshot(path=f'{OUT}/{tag}-{area}-3-map.jpg', type='jpeg', quality=78, timeout=90000)
    await pg.evaluate('__dt.overview(false)')
    await pg.evaluate('document.exitPointerLock()'); await pg.click('#menuBtn')
    C(f'{tag} {area} the menu lists every place', await pg.evaluate("document.querySelectorAll('#places a').length") >= 24)
    C(f'{tag} {area} no page errors', not errs, errs[:2])
    if area == AREAS[0]:
        # noclip: lean into a building wall and fall through into the Backrooms
        await pg.click('#menu [id=resume]') if await pg.is_visible('#menu') else None
        dbg = await pg.evaluate('''(()=>{ if (__dt.me.inCar) __dt.toggleCar(); const b=__dt.map.buildings.find(b=>b.pts.length>=4 && Math.hypot(b.pts[0][0],b.pts[0][1])<300)||__dt.map.buildings.find(b=>b.pts.length>=4);
          const [ax,az]=b.pts[0],[bx,bz]=b.pts[1], cx=b.pts.reduce((s,p)=>s+p[0],0)/b.pts.length, cz=b.pts.reduce((s,p)=>s+p[1],0)/b.pts.length, mx=(ax+bx)/2, mz=(az+bz)/2, L=Math.hypot(cx-mx,cz-mz);
          __dt.place(mx-(cx-mx)/L*.6, mz-(cz-mz)/L*.6); __dt.look(Math.atan2(-(cx-mx),-(cz-mz)),0); const x0=[__dt.me.x,__dt.me.z]; __dt.keys.add('KeyW'); __dt.step(130,1/30); return JSON.stringify({x0, x1:[__dt.me.x,__dt.me.z], car:__dt.me.inCar, cls:document.body.className, keys:[...__dt.keys]}); })()''')
        try: await pg.wait_for_url('**/backrooms.html?from=*', timeout=30000); ok = True
        except Exception: ok = False
        C(f'{tag} {area} leaning on a wall noclips into the Backrooms', ok, pg.url if ok else dbg)
    await pg.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for tag, size in SIZES.items():
            for area in AREAS: await run(b, tag, size, area)
        await b.close()
    print('all ok' if not fails else f'{len(fails)} failed'); sys.exit(1 if fails else 0)

asyncio.run(main())
