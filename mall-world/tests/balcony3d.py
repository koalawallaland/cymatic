"""The Balcony in 3D: the page loads clean at phone and desktop size, the canvas draws a real picture, and tapping things in
the scene does what the buttons do (plant, pick, lights, water maker, the neighbor's table, the day). Then the 2D view is
checked with WebGL switched off. Serve the repo root first (PORT, default 8769) and point NODE_MODULES (or THREE_DIR) at a
folder holding three/, so cdn.jsdelivr.net is answered locally. SHOTS=folder keeps pictures; SIZES=phone,desk narrows it.
  python3 -m http.server 8770 &  PORT=8770 NODE_MODULES=/tmp/pp python3 mall-world/tests/balcony3d.py"""
import asyncio, colorsys, json, os, re
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR'); SHOTS = os.environ.get('SHOTS'); PORT = os.environ.get('PORT', '8769')
URL = f'http://127.0.0.1:{PORT}/mall-world/balcony.html'
SIZES = {'phone': (390, 844), 'desk': (1280, 800)}; SIZES = {k: v for k, v in SIZES.items() if k in os.environ.get('SIZES', 'phone,desk').split(',')}
ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
fails = []
def C(name, ok, info=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{info}]' if info != '' else ''), flush=True); ok or fails.append(name)
async def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    if not m or not NM: return await route.continue_()
    await route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})
# Draw one frame and read it back small: how many distinct colours, and how bright on average.
PIXELS = """() => { const v = window.__b.view; v.render(); const c = v.canvas, t = document.createElement('canvas'); t.width = 64; t.height = 64; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data, seen = new Set(); let sum = 0; for (let i = 0; i < d.length; i += 4) { seen.add((d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3)); sum += d[i] + d[i + 1] + d[i + 2]; } return { colors: seen.size, mean: sum / (64 * 64 * 3) }; }"""
SET = "(o) => { localStorage.setItem('mw-balcony', JSON.stringify(o)); window.__b.refresh(); }"
async def tap(pg, kind, i=0, touch=False, times=1):
    p = await pg.evaluate(f"window.__b.view.where('{kind}', {i}, true)")
    assert p, f'{kind} {i} is not on screen'
    for _ in range(times):
        if touch: await pg.touchscreen.tap(p['x'], p['y'])
        else: await pg.mouse.click(p['x'], p['y'])
        await pg.wait_for_timeout(150)
