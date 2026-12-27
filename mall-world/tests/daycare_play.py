"""Plays Sonny's Daycare the way a child would: real taps on the buttons, a drag to walk, and taps on things in the room.
Run a server at the repo root first (python3 -m http.server 8769), with THREE_DIR set to a node_modules that has three."""
import os, re, sys
from playwright.sync_api import sync_playwright
NM = os.environ.get('THREE_DIR', 'node_modules'); fails = []
def ok(name, good, note=''):
    print(('ok   ' if good else 'FAIL ') + name, note); good or fails.append(name)
def route(r):
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m[1], m[2]) if m else ''
    r.fulfill(path=p, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if os.path.exists(p) else r.abort()
QUIET = "()=>{const R=__day.world.renderer,r=R.render;R.render=function(...a){if(!window.quick)r.apply(R,a)};window.quick=1}"
GO = "(n)=>{for(let i=0;i<n;i++)__day.frame(1/30)}"
S = "__day.game.s"
def play(pw, name, w, h, role):
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True); p = c.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.route(re.compile('cdn.jsdelivr'), route); p.goto(os.environ.get('BASE', 'http://localhost:8769/') + 'mall-world/daycare.html?hold&seed=5'); p.wait_for_function('window.__day', timeout=180000); p.evaluate(QUIET)
    p.tap(f'[data-r={role}]'); p.evaluate(GO, 30); ok(name + ' drop-off starts', p.evaluate('__day.mode') == 'drop'); p.tap('#drop button'); p.evaluate(GO, 5)
    if role == 'sonny':
        z0 = p.evaluate(S + '.sonny.z'); x, y = w * .2, h * .6
        cdp = c.new_cdp_session(p); touch = lambda k, *q: cdp.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [{'x': a, 'y': b_} for a, b_ in q]})
        touch('touchStart', (x, y)); touch('touchMove', (x, y + 30)); touch('touchMove', (x, y + 60)); p.evaluate(GO, 24); touch('touchEnd'); z1 = p.evaluate(S + '.sonny.z'); p.evaluate(GO, 20); ok(name + ' left thumb walks and letting go stops', z1 > z0 + .4 and abs(p.evaluate(S + '.sonny.z') - z1) < .01, f'{z0:.2f} to {z1:.2f}')
        a0 = p.evaluate('__day.world.yaw'); touch('touchStart', (w * .75, y)); touch('touchMove', (w * .75 - 40, y)); touch('touchMove', (w * .75 - 90, y)); touch('touchEnd'); ok(name + ' right thumb looks around', abs(p.evaluate('__day.world.yaw') - a0) > .2); p.evaluate(GO, 2)
        a = p.evaluate(f'[{S}.sonny.x,{S}.sonny.z]'); p.touchscreen.tap(w * .5, h * .8); p.evaluate(GO, 30); b1 = p.evaluate(f'[{S}.sonny.x,{S}.sonny.z]'); ok(name + ' a tap on the floor walks', abs(a[0] - b1[0]) + abs(a[1] - b1[1]) > .1, f'{a} {b1}')
    seen, mis, phoned = [], 0, False
    for k in range(4200):
        p.evaluate(GO, 6); st = p.evaluate(f"(()=>{{const s={S};return {{st:s.stage,ph:s.phase,u:s.using,v:s.visitor&&s.visitor.at>=1?(s.visitor.tell||'real'):null,intr:!!s.intruder,m:s.mission&&{{t:s.mission.t,stop:s.mission.stop,dash:s.mission.dash}},view:__day.view,run:!!(s.yard&&s.yard.run)}}}})()")
        if st['st'] not in seen: seen.append(st['st'])
        if st['ph'] == 'home': break
        tap = lambda q: (p.locator(q).first.tap(timeout=3000, force=True) if p.locator(q).count() and p.locator(q).first.is_visible() else None)
        if role == 'kt':
            if st['m'] and st['m']['t'] > 4 and 'Go go' in (p.text_content('#say') or '') and p.is_visible('#say') and not st['m']['dash']: tap('.tool.yes')
            elif st['intr']: tap('.tool.no')
            elif st['v'] and k % 9 == 0: p.locator('.tool').nth(1 if st['v'] == 'real' else 2).tap(force=True)
            elif st['st'] in ('cook', 'yard', 'sleep', 'night') and not st['m'] and k % 40 == 0: tap('.tool.yes')
            continue
        if st['m']:
            if st['m']['t'] > 5 and not st['m']['dash'] and p.evaluate("[...document.querySelectorAll('#track span')][%d]?.classList.contains('ok')" % st['m']['stop']) and k % 5 == 0: tap('.tool.yes')
        elif st['intr']:
            if not phoned: tap('.tool.no'); phoned = True
        elif st['v'] and st['view'] == 'window':
            for i in range(2):
                if p.locator('.tool').count() < 5: print('   tools', p.locator('.tool').all_text_contents(), st, p.evaluate('__day.view'))
                else: p.locator('.tool').nth(i).tap(force=True, timeout=4000)
                p.evaluate(GO, 3)
            wrong = st['v'] != 'real'
            if wrong and mis == 0: wrong = False; mis = 1        # let one in on purpose, to meet the chase
            tap('.tool.no' if wrong else '.tool.yes'); p.evaluate(GO, 20)
        elif st['u'] == 'salad':
            r = p.locator('#mini svg').bounding_box(); p.mouse.move(r['x'] + 60, r['y'] + 60); p.mouse.down()
            for i in range(24): p.mouse.move(r['x'] + (60 if i % 2 else r['width'] - 60), r['y'] + 60 + i * 2)
            p.mouse.up()
        elif st['u'] == 'sandwich':
            n = p.evaluate(S + '.cook.stack.length'); p.locator('.foods button').nth([0, 1, 2, 3, 0][min(n, 4)]).tap(force=True)
        elif st['u'] in ('pizza', 'hoop', 'swing'):
            for i in range(60):
                x = float((p.locator('#mini .bar i').get_attribute('style') or 'left: 0%').split(':')[1].strip(' %;'))
                if 42 < x < 58: break
                p.evaluate(GO, 1)
            tap('#mini .big')
        elif st['u'] == 'castle': tap('#mini .big')
        elif k % 4 == 0: tap('.tool.no' if st['run'] else '.tool.yes')
    ok(name + ' reaches sunrise through every part', seen == ['desk', 'cook', 'yard', 'sleep', 'night', 'home'], str(seen) + ' ' + str(p.evaluate('__day.game.quest().text') if seen[-1] != 'home' else ''))
    if role == 'sonny': ok(name + ' met a W4TCHER and got rid of it', phoned and mis == 1)
    p.wait_for_timeout(3600); ok(name + ' shows the end', p.is_visible('#end')); ok(name + ' no page errors', not errs, str(errs)); b.close()
with sync_playwright() as pw:
    for a in ([('iPad', 1180, 820, 'sonny'), ('phone', 390, 844, 'sonny'), ('iPad KT', 1180, 820, 'kt')]):
        if len(sys.argv) < 2 or sys.argv[1] == a[0]: play(pw, *a)
print(len(fails), 'failed'); sys.exit(bool(fails))
