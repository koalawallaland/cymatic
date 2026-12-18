"""Condo solar/water/food does not spend the city's relay reserve."""
import asyncio, os
from playwright.async_api import async_playwright
from quest_log import ARGS, start, at, use

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        seed = "if (!localStorage.getItem('mw-opening')) localStorage.setItem('mw-opening', JSON.stringify({step:'powered'}));"
        ctx, pg, errors = await start(browser, seed)
        await pg.click('#enter')
        await pg.wait_for_function('__t.player.locked')
        for cycle in range(2):
            await at(pg,867.1,-2.28,'Run air-water generator')
            await use(pg)
            await pg.wait_for_function("JSON.parse(localStorage.getItem('mw-condo-eco-v1'))?.water === 1")
            await at(pg,864.48,-2.68,'Water the indoor greens')
            await use(pg)
            await pg.wait_for_function("goal => JSON.parse(localStorage.getItem('mw-condo-eco-v1'))?.growth === goal", arg=cycle+1)
        await at(pg,864.48,-2.68,'Harvest the greens')
        await use(pg)
        await pg.wait_for_function("JSON.parse(localStorage.getItem('mw-condo-eco-v1'))?.harvest === 1")
        got = await pg.evaluate("JSON.parse(localStorage.getItem('mw-condo-eco-v1'))")
        assert got == {'charge':0,'water':0,'growth':0,'harvest':1},got
        await at(pg,864.15,.20,'Check balcony solar')
        await use(pg)
        assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-condo-eco-v1')).charge") == 0
        await pg.get_by_text('No usable sun in Limbo.',exact=False).wait_for()
        await pg.reload(wait_until='domcontentloaded')
        await pg.wait_for_function('window.__t && !document.getElementById("enter").disabled')
        assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-condo-eco-v1')).harvest") == 1
        assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-opening')).step") == 'powered'
        assert not await pg.evaluate('__t.street.lanternLit')
        assert not errors, errors
        print('PASS 430px actual Mall World entry: water, water again, harvest, empty battery, no Limbo recharging, persistence and no grid progression')
        await ctx.close()
        await browser.close()

asyncio.run(main())
