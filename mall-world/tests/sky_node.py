"""Sky Node · 45F inside Mall World: it is last on the place menu (so no place changes pitch) and on the Resonance map;
travel puts you inside a lift that counts up to 45 and opens on the lobby over the night city; every room draws with no
page errors (lobby, panel wall, control room, orb, red corridor, window); a tap on a panel plays its transmission; a tap on a
console key lights it; the TX key sends a signal and, a while later, an answer comes back; standing under the rings tunes
them; the orb answers your approach and a tap; the floor card carries the credit; reduced motion holds everything; and the
renderer stays inside the budget (desktop 300 calls / 750k triangles, phone 150 / 300k). Desk 1280x800 and phone 390x844.
Serves the repo root on PORT (default 8774) itself; NODE_MODULES (or THREE_DIR's parent) answers cdn.jsdelivr.net.
  NODE_MODULES=/tmp/pp SHOTS=/tmp/sky-shots flock /tmp/browser.lock python3 mall-world/tests/sky_node.py"""
import asyncio, json, os, pathlib, re, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
PORT = int(os.environ.get('PORT', '8774'))
NM = os.environ.get('NODE_MODULES') or (os.path.dirname(os.environ['THREE_DIR']) if os.environ.get('THREE_DIR') else '/tmp/pp')
SHOTS = os.environ.get('SHOTS', '/tmp/sky-shots'); os.makedirs(SHOTS, exist_ok=True)
SIZES = {'desk': (1280, 800), 'phone': (390, 844)}; SIZES = {k: v for k, v in SIZES.items() if k in os.environ.get('SIZES', 'desk,phone').split(',')}
BUDGET = {'desk': (300, 750_000), 'phone': (150, 300_000)}
ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
SX = 12000
# where to stand in each room and what to look at (floor coordinates)
VIEWS = [('2-lobby', 5, -9, -8, 2.0, 0), ('3-lobby-city', 7, -3, 40, -25, -20), ('4-panel-wall', 2.5, -17, -9, 4.2, -34),
         ('5-control-room', 2.5, -45.2, 0, 2.0, -58), ('6-console', 1.6, -55.6, -.6, 1.0, -57.6), ('7-foil', 0, -47.5, 0, 4.6, -62), ('7b-control-side', -6.5, -46.5, 0, 3.2, -60),
         ('8-alcove', 7.2, -68.5, 12, 2.4, -68.5), ('9-orb', 0, -81.2, 0, 4.4, -89.4), ('10-red-corridor', 0, -101.5, 0, 2.2, -134),
         ('11-window', 0, -146.5, 0, -40, -260)]
COVER = """(()=>{const r=__t.skynode.displayRect();if(!r)return {r:null};
      const inView=r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;const over=[];const big=innerWidth*innerHeight*.3;
      for(const e of document.body.querySelectorAll('*')){if(e.closest('#view'))continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)continue;
        const b=e.getBoundingClientRect();if(!b.width||!b.height||b.width*b.height>big)continue;
        const solid=cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='transparent'||[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
        if(!solid)continue;if(b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top)over.push((e.id||e.tagName)+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')+':'+(e.textContent||'').trim().slice(0,24));}
      return {r,inView,over,objective:!!document.getElementById('objective')&&getComputedStyle(document.getElementById('objective')).display!=='none'};})()"""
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
    vp = pg.viewport_size; await pg.mouse.move(vp['width'] / 2, vp['height'] / 2)
    await pg.evaluate("""([x,z,lx,ly,lz])=>{const p=__t.player;p.stand?.();p.pos.set(x,1.6,z);p.vel.set(0,0,0);p.keys.clear();
      const dx=lx-x,dy=ly-1.6,dz=lz-z;p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.max(-1.3,Math.min(1.3,Math.atan2(dy,Math.hypot(dx,dz))));}""", [SX + x, z, SX + lx, ly, lz])

async def aim_at(pg, wx, wy, wz):
    # turn to face a world point from where you stand (so the captured mouse's centre aims at it)
    await pg.evaluate("""([x,y,z])=>{const p=__t.player;const dx=x-p.pos.x,dy=y-1.6,dz=z-p.pos.z;p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2(dy,Math.hypot(dx,dz));}""", [wx, wy, wz])

