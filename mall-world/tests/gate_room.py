"""The testing room before the dive, start to finish, by its real buttons. Serve the repo root on 8769, then
  THREE_DIR=<three package> python3 mall-world/tests/gate_room.py [shots dir]"""
import asyncio, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else None; sys.argv = sys.argv[:1]; import quest_log; from playwright.async_api import async_playwright
BASE = os.environ.get('MW_BASE', quest_log.BASE); fails = []
def ok(c, m, x=''): print(('ok   ' if c else 'FAIL ') + m, '' if c else x, flush=True); (c or fails.append(m))
async def run(b, desktop):
    n = 'desktop' if desktop else 'phone'; _, pg, errs = await quest_log.start(b, "localStorage.setItem('mw-quiet','1');", desktop=desktop); await pg.goto(BASE + 'dive.html?hold&fx=0', wait_until='domcontentloaded'); await pg.wait_for_function('window.__dive && document.body.classList.contains("ready")', polling=200, timeout=120000)
    async def st(s): return await pg.evaluate('n=>{const g=__dive.gate;for(let i=0;i<n&&!g.G.done;i++)g.step(1/30);if(!g.G.done)g.draw();return g.G.at}', round(s * 30))
    async def shot(k): OUT and await pg.screenshot(path=f'{OUT}/{n}-{k}.jpg', type='jpeg')
    await pg.click('#go'); await pg.wait_for_function('__dive.gate?.G.on', polling=100); ok(await st(5.2) == 'tape', f'{n}: a look round the room, then the tape'); await shot('tape')
    await pg.click('#gate .do'); await st(1.3); await shot('phones-on'); ok(await st(2.1) == 'cup', f'{n}: then the drink'); await pg.click('#gate .do'); await st(1.55); await shot('drink'); ok(await pg.evaluate("(()=>{let c;__dive.gate.scene.traverse(o=>{if(o.userData.level)c=o});return c.rotation.x>.6})()"), f'{n}: the cup tips toward you, not away'); ok(await st(3) == 'guess', f'{n}: then the cards')
    fits = await pg.evaluate("[...document.querySelectorAll('#gate .five button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>=44})"); ok(fits, f'{n}: five cards fit and are big enough to tap'); await shot('cards')
    for i in (0, 3): await pg.click(f'#gate .five button:nth-child({i + 1})'); ok(await st(4) == 'guess', f'{n}: guess, see it, next card')
    await pg.keyboard.press('5'); await st(1.2); ok('It was' in await pg.inner_text('#gate p'), f'{n}: number keys work too, and it only says what the card was'); ok(await st(5.4) == 'line', f'{n}: the last card turns itself over'); await pg.wait_for_timeout(1500); await shot('line')
    ok('more than my physical form' in await pg.inner_text('#gate .line'), f'{n}: KT’s line'); await st(8); ok(await pg.evaluate('__dive.S.on && __dive.gate.G.done && document.getElementById("gate").hidden'), f'{n}: and the walk in begins'); ok(not errs, f'{n}: no page errors', errs[:3])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS); await run(b, True); await run(b, False); await b.close()
asyncio.run(main()); print(len(fails), 'failed'); sys.exit(bool(fails))
