"""Plays the Pendulum Room by hand: real drags, wrong moves, the lever, the Eye, all three locks, then a walk round the laboratory.
Usage: THREE_DIR=.../node_modules python3 mall-world/tests/bentov_room.py [site-root-url]   (SHOTS=<dir>, ONLY=phone|desk|flat)"""
import os, re, sys
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/'
NM, SHOTS, ONLY = os.environ.get('THREE_DIR'), os.environ.get('SHOTS'), os.environ.get('ONLY')
def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
with sync_playwright() as p:
    for name, w, h in (('phone', 390, 844), ('desk', 1280, 800), ('flat', 390, 700)):
        if ONLY and name != ONLY: continue
        b = p.chromium.launch(args=['--disable-gpu', '--disable-3d-apis'] if name == 'flat' else GL)
        c = b.new_context(viewport=dict(width=w, height=h), ignore_https_errors=True); pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        if NM: pg.route('**/cdn.jsdelivr.net/**', local)
        js = pg.evaluate; say = lambda: pg.inner_text('#say'); shot = lambda n: SHOTS and pg.screenshot(path=f'{SHOTS}/room-{name}-{n}.png')
        skip = lambda s: js(f'for(let i=0;i<{int(s*60)};i++)__room.tick(1/60)')
        # time for the rules alone: fast, and the same code the screen runs
        pg.goto(ROOT + 'mall-world/bentov-room.html?test'); pg.wait_for_function('window.__room', timeout=90000); pg.wait_for_timeout(1500); shot('00-title')
        fast = lambda s: js(f"(()=>{{const v=__room.view,f=v.frame;v.frame=()=>{{}};for(let i=0;i<{int(s*60)};i++)__room.tick(1/60);v.frame=f}})()")
        def safe():
            while js("__room.g.eye?.phase==='open'"): fast(.3)
        def drag(to, release=True):
            safe(); i = js('__room.g.sel'); x, y = js(f'__room.view.bob({i})'); lx = js(f'__room.view.label({i})[0]'); dy = js(f'({to}-__room.g.len[{i}])*__room.view.perMetre()/.75')
            pg.mouse.move(lx, y); pg.mouse.down(); pg.mouse.move(lx, y + dy / 2); pg.mouse.move(lx, y + dy)
            if release: pg.mouse.up()
            return i
        pg.click('#play'); pg.wait_for_timeout(700); shot('01-card'); pg.click('#ready'); pg.wait_for_timeout(900); shot('02-play')
        assert 'Too' in say(), say()
        pg.mouse.move(*js('__room.view.bob(0)')); i = drag(.7, False); pg.wait_for_timeout(200); assert 'past' in say() or 'slow' in say(), say(); pg.mouse.up()
        lx, ly = js(f'(()=>{{const r=document.querySelector("#lever").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}})()')
        hold = lambda: (pg.mouse.move(*js('(()=>{const r=document.querySelector("#lever").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()')), pg.mouse.down())
        hold(); pg.mouse.up(); pg.wait_for_timeout(250); assert 'slips' in say(), say(); shot('03-slip'); fast(2.5)
        drag(.62, False); pg.wait_for_timeout(250); assert 'Let go' in say(), say(); shot('04-letgo'); pg.mouse.up(); pg.wait_for_timeout(200); assert 'Matched' in say(), say(); shot('05-match')
        for lock in range(3):
            if lock:
                for _ in range(40):
                    if js('__room.mode') == 'card': break
                    fast(.1)
            if lock:  pg.wait_for_timeout(500); shot(f'1{lock}-card'); pg.click('#ready'); pg.wait_for_timeout(400)
            if lock == 2:
                while js("__room.g.eye.phase") != 'open': fast(.1)
                pg.wait_for_timeout(900 if SHOTS else 100)
                if js("__room.g.eye.phase") == 'open': shot('20-eye')
                js("__room.g.eye.phase='open';__room.g.eye.t=9"); x, y = js('__room.view.bob(__room.g.sel)'); pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + 12); pg.wait_for_timeout(250); pg.mouse.up(); assert js('__room.g.alarms') == 1 and 'saw' in say(), say(); shot('21-alarm'); fast(3)
            for _ in range(9):
                if not js('__room.G.left(__room.g)'): break
                drag(.62)
            assert js('__room.G.left(__room.g)') == 0; fast(1.5); pg.wait_for_timeout(300); shot(f'3{lock}-ready')
            if lock == 1: pg.keyboard.down(' ')
            else: hold()
            fast(.8); pg.wait_for_timeout(150); shot(f'4{lock}-pull') if lock == 0 else None; [fast(.1) for _ in range(90) if not js('__room.g.done')]; pg.keyboard.up(' ') if lock == 1 else pg.mouse.up(); assert js('__room.mode') != 'play' and js("JSON.parse(localStorage.getItem('mw-bentov'))")['level'] == (lock + 1) % 3, lock; pg.wait_for_timeout(300); shot(f'5{lock}-open') if lock == 0 else None
        [fast(.2) for _ in range(40) if not pg.is_visible('#won')]; pg.wait_for_timeout(1500 if SHOTS else 300); skip(1) if SHOTS and name != 'flat' else None; shot('60-won'); assert pg.is_visible('#won') and pg.inner_text('#wSeen') == 'once'
        pg.click('#wLook'); pg.wait_for_timeout(600)
        for k in range(5): pg.click('#next')
        assert pg.get_attribute('#use', 'href').endswith('#archive') and pg.is_disabled('#next'); pg.wait_for_timeout(5000 if SHOTS else 100); shot('70-case')
        pg.click('#pause'); pg.wait_for_timeout(400); shot('80-menu'); assert pg.is_visible('#menu nav a'); pg.click('#resume')
        pg.reload(); pg.wait_for_function('window.__room', timeout=90000); assert pg.inner_text('#play') == 'Play again' and pg.is_visible('#look')
        # keyboard and buttons alone can win a lock
        pg.click('#play'); pg.keyboard.press('Enter')
        for _ in range(40):
            if not js('__room.G.left(__room.g)'): break
            pg.keyboard.press('ArrowDown' if js('__room.G.status(__room.g,__room.g.sel)') == 'fast' else 'ArrowUp')
        assert js('__room.mode') == 'play' and js('__room.G.left(__room.g)') == 0; assert js('document.documentElement.scrollWidth<=innerWidth')
        print(name, 'all three locks opened', js('window.__THREE_GAME_DIAGNOSTICS__'), 'errors', errs); assert not errs; b.close()
