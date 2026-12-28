# Plays the Receiving Level headless at phone and desk sizes: lot, car down the ramp, all seven impressions by aiming at the
# real things, the loop, the stair, the mall, the directory. Run from the repo root with the site on :8769.
# NODE_MODULES (or THREE_DIR) = a folder with three/ and postprocessing/ so the 3D runs offline.
import asyncio, os, re, sys
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR')
URL = os.environ.get('URL', 'http://127.0.0.1:8769/mall-world/hillsdale.html?debug')
OUT = os.environ.get('OUT', '/tmp/hillsdale-shots')
async def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    if not m: return await route.continue_()
    await route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
fails = []
def C(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{extra}]' if extra else '')); ok or fails.append(name)
async def play(b, w, h, tag):
    os.makedirs(OUT, exist_ok=True)
    pg = await b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 700)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    await pg.goto(URL, wait_until='domcontentloaded')
    await pg.evaluate('localStorage.clear()'); await pg.reload(wait_until='domcontentloaded')
    await pg.wait_for_function('window.__hd', timeout=180000)
    C(f'{tag} title shows', await pg.is_visible('#start'))
    await pg.click('#start')
    st = lambda: pg.evaluate('JSON.stringify(__hd.state())')
    C(f'{tag} starts in the lot', '"step":"lot"' in await st())
    # get in the car and drive down the ramp
    C(f'{tag} car is in reach', 'car' in await pg.evaluate('__hd.near()'))
    await pg.evaluate('__hd.toggleCar()')
    await pg.evaluate("(()=>{const h=__hd; h.carS.yaw=Math.atan2(-0.606,-0.797)+Math.PI; const [lx,lz]=[0,-10]; })()")
    await pg.evaluate("(()=>{const h=__hd; const W=h.W; })()")
    # point the car down the ramp: local +z is the drive's direction
    await pg.evaluate("(()=>{const h=__hd; const c=Math.cos(Math.atan2(-0.606,-0.797)), s=Math.sin(Math.atan2(-0.606,-0.797)); h.carS.x = 22 + 0*c + (-12)*s; h.carS.z = 226 - 0*s + (-12)*c; h.carS.yaw = Math.atan2(-0.606,-0.797) + Math.PI; })()")
    await pg.evaluate("__hd.keys.add('KeyW')"); await pg.evaluate('__hd.step(150, 1/30)'); await pg.evaluate("__hd.keys.delete('KeyW')")
    C(f'{tag} the car drove down the ramp', await pg.evaluate("__hd.carS.level==='under' && __hd.carS.y < -3"), await pg.evaluate("[__hd.carS.level, __hd.carS.y.toFixed(2)]"))
    C(f'{tag} reaching the drive starts the perceiving', '"step":"drive"' in await st())
    await pg.evaluate('__hd.step(2)'); await pg.screenshot(path=f'{OUT}/{tag}-1-drive-car.jpg', type='jpeg', quality=78)
    await pg.evaluate('__hd.toggleCar()')
    C(f'{tag} out of the car, still underground', await pg.evaluate("__hd.me.level==='under' && !__hd.me.inCar"))
    # aim at each real thing for a moment
    targets = {'pipes': (3.7, -0.6, 'z+6'), 'curb': (-4.6, -5.6, 'z+3'), 'pillar': (-4.95, -4.0, 'p'), 'dock': (-8.4, -3.4, 'd'), 'truck': (-3.2, -4.0, 't')}
    await pg.evaluate('__hd.place(0, 56+12*1+6)')
    for look, js in [('pipes', '__hd.aim(3.7, -0.8, 56+12*1+9)'), ('curb', '__hd.aim(-4.55, -5.4, 56+12*1+8)'), ('pillar', '__hd.aim(-4.95, -3.5, 56+12*2)'),
                     ('dock', '__hd.aim(-8.4, -3.4, 56+12*1+6+.3)'), ('truck', '__hd.aim(-3.1, -4.2, 56+12*2.5)')]:
        await pg.evaluate(js); await pg.evaluate('__hd.step(1, 1/30)'); seen = await pg.evaluate('__hd.looking()')
        await pg.evaluate('__hd.step(36, 1/30)')
        C(f'{tag} looking at the {look}', look in await pg.evaluate("__hd.state().got.map(id=>__hd.G.IMPRESSIONS.find(i=>i.id===id).look)"), seen)
    await pg.screenshot(path=f'{OUT}/{tag}-2-truck.jpg', type='jpeg', quality=78)
    # the loop: walk past the end before the drive is perceived
    loops0 = await pg.evaluate('__hd.state().loops')
    await pg.evaluate('__hd.place(0, 56+158)'); await pg.evaluate('__hd.step(2, 1/30)')
    C(f'{tag} the drive loops back', await pg.evaluate('__hd.state().loops') == loops0 + 1, await pg.evaluate('__hd.state().dockBase'))
    # long and cooler: look down the drive's length, then at the floor
    await pg.evaluate('__hd.place(0, 80)'); await pg.evaluate('__hd.aim(0, -4.55, 200)'); await pg.evaluate('__hd.step(32, 1/30)')
    await pg.evaluate('__hd.look(__hd.me.yaw, -1.1)'); await pg.evaluate('__hd.step(32, 1/30)')
    C(f'{tag} all seven impressions', await pg.evaluate('__hd.state().got.length') == 7, await pg.evaluate('__hd.state().got.join(",")'))
    C(f'{tag} the vision plays when the drive opens', await pg.evaluate('__hd.vision()'))
    await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{OUT}/{tag}-2b-vision.jpg', type='jpeg', quality=78)
    await pg.click('#vision'); C(f'{tag} the vision can be skipped', not await pg.evaluate('__hd.vision()'))
    C(f'{tag} the stair door is lit', await pg.evaluate('__hd.W.stair.visible'))
    await pg.evaluate('__hd.place(0, 56+240-2)'); await pg.evaluate('__hd.look(__hd.me.yaw, 0)'); await pg.evaluate('__hd.aim(0, -5, 56+240)'); await pg.evaluate('__hd.step(2)')
    await pg.screenshot(path=f'{OUT}/{tag}-3-stair.jpg', type='jpeg', quality=78)
    C(f'{tag} the stair is in reach', 'stair' in await pg.evaluate('__hd.near()'))
    await pg.evaluate('__hd.use()'); await pg.evaluate('__hd.step(30, 1/30)')
    C(f'{tag} up in the mall', await pg.evaluate("__hd.me.level==='mall0'") and '"step":"mall"' in await st())
    await pg.screenshot(path=f'{OUT}/{tag}-4-mall.jpg', type='jpeg', quality=78)
    # ride the up escalator
    await pg.evaluate("Object.assign(__hd.me,{x:-1.9,z:59,yaw:Math.PI,pitch:0})"); await pg.evaluate("__hd.keys.add('KeyW')"); await pg.evaluate('__hd.step(200, 1/30)'); await pg.evaluate("__hd.keys.delete('KeyW')")
    C(f'{tag} the escalator takes you up', await pg.evaluate("__hd.me.level==='mall1'"), await pg.evaluate("[__hd.me.level, __hd.me.z.toFixed(1)]"))
    await pg.screenshot(path=f'{OUT}/{tag}-5-upper.jpg', type='jpeg', quality=78)
    # fountain and directory
    await pg.evaluate("Object.assign(__hd.me,{level:'mall0',x:-4.5,z:83,yaw:Math.PI/2,pitch:0})"); await pg.evaluate('__hd.step(1)')
    C(f'{tag} the fountain takes a coin', 'coin' in await pg.evaluate('__hd.near()')); await pg.evaluate('__hd.use()')
    C(f'{tag} coin counted', await pg.evaluate('__hd.state().coins') == 1)
    # the sushi bar: walk in from the concourse, sit at the counter
    await pg.evaluate("Object.assign(__hd.me,{level:'mall0',x:6,z:117,yaw:-Math.PI/2,pitch:0})"); await pg.evaluate("__hd.keys.add('KeyW')"); await pg.evaluate('__hd.step(60, 1/30)'); await pg.evaluate("__hd.keys.delete('KeyW')")
    C(f'{tag} walked into the sushi bar', await pg.evaluate('__hd.me.x > 9.5'), await pg.evaluate('__hd.me.x.toFixed(1)'))
    C(f'{tag} the counter is in reach', 'sushi' in await pg.evaluate('__hd.near()')); await pg.evaluate('__hd.use()'); await pg.evaluate('__hd.step(4)')
    C(f'{tag} the chef serves a piece', await pg.evaluate('__hd.W.sushi.served') == 1)
    await pg.screenshot(path=f'{OUT}/{tag}-5b-sushi.jpg', type='jpeg', quality=78)
    # the club: through the doorway at the far end
    await pg.evaluate("Object.assign(__hd.me,{level:'mall0',x:11,z:146,yaw:Math.PI,pitch:0})"); await pg.evaluate("__hd.keys.add('KeyW')"); await pg.evaluate('__hd.step(125, 1/30)'); await pg.evaluate("__hd.keys.delete('KeyW')")
    C(f'{tag} through the doorway into the club', await pg.evaluate('__hd.me.z > 152'), await pg.evaluate('__hd.me.z.toFixed(1)'))
    await pg.evaluate('__hd.step(3)'); await pg.screenshot(path=f'{OUT}/{tag}-5c-club.jpg', type='jpeg', quality=78)
    await pg.evaluate("Object.assign(__hd.me,{x:22.5,z:171.4,yaw:Math.PI,pitch:0})"); await pg.evaluate('__hd.step(1)')
    C(f'{tag} the DJ booth is in reach', 'dj' in await pg.evaluate('__hd.near()')); await pg.evaluate('__hd.use()')
    C(f'{tag} the record changes', await pg.evaluate('__hd.W.club.pattern') == 1)
    await pg.evaluate("Object.assign(__hd.me,{x:13.4,z:177,yaw:0,pitch:0})"); await pg.evaluate('__hd.step(1)')
    C(f'{tag} the booth is in reach', 'booth' in await pg.evaluate('__hd.near()')); await pg.evaluate('__hd.use()'); await pg.evaluate('__hd.step(3)')
    await pg.screenshot(path=f'{OUT}/{tag}-5d-booth.jpg', type='jpeg', quality=78)
    await pg.evaluate("Object.assign(__hd.me,{level:'mall0',x:-7,z:63.6,yaw:Math.PI,pitch:0})"); await pg.evaluate('__hd.step(1)')
    C(f'{tag} the directory is in reach', 'directory' in await pg.evaluate('__hd.near()'))
    await pg.evaluate('__hd.use()')
    C(f'{tag} the feedback card names the real target', await pg.is_visible('#feedback') and 'Hillsdale' in await pg.inner_text('#feedback'))
    C(f'{tag} the session went to the research log', await pg.evaluate("(()=>{try{return JSON.stringify(localStorage).includes('Receiving Level')}catch{return false}})()"))
    await pg.screenshot(path=f'{OUT}/{tag}-6-feedback.jpg', type='jpeg', quality=78)
    await pg.click('#fbReal'); C(f'{tag} what\'s real cites the CIA document', 'CIA-RDP96-00789R000500020001-4' in await pg.inner_text('#real'))
    # a reload keeps the run
    await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_function('window.__hd', timeout=180000)
    C(f'{tag} the save survives a reload', '"step":"done"' in await st())
    C(f'{tag} no script errors', not errs, '; '.join(errs[:3]))
    await pg.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        sizes = os.environ.get('SIZES', 'phone,desk').split(',')
        if 'phone' in sizes: await play(b, 390, 844, 'phone')
        if 'desk' in sizes: await play(b, 1280, 800, 'desk')
        await b.close()
    print('FAILED:', fails) if fails else print('all ok'); sys.exit(1 if fails else 0)
asyncio.run(main())
