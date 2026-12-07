"""Exercise quest recovery through the real Mall World page, not a fixture."""
import asyncio, os
from playwright.async_api import async_playwright
from quest_log import start, at, use, ARGS

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        desktop = os.environ.get('DESKTOP')=='1'
        # Salvage and the lobby route are covered separately in quest_log.py.
        # Seed only the three recovered boxes, not the bench or survey.
        ctx, pg, errors = await start(browser, """
          localStorage.setItem('mw-quiet','1');
          if (!localStorage.getItem('mw-morning-sidequests-v1'))
            localStorage.setItem('mw-morning-sidequests-v1',JSON.stringify({caches:[0,1,2]}));
        """, desktop=desktop)
        await pg.click('#enter')
        await pg.wait_for_function("window.__t.player.locked")
        await at(pg, 872.7, 3.23, 'Sit at your desk')
        await use(pg)
        await (pg.keyboard.press('o') if desktop else pg.click('#desk-computer'))
        await pg.click('[data-tab=drone]')
        await pg.get_by_role('button', name='Open salvage boxes · 3D workbench').click()
        await pg.wait_for_selector('.db-view canvas', state='visible', timeout=30000)
        if os.environ.get('BENCH_SCREENSHOT'):
            await pg.locator('.db-view').screenshot(path=os.environ['BENCH_SCREENSHOT'])
        await pg.locator('.db-card summary').click()
        for idx in range(3):
            await pg.click(f'[data-box="{idx}"]')
        mounts = ['Build mat','Arm ends','Lower deck','Center deck','Sensor shelf','Tail rail','Nose mount','Top shelf','Battery saddle','Rotor hubs']
        for idx, (mount, turns) in enumerate(zip(mounts, [0,0,1,0,2,1,0,3,0,0])):
            await pg.click(f'[data-part="{idx}"]')
            await pg.select_option('.db-slot', mount)
            for _ in range(turns):
                await pg.click('.db-rotate')
            await pg.click('.db-dry')
            if idx == 1:
                for _ in range(4):
                    await pg.click('.db-driver button')
                if os.environ.get('ASSEMBLY_SCREENSHOT'):
                    await pg.locator('.db-view').scroll_into_view_if_needed()
                    await pg.wait_for_timeout(400)
                    await pg.screenshot(path=os.environ['ASSEMBLY_SCREENSHOT'])
                if os.environ.get('SMOKE'):
                    assert '2 / 10' in await pg.locator('.db-count').inner_text()
                    assert not errors, errors
                    print('PASS desk, 3D, mounted airframe and motors')
                    return
        await pg.click('.db-check')
        assert '10 / 10' in await pg.locator('.db-count').inner_text()
        assert await pg.locator('.db-check').is_disabled()
        await pg.wait_for_selector('.db-view[data-scout-model="meshy"] canvas', timeout=25000)
        if os.environ.get('SCOUT_BENCH_SCREENSHOT'):
            await pg.locator('.db-view').screenshot(path=os.environ['SCOUT_BENCH_SCREENSHOT'])
        await pg.click('#desk-close')
        await (pg.keyboard.press('o') if desktop else pg.click('#desk-computer'))
        await pg.click('[data-tab=drone]')
        await pg.get_by_role('button', name='Review your drone').click()
        assert '10 / 10' in await pg.locator('.db-count').inner_text()
        await pg.click('#desk-close')
        await at(pg,864.3,-1.2,'Open Eyes Above · first flight')
        await use(pg)
        flight = pg.locator('#eyes-flight[open]')
        await flight.locator('.scout-viewport[data-scout-model="meshy"] canvas').wait_for(timeout=25000)
        await flight.get_by_role('button',name='Launch scout').click()
        assert await flight.get_by_role('button',name='Scan street').is_disabled()
        assert await flight.get_by_role('button',name='Land at balcony').is_enabled()
        for action in ('north','east','north','east','scan','west','south','west','south','land'):
            await flight.locator(f'[data-flight="{action}"]').click()
            if action == 'scan' and os.environ.get('SCOUT_FLIGHT_SCREENSHOT'):
                await pg.wait_for_timeout(600)
                await flight.locator('.scout-viewport').screenshot(path=os.environ['SCOUT_FLIGHT_SCREENSHOT'])
        assert 'Survey saved' in await flight.locator('[data-save]').inner_text()
        assert 'Lantern Lane' in await flight.locator('[data-state]').inner_text()
        await pg.reload()
        await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled",timeout=90000)
        await pg.click('#enter')
        await at(pg,864.3,-1.2,'Reopen Eyes Above survey')
        await use(pg)
        assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-eyes-above-survey-v1')).street") == 'Lantern Lane'
        await pg.locator('#eyes-flight[open]').wait_for(timeout=10000)
        await pg.locator('#eyes-flight [data-reveal]').wait_for(timeout=10000)
        assert 'Survey saved' in await pg.locator('#eyes-flight [data-save]').inner_text()
        assert not errors, errors
        await ctx.close()
        await browser.close()
        print('PASS main game with salvage seeded: real desk, ten fitted parts, Meshy scout on the bench and in 3D flight, landing and survey reload')
if __name__ == '__main__': asyncio.run(main())
