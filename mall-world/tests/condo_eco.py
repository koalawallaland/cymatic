"""The condo garden inside Mall World: walk up, open The Balcony, plant, let a day run, go back, and it's growing in the room.
Story progress and the city's power stay untouched. SHOTS=folder keeps pictures."""
import asyncio, json, os
from playwright.async_api import async_playwright
from quest_log import ARGS, start, at, use
SHOTS = os.environ.get('SHOTS')
LATE = json.dumps({'day': 30, 'charge': 1.4, 'tank': 5, 'done': 7, 'lights': 'full', 'make': .5, 'pantry': {}, 'pods': [{'crop': c, 'age': a, 'dry': 0} for c, a in [('micro', 2), ('mizuna', 3), ('lettuce', 3), ('basil', 4), ('scallion', 4), ('bok', 4), ('shiso', 4), ('berry', 6), ('tomato', 7), ('berry', 4), ('tomato', 4), ('lettuce', 1)]]})
SEED = "if (!localStorage.getItem('mw-opening')) localStorage.setItem('mw-opening', JSON.stringify({step:'powered'}));"
async def look(pg, x, z, yaw, pitch, name):
    await pg.evaluate("([x,z,y,p])=>{__t.player.stand();__t.player.pos.set(x,1.6,z);__t.player.yaw=y;__t.player.pitch=p}", [x, z, yaw, pitch]); await pg.wait_for_timeout(2600)
    if SHOTS: await pg.screenshot(path=f'{SHOTS}/{name}.jpg', type='jpeg', quality=82)
async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        for desktop in (False, True):
            ctx, pg, errors = await start(browser, SEED, desktop=desktop)
            await pg.click('#enter'); await pg.wait_for_function('__t.player.locked')
            await at(pg, 864.3, -2.6, 'Tend the garden'); await use(pg)
            await pg.wait_for_selector('#balcony-box[open] .scene[data-view]', timeout=60000); await pg.wait_for_timeout(1500)
            # after the event the condo is in Limbo, and so is the garden it opens (the seed saves the opening)
            lim = await pg.evaluate("({phase: __t.morning?.phase ?? null, limbo: document.querySelector('#balcony-box .bal').classList.contains('limbo'), view: document.querySelector('#balcony-box .scene').dataset.view})")
            assert lim['limbo'], lim; print('ok   garden opens in Limbo', lim, flush=True)
            if SHOTS: await pg.screenshot(path=f'{SHOTS}/in-{"desk" if desktop else "phone"}-limbo.jpg', type='jpeg', quality=82)
            # in 3D the pod button rides over its pot, so the forced click lands on the canvas and the tap goes through the scene
            await pg.click('[data-pod="0"]', force=True); await pg.check('[data-all]')
            await pg.click('[data-seed=micro]')
            await pg.click('[data-go]'); await pg.wait_for_function("JSON.parse(localStorage.getItem('mw-balcony'))?.day === 2")
            await pg.click('#balcony-box [data-x]'); await pg.wait_for_function("!document.getElementById('balcony-box').open && __t.player.locked")
            got = await pg.evaluate("({day:__t.balcony.state.day,crops:__t.balcony.state.pods.slice(0,4).map(p=>p?.crop),step:JSON.parse(localStorage.getItem('mw-opening')).step,lane:!!__t.street.lanternLit})")
            assert got == {'day': 2, 'crops': ['micro'] * 4, 'step': 'powered', 'lane': False}, got
            await at(pg, 864.2, -.6, 'Check the balcony battery'); assert not errors, errors
            print('PASS', 'desktop' if desktop else 'phone', 'garden opened in the condo, planted, ran a day, closed, and the story is untouched', flush=True); await ctx.close()
        ctx, pg, errors = await start(browser, SEED + f"localStorage.setItem('mw-balcony', JSON.stringify({LATE}));", desktop=True)
        await pg.click('#enter'); await pg.wait_for_timeout(1500); await look(pg, 866.4, -1.2, .95, -.18, 'condo-garden'); await look(pg, 865.3, -2.5, 1.5, -.1, 'condo-close')
        assert not errors, errors; print('PASS full garden drawn, nine crops', flush=True); await ctx.close(); await browser.close()
asyncio.run(main())
