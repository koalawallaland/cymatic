"""Build it for me: the drone bench auto-build finishes the real desk bench in one tap (KT got stuck on it)."""
import asyncio, os
from playwright.async_api import async_playwright
from wake_chores import do_wake
from quest_log import start, at, use, ARGS

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        desktop = os.environ.get('DESKTOP')=='1'
        ctx, pg, errors = await start(browser, "localStorage.setItem('mw-quiet','1')", desktop=desktop)
        await pg.click('#enter')
        await pg.wait_for_function("window.__t.player.locked")
        await do_wake(pg)
        await at(pg, 866, 4.3, 'Take Boba out')
        await use(pg)
        await pg.wait_for_function('__t.morning.walkStage>0', timeout=20000)   # the walk starts a beat after the tap; teleporting first cancels it
        for x, label in [(870.1,'Mechanical tray'),(876.5,'Electronics recycling box'),(882.3,'Optics and radio tray')]:
            await at(pg, x, 6.85, label)
            await use(pg)
        await pg.evaluate("__t.player.pos.set(885.5,1.6,7.5)")
        await pg.wait_for_function("__t.morning.walkStage===2")
        await at(pg, 866, 6.1, 'Head home')
        await use(pg)
        await at(pg, 872.7, 3.23, 'Sit at your desk')
        await use(pg)
        await (pg.keyboard.press('o') if desktop else pg.click('#desk-computer'))
        await pg.click('[data-tab=drone]')
        await pg.get_by_role('button', name='Open salvage boxes · 3D workbench').click()
        await pg.wait_for_selector('.db-view canvas', state='visible', timeout=30000)
        if os.environ.get('BENCH_SCREENSHOT'):
            await pg.locator('.db-view').screenshot(path=os.environ['BENCH_SCREENSHOT'])
        await pg.wait_for_function("document.querySelector('.db-card').open")
        assert (await pg.locator('.db-next').inner_text()).startswith('Next:')
        assert await pg.locator('.db-glow').count()==1
        if os.environ.get('AUTO_BEFORE'):
            await pg.locator('.db-auto').scroll_into_view_if_needed()
            await pg.screenshot(path=os.environ['AUTO_BEFORE'])
        await pg.click('.db-auto')
        await pg.wait_for_timeout(1500)
        box = await pg.evaluate("(()=>{const r=document.querySelector('.db-view').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
        assert box[0] >= 0 and box[1] <= box[2], ('3D view scrolled off screen mid-build', box)
        assert (await pg.locator('.db-next').inner_text()).startswith('Next: Building:')
        if os.environ.get('AUTO_DURING'):
            await pg.screenshot(path=os.environ['AUTO_DURING'])
        await pg.wait_for_function("document.querySelector('.db-check')?.textContent==='Fit check passed'", timeout=60000, polling=200)
        assert '10 / 10' in await pg.locator('.db-count').inner_text()
        assert await pg.locator('.db-auto').is_hidden()
        assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-drone-workbench-v1')).checked===true")
        if os.environ.get('AUTO_SCREENSHOT'):
            await pg.locator('.db-view').screenshot(path=os.environ['AUTO_SCREENSHOT'])
        assert not errors, errors
        await ctx.close()
        await browser.close()
        print('PASS Build it for me: one tap seats all ten parts and passes the fit check')
if __name__ == '__main__': asyncio.run(main())
