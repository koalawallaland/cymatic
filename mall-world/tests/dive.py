"""The dive (dive.html): jumps to moments of the ride, saves pictures, and checks it reaches the game.

    python3 -m http.server 8769 &        # repo root
    THREE_DIR=.../node_modules/three python3 mall-world/tests/dive.py [out-dir] [--phone] [t,t,t]
"""
import asyncio, os, pathlib, re, sys
from playwright.async_api import async_playwright
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/dive'); OUT.mkdir(parents=True, exist_ok=True)
PHONE = '--phone' in sys.argv; NM = pathlib.Path(os.environ['THREE_DIR']).parent
TIMES = next(([float(x) for x in a.split(',')] for a in sys.argv[2:] if re.match(r'^[\d.,]+$', a)), [0, 6, 13, 16.4, 18.6, 22, 24.5, 34, 47, 54, 62, 72, 79, 83.5])
async def cdn(route):
    m = re.match(r'https://cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)', route.request.url.split('?')[0]); f = NM / m[1] / m[2] if m else None
    if f and f.is_file(): await route.fulfill(path=str(f), content_type='text/javascript')
    else: await route.abort()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = await b.new_context(viewport={'width': 390, 'height': 844} if PHONE else {'width': 1280, 'height': 720}, has_touch=PHONE, is_mobile=PHONE, device_scale_factor=1)
        page = await c.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text[:900]) if m.type in ('error',) and 'ERR_FAILED' not in m.text else None)
        await page.route('https://cdn.jsdelivr.net/**', cdn)
        await page.goto('http://localhost:8769/mall-world/dive.html?hold'); await page.wait_for_function('window.__dive && document.body.classList.contains("ready")', timeout=120000)
        for t in TIMES:
            if t == 0: await page.evaluate('__dive.step(.1);__dive.draw()')
            else: await page.evaluate('t=>{__dive.seek(t)}', t)
            if t == TIMES[min(2, len(TIMES)-1)]: await page.wait_for_timeout(1500)
            await page.wait_for_timeout(1200 if t < 8 else 200); await page.evaluate('__dive.draw()'); await page.screenshot(path=str(OUT / f'{"p" if PHONE else "d"}-{t:05.1f}.jpg'), type='jpeg', quality=88)
        info = await page.evaluate('({calls:__dive.renderer.info.render, bells:__dive.S.bells, floor:document.getElementById("floor").textContent})'); print(info)
        print('ERRORS', errs) if errs else print('no page errors')
        if not any('--shots' in a for a in sys.argv):
            await page.evaluate('__dive.seek(90)'); await page.wait_for_url('**/mall-world/index.html*', timeout=20000, wait_until='commit'); print('arrives at the game')
        await b.close(); sys.exit(1 if errs else 0)
asyncio.run(main())
