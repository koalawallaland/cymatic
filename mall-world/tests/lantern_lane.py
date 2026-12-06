"""Standalone preview and real game relay, including restored state on reload."""
import asyncio, json, os
from playwright.async_api import async_playwright
from quest_log import BASE, ARGS, start, at, use

async def relay(pg):
    await pg.get_by_role('button',name='110 Hz · Low').click()
    assert 'radio carrier' in await pg.locator('[data-message]').inner_text()
    await pg.get_by_role('button',name='220 Hz · Middle').click()
    await pg.get_by_role('button',name='Isolate Lantern Lane').click()
    await pg.get_by_role('button',name='Share the solar reserve').click()
    await pg.get_by_text('ONE WINDOW ONLINE',exact=True).wait_for()

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=ARGS,executable_path=os.environ.get('CHROMIUM'))
        pg=await b.new_page(viewport={'width':390,'height':844},has_touch=True)
        await pg.goto(os.environ.get('LANTERN_PREVIEW',BASE+'lantern-lane-preview.html'))
        await relay(pg)
        assert await pg.locator('svg[aria-label^="One amber window"]').count()==1
        if pg.url.startswith('http'):
            assert await pg.evaluate('localStorage.length')==0
        await pg.get_by_role('button',name='Replay the outage').click()
        assert await pg.get_by_role('button',name='220 Hz · Middle').is_visible()
        await pg.close()
        print('PASS 390px playable preview, wrong note feedback, window lights, replay, no saved data',flush=True)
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
        await at(pg,864.3,-1.2,'Reopen Eyes Above survey')
        await use(pg)
        await pg.get_by_role('button',name='Open Lantern Lane relay').click()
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
