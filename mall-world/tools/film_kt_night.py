"""Film a preview of KT play-testing the Night Run's first act: the game calls each camera, she shouts flash, the beams fire.

Same frame clock as film_chase.py (?film + __step, 30 fps, smooth however slow the capture is). Her lines and the
game's call-outs are drawn on top as captions. Silent: her voice runs on her Mac, so her words here are the ones the
test page's stand-in says, not a recording of her.

    python3 -m http.server 8769            # repo root
    NODE_MODULES=<dir with three@0.165.0, postprocessing@6.38.2> python3 mall-world/tools/film_kt_night.py out.mp4
"""
import os, re, sys, shutil, subprocess
from playwright.sync_api import sync_playwright

FPS = 30
NM = os.environ.get('NODE_MODULES')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'kt-night-run.mp4'
WORK = '/tmp/kt-night-film'
URL = os.environ.get('URL', 'http://localhost:8769/mall-world/reaper-chase.html?film')
shutil.rmtree(WORK, ignore_errors=True); os.makedirs(WORK)
FACES = ['soft', 'happy', 'wink', 'wow', 'shy', 'laugh', 'sad', 'pout']
CALLS = ['Flash!', 'FLASH! Get it!', 'Hit the lights!', 'Flash flash flash!', 'Now! Flash!', 'Last one. FLASH!']
AFTER = ['Ha! Sparks everywhere!', 'Got it!', 'Ooh, it fizzled.', 'Two more after this?', 'Bye, little eye.', '']

OVERLAY = """(() => {
  const css = document.createElement('style'); css.textContent = `
  #ktf{position:fixed;left:10px;right:10px;bottom:14px;top:auto;white-space:normal;z-index:99999;display:grid;gap:8px;font:600 15px/1.3 system-ui,sans-serif;pointer-events:none}
  #ktf .ktg{justify-self:start;max-width:86%;padding:8px 12px;border-radius:12px;background:rgba(14,10,30,.82);color:#cfe8ff;border:1px solid #6b5cff88;opacity:0;transition:opacity .25s}
  #ktf .ktg b{color:#8fd3ff;font-weight:800;margin-right:6px}
  #ktf .ktm{display:grid;grid-template-columns:86px minmax(0,1fr);align-items:start;gap:8px}
  #ktf .ktface{width:86px;aspect-ratio:360/404;background:url(media/kt-faces.webp) 0 0/400% 200% no-repeat;filter:drop-shadow(0 4px 10px #000a)}
  #ktf .kts{justify-self:start;max-width:210px;align-self:start;margin-top:4px;padding:9px 13px;border-radius:14px 14px 14px 4px;background:#ffe9f6;color:#3a1030;font-size:18px;font-weight:800;opacity:0;transform:scale(.9);transition:opacity .2s,transform .2s}
  #ktf .kts.on,#ktf .ktg.on{opacity:1;transform:none}`;
  document.head.append(css);
  const d = document.createElement('div'); d.id = 'ktf';
  d.innerHTML = '<div class="ktg"><b>GAME</b><span></span></div><div class="ktm"><div class="ktface"></div><div class="kts"></div></div>';
  document.body.append(d);
  window.__ktf = {
    game(t) { const g = d.querySelector('.ktg'); g.querySelector('span').textContent = t; g.classList.toggle('on', !!t); },
    say(t) { const s = d.querySelector('.kts'); s.textContent = t; s.classList.toggle('on', !!t); },
    face(i) { d.querySelector('.ktface').style.backgroundPosition = `${(i % 4) / 3 * 100}% ${i > 3 ? 100 : 0}%`; },
  };
})()"""


def route(r):
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url)
    p = os.path.join(NM, m.group(1), m.group(2)) if (m and NM) else None
    r.fulfill(path=p, content_type='application/javascript') if p and os.path.exists(p) else r.abort()


with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 405, 'height': 720}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.route(re.compile(r'cdn\.jsdelivr\.net'), route)
    pg = ctx.new_page(); pg.goto(URL)
    pg.on('pageerror', lambda e: print('page error:', e, flush=True))
    for _ in range(240):
        if pg.evaluate('!!(window.__chase&&window.__step)'): break
        pg.wait_for_timeout(500)
    else:
        raise SystemExit('the page never started')
    ev = pg.evaluate; ev(OVERLAY)
    n = [0]; queue = []   # (frame, js) captions due later

    def at(sec, js): queue.append((n[0] + round(sec * FPS), js))
    def say(t, face='happy', hold=2.2): ev(f'__ktf.say({t!r});__ktf.face({FACES.index(face)})'); at(hold, "__ktf.say('');__ktf.face(0)")
    def game(t, hold=2.6): ev(f'__ktf.game({t!r})'); at(hold, "__ktf.game('')")

    def frames(sec, each=None, shoot=True):
        for i in range(round(sec * FPS)):
            if each and each(i) is False: return
            for due, js in [q for q in queue if q[0] <= n[0]]: ev(js); queue.remove((due, js))
            ev('__step(%f)' % (1000 / FPS))
            if shoot: pg.screenshot(path=f'{WORK}/{n[0]:05d}.jpg', type='jpeg', quality=90); n[0] += 1

    def until(js, sec, each=None, shoot=True):
        def f(i):
            if each: each(i)
            return bool(ev(js)) or False
        frames(sec, f, shoot)

    st = lambda: ev('__chase()')
    frames(.3, shoot=False)
    for _ in range(20): ev('__step(33)')
    frames(1.4); pg.click('#go'); frames(.6)
    game('Will you play-test my video game? I drive. When you shout flash, I hit the high beams.', 3.4); frames(2.0)
    say('Yes! I am buckled in.', 'laugh'); frames(1.6)
    game('Six watcher cameras hang over the road. Every time I say camera, shout flash.', 3.4); frames(2.6)
    say('Purple rain and neon. I love it already.', 'wow', 2.6); frames(2.5)
    ev('__chase.god(true)')

    cued, heard, fired = set(), {}, set()
    def hunt(i):
        x = ev('__chase.camX()'); s = st()
        if x is not None:
            ev(f'__chase.steer({x})'); k = s['cams'] + 1
            if k <= 6 and k not in cued:
                cued.add(k); side = 'on the left' if x - s['x'] < -1 else 'on the right' if x - s['x'] > 1 else 'dead ahead'
                game(f'Camera {k} {side}! Say flash!', 2.4); heard[k] = n[0] + round(.9 * FPS)
                at(.9, f"__ktf.say({CALLS[k - 1]!r});__ktf.face({FACES.index('wow')})")
        k = s['cams'] + 1
        if s['target'] is not None and s['mode'] == 'play' and heard.get(k, 1e9) <= n[0]:
            ev('__chase.charge();__chase.fire()')
            if k in fired: return
            fired.add(k)
            if AFTER[k - 1]: at(.5, f"__ktf.say({AFTER[k - 1]!r});__ktf.face({FACES.index('laugh')})")
            at(2.0, "__ktf.say('');__ktf.face(0)")
    until('__chase().cams<6', 70, hunt)
    frames(1.0)
    game('All six cameras blinded, every one on her call.', 3.0); say('That was all me!', 'wink', 2.6)
    until("__chase().mode==='cine'", 3); frames(2.6)
    game('Wait. The street lights are going out one by one...', 3.2); frames(1.2); say('Oh no. What is that?', 'shy', 2.4); frames(3.2)
    b.close()

subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{WORK}/%05d.jpg', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', OUT], check=True)
print('wrote', OUT, n[0], 'frames')