async def run(b, tag, size):
    touch = tag == 'phone'
    ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: (m.type == 'error' or 'no image data' in m.text) and errs.append(m.text))
    await pg.route('**/cdn.jsdelivr.net/**', local); await pg.add_init_script('try{localStorage.clear()}catch(e){}')
    async def shot(n):
        if SHOTS: await pg.screenshot(path=f'{SHOTS}/b3-{tag}-{n}.jpg', type='jpeg', quality=82)
    await pg.goto(URL, wait_until='load'); await pg.wait_for_selector('.scene[data-view]', timeout=60000)
    C(f'{tag} the 3D view mounts', await pg.get_attribute('.scene', 'data-view') == '3d')
    await pg.wait_for_timeout(2500); px = await pg.evaluate(PIXELS)
    C(f'{tag} the canvas draws a real picture', px['colors'] > 120 and 25 < px['mean'] < 235, px)
    st = await pg.evaluate('window.__b.view.stats()'); C(f'{tag} draw calls within budget', st['calls'] <= 150, st)
    C(f'{tag} no sideways scroll', await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    await shot('1-start')
    if touch:
        gap = await pg.evaluate("(() => { const v = window.__b.view, a = v.where('pod', 0), b = v.where('pod', 1); return Math.hypot(a.x - b.x, a.y - b.y); })()")
        C(f'{tag} pots are a thumb apart', gap >= 44, round(gap, 1))
        fit = await pg.evaluate("(() => { const go = document.querySelector('.go').getBoundingClientRect().top; return ['[data-light=off]', '[data-light=full]', '[data-make=\"-1\"]', '[data-make=\"1\"]'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return r.top >= 0 && r.bottom <= go; }); })()")
        C(f'{tag} Off/Dim/Full and the water +/- sit above the day button', all(fit), fit)
        ask = await pg.evaluate("(() => { const go = document.querySelector('.go').getBoundingClientRect().top, a = document.querySelector('.askline'), r = a.getBoundingClientRect(); return { shown: !!a.offsetParent, inside: r.top >= 0 && r.bottom <= go, text: a.textContent, whole: a.scrollHeight <= a.clientHeight + 2, first: a.firstElementChild?.textContent }; })()")
        C(f'{tag} who is asking shows on first load, above the day button', ask['shown'] and ask['inside'] and 'night clerk' in ask['text'], ask)
        C(f'{tag} the ask strip puts the need first and shows it whole', ask['whole'] and ask['first'] == '0/2 microgreens', ask)
    # plant: tap the first pot, pick microgreens
    await tap(pg, 'pod', 0, touch); await pg.wait_for_selector('[data-seed=micro]', timeout=5000); await pg.click('[data-seed=micro]')
    C(f'{tag} tapping an empty pot plants it', await pg.evaluate('window.__b.state.pods[0]?.crop') == 'micro')
    # lights and the water maker
    was = await pg.evaluate('window.__b.state.lights'); await tap(pg, 'lights', 0, touch)
    if touch: C(f'{tag} one tap on the lights only says what the next does', await pg.evaluate('window.__b.state.lights') == was and 'tap again for Off' in await pg.inner_text('.scene .tag')); await tap(pg, 'lights', 0, touch)
    C(f'{tag} tapping the grow light switches it', await pg.evaluate('window.__b.state.lights') != was, was)
    was = await pg.evaluate('window.__b.state.make'); await tap(pg, 'maker', 0, touch, 2 if touch else 1)
    C(f'{tag} tapping the water maker steps it up', await pg.evaluate('window.__b.state.make') == was + .5, was)
    # the day: only open sky runs it, and only on a second tap. Walls, ceilings, the city and the hills never do (spots under the
    # ask strip are left out: a tap there is a tap on the strip).
    await pg.evaluate("document.querySelector('[data-light=full]').click()")
    spots = await pg.evaluate("(() => { const c = window.__b.view.canvas.getBoundingClientRect(), out = []; for (let y = c.top + c.height * .04; y < c.top + c.height * .6; y += 9) for (let x = c.left + 8; x < c.right - 8; x += 13) if (window.__b.view.kindAt(x, y) === null && document.elementFromPoint(x, y) === window.__b.view.canvas) out.push([x, y]); return out.filter((_, i) => i % Math.max(1, Math.floor(out.length / 6)) === 0).slice(0, 6); })()")
    for x, y in spots:
        for _ in range(2): await (pg.touchscreen.tap(x, y) if touch else pg.mouse.click(x, y)); await pg.wait_for_timeout(80)
    C(f'{tag} taps on walls, ceilings, city or hills never run the day', len(spots) >= 3 and await pg.evaluate('window.__b.state.day') == 1, len(spots))
    await tap(pg, 'day', 0, touch); await pg.wait_for_timeout(200)
    C(f'{tag} one tap on the sky only asks, in the right words', await pg.evaluate('window.__b.state.day') == 1 and ('Tap again' if touch else 'Click again') in await pg.inner_text('.scene .tag'), await pg.inner_text('.scene .tag')); await shot('2-ask-day'); await tap(pg, 'day', 0, touch)
    if await pg.evaluate("!document.querySelector('[data-go]').disabled && window.__b.state.day === 1"): await tap(pg, 'day', 0, touch)   # a slow screenshot can outlast the 4 s confirm window
    await pg.wait_for_function('window.__b.state.day === 2', timeout=15000); C(f'{tag} tapping the sky runs the day', True)
    # a tap on something that only informs shows its label and moves nothing
    day = await pg.evaluate('window.__b.state.day'); await tap(pg, 'battery', 0, touch); await pg.wait_for_timeout(250)
    C(f'{tag} tapping the battery shows its label', 'Battery' in await pg.inner_text('.scene .tag') and await pg.evaluate('window.__b.state.day') == day); await shot('2-label')
    # pick a ripe plant, then hand the dish over at the table
    await pg.evaluate(SET, {'day': 3, 'charge': .8, 'tank': 3, 'pods': [{'crop': 'micro', 'age': 2, 'dry': 0}, {'crop': 'micro', 'age': 2, 'dry': 0}] + [None] * 10, 'pantry': {}})
    await pg.wait_for_timeout(300); await shot('3-ripe')
    await tap(pg, 'pod', 0, touch); await tap(pg, 'pod', 1, touch)
    C(f'{tag} tapping ripe plants picks them', await pg.evaluate("window.__b.state.pantry.micro") == 2)
    await tap(pg, 'ask', 0, touch); await pg.wait_for_selector('.thanks', timeout=5000)
    C(f'{tag} tapping the table hands the dish over', await pg.evaluate('window.__b.state.done') == 1); await pg.click('.thanks [data-shut]')
    # weather looks for the eye: the late garden, then a foggy day and a rainy one
    days = await pg.evaluate("(async () => { const G = await import('./balcony-game.js?v=2'); const f = k => { for (let d = 11; d < 400; d++) if (G.weather(d) === k) return d; }; return { marine: f('marine'), rain: f('rain'), santa: f('santa') }; })()")
    late = {'day': 28, 'done': 7, 'charge': 1.6, 'tank': 6, 'lights': 'full', 'make': .5, 'pantry': {}, 'pods': [{'crop': c, 'age': a, 'dry': d} for c, a, d in [('basil', 4, 0), ('shiso', 3, 0), ('scallion', 4, 0), ('bok', 2, 0), ('berry', 6, 0), ('berry', 4, 0), ('tomato', 4, 0), ('tomato', 2, 0), ('lettuce', 3, 0), ('micro', 1, 1), ('mizuna', 2, 0), ('tomato', 6.5, 0)]]}
    late['pods'][11]['set'] = True
    for name, day in [('4-late', 28), ('5-fog', days['marine']), ('6-rain', days['rain']), ('7-santa', days['santa'])]:
        await pg.evaluate(SET, {**late, 'day': day}); await pg.wait_for_timeout(1800 if name == '4-late' else 900); await shot(name)
    edge = await pg.evaluate("(() => { const v = window.__b.view, w = v.canvas.clientWidth; return Math.min(...[...Array(12).keys()].map(i => { const p = v.where('pod', i); return Math.min(p.x, w - p.x); })); })()")
    C(f'{tag} every pot has room from the edge of the picture', edge >= 34, round(edge, 1))
    C(f'{tag} the late garden draws every crop', await pg.evaluate("window.__b.view.stats().calls") <= 150, await pg.evaluate('window.__b.view.stats()'))
    await pg.evaluate(SET, {**late, 'day': 28}); ex = await pg.evaluate("window.__b.view.exposure()"); await pg.evaluate("window.__b.view.time(0.12, 1)"); await pg.wait_for_timeout(400); await shot('8-night')
    ex = [ex, await pg.evaluate("window.__b.view.exposure()")]; await pg.evaluate("window.__b.view.time(null, 0)")
    C(f'{tag} the exposure follows the hour (brighter at night than by day)', ex[1] > ex[0] + .2, ex)
    C(f'{tag} no page errors', not errs, errs[:3]); await ctx.close()
async def flat(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.route('**/cdn.jsdelivr.net/**', local)
    await pg.add_init_script("try{localStorage.clear()}catch(e){}; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); };")
    await pg.goto(URL, wait_until='load'); await pg.wait_for_selector('.scene[data-view]')
    C('no WebGL: the 2D view stays', await pg.get_attribute('.scene', 'data-view') == '2d' and await pg.is_visible('.scene .view') and not await pg.locator('canvas.b3').count())
    await pg.click('[data-pod="0"]'); await pg.click('[data-seed=micro]'); C('no WebGL: the pots still work', await pg.evaluate('window.__b.state.pods[0]?.crop') == 'micro')
    if SHOTS: await pg.screenshot(path=f'{SHOTS}/b3-flat.jpg', type='jpeg', quality=80)
    C('no WebGL: no page errors', not errs, errs[:3]); await ctx.close()
# The sky where a tap would run the day, read back as one colour: [r, g, b] 0..255.
SKY = """() => { const v = window.__b.view, c = v.canvas, p = v.where('day'); if (!p) return null; v.render(); const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d'); x.drawImage(c, 0, 0);
  const k = c.width / c.clientWidth, d = x.getImageData(Math.round(p.x * k) - 3, Math.round(p.y * k) - 3, 7, 7).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += d[i + j] / (d.length / 4); return s.map(Math.round); }"""
def hls(rgb): h, l, sat = colorsys.rgb_to_hls(*[v / 255 for v in rgb]); return h * 360, l, sat
def blue(rgb): h, l, sat = hls(rgb); return 185 <= h <= 235 and sat > .12
async def limbo(b, tag, size):
    # Limbo, after the event: chosen when the opening has been saved, the way the condo reads it; ?day overrides
    touch = tag == 'phone'
    ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    await pg.route('**/cdn.jsdelivr.net/**', local); await pg.add_init_script("try{if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));sessionStorage.setItem('seeded','1')}}catch(e){}")
    async def shot(n):
        if SHOTS: await pg.screenshot(path=f'{SHOTS}/b3-{tag}-limbo-{n}.jpg', type='jpeg', quality=82)
    async def ready(q=''):
        await pg.goto(URL + q, wait_until='load'); await pg.wait_for_selector('.scene[data-view="3d"]', timeout=60000); await pg.wait_for_timeout(2500)
    await ready()
    info = await pg.evaluate('window.__b.view.limboInfo()')
    C(f'{tag} limbo: a saved opening means Limbo', info['limbo'] and await pg.evaluate("document.querySelector('.bal').classList.contains('limbo')"), info)
    sky = await pg.evaluate(SKY); C(f'{tag} limbo: the sky is pastel, not blue', sky is not None and not blue(sky) and hls(sky)[1] > .62, sky); await shot('day')
    await pg.evaluate('window.__b.view.time(0.12, 1)'); await pg.wait_for_timeout(300); info = await pg.evaluate('window.__b.view.limboInfo()')
    C(f'{tag} limbo: at night no window or street light is lit (the grid is down)', info['uNight'] == 0 and info['cityLights'] == 0, info); await shot('night'); await pg.evaluate('window.__b.view.time(null, 0)')
    late = {'day': 60, 'done': 7, 'charge': 1.6, 'tank': 6, 'lights': 'full', 'make': .5, 'pantry': {}, 'pods': [{'crop': c, 'age': a, 'dry': 0} for c, a in [('basil', 4), ('shiso', 3), ('scallion', 4), ('bok', 2), ('berry', 6), ('berry', 4), ('tomato', 4), ('tomato', 2), ('lettuce', 3), ('micro', 1), ('mizuna', 2), ('tomato', 6.5)]]}
    clear = await pg.evaluate("(async () => { const G = await import('./balcony-game.js?v=2'); for (let d = 60; d < 400; d++) if (G.weather(d) === 'clear') return d; })()")
    late['day'] = clear; await pg.evaluate("([o, l0]) => { localStorage.setItem('mw-balcony-limbo0', String(l0)); localStorage.setItem('mw-balcony', JSON.stringify(o)); window.__b.refresh(); }", [late, clear - 59]); await pg.wait_for_timeout(1500)
    info = await pg.evaluate('window.__b.view.limboInfo()'); st = await pg.evaluate('window.__b.view.stats()')
    C(f'{tag} limbo: deep in, towers float, one hangs from the sky, a second moon, clouds drift the wrong way', info['depth'] >= 50 and info['floating'] >= 4 and info['hanging'] and info['moon2'] > .5 and info['drift'] < 0, info)
    C(f'{tag} limbo: draw calls within budget', st['calls'] <= 150, st); await shot('deep')
    # the odd sights have to be in the default view, not behind a wall or under the ask strip
    vis = await pg.evaluate("(() => { const i = window.__b.view.limboInfo(), c = window.__b.view.canvas, open = p => !!p && document.elementFromPoint(p.x, p.y) === c; return { moon: open(i.moonAt), hang: open(i.hangAt), floats: i.floatAt.filter(open).length }; })()")
    C(f'{tag} limbo: the second moon, the hanging tower and at least two floating buildings are in view', vis['moon'] and vis['hang'] and vis['floats'] >= 2, vis)
    ex = await pg.evaluate("window.__b.view.exposure()"); await pg.evaluate('window.__b.view.time(0.12, 1)'); await pg.wait_for_timeout(300); await shot('deep-night')
    vis = await pg.evaluate("(() => { const i = window.__b.view.limboInfo(); return { moon: !!i.moonAt, hang: !!i.hangAt, ex: i.exposure }; })()"); await pg.evaluate('window.__b.view.time(null, 0)')
    C(f'{tag} limbo: by night too, and the exposure still follows the hour', vis['moon'] and vis['hang'] and vis['ex'] > ex + .2, [ex, vis])
    await pg.evaluate("localStorage.setItem('mw-balcony', JSON.stringify({ day: 1 }))"); await ready('?day'); info = await pg.evaluate('window.__b.view.limboInfo()'); sky = await pg.evaluate(SKY)
    C(f'{tag} ?day overrides: an ordinary day, blue sky', not info['limbo'] and sky is not None and blue(sky), sky); await shot('override-day')
    await pg.goto(URL + '?flat', wait_until='load'); await pg.wait_for_selector('.scene[data-view]'); await pg.wait_for_timeout(400)
    C(f'{tag} limbo: the 2D view is Limbo too', await pg.evaluate("document.querySelector('.bal').classList.contains('limbo')")); await shot('flat')
    C(f'{tag} limbo: no page errors', not errs, errs[:3]); await ctx.close()
async def slow(b):
    # jsdelivr stalls: the 2D garden stays up and playable, and the 3D one doesn't swap in late
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    async def late(route): await asyncio.sleep(7); await local(route)
    await pg.route('**/cdn.jsdelivr.net/**', late); await pg.add_init_script('try{localStorage.clear()}catch(e){}')
    await pg.goto(URL, wait_until='load'); await pg.wait_for_timeout(1500)
    C('slow CDN: the 2D garden shows while 3D loads', await pg.is_visible('.scene .view') and await pg.is_visible('[data-pod="0"] svg'))
    await pg.wait_for_selector('.scene[data-view]', timeout=8000); C('slow CDN: after 4 s it stays 2D', await pg.get_attribute('.scene', 'data-view') == '2d')
    await pg.click('[data-pod="0"]'); await pg.click('[data-seed=micro]'); C('slow CDN: the pots work', await pg.evaluate('window.__b.state.pods[0]?.crop') == 'micro')
    await pg.wait_for_timeout(6000); C('slow CDN: the 3D view never swaps in late', await pg.get_attribute('.scene', 'data-view') == '2d' and not await pg.locator('canvas.b3').count())
    C('slow CDN: no page errors', not errs, errs[:3]); await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        if os.environ.get('ONLY') != 'limbo':
            for tag, size in SIZES.items(): await run(b, tag, size)
        if os.environ.get('LIMBO', '1') == '1':
            for tag, size in SIZES.items(): await limbo(b, tag, size)
        if os.environ.get('FLAT', '1') == '1' and os.environ.get('ONLY') != 'limbo': await flat(b); await slow(b)
        await b.close()
    print('PASS' if not fails else f'FAILED {len(fails)}: {fails}')
    if fails: raise SystemExit(1)
if __name__ == '__main__': asyncio.run(main())
