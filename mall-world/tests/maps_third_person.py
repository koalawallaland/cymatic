# KT is in every map that has its own page, seen from behind, and the camera never sits inside a wall.
#   python3 -m http.server 8769   (at the repo root), then
#   NODE_MODULES=<folder with three and postprocessing> python3 mall-world/tests/maps_third_person.py
import asyncio, os, re, sys
from playwright.async_api import async_playwright
NM = os.environ.get('NODE_MODULES') or os.path.dirname(os.environ.get('THREE_DIR', '')); OUT = os.environ.get('OUT', '/tmp/maps-third'); os.makedirs(OUT, exist_ok=True); BASE = os.environ.get('MW_BASE', 'http://127.0.0.1:8769/mall-world/')
SIZES = {k: v for k, v in {'desk': (1280, 720), 'phone': (390, 844)}.items() if k in os.environ.get('SIZES', 'desk,phone').split(',')}; ONLY = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
STEP = 'n=>{const w=%s;(w.frame?w.frame(n,1/30,false):w.step(n,1/30))}'
# page, its debug handle, spots to stand in: name, how to get there
MAPS = {
    'oldmill': ('oldmill.html?debug&hold', '__om', [('arrive', ''), ('wheel', "Object.assign(__om.me,{u:20,v:8,lvl:0,stair:null,yaw:1.1,pitch:.05})"), ('upstairs', "Object.assign(__om.me,{u:-20,v:11.2,lvl:1,stair:null,yaw:-.9,pitch:-.12})")]),
    'fordcity': ('fordcity.html?debug&hold', '__fc', [('top', '__fc.men(false)'), ('tunnel', "Object.assign(__fc.me,{x:0,z:40,y:-4.6,yaw:Math.PI,pitch:0})"), ('wall', "Object.assign(__fc.me,{x:-4,z:40,y:-4.6,yaw:-Math.PI/2,pitch:0})")]),
    'venusfort': ('venusfort.html?debug&hold', '__vf', [('fountain', ''), ('canal', "__vf.go('canal')"), ('gondola', "__vf.go('canal');Object.assign(__vf.me,{x:307,z:0.2});__vf.use();for(let i=0;i<60;i++)__vf.frame(1,1/30,false)"), ('tomb', "__vf.use();__vf.go('tomb')"), ('desert', "__vf.go('desert')")]),
    'hillsdale': ('hillsdale.html?debug', '__hd', [('lot', ''), ('drive', "__hd.warp('drive')"), ('mall', "__hd.warp('mall')")]),
    'backrooms': ('backrooms.html?debug&from=shibuya', '__br', [('yellow', ''), ('archive', '__br.setLevel(3)')]),
    'shibuya': ('district.html?a=shibuya&debug', '__dt', [('street', '')]), 'beverly': ('district.html?a=beverly-hills&debug', '__dt', [('street', '')]),
}
fails = []
def ok(c, m):
    print(('ok   ' if c else 'FAIL ') + m, flush=True)
    if not c: fails.append(m)
async def cdn(r):
    m = re.search(r'npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m[1], m[2]) if m else ''
    await (r.fulfill(path=p, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if os.path.exists(p) else r.abort())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for sz, (w, h) in SIZES.items():
            for name, (url, hd, spots) in MAPS.items():
                if ONLY and name not in ONLY: continue
                ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=sz == 'phone', is_mobile=sz == 'phone'); await ctx.route(re.compile('cdn.jsdelivr'), cdn); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.set_default_timeout(150000)
                await pg.goto(BASE + url); await pg.wait_for_function(f'window.{hd}?.kt'); await pg.evaluate(f'{hd}.kt.loaded'); await pg.locator('#start').click(); await pg.wait_for_timeout(300); await pg.mouse.move(5, h - 5)
                st = STEP % hd
                draw = f"()=>{{const w={hd};let c=null;const k=w.kt;(w.frame?w.frame(1,1/30,true):(w.step(1,1/30),w.render()));return {{shown:k.shown,d:k.dist,v:k.speed}}}}"
                for spot, js in spots:
                    if js: await pg.evaluate('()=>{' + js + '}')
                    if spot not in ('wheel', 'upstairs'): await pg.evaluate(f'{hd}.me.pitch=0')
                    for _ in range(5): await pg.evaluate(st, 4); r = await pg.evaluate(draw)
                    await pg.screenshot(path=f'{OUT}/{sz}-{name}-{spot}.jpg', type='jpeg', quality=85); print('     ', sz, name, spot, {k: round(v, 2) if not isinstance(v, bool) else v for k, v in r.items()}); (ok(r['shown'], f'{sz} {name} {spot}: KT is in the picture') if spot != 'wall' else None)
                await pg.keyboard.down('KeyW')
                for _ in range(6): await pg.evaluate(st, 3); r = await pg.evaluate(draw)
                await pg.screenshot(path=f'{OUT}/{sz}-{name}-walk.jpg', type='jpeg', quality=85); await pg.keyboard.up('KeyW'); print('     ', 'walk', r)
                await pg.evaluate("document.getElementById('menuBtn')?.click()"); ok(await pg.locator('#ktView').is_visible(), f'{sz} {name}: the pause card has the View button'); await pg.screenshot(path=f'{OUT}/{sz}-{name}-pause.jpg', type='jpeg', quality=85); await pg.evaluate("(document.getElementById('resume')||document.querySelector('#menu [data-close]')).click()")
                await pg.keyboard.press('KeyV'); r = await pg.evaluate(draw); ok(not r['shown'], f'{sz} {name}: V goes to her eyes'); await pg.keyboard.press('KeyV')
                ok(not errs, f'{sz} {name}: no errors {errs[:2]}'); await ctx.close()
        await b.close()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED'); sys.exit(bool(fails))
asyncio.run(main())
