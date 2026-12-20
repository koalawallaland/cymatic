"""Standalone preview and real game relay, including restored state on reload."""
import asyncio, json, os
from playwright.async_api import async_playwright
from quest_log import BASE, ARGS, start, at, use

async def relay(pg):
    auto=bool(os.environ.get('AUTO_FLY'))
    await pg.get_by_role('button',name='Auto-fly' if auto else 'Launch from the balcony',exact=True).click()
    await pg.get_by_role('button',name='220 Hz',exact=True).click()
    canvas=pg.locator('canvas').filter(visible=True).last
    async def waypoint(x,y):
        rect=await canvas.bounding_box()
        await canvas.click(position={'x':(410+x*.63-y*.70)*rect['width']/900,
                                     'y':(50+x*.39+y*.42)*rect['height']/560})
    if not auto:
        await waypoint(535,151)
    await pg.wait_for_function("/(9[7-9]|100)% SIGNAL/.test(document.querySelector('[data-signal]').textContent)")
    await pg.get_by_role('button',name='Scan',exact=True).click()
    assert 'Relay logged' in await pg.locator('[data-copy]').text_content(), await pg.locator('[data-copy]').text_content()
    if not auto:
        await waypoint(119,414)
        await pg.wait_for_function("!document.querySelector('[data-action=land]').disabled")
        await pg.get_by_role('button',name='Land',exact=True).click()
    else:
        await pg.get_by_role('heading',name='Lantern Lane · relay board').wait_for()
    await pg.get_by_role('button',name='Bring the lane online').click()
    assert 'relay tripped' in await pg.locator('[data-copy]').text_content()
    await pg.get_by_role('button',name='Switch off hotel sign').click()
    await pg.get_by_role('button',name='Bring the lane online').click()
    await pg.get_by_role('heading',name='One window online').wait_for()

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=ARGS,executable_path=os.environ.get('CHROMIUM'))
        pg=await b.new_page(viewport={'width':390,'height':844},has_touch=True)
        await pg.goto(os.environ.get('LANTERN_PREVIEW',BASE+'lantern-lane-preview.html'))
        await relay(pg)
        assert await pg.locator('canvas[aria-label^="One amber window"]').count()==1
        if pg.url.startswith('http'):
            assert await pg.evaluate('localStorage.length')==0
        await pg.get_by_role('button',name='Replay the outage').click()
        assert await pg.get_by_role('button',name='Launch from the balcony').is_visible()
        await pg.close()
        print('PASS 390px playable preview, '+('auto-fly' if os.getenv('AUTO_FLY') else 'tap-to-steer')+', tune, scan, safe landing, overload and recovery, replay, no saved data',flush=True)
        if os.environ.get('PREVIEW_ONLY'):
            await b.close()
            return
        seed="""for(const [k,v] of Object.entries({
          'mw-opening':{step:'powered'},'mw-eyes-above-survey-v1':{version:1,street:'Lantern Lane'},
          'mw-morning-sidequests-v1':{caches:[0,1,2]}
        }))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));""" 
        # Seed a completed bench using the exact save produced by the bench (see the finish check).
        bench={'checked':True,'seated':['Airframe','Motor set ×4','ESC','Flight controller','IMU','Radio module','Camera module','GNSS receiver','Battery module','Propeller set ×4']}
        seed+="localStorage.setItem('mw-drone-workbench-v1',JSON.stringify("+json.dumps(bench)+"));"

        ctx,pg,errors=await start(b,seed)
        await pg.click('#enter')
        await pg.wait_for_function('__t.player.locked')
        assert not await pg.evaluate('__t.street.lanternLit')
        await at(pg,864.3,-1.2,'Open Eyes Above · Lantern Lane')
        await use(pg)
        await pg.get_by_role('button',name='Fly the Lantern Lane mission').click()
        await relay(pg)
        await pg.get_by_role('button',name='Back to condo').click()
        await pg.wait_for_function('__t.street.lanternLit')
        assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-opening')).step==='powered'")
        await pg.reload()
        await pg.wait_for_function('window.__t?.street?.lanternLit')
        assert not errors,errors
        print('PASS actual west-window entry, distinct street window lights, restored after reload',flush=True)
        await ctx.close()
        await b.close()

if __name__=='__main__':
    asyncio.run(main())
