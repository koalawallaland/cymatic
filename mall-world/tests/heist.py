"""Headless playtest of Gate 0, the small heist: look through the scope, paint a camera, get refused at a person, sneak, get
caught, wake, take the pass and leave. Uses real clicks and keys for every control it can. Run from the repo root with a server
on 8769: THREE_DIR=/path/to/node_modules python3 mall-world/tests/heist.py   (SIZES=phone,desk,wide; OUT=folder for screenshots)"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR'); OUT = os.environ.get('OUT', '/tmp/heist-shots'); os.makedirs(OUT, exist_ok=True)
SIZES = {k: v for k, v in {'phone': (390, 844), 'wide': (844, 390), 'desk': (1280, 720)}.items() if k in os.environ.get('SIZES', 'phone,wide,desk').split(',')}
fails = []
def C(name, ok, info=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{info}]' if info != '' else ''), flush=True); ok or fails.append(name)
async def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    if not m: return await route.continue_()
    await route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})

async def run(b, tag, size):
    touch = tag != 'desk'; ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    E = pg.evaluate
    async def shot(n): await pg.screenshot(path=f'{OUT}/{tag}-{n}.jpg', type='jpeg', quality=80, timeout=120000)
    await pg.goto('http://127.0.0.1:8769/mall-world/heist.html?debug'); await pg.wait_for_function('window.__heist', timeout=180000); await E('window.__heistHold = 1; __heist.step(2)'); await shot('1-title')
    C(f'{tag} title fits', await E("(()=>{const r=document.querySelector('#start').getBoundingClientRect(),c=document.querySelector('#title');return r.bottom<=innerHeight||c.scrollHeight>c.clientHeight})()"))
    await pg.click('#start'); await E('__heist.step(10)'); await shot('2-start'); C(f'{tag} starts upstairs', await E('__heist.w.p.y') == 4)
    z = await E('__heist.w.p.z')
    if touch:
        p = await pg.locator('#pad').bounding_box(); cx, cy = p['x'] + p['width'] / 2, p['y'] + p['height'] / 2
        await E(f"(()=>{{const p=document.querySelector('#pad'),o={{pointerId:5,clientX:{cx},clientY:{cy - 60},bubbles:true}};p.setPointerCapture=()=>{{}};p.dispatchEvent(new PointerEvent('pointerdown',o));__heist.step(20);p.dispatchEvent(new PointerEvent('pointerup',o))}})()")
    else:
        await pg.keyboard.down('w'); await E('__heist.step(20)'); await pg.keyboard.up('w')
    C(f'{tag} walks forward', await E('__heist.w.p.z') < z - .6, round(z - await E('__heist.w.p.z'), 2))
    # the scope, then a real shot at a camera
    await E('__heist.put(16, 28.7, 0); __heist.step(3)')
    if touch: await pg.click('#bScope')
    else: await pg.mouse.move(640, 360); await pg.mouse.down(button='right')
    await E('__heist.step(16)'); C(f'{tag} scope opens', await E("document.body.classList.contains('scoped')"))
    await E('__heist.view.zoom=14; __heist.view.breath=1; __heist.step(4); (()=>{const c=__heist.w.cams[1];__heist.aimAt(c.x,c.y,c.z)})(); __heist.view.sx=0; __heist.step(1)'); await shot('3-scope')
    if touch: await pg.click('#bFire')
    else: await pg.mouse.down(button='left'); await pg.mouse.up(button='left')
    await E('__heist.step(20)'); C(f'{tag} one shot blinds the camera', await E('__heist.w.cams[1].blind && __heist.w.shots === 6'), await E('__heist.w.shots')); await shot('4-hit')
    await E('(()=>{const g=__heist.w.guards[1];g.x=27;g.z=16.6;g.wait=99;__heist.step(2);__heist.aimAt(g.x,g.y+1.3,g.z);__heist.view.sx=0;__heist.step(1);__heist.shoot();__heist.step(2)})()'); C(f'{tag} the rifle refuses a person', await E('__heist.w.shots') == 6 and await E("document.querySelector('#scope').classList.contains('person')")); await shot('5-person')
    if touch: await pg.click('#bScope')
    else: await pg.mouse.up(button='right')
    await E('__heist.step(1)')
    # crouch behind the seats, then hide
    await E('__heist.w.guards.forEach(g=>g.sus=0); __heist.put(16.6, 23.4, 0); __heist.view.yaw=.3; __heist.view.pitch=-.2')
    if touch: await pg.click('#bCrouch')
    else: await pg.keyboard.press('c')
    await E('__heist.step(16)'); C(f'{tag} crouches', await E('__heist.w.p.crouch')); await shot('6-crouch')
    await E('__heist.put(20.9, 26.4, 0); __heist.step(2)'); C(f'{tag} offers a hiding place', await pg.inner_text('#use') == 'Hide', await pg.inner_text('#use'))
    if touch: await pg.click('#use')
    else: await pg.keyboard.press('e')
    await E('__heist.step(4)'); C(f'{tag} hides', await E('__heist.w.p.hide') >= 0); await E('__heist.w.use(); __heist.touch.crouch=false; __heist.step(6)')
    # caught, wake
    await E('(()=>{const w=__heist.w,g=w.guards[0];__heist.put(15,16,0);g.x=11;g.z=14.6;g.yaw=1.4;__heist.view.yaw=1.2;g.sus=.97;for(let i=0;i<200&&w.state==="play";i++)__heist.step(1)})()'); C(f'{tag} a guard reaches you', await E('__heist.w.state') == 'caught'); await E('__heist.step(40)'); await shot('7-wand')
    await E('__heist.step(60)'); C(f'{tag} caught card', await pg.is_visible('#caughtCard')); C(f'{tag} Seen went up', await E("JSON.parse(localStorage.getItem('mw-world')).seen") > 8); await pg.click('#wakeUp'); await E('__heist.step(3)'); C(f'{tag} wakes upstairs, paint kept', await E('__heist.w.p.y===4 && __heist.w.cams[1].blind && __heist.w.state==="play"'))
    # the pass and the gate
    await E('__heist.w.guards.length=0; __heist.w.cams.forEach(c=>c.blind=true); __heist.w.drone.down=__heist.w.drone.landed=true; __heist.put(18.8, 3.5, 0); __heist.view.yaw=.2; __heist.view.pitch=-.3; __heist.step(8)'); C(f'{tag} the pass is in reach', await pg.inner_text('#use') == 'Take the pass'); await shot('8-pass')
    if touch: await pg.click('#use')
    else: await pg.keyboard.press('e')
    await E('__heist.step(10)'); C(f'{tag} carrying it', await E('__heist.w.prize && __heist.w.shutter')); await E("__heist.w.way='belt'; __heist.put(44, 2, 0); __heist.view.yaw=0; __heist.step(6)"); await shot('9-gate')
    if touch: await pg.click('#use')
    else: await pg.keyboard.press('e')
    await E('__heist.step(4)'); await pg.wait_for_selector('#wonCard', state='visible', timeout=20000); C(f'{tag} out', True); await shot('10-won'); s = await E("JSON.parse(localStorage.getItem('mw-heist'))"); C(f'{tag} saved', s['wins'] == 1 and s['caught'] == 1 and s['ways']['belt'] == 1, s)
    # use a way twice and someone is waiting there
    await E("(()=>{const s=JSON.parse(localStorage.getItem('mw-heist'));s.ways.belt=3;localStorage.setItem('mw-heist',JSON.stringify(s))})()"); await pg.click('#wonCard [data-again]'); await E('__heist.step(3)'); C(f'{tag} they expect the belt next time', await E("__heist.w.post") == 'belt' and await E('__heist.w.guards.length') == 5)
    small = await E("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&(b.getBoundingClientRect().height<44||b.getBoundingClientRect().width<44)).map(b=>b.id||b.textContent)"); C(f'{tag} tap targets are 44 px or more', not small, small)
    out = await E("[...document.querySelectorAll('#hud button,#pad,#gem')].filter(b=>b.offsetParent).filter(b=>{const r=b.getBoundingClientRect();return r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight}).map(b=>b.id)"); C(f'{tag} controls stay on screen', not out, out)
    # two thumbs at once, and a screen faster than 60 Hz
    await E("__heist.w.guards.length=0; __heist.w.cams.forEach(c=>c.blind=true); __heist.w.drone.down=true; __heist.w.drone.landed=true; __heist.put(24,24+8,0); __heist.view.yaw=-Math.PI/2; __heist.step(4)")
    if touch:
        cdp = await ctx.new_cdp_session(pg); r = await pg.locator('#pad').bounding_box(); q = await pg.locator('#bCrouch').bounding_box(); A = {'x': r['x'] + r['width'] / 2, 'y': r['y'] + 20, 'id': 1}; B = {'x': q['x'] + 20, 'y': q['y'] + 20, 'id': 2}
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [A]}); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [A, B]}); C(f'{tag} crouch works while the other thumb walks', await E('__heist.touch.crouch && __heist.touch.y < -.3')); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await E('__heist.touch.crouch=false')
    n = await E("(()=>{let n=0;const h=__heist;h.keys.add('KeyW');for(let i=0;i<10;i++){h.put(16,32.7,0);h.view.yaw=-Math.PI/2;h.w.p.dashCool=0;h.w.p.dash=0;h.step(1+i%2,1/144);h.keys.add('dash');h.step(4,1/144);if(h.w.p.dashCool>0)n++}h.put(20,32.9,0);h.view.yaw=-Math.PI/2;h.step(60,1/144);h.keys.clear();return [n,h.kt.rotation.y]})()"); C(f'{tag} every dash counts at 144 Hz', n[0] == 10, n[0]); C(f'{tag} she faces the way she walks at 144 Hz', abs(n[1] % 6.2832 - 1.5708) < .1, round(n[1], 2))
    print('     draw', await E('__heist.info()')); C(f'{tag} no page errors', not errs, errs[:2]); await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for k, v in SIZES.items(): await run(b, k, v)
        await b.close()
    print(f'{len(fails)} failed'); sys.exit(bool(fails))
asyncio.run(main())
