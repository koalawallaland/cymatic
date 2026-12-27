# KT's walk in the maps with a page of their own: she gathers speed and loses it, her planted foot stays put, and her steps
# are heard when her feet land. Set FILM=folder to keep frames of her walking, seen from behind and from the side.
#   NODE_MODULES=<folder with three and postprocessing> python3 mall-world/tests/map_walk.py      (server on 8769 at the repo root)
import asyncio, os, re, sys, math
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.path.dirname(os.environ.get('THREE_DIR', '')); BASE = os.environ.get('MW_BASE', 'http://127.0.0.1:8769/mall-world/'); FILM = os.environ.get('FILM')
fails = []
def ok(c, m):
    print(('ok   ' if c else 'FAIL ') + m, flush=True)
    if not c: fails.append(m)
async def cdn(r):
    m = re.search(r'npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m[1], m[2]) if m else ''
    await (r.fulfill(path=p, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if os.path.exists(p) else r.abort())
WALK = '''async n => { const w = window.__om, m = w.me, out = [], V = w.kt.root.position.constructor, a = new V(), b = new V(), bone = k => w.kt.root.getObjectByName(k), L = bone('ToeL'), R = bone('ToeR');
  for (let i = 0; i < n; i++) { w.frame(1, 1/30, true); w.kt.root.updateMatrixWorld(true); L.getWorldPosition(a); R.getWorldPosition(b); out.push([w.kt.speed, a.x, a.y, a.z, b.x, b.y, b.z, w.kt.root.position.x, w.kt.root.position.z]); } return out; }'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 640, 'height': 360}); await pg.route(re.compile('cdn.jsdelivr'), cdn); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.set_default_timeout(150000)
        await pg.goto(BASE + 'oldmill.html?debug&hold'); await pg.wait_for_function('window.__om?.kt'); await pg.evaluate('__om.kt.loaded'); await pg.locator('#start').click(); await pg.wait_for_timeout(300); await pg.evaluate('requestAnimationFrame = () => 0'); await pg.wait_for_timeout(100)   # only the test moves time from here
        await pg.evaluate("Object.assign(__om.me,{u:-12,v:-11.2,lvl:0,stair:null,yaw:-Math.PI/2,pitch:-.05});__om.frame(4,1/30,true)")
        async def run(name, n, keys, film=False):
            for k in keys: await pg.evaluate(f"__om.keys.add('{k}')")
            rows = []
            for i in range(0, n, 1 if film and FILM else 10):
                rows += await pg.evaluate(WALK, 1 if film and FILM else 10)
                if film and FILM: os.makedirs(FILM, exist_ok=True); await pg.screenshot(path=f'{FILM}/{name}-{i:03d}.jpg', type='jpeg', quality=88)
            for k in keys: await pg.evaluate(f"__om.keys.delete('{k}')")
            return rows
        def slide(rows, share=.5):   # how fast the slower foot, the planted one, moves over the floor (a skating walk slides at her own pace)
            v = sorted(min(math.hypot(r[f] - q[f], r[f + 2] - q[f + 2]) for f in (1, 4)) * 30 for q, r in zip(rows, rows[1:])); return v[int(len(v) * share)]
        w = await run('walk', 70, ['KeyW'], True); v = [r[0] for r in w]; print('      speeds', [round(x, 2) for x in v[:20]])
        ok(v[2] < 1.2 < v[25], 'she gathers speed instead of snapping to it'); ok(1.6 < v[-1] < 2.05, f'she walks at a walk ({v[-1]:.2f} m/s)'); s = slide(w[30:]); ok(s < .45, f'her planted foot stays put ({s:.2f} m/s of slide)')
        e = await run('stop', 20, [], True); ok(e[1][0] > .3 and e[-1][0] < .1, f'she eases to a stop ({e[1][0]:.2f} then {e[-1][0]:.2f})')
        await pg.evaluate("Object.assign(__om.me,{u:-12,v:-11.2,yaw:-Math.PI/2});__om.frame(4,1/30,true)"); r = await run('run', 60, ['KeyW', 'ShiftLeft'], True); s = slide(r[35:], .25); ok(r[-1][0] > 4.8, f'Shift runs ({r[-1][0]:.2f} m/s)'); ok(s < 1.2, f'running, her foot holds where it lands ({s:.2f} m/s of slide)')
        # A big plant between the camera and her
        await pg.evaluate("Object.assign(__om.me,{u:40,v:13.2,yaw:Math.PI/2});__om.frame(4,1/30,true)")
        if FILM: await pg.screenshot(path=f'{FILM}/zplant.jpg', type='jpeg', quality=88)
        ok(not errs, f'no errors {errs[:2]}'); await b.close()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED'); sys.exit(bool(fails))
asyncio.run(main())
