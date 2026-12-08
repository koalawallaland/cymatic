"""Play the real browser entry and check hands-free walking and disarming."""
import asyncio
import os

from playwright.async_api import async_playwright
from quest_log import ARGS, start

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        desktop = os.environ.get('DESKTOP') == '1'
        ctx, page, errors = await start(browser, "const u=new URL(location.href);u.searchParams.set('fx','0');history.replaceState(null,'',u);", desktop=desktop)
        print('Loaded Mall World', flush=True)
        await page.locator('#enter').click()
        button = page.locator('#auto-walk')
        await button.wait_for(timeout=12000)
        print('Entered with walk toggle', flush=True)
        await page.evaluate("""() => {
            const p = __t.player;
            p.pos.set(0,1.6,16); p.vel.set(0,0,0); p.yaw=0;
            p.world.colliders.push({minX:-1,maxX:1,minZ:12.8,maxZ:13});
        }""")
        if desktop:
            await page.keyboard.press('y')
        else:
            await button.tap()
        await page.wait_for_function("__t.autoWalk.active && __t.player.pos.z < 15.2")
        assert await button.get_attribute('aria-pressed') == 'true'
        print('Walked forward with no held key', flush=True)
        await page.wait_for_function("!__t.autoWalk.active && __t.player.pos.z < 14.1")
        assert await page.evaluate("__t.player.pos.z >= 13.39"), 'the player went through the wall'
        assert await button.get_attribute('aria-pressed') == 'false'
        print('Stopped at the wall', flush=True)
        await page.evaluate("__t.player.pos.set(0,1.6,16)")
        if desktop:
            await page.keyboard.press('y')
        else:
            await button.tap()
        await page.wait_for_function("__t.autoWalk.active")
        await page.keyboard.down('s')
        await page.wait_for_function("!__t.autoWalk.active")
        await page.keyboard.up('s')
        await page.evaluate("__t.player.pos.set(0,1.6,16)")
        if desktop:
            await page.keyboard.press('y')
        else:
            await button.tap()
        await page.wait_for_function("__t.autoWalk.active")
        await page.evaluate("document.getElementById('pause').click()")
        await button.wait_for(state='hidden')
        assert await page.evaluate("!__t.autoWalk.active")
        await page.locator('#enter').click()
        await button.wait_for()
        assert not await page.evaluate("__t.autoWalk.active")
        assert not errors, errors
        print('PASS: hands-free movement, wall collision, manual override, pause, and no auto-resume')
        await ctx.close()
        await browser.close()

if __name__ == '__main__':
    asyncio.run(run())
