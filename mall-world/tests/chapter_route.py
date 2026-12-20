"""Browser regression for the optional map save and the street elevator priority."""
import asyncio, json, os
from playwright.async_api import async_playwright
from quest_log import start, at, use

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
             args=os.environ.get('CHROME_ARGS', '--use-angle=metal --ignore-gpu-blocklist').split())
        for value in ['not-json', '{}', '["bay","p2","unknown",123]']:
            seed = ("localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));"
                    "localStorage.setItem('mw-bloom',JSON.stringify({street:1}));"
                    "localStorage.setItem('mw-concourse-v1',"+json.dumps(value)+");"
                    "localStorage.setItem('mw-morning-sidequests-v1',JSON.stringify({caches:[],hhkb:2}));")
            ctx, pg, errors = await start(b, seed)
            await pg.click('#enter')
            await pg.wait_for_function('__t.player.locked && __t.depths.doorShown')
            assert await pg.evaluate("__t.experience.hhkb===2 && __t.morning.step==='powered'")
            assert await pg.evaluate('__t.concourse.seen') == (['bay','p2'] if value[0]=='[' else [])
            assert await pg.evaluate("localStorage.getItem('mw-concourse-v1')")==value
            if value=='not-json':
                assert await pg.evaluate('__t.experience.collected.length===0')
                await at(pg,870.5,6.5,'Call the elevator');await use(pg)
                await pg.wait_for_function("__t.depths.where()==='cab'")
                # A short scripted reposition isolates the overlap test from the elevator ride.
                await at(pg,869.2,7.75,'Collect · Mechanical tray');await use(pg)
                await pg.wait_for_function('__t.experience.collected.length===3')
            assert not errors, errors
            await ctx.close()
        await b.close()
    print('PASS invalid Concourse map recovery preserves saves; story elevator wins with zero salvage; tray still collectible')

if __name__ == '__main__':
    asyncio.run(main())
