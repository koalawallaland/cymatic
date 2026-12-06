"""Check the street-only carpet aperture in the actual rendered game."""
import asyncio, os
from playwright.async_api import async_playwright
from quest_log import ARGS, start, at, use

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=ARGS)
        name = 'Chapter I · lower-level carpet through the elevator seam'
        visible = "(name) => { const m=__t.scene.getObjectByName(name); return m?.parent.visible===true; }"
        for seed, expected in [('', False), ("localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-bloom',JSON.stringify({street:1}));", True)]:
            ctx, pg, errors = await start(b, seed + "localStorage.setItem('mw-mode','3d')")
            await pg.click('#enter')
            await pg.wait_for_function('__t.player.locked')
            assert await pg.evaluate(visible, name) == expected
            if expected:
                await at(pg, 870.5, 6.65, 'Call the elevator')
                await pg.evaluate("__t.player.yaw=0;__t.player.pitch=.12")
                await pg.wait_for_timeout(750)
                if os.environ.get('SEAM_SCREENSHOT'):
                    await pg.screenshot(path=os.environ['SEAM_SCREENSHOT'])
                await use(pg)
                await pg.wait_for_function("__t.depths.where()==='cab'")
            assert not errors, errors
            await ctx.close()
        await b.close()
    print('PASS seam hidden in morning; visible at the held street door; elevator still boards')

if __name__=='__main__':
    asyncio.run(main())
