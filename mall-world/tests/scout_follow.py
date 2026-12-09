"""The built scout follows KT along Wilshire, and she can send it up from where she stands (KT, 9 Dec 2026).

Serve the repo root on 8769 and set THREE_DIR. Optional FOLLOW_SCREENSHOT / AIR_SCREENSHOT save pictures.
"""
import asyncio, os
from playwright.async_api import async_playwright
import quest_log
from quest_log import start, use, ARGS

SEED = """(async()=>{const m=await import('./review-engine/drone-bench.js?v=first-flight1');
  localStorage.setItem(m.DRONE_BENCH_KEY,JSON.stringify({opened:[],manual:true,seated:[...m.DRONE_BENCH_PARTS],checked:true}));})()"""

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS)
        ctx, pg, errors = await start(browser, "localStorage.setItem('mw-quiet','1');", desktop=True)
        # 1. no scout before the workbench is finished
        await pg.click('#enter')
        await pg.evaluate("__t.player.stand();__t.player.pos.set(870,1.6,9)")
        await pg.wait_for_timeout(1500)
        assert not await pg.evaluate("__t.scoutFollow.visible"), 'the scout must not appear before it is built'
        # 2. build it (saved bench state), come back
        await pg.evaluate(SEED); await pg.reload()
        await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=120000)
        await pg.click('#enter')
        await pg.evaluate("__t.player.stand();__t.player.pos.set(872.7,1.6,3.2)"); await pg.wait_for_timeout(1200)
        assert not await pg.evaluate("__t.scoutFollow.visible"), 'the scout stays out of the condo'
        await pg.evaluate("__t.player.pos.set(870,1.6,9)")
        try: await pg.wait_for_function("__t.scoutFollow.visible", timeout=60000)
        except Exception:
            print('DIAG', await pg.evaluate("({phase:__t.morning.phase,seat:!!__t.player.seat,pos:[__t.player.pos.x,__t.player.pos.y,__t.player.pos.z],built:JSON.parse(localStorage.getItem('mw-drone-workbench-v1')||'{}').checked,active:__t.wilshire.active,locked:__t.player.locked})"), errors); raise
        near = "Math.hypot(__t.scoutFollow.position.x-__t.player.pos.x,__t.scoutFollow.position.z-__t.player.pos.z)"
        assert await pg.evaluate(near) < 2.4
        assert await pg.evaluate("__t.street && !__t.street.dusk"), 'the full game keeps its own time of day'
        if os.environ.get('FOLLOW_SCREENSHOT'): await pg.screenshot(path=os.environ['FOLLOW_SCREENSHOT'])
        # 3. walk: it keeps up
        await pg.evaluate("__t.player.pos.set(878,1.6,10.5)")
        await pg.wait_for_function(near+"<2.4", timeout=60000)
        # 4. send it up from here
        await pg.wait_for_function("!document.getElementById('use').hidden && document.getElementById('use').textContent.includes('Send the scout up')", timeout=60000)
        launch = await pg.evaluate("[__t.scoutFollow.position.x,__t.scoutFollow.position.z]")
        await use(pg)
        await pg.wait_for_function("__t.wilshire.state==='air'", timeout=30000)
        assert not await pg.evaluate("__t.scoutFollow.visible")
        assert await pg.evaluate("([x,z])=>Math.hypot(__t.wilshire.lightPosition.x-x,__t.wilshire.lightPosition.z-z)<1.5", launch), 'takes off from where it was hovering'
        assert not await pg.evaluate("!!__t.scene.getObjectByName('KT condo · Eyes Above balcony')?.children.length"), 'no balcony pad is added to the full game street'
        async def steer(key, pred):
            await pg.keyboard.down(key)
            try: await pg.wait_for_function(pred, timeout=90000)
            finally: await pg.keyboard.up(key)
        await steer('w', "__t.wilshire.lightPosition.x>=880"); await steer('d', "__t.wilshire.lightPosition.z>=11.65")
        if os.environ.get('AIR_SCREENSHOT'): await pg.screenshot(path=os.environ['AIR_SCREENSHOT'])
        await pg.locator('#wilshire-flight [data-flight=scan]').click()
        assert await pg.evaluate("__t.wilshire.surveyed && !__t.wilshire.blackout")
        await steer('s', f"__t.wilshire.lightPosition.x<={launch[0]+.4}"); await steer('a', f"__t.wilshire.lightPosition.z<={launch[1]+.4}")
        await pg.locator('#wilshire-flight [data-flight=land]').click()
        await pg.wait_for_function("__t.wilshire.state==='closed'", timeout=90000)
        assert 'Lantern Lane' in await pg.evaluate("localStorage.getItem('mw-eyes-above-survey-v1')")
        # 5. it is beside her again, and "Call it back" works mid-air
        await pg.wait_for_function("__t.scoutFollow.visible", timeout=90000)
        await pg.wait_for_function("!document.getElementById('use').hidden && document.getElementById('use').textContent.includes('Send the scout up')", timeout=60000)
        await use(pg); await pg.wait_for_function("__t.wilshire.state==='air'", timeout=90000)
        await pg.locator('#wilshire-flight [data-flight=exit]').click()
        await pg.wait_for_function("__t.wilshire.state==='closed' && __t.scoutFollow.visible", timeout=90000)
        assert not errors, errors
        await ctx.close(); await browser.close()
        print('PASS scout follows KT on Wilshire only once built, stays out of the condo, launches from where it hovers, surveys, returns, and can be called back')
if __name__ == '__main__': asyncio.run(main())
