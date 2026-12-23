"""Headless playthrough of the full Reaper chase (mall-world/reaper-chase.html).

    python3 -m http.server 8769   # at the repo root
    NODE_MODULES=<dir with three@0.165.0 and postprocessing@6.38.2> python3 mall-world/tests/reaper_chase.py [out_dir]

Uses ?test (window.__chase) to line shots up and skip waiting, plays every act at phone and
desktop size, screenshots each beat and checks the state moves on. jsDelivr is routed to
NODE_MODULES so it runs offline. It is a regression check, not a substitute for a real phone.
"""
import os, re, sys, time, json
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://localhost:8769/mall-world/reaper-chase.html')
NM = os.environ.get('NODE_MODULES')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/reaper-chase'
os.makedirs(OUT, exist_ok=True)
PATIENCE = float(os.environ.get('PATIENCE', 1))   # a machine with no graphics card draws about a frame a second: give it 6
ONLY = os.environ.get('ONLY')
fails, notes = [], []


def check(ok, msg):
    (notes if ok else fails).append(('ok   ' if ok else 'FAIL ') + msg)
    print(('ok   ' if ok else 'FAIL ') + msg, flush=True)


def route(r):
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url)
    p = os.path.join(NM, m.group(1), m.group(2)) if m else None
    if p and os.path.exists(p):
        r.fulfill(path=p, content_type='application/javascript')
    else:
        r.abort()


