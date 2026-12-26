"""Plays Coco's Council Room from the Furby Hub door to the guessing game, at iPad and phone size.
Serve the repo root first (BASE, default http://127.0.0.1:8769/). NODE_MODULES=folder with three/. SHOTS=folder keeps pictures."""
import asyncio, os, re
from playwright.async_api import async_playwright
ROOT, SHOTS, NM = os.environ.get('BASE', 'http://127.0.0.1:8769/'), os.environ.get('SHOTS'), os.environ.get('NODE_MODULES')
async def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0]); await route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'}) if m else await route.continue_()
async def play(b, name, w, h):
    c = await b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True); pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    async def shot(n):
        if SHOTS: await pg.screenshot(path=f'{SHOTS}/{name}-{n}.jpg', type='jpeg', quality=85, timeout=90000)
    await pg.goto(ROOT + 'furby-hub/', wait_until='domcontentloaded'); door = pg.locator('a.door.council'); await door.scroll_into_view_if_needed(); assert await door.is_visible(); await shot('0-hub')
    assert (await door.get_attribute('href')) == '../mall-world/coco-council.html'
    await pg.goto(ROOT + 'mall-world/coco-council.html?debug'); await pg.wait_for_function('window.__ew&&__ew.three()', timeout=120000); await pg.wait_for_timeout(1500)
    await pg.evaluate("localStorage.setItem('mw-edelweiss','KT')"); await shot('1-title'); await pg.click('#realBtn'); await shot('2-how'); await pg.click('#realClose')
    async def fits(sel): assert await pg.evaluate("s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height>=43})", sel), f'{name}: small or cut off: {sel}'
    await fits('#title button,#title a.btn'); await pg.click('#sit'); box = await pg.locator('#hand').bounding_box(); await pg.mouse.move(box['x'] + 60, box['y'] + 20); await pg.mouse.down(); await pg.wait_for_timeout(1500)
    assert (await pg.evaluate('__ew.hand().held')), 'holding the button rests a hand on the trolley'; await shot('3-hold'); await pg.mouse.up()
    said = await pg.inner_text('#say'); assert 'Press the button' in said or 'Hold the button again' in said, said
    for r in range(3):
        until = lambda ev, most: pg.evaluate('([ev,n])=>{for(let i=0;i<n;i++)if(__ew.run(.25).includes(ev))return true;return false}', [ev, most * 4])   # stops at the event, so it never runs on into the next part
        assert await until('word', 90), 'the word gets spelled'; await pg.wait_for_timeout(500)
        if r == 0: await pg.evaluate('__ew.run(3)'); await pg.wait_for_timeout(700); await shot('4-draw')
        assert await until('plate', 12), 'the picture gets finished'
    await pg.wait_for_function("__ew.mode()==='end'", timeout=60000); await pg.wait_for_timeout(1500); await shot('5-end')
    await pg.click('#endBook'); await shot('6-book'); await pg.click('#bookClose'); await pg.click('#endView'); await shot('7-hide'); await pg.click('[data-a=seal]')
    p = await pg.locator('#vSketch').bounding_box(); await pg.mouse.move(p['x'] + 40, p['y'] + 60); await pg.mouse.down(); await pg.mouse.move(p['x'] + 160, p['y'] + 140, steps=6); await pg.mouse.up(); await shot('8-sketch')
    await pg.click('[data-a=ask]'); await pg.click('[data-q=day][data-v=y]'); await pg.click('[data-q=water][data-v=n]'); await fits('#viewBody button'); await shot('9-ask'); await pg.click('[data-a=reveal]'); await pg.wait_for_timeout(600)
    assert 'of 2' in await pg.inner_text('.verdict'); await shot('a-reveal'); await pg.click('[data-a=close]')
    ls = await pg.evaluate('JSON.stringify(localStorage)'); assert 'mw-coco-council-views' in ls and 'cymatic-research' not in ls, 'her guesses stay hers'; assert (await pg.evaluate("localStorage.getItem('mw-edelweiss')")) == 'KT', 'KT’s own save is untouched'
    await pg.reload(); await pg.wait_for_timeout(800); assert (await pg.inner_text('#sit')) == 'Look up again', 'it remembers she finished'
    assert not errs, errs; print(f'{name}: ok', flush=True); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        await play(b, 'ipad', 820, 1180); await play(b, 'phone', 390, 844); await b.close()
if __name__ == '__main__': asyncio.run(main())
