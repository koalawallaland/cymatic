"""Plays Ciao Garden from the Furby Hub door: hatch, pet, feed, pick, the letter table and its picture game, and back, at iPad and phone size.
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
    assert (await door.get_attribute('href')) == '../mall-world/ciao-garden.html?from=hub'
    G = lambda js: pg.evaluate(f'(()=>{{{js}}})()'); run = lambda t: G(f'for(let i=0;i<{int(t * 30)};i++)__g.step(1/30,false);__g.step(.01)')
    async def fit(sel): assert await pg.evaluate("s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.height>=43})", sel), f'{name}: small or cut off: {sel}'
    await pg.goto(ROOT + 'mall-world/ciao-garden.html?film&hour=11&from=hub'); await pg.wait_for_function('!!window.__g', timeout=120000); await pg.wait_for_timeout(1500); await fit('#start .big,#start .pill'); await pg.click('#play'); await run(1.5); await shot('g0-start')
    async def tap_at(find):   # a real tap on where the thing is drawn
        q = await G(f'{find};const v=o.clone().project(__g.w.cam),r=document.querySelector("#c").getBoundingClientRect();return [(v.x+1)/2*r.width,(1-v.y)/2*r.height]'); await pg.touchscreen.tap(*q)
    await tap_at('const o=[...__g.w.eggs.values()][0].getWorldPosition(new __g.w.cam.position.constructor());o.y+=.1'); await run(5); assert await pg.is_visible('#warm'), 'tapping an egg opens it'; await fit('#dock button'); await shot('g1-egg')
    bx = await pg.locator('#warm').bounding_box(); await pg.mouse.move(bx['x'] + 40, bx['y'] + 20); await pg.mouse.down(); await run(1.5); assert await G('return __g.s.pals.length') == 0; await run(2.2); await pg.mouse.up(); assert await G('return __g.s.pals.length') == 1, 'holding hatches it'; await run(1.5); await shot('g2-hatched')
    await fit('#dock button'); love = await G('return __g.s.pals[0].love'); await pg.click('[data-a=pet]'); await run(1); assert await G('return __g.s.pals[0].love') > love; old = await pg.inner_text('#dock h2'); await pg.click('[data-a=name]'); assert await pg.inner_text('#dock h2') != old
    await pg.click('[data-f=sun]'); await pg.wait_for_timeout(100); await run(2); assert await G('return __g.s.pals[0].glow>0&&__g.s.fruit.sun===0'); await pg.click('[data-a=close]')
    for i in range(8):   # walk to each tree and pick
        n = await G('return Object.values(__g.s.fruit).reduce((a,b)=>a+b)'); await G(f'const f=__g.w.fruits[{i}];if(!f)return;const r=__g.w.treeOf({i});__g.w.goNear(r.x,r.z,1.15,()=>{{const k=__g.w.grab({i});if(k)__g.G.pick(__g.s,k)}})'); await run(12)
        if i == 0: assert await G('return Object.values(__g.s.fruit).reduce((a,b)=>a+b)') > n, 'the first fruit can be reached and picked'
    assert await G('return Object.values(__g.s.fruit).reduce((a,b)=>a+b)') >= 8, 'fruit grows on every tree and she can reach it'; await shot('g3-fruit')
    await pg.click('#menuBtn'); await fit('#menu .big,#menu .pill'); await shot('g4-menu'); assert (await pg.locator('#menu [data-out]').get_attribute('href')) == '../furby-hub/'; await pg.click('#back'); await G('__g.G.save(__g.s)')
    saved = await G("return JSON.parse(localStorage.getItem('mw-garden')).pals[0].name"); await pg.reload(); await pg.wait_for_function('!!window.__g', timeout=120000); assert await G('return __g.s.pals[0].name') == saved, 'the garden remembers'
    await pg.goto(ROOT + 'mall-world/garden-table.html?debug'); await pg.wait_for_function('window.__ew&&__ew.three()', timeout=120000); await pg.wait_for_timeout(1500)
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
    ls = await pg.evaluate('JSON.stringify(localStorage)'); assert 'mw-garden-guesses' in ls and 'cymatic-research' not in ls, 'its guesses stay here'; assert (await pg.evaluate("localStorage.getItem('mw-edelweiss')")) == 'KT', 'the Council Room’s own save is untouched'
    await pg.reload(); await pg.wait_for_timeout(800); assert (await pg.inner_text('#sit')) == 'Look up again', 'it remembers the end'
    await pg.goto(ROOT + 'mall-world/ciao-garden.html?film&hour=21'); await pg.wait_for_function('!!window.__g', timeout=120000); await pg.click('#play'); await run(1); assert await G('return __g.s.eggs.some(e=>e.rainbow)'), 'three words leave a rainbow egg'; await shot('g5-rainbow')
    assert not errs, errs; print(f'{name}: ok', flush=True); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for a in (os.environ.get('ONLY') or 'ipad,phone').split(','): await play(b, a, *{'ipad': (820, 1180), 'phone': (390, 844)}[a])
        await b.close()
if __name__ == '__main__': asyncio.run(main())
