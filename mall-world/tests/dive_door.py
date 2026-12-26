"""The whole way in: a first visit is sent to the dive, the dive hands back, and "Open your eyes" starts the morning.
Same set-up as dive.py. Usage: dive_door.py [out-dir] [--phone]"""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright
src = (pathlib.Path(__file__).parent / 'dive.py').read_text().replace('asyncio.run(main())', ''); g = {'__name__': 'dive'}; exec(src, g)
OUT, PHONE = g['OUT'], g['PHONE']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = await b.new_context(viewport={'width': 390, 'height': 844} if PHONE else {'width': 1100, 'height': 680}, has_touch=PHONE, is_mobile=PHONE)
        await c.add_init_script('window.__diveOnLocal=true'); page = await c.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e))); await page.route('https://cdn.jsdelivr.net/**', g['cdn'])
        await page.goto('http://localhost:8769/mall-world/', wait_until='commit'); await page.wait_for_url('**/dive.html'); print('first visit goes to the dive')
        await page.wait_for_function('document.body?.classList.contains("ready")', timeout=120000); await page.click('#go'); await page.wait_for_function('__dive.gate?.G.on', timeout=20000); print('the testing room comes first'); await page.click('#skip'); await page.wait_for_function('__dive.S.t>0', timeout=20000); print('skipping the test starts the walk in'); await page.click('#skip')
        await page.wait_for_url('**/mall-world/index.html', wait_until='commit'); await page.wait_for_function("document.getElementById('enter')?.textContent==='Open your eyes'", timeout=180000)
        await page.screenshot(path=str(OUT / 'door-wake.jpg'), type='jpeg'); await page.evaluate("document.getElementById('enter').click()"); await page.wait_for_timeout(2500)
        s = await page.evaluate("({from:document.documentElement.classList.contains('from-dive'),intro:document.getElementById('intro').hidden,word:document.getElementById('enter').textContent})"); print(s); assert s['intro'] and not s['from']
        await page.screenshot(path=str(OUT / 'door-open.jpg'), type='jpeg'); await page.goto('http://localhost:8769/mall-world/', wait_until='commit'); await page.wait_for_timeout(1500); assert 'dive' not in page.url; print('second visit goes straight in')
        # If the ride can't load, the visitor still gets in, and isn't sent back.
        c2 = await b.new_context(); await c2.add_init_script('window.__diveOnLocal=true'); p2 = await c2.new_page(); await p2.route('https://cdn.jsdelivr.net/**', lambda r: r.abort())
        await p2.goto('http://localhost:8769/mall-world/', wait_until='commit'); await p2.wait_for_url('**/dive.html'); await p2.wait_for_selector('#go:has-text("Go in anyway")'); await p2.click('#go'); await p2.wait_for_url('**/index.html', wait_until='commit'); await p2.wait_for_timeout(1500); assert 'dive' not in p2.url; print('a broken ride still lets you in')
        await b.close(); print('ERRORS', errs) if errs else print('ALL PASSED'); sys.exit(1 if errs else 0)
asyncio.run(main())
