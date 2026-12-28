"""Plays Flight 222 start to finish with real taps and keys: the mountain opens it, then the flight, the reunion and the end card.
  python3 -m http.server 8769   (repo root), then
  NODE_MODULES=<dir> [BASE=http://localhost:8769/mall-world/] [CHROMIUM=<path>] python3 mall-world/tests/flight222.py [shots dir] [desk|phone] [road|flight|idle]
road: the Coast Road unlock. flight: the whole flight, helping with every gust. idle: nobody touches anything, and it still arrives."""
import os, re, sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None; ONLY = sys.argv[2] if len(sys.argv) > 2 else None; PART = sys.argv[3] if len(sys.argv) > 3 else None
BASE = os.environ.get('BASE', 'http://localhost:8769/mall-world/'); NM = os.environ.get('NODE_MODULES', 'node_modules'); fails = []
def ok(c, m, got=''): print(('ok   ' if c else 'FAIL ') + m + ('' if c else f'  -> {got}'), flush=True); (c or fails.append(m))
def route(r):
    m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m[1], m[2]) if m else ''
    r.fulfill(path=p, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if os.path.exists(p) else r.abort()

def run(pw, name, size, phone):
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_context(viewport=size, is_mobile=phone, has_touch=phone); c.route(re.compile(r'cdn\.jsdelivr\.net'), route); p = c.new_page(); errs = []; N = lambda s: f'{name}: {s}'
    p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'net::' not in m.text and 'Failed to load' not in m.text else None)
    tap = p.tap if phone else p.click; ev = lambda js: p.evaluate('()=>{const f=window.__f222;' + js + '}'); info = lambda: ev('return f.info()')
    def shot(n, raw=False):
        if not OUT: return
        if not raw: ev('f.draw();f.draw()')
        p.wait_for_timeout(900); p.screenshot(path=f'{OUT}/{name}-{n}.jpg', type='jpeg', quality=88, timeout=120000)
    def ready(): p.goto(BASE + 'flight222.html?test&look=keep'); p.wait_for_function("document.documentElement.dataset.ready", timeout=120000, polling=300)
    cdp = c.new_cdp_session(p) if phone else None
    def side(s, down):   # a finger on that half of the picture, or an arrow key
        if phone: cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart' if down else 'touchEnd', 'touchPoints': [{'x': size['width'] * (.2 if s > 0 else .8), 'y': size['height'] * .6}] if down else []})
        else: (p.keyboard.down if down else p.keyboard.up)('ArrowLeft' if s > 0 else 'ArrowRight')

    if PART in (None, 'road'):
        ready(); ok(p.is_visible('#shut') and not p.is_visible('#board'), N('before the mountain it is not boarding')); ok('top of the mountain' in p.inner_text('#shut'), N('and it says where the way opens')); shot('0-shut')
        p.goto(BASE + 'coast-drive.html?film&fx=0&open' + ('&touch' if phone else '')); p.wait_for_function('!!window.__step', timeout=120000, polling=300); go = lambda s: p.evaluate('void((()=>{for(let i=0;i<%d;i++)__step(33.33,true);__step(1)})())' % max(1, int(s * 30)))
        go(.2); ok(not p.is_visible('#board0'), N('a new player sees no boarding button on the road')); tap('#play'); go(9); p.evaluate('void(__coast.put(__coast.L.length-40,8))'); t = 0
        while not p.evaluate('__coast.car.top') and t < 20: p.evaluate('void((()=>{for(let i=0;i<30;i++){__coast.pilot(14);__step(33.33,true)}__step(1)})())'); t += 1
        ok(p.evaluate('__coast.car.top'), N('she reaches the top')); p.evaluate('void __coast.auto(null)'); go(17.6); go(4.6); ok(p.evaluate('__coast.S.mode') == 'fly', N('the scout goes up')); ok(p.evaluate("localStorage.getItem('mw-flight222')") is None, N('still shut in the air'))
        tap('#skipF'); go(.6); ok(p.evaluate("localStorage.getItem('mw-flight222')") == '1', N('landing opens Flight 222, even skipped with no lights')); ok(p.is_visible('#board') and p.is_visible('#up'), N('one clear button, and the scout can fly again')); r = p.locator('#board').bounding_box(); ok(r and r['height'] >= 48, N('big enough for a thumb'), r); shot('1-unlocked', True)
        p.evaluate('void __coast.put(900,0)'); go(.3); ok(not p.is_visible('#board'), N('driving on still works')); p.evaluate("document.querySelector('#board').hidden=false"); tap('#board'); p.wait_for_url('**/flight222.html', timeout=60000); ok(True, N('it leads to the plane'))
    else: p.add_init_script("localStorage.setItem('mw-coast-flown','0')")

    if PART in (None, 'flight'):
        ready(); ok(p.is_visible('#board') and not p.is_visible('#shut'), N('now it is boarding')); ev('f.run(1)'); shot('2-title'); ok(p.evaluate('document.documentElement.scrollWidth<=innerWidth'), N('nothing scrolls sideways'))
        tap('#board'); ok(info()['at'] == 'grow', N('Board takes off')); ev('f.run(2.2)'); shot('3a-empty-seat'); ev('f.run(2.2)'); shot('3b-growing'); ev('f.run(2.2)'); shot('3b-look'); ev('f.run(4)'); shot('3c-dials'); ev('f.run(4.6)'); shot('3d-wing'); ev("f.until('gusts')"); took = []
        for i in range(5):
            n = 0
            while not info()['side'] and n < 200: ev('f.run(.1)'); n += 1
            s = info()['side']; ev('f.run(.7)'); want = i < 4; ok(p.evaluate("getComputedStyle(document.querySelector('%s')).opacity" % ('#wl' if s > 0 else '#wr')) is not None and ev("return document.getElementById('%s').classList.contains('on')" % ('wl' if s > 0 else 'wr')) == want, N(f'gust {i + 1} asks for the {"left" if s > 0 else "right"} side' if want else 'the last one asks for nothing')); shot(f'4-gust{i + 1}') if i in (0, 1, 4) else None
            if i == 0: side(-s, True); a = info()['left']; ev('f.run(.3)'); side(-s, False); ok(info()['side'] == s and info()['left'] > a - .05, N('the wrong side does no harm'))
            t = 0.0
            if want: side(s, True)
            while info()['caught'] == i and t < 14: ev('f.run(.1)'); t += .1; (shot('4-held') if i == 1 and abs(t - .5) < .01 else None)
            if want: side(s, False)
            took.append(round(t, 1)); ok(info()['caught'] == i + 1, N(f'caught in {t:.1f} s'))
        ok(took[0] > took[1] > took[2] > took[3], N('each one needs less of you'), took)
        ok(ev("return f.until('cloud')"), N('then down through the cloud')); ev('f.run(3.2)'); shot('5a-cloud'); ev("f.until('cockpit')"); ev('f.run(3)'); shot('5b-city-ahead'); ev("f.until('chase')"); ev('f.run(4.5)'); shot('5c-bay')
        ok(ev("return f.until('terrace')"), N('then you are Kudos')); ev('f.run(1.6)'); shot('6a-lights-coming-down'); ok(ev("return !f.kt.root.visible||f.kt.root.parent!==f.night"), N('nobody is out of the plane yet')); ev('f.run(3.6)'); shot('6b-touchdown'); ok(ev("return f.until('run')"), N('Sonny runs')); ev('f.run(1)'); shot('7a-sonny-runs'); ev('f.run(1)'); shot('7b-closer'); ev('f.run(2.6)'); i = info(); ok(i['at'] == 'run' and i['sonny'][2] < -2.9, N('she waits a few steps away until you reach out'), i); ok(p.is_visible('#reach'), N('the reach button shows')); r = p.locator('#reach').bounding_box(); ok(r['height'] >= 48 and r['y'] + r['height'] <= size['height'], N('and fits a thumb'), r); shot('7c-waiting')
        q = {'x': r['x'] + r['width'] / 2, 'y': r['y'] + r['height'] / 2}
        if phone: cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [q]})
        else: p.keyboard.down('Space')
        ev('f.run(.9)'); ok(info()['reach'] > .4, N('holding reaches out'), info()); shot('8a-reaching')
        if phone: cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else: p.keyboard.up('Space')
        ev('f.run(2.8)'); ok(info()['sonny'][2] > -1.25, N('and she is there'), info()); shot('8b-together'); ok(ev("return f.until('close')"), N('the quiet shot')); ok(p.evaluate("localStorage.getItem('mw-reunited')") == '1', N('the reunion is saved')); ev('f.run(3)'); shot('9a-hi'); ev('f.run(3.6)'); shot('9b-the-pilot'); ok(ev("return f.until('end')"), N('the end card')); ev('f.run(2)'); shot('10-end'); ok(p.is_visible('#home') and p.inner_text('#home') == 'Back to Mall World' and p.get_attribute('#home', 'href') == './', N('with the way back'))
        small = p.evaluate("[...document.querySelectorAll('#end .btn,#top .btn')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.width<48||r.height<48)}).length"); ok(small == 0, N('every button is 48 px or more'), small); tap('#mute'); ok(p.get_attribute('#mute', 'aria-pressed') == 'false', N('mute works')); tap('#again'); ev('f.run(1)'); ok(info()['at'] == 'grow', N('it can be flown again')); tap('#skip'); ok(ev("return f.until('terrace',3)"), N('Skip goes from the air to the terrace')); ev('f.run(2)'); tap('#skip'); ok(ev("return f.until('end',5)"), N('and from there to the end'))
    if PART in (None, 'idle') and not phone:
        ready(); tap('#board'); ok(ev("return f.until('terrace',150)"), N('with no hands at all it still gets there')); ok(ev("return f.until('end',60)"), N('and they still meet'))
    ok(not errs, N('no page errors'), errs[:3]); b.close()
if OUT: os.makedirs(OUT, exist_ok=True)
with sync_playwright() as pw:
    if ONLY != 'phone': run(pw, 'desk', {'width': 960, 'height': 540}, False)
    if ONLY != 'desk': run(pw, 'phone', {'width': 390, 'height': 844}, True)
print(len(fails), 'failed'); sys.exit(bool(fails))
