"""Plays The Other End start to finish with real keys and touches: Kudos walks the closed Odaiba mall, tunes three caps, and answers home.
  python3 -m http.server 8769   (repo root), then
  NODE_MODULES=<dir> [BASE=http://localhost:8769/mall-world/] [CHROMIUM=<path>] python3 mall-world/tests/other_end.py [shots dir] [desk|phone|side]"""
import os, re, sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None; ONLY = sys.argv[2] if len(sys.argv) > 2 else None
BASE = os.environ.get('BASE', 'http://localhost:8769/mall-world/'); NM = os.environ.get('NODE_MODULES', 'node_modules'); fails = []
def ok(c, m, got=''): print(('ok   ' if c else 'FAIL ') + m + ('' if c else f'  -> {got}'), flush=True); (c or fails.append(m))
def route(r):
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m[1], m[2]) if m else ''
    r.fulfill(path=p, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if os.path.exists(p) else r.abort()
PATCH = [[64.6, 1.7], [47.6, -2.9], [31, 3], [15.2, -3.2], [2.4, 9.6], [-18.4, 3], [-35.4, 1.7]]; WAY = {4: [[10.2, 5.6]], 5: [[-6.4, 7.4]], 6: [[-26, 1.6]]}

def run(pw, name, size, phone):
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_context(viewport=size, is_mobile=phone, has_touch=phone); c.route(re.compile(r'cdn\.jsdelivr\.net'), route); p = c.new_page(); errs = []; N = lambda s: f'{name}: {s}'
    p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'net::' not in m.text and 'Failed to load' not in m.text else None)
    ev = lambda js: p.evaluate('()=>{const f=window.__oe;' + js + '}'); info = lambda: ev('return f.info()'); tap = p.tap if phone else p.click; cdp = c.new_cdp_session(p) if phone else None; C = lambda q: "(()=>{const r=document.querySelector('%s').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,t:r.top,r:r.right,b:r.bottom}})()" % q
    def shot(n):
        if OUT: ev('f.draw();f.draw()'); p.wait_for_timeout(500); p.screenshot(path=f'{OUT}/{name}-{n}.jpg', type='jpeg', quality=88, timeout=120000)
    def ready(q=''): p.goto(BASE + 'other-end.html?test&look=keep' + q); p.wait_for_function('document.documentElement.dataset.ready', timeout=180000, polling=300)
    fingers = {}
    def finger(i, x=None, y=None, kind='touchMove'):
        if x is None: fingers.pop(i, None); kind = 'touchEnd'
        else: fingers[i] = {'x': x, 'y': y, 'id': i}
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else list(fingers.values())})
    def press(d):   # the button on a phone, Space at a desk
        if not phone: (p.keyboard.down if d else p.keyboard.up)('Space')
        elif d: r = p.evaluate(C('#act')); finger(1, r['x'], r['y'], 'touchStart')
        else: finger(1)
    going = [False]
    def walk(on):
        if on == going[0]: return
        going[0] = on
        if not phone: (p.keyboard.down if on else p.keyboard.up)('KeyW')
        elif on: r = p.evaluate(C('#pad')); finger(2, r['x'], r['y'], 'touchStart'); finger(2, r['x'], r['y'] - 46)
        else: finger(2)

    ready(); ok(p.is_visible('#begin') and p.inner_text('#begin') == 'Look for them', N('the title is up')); shot('0-title'); ok(p.evaluate('document.documentElement.scrollWidth<=innerWidth'), N('nothing runs off the side')); tap('#begin'); ev('f.run(1.5)'); ok('more mall' in info()['say'], N('he says where he is'), info()['say']); secs = 1.5
    tap('#mute'); ok(p.evaluate('document.activeElement===document.body'), N('after clicking a button the keys still belong to the game')); tap('#mute'); press(True) if not phone else None; press(False) if not phone else None; ok(info()['woke'] == 0, N('nothing to touch from far away')); shot('1-start')
    for k, q in enumerate(PATCH):
        for g in WAY.get(k, []) + [q]:
            for _ in range(200):
                d = ev(f'const x={g[0]}-f.me.x,z={g[1]}-f.me.z;f.me.yaw=Math.atan2(-x,-z);return Math.hypot(x,z)')
                if d < (1.9 if g is q else 1): break
                walk(True); ev('f.run(.2)'); secs += .2
            walk(False); ev('f.run(.3)'); secs += .3
        ok(p.is_visible('#act') and 'Touch' in p.inner_text('#act'), N(f'patch {k + 1}: he can touch it'), info())
        if k == 0:
            shot('2-near'); w, a, pad = (p.evaluate(C(s)) for s in ('#words', '#act', '#pad')); ok(w['b'] <= a['t'] + 14 or w['r'] <= a['l'], N('the words clear the button'), (w, a)); ok(not phone or a['l'] > pad['r'], N('the button clears the stick'))
        press(True); press(False); ok(info()['woke'] == k + 1, N(f'patch {k + 1} answers'), info()); ev('f.run(.5)'); shot('3-touch') if k == 0 else None; ev('f.me.yaw=Math.PI/2'); ev('f.run(1.2)'); secs += 1.7; shot('4-hall') if k == 3 else None
        if k == 2: ready(); ok(p.inner_text('#begin') == 'Go on', N('a reload remembers the patches')); tap('#begin'); ev('f.run(.3)'); ok(info()['woke'] == 3 and info()['x'] < 34, N('and puts him back there'), info())
    for _ in range(80):
        if info()['at'] == 'tune': break
        d = ev('const x=-46-f.me.x,z=0-f.me.z;f.me.yaw=Math.atan2(-x,-z);return 1'); walk(True); ev('f.run(.2)'); secs += .2
    walk(False); ok(info()['at'] == 'tune', N('the last patch is by the stone seat'), info()); print(f'     {secs:.0f} s on foot')
    ev('f.run(2.4)'); shot('5-tune'); press(True); ev('f.run(.4)'); press(False); ok(info()['tune'] == 0, N('a short press does nothing bad')); ev('f.run(1)')
    for i in range(3):
        press(True)
        for _ in range(90):
            if info()['v'] >= .72: break
            ev('f.run(.034)')
        if i == 1: shot('6-hold')
        press(False); ev('f.run(.1)'); ok(info()['tune'] == i + 1, N(f'cap {i + 1} hums'), info()); ev('f.run(.9)')
    ev('f.run(1.2)'); ok(info()['at'] == 'link', N('then the line'), info()); ready(); ok(p.inner_text('#begin') == 'Go on', N('a reload comes back to the line')); tap('#begin'); ev('f.run(.2)'); ok(info()['at'] == 'link', N('and starts there'), info()); said = []
    for r, beats in enumerate([[0], [0, .62], [0, .42, 1.3]]):
        for _ in range(120):
            if info()['link'] == 'answer': break
            ev('f.run(.1)')
        said.append(info()['say']); shot(f'7-in{r}') if r in (0, 2) else None; ok(p.evaluate("document.querySelectorAll('#pulses i').length") == len(beats), N(f'round {r + 1}: one dot for each pulse')); last = 0
        if r == 2:   # the wrong rhythm first
            for x in (0, .8, .4): ev(f'f.run({x})') if x else None; press(True); press(False)
            ok(info()['link'] == 'call' and info()['i'] == 2, N('a wrong rhythm is only sent again'), info())
            for _ in range(120):
                if info()['link'] == 'answer': break
                ev('f.run(.1)')
        for x in beats: ev(f'f.run({x - last})') if x > last else None; press(True); press(False); last = x
        ok(info()['link'] == 'said', N(f'round {r + 1}: he sends it back'), info()); ev('f.run(.5)'); shot(f'8-out{r}') if r == 1 else None; ev('f.run(.4)'); said.append(info()['say'])
    ok([s.split(':')[0] for s in said] == ['Sonny', 'Kudos', 'KT', 'Kudos', 'Sonny', 'Kudos'], N('words go with the light, both ways'), said)
    for _ in range(80):
        if info()['link'] == 'both': break
        ev('f.run(.1)')
    ev('f.run(2)'); shot('9-both')
    for _ in range(900):
        if info()['link'] != 'both': break
        if ev('return f.link.t>1.1&&f.link.off()<.03'): press(True); press(False)
        ev('f.run(.034)')
    ok(info()['at'] == 'done', N('together, it holds'), info()); ok(not p.is_visible('#act'), N('nothing left to press')); ok(p.evaluate("localStorage.getItem('mw-two-way')") == '1', N('and it is saved')); ev('f.run(1.6)'); shot('10-joined'); ev('f.run(9)'); ok(p.is_visible('#end') and p.is_visible('#next'), N('the end card')); shot('11-end')
    r = p.evaluate(C('#endRow')); ok(r['b'] <= size['height'] + 1, N('its buttons fit'), r); ok('angel-machine.html' in p.get_attribute('#next', 'href'), N('and the Angel Machine is next')); p.evaluate("localStorage.clear()"); ready(); tap('#begin'); tap('#skip'); ev('f.run(2.4)'); r = p.evaluate(C('#ring')); mx, my = r['x'], r['y'] + 40
    (finger(3, mx, my, 'touchStart') if phone else (p.mouse.move(mx, my), p.mouse.down()))
    for _ in range(90):
        if info()['v'] >= .72: break
        ev('f.run(.034)')
    ok(p.inner_text('#actT').startswith('Let go'), N('the button says when to let go'), p.inner_text('#actT')); (finger(3) if phone else p.mouse.up()); ev('f.run(.1)'); ok(info()['tune'] == 1, N('holding the mushroom itself works'), info())
    p.evaluate("localStorage.clear()"); ready(); tap('#begin'); [tap('#skip') for _ in range(4)]; ev('f.run(.2)'); ok(p.is_visible('#next') and not p.is_visible('#skip'), N('four skips reach the end card')); ok(not errs, N('no page errors'), errs[:3]); b.close()

with sync_playwright() as pw:
    for n, s, ph in [('desk', {'width': 1280, 'height': 720}, False), ('phone', {'width': 390, 'height': 844}, True), ('side', {'width': 844, 'height': 390}, True)]:
        if ONLY in (None, n): run(pw, n, s, ph)
print(len(fails), 'failed'); sys.exit(bool(fails))
