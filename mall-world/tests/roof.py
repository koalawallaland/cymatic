"""The roof of KT's building: in by the lobby door, up, over to the egg ship, the rainbow light, sit, and back down.
Story progress stays untouched. SHOTS=folder keeps pictures."""
import asyncio, json, os
from playwright.async_api import async_playwright
from quest_log import ARGS, start, at, use
SHOTS = os.environ.get('SHOTS')
SEED = "if (!localStorage.getItem('mw-opening')) localStorage.setItem('mw-opening', JSON.stringify({step:'powered'}));"
EGG = "localStorage.setItem('mw-balcony', JSON.stringify({day:20,charge:1,tank:4,done:4,lights:'dim',make:0,pantry:{},pods:[]}));"
async def shot(pg, name):
    if SHOTS: await pg.screenshot(path=f'{SHOTS}/{name}.jpg', type='jpeg', quality=84, timeout=90000)
async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        for desktop in (False, True):
            kind = 'desktop' if desktop else 'phone'
            ctx, pg, errors = await start(browser, SEED + (EGG if desktop else ''), desktop=desktop)
            pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'THREE' in m.text else None)
            before = await pg.evaluate("localStorage.getItem('mw-opening')")
            assert await pg.evaluate('!__t.roof.ship'), 'the roof was built before anyone went near it'
            await pg.click('#enter'); await pg.wait_for_function('__t.player.locked')
            await at(pg, 1296.9, 35.8, 'Up to the roof'); await shot(pg, f'lobby-{kind}'); await use(pg)
            await pg.wait_for_function("__t.roof.inside && __t.roof.ship && document.getElementById('zone').textContent === 'THE ROOF'", timeout=60000)
            await pg.wait_for_timeout(3000); await shot(pg, f'arrive-{kind}'); assert await pg.evaluate('__t.roof.light.intensity') < .6
            await at(pg, 1460.1, 318.55, 'Hold up the egg' if desktop else 'Reach out to it'); await pg.evaluate('__t.player.yaw=.02;__t.player.pitch=.1')
            await pg.wait_for_function('__t.roof.near > .85', timeout=60000); await shot(pg, f'near-{kind}')
            await use(pg); await pg.wait_for_function('__t.roof.wake > .6'); await pg.wait_for_timeout(600); await shot(pg, f'answer-{kind}')
            # The walls hold, and so does the ship.
            for x, z in ((1468.9, 330.9), (1451.1, 309.1), (1460.6, 315.8)):
                assert await pg.evaluate("([x,z])=>__t.roof && (window.__t.player.world.colliders.some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ))", [x, z]), (x, z)
            await at(pg, 1454.6, 321.4, 'Sit down'); await use(pg); await pg.wait_for_function('!!__t.player.seat'); await pg.wait_for_timeout(2500); await shot(pg, f'bench-{kind}')
            await at(pg, 1453.3, 326.9, 'Down to the lobby'); await use(pg); await pg.wait_for_function('__t.lobby.inside && !__t.roof.inside')
            assert await pg.evaluate("localStorage.getItem('mw-opening')") == before; assert not errors, errors
            print('PASS', kind, 'lobby door, roof, ship answers, bench, back down, story untouched', flush=True); await ctx.close()
        # Before Boba's walk, coming down from a shared link goes home, not to a street door that isn't open yet.
        ctx, pg, errors = await start(browser, '', desktop=True)
        await pg.evaluate('__t.roof.up()'); await pg.click('#enter'); await pg.wait_for_timeout(3000); await shot(pg, 'morning-desktop')
        await pg.evaluate('__t.roof.down()'); assert await pg.evaluate('Math.abs(__t.player.pos.x-866)<3 && __t.morning.phase==="day"'); assert not errors, errors
        print('PASS morning roof, and the way back is home', flush=True); await ctx.close(); await browser.close()
asyncio.run(main())