async def tap(pg, touch, pt):
    if touch: await pg.touchscreen.tap(pt['x'], pt['y'])
    else: await pg.mouse.down(); await pg.mouse.up()

async def use_button(pg, pattern, timeout=12000):
    await pg.wait_for_function("(re)=>{const u=document.getElementById('use');return u&&!u.hidden&&new RegExp(re).test(u.textContent)}", arg=pattern, timeout=timeout)
    await pg.evaluate("document.getElementById('use').click()")

async def run(b, tag, size):
    touch = tag == 'phone'
    ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch)
    if not touch: await ctx.add_init_script(LOCK_SHIM)
    await ctx.add_init_script("try{localStorage.clear();localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-dive-v1','1');localStorage.setItem('mw-view','%s')}catch(e){}" % os.environ.get('VIEW', 'first'))
    await ctx.route('**/cdn.jsdelivr.net/**', local)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(f'http://127.0.0.1:{PORT}/mall-world/?debug', wait_until='domcontentloaded')
    await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=180000)
    await pg.click('#enter'); await pg.wait_for_function('__t.player.locked', timeout=20000)
    opts = await pg.evaluate("[...document.getElementById('destination').options].map(o=>[o.value,o.text])")
    C(f'{tag} on the place menu, last', opts[-1][0] == 'skynode' and opts[-2][0] == 'goldfish', opts[-2:])
    atlas = await pg.evaluate("[...document.querySelectorAll('#atlas *')].some(e=>e.children.length===0&&/Sky Node/.test(e.textContent))||[...document.querySelectorAll('#atlas option,#atlas li,#atlas button')].map(e=>e.textContent).join('|')")
    C(f'{tag} on the Resonance map', atlas is True or 'Sky Node' in str(atlas), str(atlas)[-80:] if atlas is not True else '')
    await pg.evaluate("(()=>{const s=document.getElementById('destination');s.value='skynode';s.dispatchEvent(new Event('change'))})()")
    await pg.wait_for_function('__t.skynode.built && __t.skynode.ready && __t.skynode.inside', timeout=90000)
    # the ride: inside the car, doors shut, the display counting up
    await pg.wait_for_function("__t.skynode.hall.lift.state==='up' && __t.skynode.hall.lift.floor>3", timeout=30000)
    await pg.screenshot(path=f'{SHOTS}/{tag}-0-lift-counting.jpg', type='jpeg', quality=84)
    zone = await pg.evaluate("document.getElementById('zone').textContent")
    floors = await pg.evaluate("__t.skynode.hall.lift.floor")
    C(f'{tag} travel lands inside the lift, riding up', 'LIFT' in zone and await pg.evaluate('__t.skynode.riding'), f'{zone} / floor {floors}')
    # the floor count is the arrival's main beat: the display must be on screen and nothing of the HUD over it
    cover = await pg.evaluate(COVER)
    C(f'{tag} the floor display is on screen and nothing covers it', cover['r'] is not None and cover['inView'] and not cover['over'] and not cover['objective'], cover)
    agree = await pg.evaluate("(()=>{const z=document.getElementById('zone').textContent,m=/(\\d\\d)F · LIFT/.exec(z);return {z,lift:__t.skynode.hall.lift.floor,ok:!!m&&+m[1]===__t.skynode.hall.lift.floor}})()")
    C(f'{tag} the zone label shows the floor the display shows', agree['ok'], agree)
    pos0 = await pg.evaluate("__t.player.pos.z")
    await pg.evaluate("__t.player.keys.add('KeyW')"); await pg.wait_for_timeout(1500); await pg.evaluate("__t.player.keys.clear()")
    C(f'{tag} the shut doors hold you in the car', await pg.evaluate("__t.player.pos.z") > 1.9 + 0 * pos0, await pg.evaluate("__t.player.pos.z"))
    await stand(pg, 0, 3.6, 0, 1.6, -6)
    await pg.wait_for_function("__t.skynode.hall.lift.state==='open'", timeout=180000)
    await pg.wait_for_timeout(1200)
    zone = await pg.evaluate("document.getElementById('zone').textContent")
    C(f'{tag} the lift reaches 45 and opens', await pg.evaluate("__t.skynode.hall.lift.floor") == 45 and 'SKY NODE · 45F' in zone, zone)
    await pg.screenshot(path=f'{SHOTS}/{tag}-1-lift-open.jpg', type='jpeg', quality=84)
    # the view the arrival leaves you with: facing the doors, tilted up at the display
    await pg.evaluate("(()=>{const p=__t.player;p.yaw=0;p.pitch=.22})()"); await pg.wait_for_timeout(600)
    cover2 = await pg.evaluate(COVER)
    C(f'{tag} with the doors open, the banner still keeps off the display', cover2['r'] is not None and cover2['inView'] and not cover2['over'] and not cover2['objective'], cover2)
    await stand(pg, 0, -1.5, 0, 1.6, -8); await pg.wait_for_timeout(800)
    C(f'{tag} the banner comes back once you step out', await pg.evaluate("!document.body.classList.contains('sky-riding')"))
    worst = {'calls': 0, 'triangles': 0}
    for name, x, z, lx, ly, lz in VIEWS:
        await stand(pg, x, z, lx, ly, lz); await pg.wait_for_timeout(2600)
        await pg.screenshot(path=f'{SHOTS}/{tag}-{name}.jpg', type='jpeg', quality=86)
        st = await pg.evaluate('__t.skynode.renderStats()')
        worst = {k: max(worst[k], st[k]) for k in worst}
        print(f'     {tag} {name}: {json.dumps(st)}', flush=True)
    calls, tris = BUDGET[tag]
    C(f'{tag} draw calls within budget', worst['calls'] <= calls, f"worst {worst['calls']} of {calls}")
    C(f'{tag} triangles within budget', worst['triangles'] <= tris, f"worst {worst['triangles']} of {tris}")
    # a panel: tap it and it plays its transmission (its figure settles)
    pi = await pg.evaluate("(()=>{const L=__t.skynode.hall.panels.list;return L.find(p=>p.r===1&&p.c===4).i})()")
    pz = await pg.evaluate(f"__t.skynode.hall.panels.list[{pi}].z"); py = await pg.evaluate(f"__t.skynode.hall.panels.list[{pi}].y")
    await stand(pg, -5.6, pz, -9, py, pz); await aim_at(pg, SX - 8.9, py, pz); await pg.wait_for_timeout(700)
    pt = await pg.evaluate(f"__t.skynode.where('panel:{pi}')")
    if pt:
        await tap(pg, touch, pt); await pg.wait_for_timeout(500)
        tp = await pg.evaluate(f"__t.skynode.hall.panels.list[{pi}].tap")
        C(f'{tag} a tap on a panel plays its transmission', tp > 0 and await pg.evaluate('__t.skynode.stats.panels') >= 1, f'tap {tp:.2f}')
        await pg.screenshot(path=f'{SHOTS}/{tag}-12-panel-tap.jpg', type='jpeg', quality=86)
    else: C(f'{tag} the panel is on screen', False)
    # a console key: tap it and it lights (or goes out)
    ki = await pg.evaluate("(()=>{const K=__t.skynode.hall.control.keys;return K.findIndex(k=>k.seg===3)})()")
    kp = await pg.evaluate(f"(()=>{{const m=new __t.skynode.hall.group.matrix.constructor();__t.skynode.hall.control.keyMesh.getMatrixAt({ki},m);const e=m.elements;return [e[12]+{SX},e[13],e[14]]}})()")
    await stand(pg, kp[0] - SX + .35 * 0, kp[2] + 1.3, kp[0] - SX, kp[1], kp[2]); await aim_at(pg, *kp); await pg.wait_for_timeout(700)
    lit0 = await pg.evaluate(f"__t.skynode.hall.control.keys[{ki}].lit")
    pt = await pg.evaluate(f"__t.skynode.where('key:{ki}')")
    if pt:
        await tap(pg, touch, pt); await pg.wait_for_timeout(400)
        lit1 = await pg.evaluate(f"__t.skynode.hall.control.keys[{ki}].lit")
        C(f'{tag} a tap on a console key toggles its light', lit1 != lit0, f'{lit0} -> {lit1}')
    else: C(f'{tag} the key is on screen', False)
    # send a signal from the TX key, then wait for the answer
    await stand(pg, 0, -55.9, 0, 1.0, -57); await pg.wait_for_timeout(500)
    await use_button(pg, 'Send a signal')
    await pg.wait_for_timeout(1500)
    sending = await pg.evaluate("(()=>{const s=__t.skynode.hall.control.st;return {send:s.send,sent:s.sent}})()")
    C(f'{tag} the TX key sends', sending['sent'] == 1, sending)
    await stand(pg, 3.2, -45.5, 0, 4.4, -58); await pg.wait_for_timeout(2200)
    await pg.screenshot(path=f'{SHOTS}/{tag}-13-sending.jpg', type='jpeg', quality=86)
    lit_wins = await pg.evaluate("(()=>{const m=__t.skynode.hall.control;let n=0;const c=m.wins.length;return c})()")
    await stand(pg, 6.5, -47, -11.8, 3.6, -52)
    await pg.wait_for_function("__t.skynode.hall.control.st.replies>=1", timeout=240000)
    await pg.wait_for_timeout(1600)
    await pg.screenshot(path=f'{SHOTS}/{tag}-14-reply.jpg', type='jpeg', quality=86)
    C(f'{tag} an answer comes back', await pg.evaluate("__t.skynode.hall.control.st.replies") == 1 and await pg.evaluate("__t.skynode.hall.control.galUni.uReply.value") > 0, f'{lit_wins} windows')
    # tune the rings from the mark under them
    await stand(pg, 0, -48.6, 0, 5, -49.6)
    await pg.wait_for_function("__t.skynode.hall.control.st.reply===0", timeout=120000)
    await use_button(pg, 'Tune the orbits')
    await pg.wait_for_function("__t.skynode.hall.control.st.tune>.6", timeout=120000)
    await pg.screenshot(path=f'{SHOTS}/{tag}-15-tuned.jpg', type='jpeg', quality=86)
    C(f'{tag} standing under the rings tunes them', await pg.evaluate("__t.skynode.hall.control.st.tuned") == 1)
    # the orb: it wakes as you near, and a tap sends a band of light over it
    await stand(pg, 0, -79, 0, 4.6, -89.4); await pg.wait_for_timeout(2500)
    far = await pg.evaluate("__t.skynode.hall.orb.st.near")
    await stand(pg, 0, -84.4, 0, 4.4, -89.4); await pg.wait_for_function("__t.skynode.hall.orb.st.near>.7", timeout=60000)
    near = await pg.evaluate("__t.skynode.hall.orb.st.near")
    pt = await pg.evaluate("__t.skynode.where('orb')")
    if pt: await tap(pg, touch, pt); await pg.wait_for_timeout(600)
    pulses = await pg.evaluate("__t.skynode.hall.orb.st.pulses")
    C(f'{tag} the orb answers your approach and a tap', near > far + .3 and pulses >= 1, f'near {far:.2f} -> {near:.2f}, pulses {pulses}')
    await pg.screenshot(path=f'{SHOTS}/{tag}-16-orb-near.jpg', type='jpeg', quality=86)
    # the floor card carries the credit
    await pg.evaluate("__t.skynode.card.open()"); await pg.wait_for_timeout(300)
    credit = await pg.evaluate("document.querySelector('#sky-card .credit').textContent")
    C(f'{tag} the floor card credits the real show', "YOSHIROTTEN" in credit and 'BEYOND EARTH' in credit and 'TOKYO NODE' in credit, credit)
    await pg.screenshot(path=f'{SHOTS}/{tag}-17-floor-card.jpg', type='jpeg', quality=84)
    await pg.evaluate("__t.skynode.card.close()")
    # reduced effects hold everything still
    await pg.evaluate("document.getElementById('dream-quiet').checked=true"); await pg.wait_for_timeout(800)
    C(f'{tag} reduced effects hold the motion', await pg.evaluate("__t.skynode.hall.panels.mesh.material.uniforms.uMotion.value") == 0)
    await pg.evaluate("document.getElementById('dream-quiet').checked=false")
    # and the lift takes you down again
    await stand(pg, 0, 3.6, 0, 1.6, -6)
    await use_button(pg, 'Ride down')
    await pg.wait_for_function("!__t.skynode.inside", timeout=60000)
    C(f'{tag} the lift takes you back down', True)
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
    print('FAILED: ' + ', '.join(fails) if fails else 'PASS sky node', flush=True)
    sys.exit(1 if fails else 0)
asyncio.run(main())
