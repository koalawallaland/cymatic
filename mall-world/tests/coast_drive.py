"""Plays the Coast Road start to finish with real input (keys on desktop, fingers on a phone), at the real page.
  python3 -m http.server 8769   then   NODE_MODULES=<dir> python3 mall-world/tests/coast_drive.py [shots dir] [phone|desktop]"""
import os, re, sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None; ONLY = sys.argv[2] if len(sys.argv) > 2 else None
BASE = os.environ.get('MW_BASE', 'http://localhost:8769/mall-world/'); NM = os.environ.get('NODE_MODULES', 'node_modules'); fails = []
def ok(c, m): print(('ok   ' if c else 'FAIL ') + m, flush=True); (c or fails.append(m))
def route(r):
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m.group(1), m.group(2)) if m else ''
    r.fulfill(path=p, content_type='application/javascript') if os.path.exists(p) else r.abort()
def run(pw, name, size, phone):
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport=size, is_mobile=phone, has_touch=phone); c.route(re.compile(r'cdn\.jsdelivr\.net'), route); p = c.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'net::' not in m.text else None)
    p.goto(BASE + 'coast-drive.html?film&fx=0&open' + ('&touch' if phone else '')); p.wait_for_function('!!window.__step', timeout=90000, polling=300); ev = p.evaluate
    go = lambda s: ev('void((()=>{for(let i=0;i<%d;i++)__step(33.33,true);__step(1)})())' % max(1, int(s * 30))); info = lambda: ev('__coast.info()')
    shot = lambda n: OUT and p.screenshot(path=f'{OUT}/{name}-{n}.jpg', type='jpeg', quality=85)
    go(.2); ok(p.is_visible('#play') and p.is_visible('#calm'), f'{name}: the card offers both drives'); fits = ev("(()=>{const r=document.querySelector('#card h1').getBoundingClientRect(),q=document.querySelector('#credits').getBoundingClientRect();return r.top>=60&&q.bottom<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth})()"); ok(fits, f'{name}: the card fits the screen'); shot('0-card')
    p.click('#play'); go(1); ok(info()['mode'] == 'cine', f'{name}: the opening plays'); go(8); ok(info()['mode'] == 'play', f'{name}: then you have the wheel')
    if phone:
        cdp = c.new_cdp_session(p); g = p.locator('#goB').bounding_box(); a = {'x': g['x'] + 40, 'y': g['y'] + 40, 'id': 1}; w = {'x': 90, 'y': size['height'] - 90, 'id': 2}
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [a]}); go(2); v = info()['v']; ok(v > 8, f'{name}: holding Go drives ({v} m/s)')
        d0 = ev('__coast.car.d'); cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [a, w]}); cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [a, {**w, 'x': 40}]}); go(.8); d1 = ev('__coast.car.d'); ok(d1 < d0 - .5, f'{name}: dragging left steers left ({d0:.1f} -> {d1:.1f})'); shot('1-drive'); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    else:
        p.keyboard.down('w'); go(2); v = info()['v']; ok(v > 8, f'{name}: W drives ({v} m/s)'); d0 = ev('__coast.car.d'); p.keyboard.down('a'); go(.8); p.keyboard.up('a'); d1 = ev('__coast.car.d'); ok(d1 < d0 - .5, f'{name}: A steers left ({d0:.1f} -> {d1:.1f})'); p.keyboard.up('w'); p.keyboard.down('s'); go(2.6); ok(info()['v'] < .5, f'{name}: S stops and backs up ({info()["v"]})'); p.keyboard.up('s')
        for k in range(3): p.keyboard.press('c'); go(.2); shot(f'view{k}')
    ev('void __coast.put(6,0,2.4)'); reached = tide = wave = False; t = 0; hits = 0; low = 99
    while t < 260 and not reached:
        ev('void((()=>{for(let i=0;i<30;i++){__coast.pilot(30);__step(33.33,true);if(__coast.car.hit>2)window.__h=(window.__h||0)+1}__step(1)})())'); t += 1; s = info(); tide |= s['on']; wave |= ev('__coast.S.back>0'); reached = s['top']; low = min(low, s['y'] - s['tide']) if s['on'] else low
        if s['mode'] == 'under': break
        if t in (12, 40, 70, 100): shot(f'2-t{t}')
    ok(tide, f'{name}: the tide starts'); ok(wave, f'{name}: you look back at the wave'); ok(reached, f'{name}: a steady driver reaches the top ({t} s, closest tide {low:.0f} m)'); ok((ev('window.__h||0')) < 25, f'{name}: without grinding along the rail ({ev("window.__h||0")} knocks)')
    ev('void __coast.auto(null)'); go(17.6); s = info(); ok(s['night'] > .9 and not s['on'], f'{name}: the summit scene plays, it is night and the water has stopped'); ok(ev("localStorage.getItem('mw-coast-top')") == '1', f'{name}: the climb is saved'); shot('3-top')
    go(4.6); ok(info()['mode'] == 'fly' and p.is_visible('#lights') and p.is_visible('#skipF'), f'{name}: then the scout goes up and you fly it'); shot('4-fly'); x0 = ev('__coast.fly.x')
    if phone: h = size['height'] * .6; cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 150, 'y': h, 'id': 1}]}); cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 230, 'y': h, 'id': 1}]}); go(.8); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    else: p.keyboard.down('d'); go(.8); p.keyboard.up('d')
    x1 = ev('__coast.fly.x'); ok(x1 > x0 + .5, f'{name}: leaning right moves it right ({x0:.1f} -> {x1:.1f})'); ev('void(__coast.S.autoFly=true)'); t = 0
    while info()['mode'] != 'play' and t < 70:
        go(1); t += 1
        if t in (4, 12, 20, 34): shot(f'5-fly{t}')
    s = info(); ok(s['mode'] == 'play' and s['lights'] >= 8, f'{name}: it flies the lights and comes home ({s["lights"]} lights, {t} s)'); ok(ev("localStorage.getItem('mw-coast-flown')") == str(s['lights']), f'{name}: the flight is saved'); go(1); ok(p.is_visible('#up'), f'{name}: you can send it up again'); shot('6-home')
    p.click('#up'); go(5); p.click('#skipF'); go(.5); ok(info()['mode'] == 'play' and not p.is_visible('#lights'), f'{name}: Land brings you back to the car'); ok(ev('__coast.fly.group.visible && !__coast.fly.gates[0].ring.visible'), f'{name}: the scout is back on the roof'); shot('7-roof'); ev('void __coast.put(900,0)'); go(.3); ok(not p.is_visible('#up'), f'{name}: it cannot go up away from the top'); ev('void __coast.launch()'); go(.2); ok(info()['mode'] == 'play', f'{name}: not even by hand'); go(30); ok(info()['tide'] < 0, f'{name}: the water goes back down, so you can drive down')
    ev('void(__coast.S.tide.done=false,__coast.put(1100,0),__coast.auto({go:0}),__coast.tide(__coast.car.y-3))'); go(9); under = info()['mode']; go(9); ok(under in ('under', 'play') and info()['mode'] == 'play' and info()['y'] > info()['tide'], f'{name}: stop too long and the water takes you, then you are back above it'); ok(not errs, f'{name}: no page errors {errs[:3]}'); b.close()
if OUT: os.makedirs(OUT, exist_ok=True)
with sync_playwright() as pw:
    if ONLY != 'desktop': run(pw, 'phone', {'width': 390, 'height': 844}, True)
    if ONLY != 'phone': run(pw, 'desktop', {'width': 1280, 'height': 720}, False)
print(len(fails), 'failed'); sys.exit(bool(fails))
