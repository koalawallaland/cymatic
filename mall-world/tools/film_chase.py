"""Film the full Reaper chase (reaper-chase.html) as a phone-shaped clip, with the page's own frame clock.

?film stops the page's clock; window.__step(ms) runs exactly one frame. We step 1/30 s and screenshot,
so the clip plays at real speed however slow the capture is. Silent: the score is synthesised live.

    python3 -m http.server 8769            # repo root
    NODE_MODULES=<dir with three@0.165.0, postprocessing@6.38.2> python3 mall-world/tools/film_chase.py out.mp4
"""
import os, re, sys, shutil, subprocess
from playwright.sync_api import sync_playwright

FPS = 30
NM = os.environ.get('NODE_MODULES')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'reaper-chase.mp4'
WORK = '/tmp/chase-film'
URL = os.environ.get('URL', 'http://localhost:8769/mall-world/reaper-chase.html?film')
shutil.rmtree(WORK, ignore_errors=True); os.makedirs(WORK)


def route(r):
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url)
    p = os.path.join(NM, m.group(1), m.group(2)) if (m and NM) else None
    r.fulfill(path=p, content_type='application/javascript') if p and os.path.exists(p) else r.abort()


with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 405, 'height': 720}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.route(re.compile(r'cdn\.jsdelivr\.net'), route)
    pg = ctx.new_page()
    pg.goto(URL)
    pg.on('pageerror', lambda e: print('page error:', e, flush=True))
    for _ in range(240):
        if pg.evaluate('!!(window.__chase&&window.__step)'): break
        pg.wait_for_timeout(500)
    else:
        raise SystemExit('the page never started')
    ev = pg.evaluate
    n = [0]

    def frames(sec, each=None, shoot=True):
        for i in range(round(sec * FPS)):
            if each and each(i) is False:
                return
            ev('__step(%f)' % (1000 / FPS))
            if shoot:
                pg.screenshot(path=f'{WORK}/{n[0]:05d}.jpg', type='jpeg', quality=90); n[0] += 1

    def until(js, sec, each=None, shoot=True):     # run frames while js holds (at most sec)
        def f(i):
            if each: each(i)
            return bool(ev(js)) or False
        frames(sec, f, shoot)

    st = lambda: ev('__chase()')
    log = lambda tag: print(tag, n[0], {k: v for k, v in st().items() if k in ('mode','act','reaper','gap','hits','env','cams','channel')}, flush=True)
    frames(.3, shoot=False)
    for _ in range(20): ev('__step(33)')
    frames(1.6)                                    # the title card over the cruising car
    pg.click('#go'); frames(7.3)                   # opening shots
    ev('__chase.god(true)')

    log('act1')
    def hunt(i):                                   # steer under the next LOCK camera and flash when lined up
        x = ev('__chase.camX()')
        if x is not None: ev(f'__chase.steer({x})')
        s = st()
        if s['target'] is not None and s['mode'] == 'play': ev('__chase.charge();__chase.fire()')
    until('__chase().cams<2', 14, hunt)
    frames(.8)
    ev('__chase.cams(5)'); frames(1.0, shoot=False)  # cut: four more down
    until('__chase().cams<6', 12, hunt)
    A = lambda k: f"!(__chase().act==={k}&&__chase().mode==='play')"
    until(A(2), 25)                                # blackout and the descent
    frames(.6)
    log('act2')
    ev('__chase.boost(true)'); frames(2.4); ev('__chase.boost(false)')
    ev('__chase.gap(.17)')

    def dodge(i):
        z = ev('__chase.zones()')
        if z and z[0][2] > .35:
            s = st(); x = s['x']; zx, w = z[0][0], z[0][1]
            if abs(x - zx) < w / 2 + 1: ev(f'__chase.steer({zx + (3.8 if zx < 1 else -3.8)})')
    until("__chase().reaper!=='retreat'", 5, dodge)
    frames(1.2)
    ev('__chase.gap(.17)')
    until("__chase().reaper!=='strike'", 4)

    def flashIt(i):
        s = st(); ev(f"__chase.steer({s['rx']})")
        if i > 8 and abs(s['rx'] - s['x']) < 1.5: ev('__chase.charge();__chase.fire()')
    until("__chase().reaper==='strike'", 3, flashIt)
    frames(1.4)
    log('dist')
    ev('__chase.dist(1700)'); frames(3, shoot=False)   # cut: nearly at the overpass
    ev('__chase.boost(true)')
    until("__chase().mode!=='cine'", 12)
    ev('__chase.boost(false)')
    until(A(3), 25)                                # it overtakes into the tunnel

    log('tunnel')
    def fight(i):
        s = st(); z = ev('__chase.zones()')
        if z and z[0][2] > .2 and any(abs(s['x'] - zx) < w / 2 + 1 for zx, w, k in z):
            zx, w, k = z[0]; ev(f'__chase.steer({zx + (4 if zx < 0 else -4)})'); return
        ev(f"__chase.steer({s['rx']})")
        if s['reaper'] == 'front' and abs(s['rx'] - s['x']) < 1.4 and not z: ev('__chase.charge();__chase.fire()')
    until('__chase().hits<1', 8, fight); frames(1.6, fight)
    ev('__chase.hits(3)')
    until('__chase().hits<4', 8, fight); frames(1.5)
    until("__chase().act<4", 20, fight, shoot=False)  # cut: out of the tunnel
    until(A(4), 25)                                # the lot

    log('lot')
    def burn(i):
        s = st(); ev(f"__chase.steer({s['rx']})"); ev('__chase.hold(true)')
    until("__chase().mode!=='cine'", 8, burn)
    log('win')
    ev('__chase.hold(false)')
    until("__chase().mode==='cine'", 9)            # the win
    frames(2.0)                                    # end card
    b.close()

subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{WORK}/%05d.jpg', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', OUT], check=True)
print('wrote', OUT, n[0], 'frames')