def run(pw, name, vp, touch):
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport=vp, device_scale_factor=1, has_touch=touch, is_mobile=touch)
    if NM:
        ctx.route(re.compile(r'cdn\.jsdelivr\.net'), route)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(BASE + '?test', wait_until='load')
    pg.wait_for_function('window.__chase', timeout=30000)
    st = lambda: pg.evaluate('__chase()')
    shot = lambda n: pg.screenshot(path=f'{OUT}/{name}-{n}.png')

    def until(js, secs=30):
        t0 = time.time(); secs *= PATIENCE
        while time.time() - t0 < secs:
            if pg.evaluate(js):
                return True
            pg.wait_for_timeout(150)
        return False

    pg.wait_for_timeout(2500)
    shot('00-intro')
    check(pg.is_visible('#intro'), f'{name}: intro card shows')
    pg.click('#go')
    pg.wait_for_timeout(1600)
    shot('01-open-title')
    check(st()['mode'] == 'cine', f'{name}: opening shot plays')
    pg.wait_for_timeout(2600)
    shot('02-open-crane')
    pg.click('#skip')
    pg.wait_for_timeout(300)
    s = st()
    check(s['mode'] == 'play' and s['act'] == 1, f'{name}: act I starts after the opening ({s["mode"]}, act {s["act"]})')
    pg.evaluate('__chase.god(true)')

    # Act I: burn out six LOCK cameras
    eta0 = st()['eta']
    until('__chase.alignCam()', 20)
    pg.wait_for_timeout(500)
    lined = until("__chase.alignCam()&&__chase().target!==null", 20)
    shot('03-act1-lined-up')
    check(lined, f'{name}: a lined-up LOCK camera is targetable')
    for i in range(6):
        ok = until('__chase.alignCam()', 25)
        pg.wait_for_timeout(200)
        pg.evaluate('__chase.alignCam();__chase.charge();__chase.fire()')
        if i == 0:
            pg.wait_for_timeout(260)
            shot('04-act1-camera-down')
        pg.wait_for_timeout(400)
        if st()['mode'] != 'play':
            break
    s = st()
    check(s['cams'] >= 6, f'{name}: six cameras down ({s["cams"]})')
    check(s['eta'] < eta0, f'{name}: Reaper ETA counts down ({eta0} -> {s["eta"]})')
    # blackout cut scene
    until("__chase().mode==='cine'", 8)
    pg.wait_for_timeout(1300)
    shot('05-blackout-wave')
    pg.wait_for_timeout(2600)
    shot('06-blackout-descent')
    pg.wait_for_timeout(2600)
    shot('07-blackout-reveal')
    until("__chase().mode==='play'&&__chase().act===2", 15) or pg.evaluate('__chase.skip()')
    s = st()
    check(s['act'] == 2 and s['reaper'] == 'chase', f'{name}: act II, the Reaper chases ({s["act"]}, {s["reaper"]})')
    pg.wait_for_timeout(1800)
    shot('08-act2-rear-view')
    g0 = st()['gap']
    pg.evaluate('__chase.boost(true)')
    pg.wait_for_timeout(1500)
    pg.evaluate('__chase.boost(false)')
    check(st()['gap'] > g0 - .01, f'{name}: boost holds the gap ({g0} -> {st()["gap"]})')
    pg.evaluate('__chase.gap(.17)')
    until("__chase().reaper==='strike'", 10)
    pg.wait_for_timeout(450)
    shot('09-act2-swoop-strike')
    check(st()['atk'], f'{name}: the swoop marks the road')
    pg.evaluate('__chase.alignReaper();__chase.charge();__chase.fire()')
    pg.wait_for_timeout(300)
    check(st()['reaper'] == 'retreat', f'{name}: flashing it in front drives it back ({st()["reaper"]})')
    pg.evaluate('__chase.dist(1850)')
    until("__chase().mode==='cine'", 70)
    pg.wait_for_timeout(1200)
    shot('10-tunnel-overtake')
    until("__chase().act===3&&__chase().mode==='play'", 30) or pg.evaluate('__chase.skip()')
    s = st()
    check(s['act'] == 3 and s['env'] == 'tunnel', f'{name}: act III in the tunnel ({s["act"]}, {s["env"]})')
    until('__chase().atk', 10)
    pg.wait_for_timeout(600)
    shot('11-act3-telegraph')
    for i in range(4):
        until("__chase().reaper==='front'", 45)
        pg.evaluate('__chase.alignReaper();__chase.charge();__chase.fire()')
        if i == 0:
            pg.wait_for_timeout(250)
            shot('12-act3-hit')
        pg.wait_for_timeout(300)
    s = st()
    check(s['hits'] >= 4, f'{name}: four hits in the tunnel ({s["hits"]})')
    until("__chase().mode==='cine'", 70)
    pg.wait_for_timeout(1800)
    shot('13-lot-reveal')
    until("__chase().act===4&&__chase().mode==='play'", 30) or pg.evaluate('__chase.skip()')
    check(st()['act'] == 4, f'{name}: finale at the lot')
    pg.evaluate('__chase.alignReaper();__chase.hold(true)')
    for _ in range(30):
        pg.evaluate('__chase.alignReaper()')
        pg.wait_for_timeout(120)
        if st()['channel'] > .5:
            break
    shot('14-finale-beams')
    until("(__chase.alignReaper(),__chase().mode==='cine')", 30)
    pg.evaluate('__chase.hold(false)')
    pg.wait_for_timeout(1500)
    shot('15-win-burst')
    pg.wait_for_timeout(3200)
    shot('16-win-orbit')
    until("__chase().won", 15) or pg.evaluate('__chase.skip()')
    pg.wait_for_timeout(500)
    shot('17-end-card')
    pr = pg.evaluate("JSON.parse(localStorage.getItem('mallworld-progress')||'{}')")
    check(pr.get('reaperChase') == 'cleared', f'{name}: the win is saved ({pr.get("reaperChase")})')
    check(pg.is_visible('#end'), f'{name}: end card shows')

    # losing: the ETA runs out in Act I
    pg.evaluate("document.querySelector('#end').hidden=true;__chase.act(1);__chase.god(false);__chase.eta(.3)")
    until("__chase().mode==='lost'", 10)
    shot('18-lose-eta')
    check(st()['mode'] == 'lost' and pg.is_visible('#end'), f'{name}: running out of ETA loses Act I')
    m = st()
    notes.append(f'{name}: post={m["post"]} calls={m["calls"]} tris={m["tris"]}')
    check(not errs, f'{name}: no page errors {errs[:3]}')
    b.close()


with sync_playwright() as pw:
    if ONLY != 'desktop': run(pw, 'phone', {'width': 390, 'height': 844}, True)
    if ONLY != 'phone': run(pw, 'desktop', {'width': 1280, 'height': 800}, False)
print('\n'.join(notes))
print(f'{len(fails)} failed')
sys.exit(1 if fails else 0)
