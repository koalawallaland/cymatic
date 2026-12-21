"""Chapter I, drones first (KT, 18 Dec): in the default quiet frame the objective leads a new player through the scout.

Morning: Boba, coffee, the three trays by the kerb, the bench, the first flight, and only then the desk and breakfast.
After the Event: the radio, the capsule parts, wiring the car, the relay flight from the west window (the scout finds the
mall), then the car. Phone size. The bench and the flight have their own tests (drone_bench.py, scout_follow.py); here their
saves are written directly once the objective has named them.
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
from wake_chores import do_wake

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/mall-world/'
THREE_DIR = os.environ.get('THREE_DIR')
ARGS = os.environ.get('CHROME_ARGS', '--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --no-sandbox').split()
CLEAR = "if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('mall-pixel','1');localStorage.setItem('mw-view','first');"

fails = []
def check(name, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {got}'))
    if not ok: fails.append(name)
async def label(pg): return await pg.evaluate("document.getElementById('use').hidden?'':document.getElementById('use').textContent")
async def obj(pg): return await pg.evaluate("document.getElementById('obj-text').textContent")
async def at(pg, x, z, wait=900):
    await pg.evaluate(f"(()=>{{__t.player.stand?.();__t.player.pos.x={x};__t.player.pos.z={z};__t.player.vel.set(0,0,0)}})()"); await pg.wait_for_timeout(wait); return await label(pg)
async def use(pg, wait=700): await pg.evaluate("document.getElementById('use').click()"); await pg.wait_for_timeout(wait)
async def chore(pg, task, x, z, tries=80):
    await at(pg, x, z)
    for _ in range(tries):
        if await pg.evaluate(f"__t.morning.done.includes('{task}')"): return True
        l = await label(pg)
        if l and not await pg.evaluate("document.getElementById('use').classList.contains('waiting')"): await use(pg, 250)
        else: await pg.wait_for_timeout(300)
    return await pg.evaluate(f"__t.morning.done.includes('{task}')")

async def start(b, url, seed, errs):
    c = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); await c.add_init_script(seed)
    if THREE_DIR:
        async def route(r):
            path = os.path.join(THREE_DIR, re.search(r'three@[^/]+/(.*)$', r.request.url).group(1).split('?')[0])
            await (r.fulfill(path=path, content_type='text/javascript') if os.path.exists(path) else r.abort())
        await c.route(re.compile(r'three@'), route)
        mods = os.path.dirname(THREE_DIR)
        async def npm(r):
            m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url)
            path = m and os.path.join(mods, m.group(1), m.group(2).split('?')[0])
            await (r.fulfill(path=path, content_type='text/javascript') if path and os.path.exists(path) else r.continue_())
        await c.route(re.compile(r'cdn\.jsdelivr\.net/npm/(?!three@)'), npm)
    pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await pg.goto(url); await pg.wait_for_function("!document.getElementById('enter').disabled", timeout=120000)
    await pg.click('#enter'); await pg.wait_for_function("window.__t", timeout=60000); await pg.wait_for_timeout(1500); await pg.evaluate("__t.player.locked=true")
    return pg

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=ARGS); errs = []
        # ---------- the morning, default quiet frame ----------
        pg = await start(b, BASE + '?morning&debug', CLEAR + "}", errs)
        check('morning: the quiet frame is on by default', await pg.evaluate("document.body.classList.contains('mw-quiet')"))
        check('morning: radio, water, garden, shoes, then Boba', 'Then Boba' in await obj(pg), await obj(pg))
        await do_wake(pg)
        check('morning: Boba first', 'Boba first' in await obj(pg), await obj(pg))
        await at(pg, 866, 4.3); await use(pg); await at(pg, 1300, 44.6); await use(pg); await at(pg, 885.5, 7.5); await at(pg, 866, 6.1); await use(pg, 1200)
        check('morning: the walk is done', await pg.evaluate("__t.morning.done.includes('door')"))
        check('morning: coffee', await chore(pg, 'kettle', 868.5, -3.9))
        await pg.wait_for_timeout(700); o = await obj(pg); check('drones: after coffee, the trays by the kerb', 'three trays' in o and '(0/3)' in o, o)
        for x, name in [(870.1, 'Mechanical tray'), (876.5, 'Electronics recycling box'), (882.3, 'Optics and radio tray')]:
            l = await at(pg, x, 6.85); check(f'drones: {name} can be collected in the quiet frame', name in l, l)
            if name in l: await use(pg)
        await pg.wait_for_timeout(900); o = await obj(pg); check('drones: then the bench', 'build the scout' in o, o)
        await pg.evaluate("""async()=>{const m=await import('./review-engine/drone-bench.js?v=guide1');
          localStorage.setItem(m.DRONE_BENCH_KEY,JSON.stringify({opened:[],manual:false,seated:m.DRONE_BENCH_PARTS,checked:true}))}""")
        await pg.wait_for_timeout(900); o = await obj(pg); check('drones: then the first flight', 'west window' in o and 'first flight' in o, o)
        await pg.evaluate("localStorage.setItem('mw-eyes-above-survey-v1',JSON.stringify({version:1,street:'Lantern Lane'}))")
        await pg.wait_for_timeout(900); o = await obj(pg)
        check('drones: then the desk, before breakfast', o.startswith('At your desk'), o)
        check('morning: no script errors', not errs, errs[:3]); await pg.context.close()

        # ---------- after the Event ----------
        def limbo(step, extra=''):
            return CLEAR + f"localStorage.setItem('mw-opening',JSON.stringify({{step:'{step}'}}));" + extra + "}"
        SURVEY = "localStorage.setItem('mw-eyes-above-survey-v1',JSON.stringify({version:1,street:'Lantern Lane'}));"
        RELAY = "localStorage.setItem('mw-lantern-lane-v1',JSON.stringify({version:1,restored:true}));"
        for step, extra, where, want, name in [
            ('contact', '', (872, 8), 'radio on your desk', 'contact: the radio is named'),
            ('parts', '', (872, 8), 'Tokyo', 'parts: the capsule machines are named, with the map'),
            ('wire', '', (872, 8), 'Wire the car', 'wire: the car comes next'),
            ('powered', '', (872, 8), 'fly the scout', 'powered, scout never flown: fly it'),
            ('powered', SURVEY, (872, 8), 'dark street', 'powered, flown: the relay flight'),
            ('powered', SURVEY + RELAY, (872, 8), 'found something at the mall', 'relay done: the scout found the mall, take the car'),
        ]:
            errs = []; pg = await start(b, BASE + '?debug', limbo(step, extra), errs)
            await at(pg, *where); o = await obj(pg); check('limbo ' + name, want in o, o)
            if step == 'powered':   # the road opens only once the scout has found the mall
                l = await at(pg, 869.5, 11.6); check('limbo ' + name + ': the car ' + ('offers' if RELAY in extra else 'holds back') + ' the drive', ('Drive to the mall' in l) == (RELAY in extra), l)
            check('limbo ' + step + ': no script errors', not errs, errs[:3]); await pg.context.close()
        await b.close()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED: ' + ', '.join(fails)); sys.exit(1 if fails else 0)

asyncio.run(main())
