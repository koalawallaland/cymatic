"""Chapter I release gate items 3, 4 and 5 at phone and desktop size: counters fold away, the cab prompt, the objective after Continue.
    THREE_DIR=… python3 mall-world/tests/gate345.py [url] [shots-dir]"""
import asyncio, os, sys
import playthrough as P
from playthrough import start, at, use, label, ARGS, POWERED, BASE, check
from playwright.async_api import async_playwright
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
QUIET = POWERED.replace("localStorage.setItem('mw-quiet','0');localStorage.setItem('mw-panels-over-world','0');", "localStorage.removeItem('mw-quiet');localStorage.removeItem('mw-depths');")
SIDE = ['mission', 'vn-pack', 'walk-salvage']
async def seen(pg): return await pg.evaluate("ids=>ids.filter(i=>document.getElementById(i)?.checkVisibility())", SIDE)
async def obj(pg): return await pg.evaluate("document.getElementById('obj-text').textContent")
async def shot(pg, name):
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=f'{SHOTS}/{name}.png')
async def look_round(pg):
    """Turn a full circle and collect every Use prompt on offer."""
    got = set()
    for i in range(8):
        await pg.evaluate(f"__t.player.yaw={i}*Math.PI/4"); await pg.wait_for_timeout(450); got.add(await label(pg))
    return got
async def run(b, tag, size):
    errs = []; pg = await start(b, BASE + '?debug', QUIET, errs); await pg.set_viewport_size(size); await pg.wait_for_timeout(800)
    await at(pg, 0, 12); check(f'{tag}: far from home, the objective says so', 'long way' in await obj(pg), await obj(pg))
    await pg.click('#quiet-menu'); await pg.wait_for_timeout(300)
    check(f'{tag}: ☰ shows the counters again, nothing deleted', 'mission' in await seen(pg), await seen(pg))
    check(f'{tag}: ☰ shows the Map button the objective names', await pg.evaluate("[...document.querySelectorAll('#hud button')].some(b=>/^Map/.test(b.textContent)&&b.checkVisibility())"))
    await shot(pg, tag + '-controls'); await pg.evaluate("document.getElementById('quiet-menu').click()"); await at(pg, 872, 8)
    check(f'{tag}: on the street no side counters', await seen(pg) == [], await seen(pg)); check(f'{tag}: at home, with the lights on, the objective names the scout (drones first)', 'scout' in await obj(pg), await obj(pg)); await shot(pg, tag + '-street')
    await at(pg, 866, 6.6); g = await look_round(pg); check(f'{tag}: no tag prompt at the front door', not any('Tag ·' in x for x in g), g)
    await at(pg, -3, 21.9); await use(pg); check(f'{tag}: in the cab', await pg.evaluate("__t.depths.where()") == 'cab')
    g = set()
    for i in range(8):   # keep nudging, or standing still takes the lift down
        await pg.evaluate(f"__t.player.yaw={i}*Math.PI/4;__t.player.vel.x=1"); await pg.wait_for_timeout(350); g.add(await label(pg))
    check(f'{tag}: no tag prompt in the cab', not any('Tag ·' in x for x in g), g)
    check(f'{tag}: the panel says Use elevator controls', 'Use elevator controls' in await at(pg, 1120.8, 39.5, 500), await label(pg)); await shot(pg, tag + '-cab')
    await pg.evaluate("__t.player.pos.x=1120;__t.player.pos.z=40.9"); await pg.wait_for_function("__t.depths.arrived", timeout=240000); await pg.wait_for_timeout(700)
    check(f'{tag}: lower floor, nothing tells you what to do', await obj(pg) == '' and await seen(pg) == [], (await obj(pg), await seen(pg)))
    await at(pg, 1112, -3.4); g = await look_round(pg); check(f'{tag}: no tag prompt at the payphone', not any('Tag ·' in x for x in g), g)
    await pg.evaluate("__t.depths.state.exits=3"); l = await at(pg, 1112, -4.9); check(f'{tag}: the phone can be answered', 'Answer the phone' in l, l); await use(pg)
    await pg.wait_for_function("document.querySelector('#chapter-end .pick').classList.contains('on')", timeout=120000); await pg.click('#chapter-end .go'); await pg.wait_for_timeout(1300); await pg.evaluate("__t.player.locked=true")
    check(f'{tag}: after Continue, find a familiar place', await obj(pg) == 'Find a familiar place.', await obj(pg)); check(f'{tag}: the counters stay folded under that line', await seen(pg) == [], await seen(pg)); await shot(pg, tag + '-after')
    l = await at(pg, 1099.5, 0); check(f'{tag}: the elevator up is on offer', 'Call the elevator' in l, l); await use(pg); await pg.wait_for_timeout(500)
    check(f'{tag}: upstairs there is a next objective', await obj(pg) not in ('', 'Find a familiar place.'), await obj(pg))
    check(f'{tag}: upstairs the counters are back', 'mission' in await seen(pg), await seen(pg))
    check(f'{tag}: no script errors', not errs, errs[:4]); await pg.context.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        await run(b, 'phone', {'width': 390, 'height': 844}); await run(b, 'desktop', {'width': 1440, 'height': 900}); await b.close()
    print(f"\n{'ALL PASSED' if not P.fails else str(len(P.fails)) + ' FAILED: ' + ', '.join(P.fails)}"); sys.exit(1 if P.fails else 0)
if __name__ == '__main__': asyncio.run(main())
