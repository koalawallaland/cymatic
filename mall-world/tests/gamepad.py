"""Browser-level check with a simulated standard-mapped controller."""
import asyncio, os
from playwright.async_api import async_playwright
from wake_chores import do_wake
import quest_log
quest_log.BASE=os.environ.get('MALL_WORLD_URL','http://localhost:8770/mall-world/')
SEED="""
localStorage.setItem('mw-morning-sidequests-v1',JSON.stringify({caches:[0,1,2]}));
const pad={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
window.testPad=pad;
"""
async def press(pg, ix):
    await pg.evaluate("""async i=>{
      testPad.buttons[i].pressed=true;
      for(let f=0;f<3;f++)await new Promise(requestAnimationFrame);
      testPad.buttons[i].pressed=false;
      for(let f=0;f<3;f++)await new Promise(requestAnimationFrame);
    }""", ix)

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=os.environ.get('CHROME_ARGS','').split() or quest_log.ARGS,executable_path=os.environ.get('CHROMIUM'))
        ctx,pg,errors=await quest_log.start(b,SEED,desktop=True)
        await press(pg,0)
        await pg.wait_for_function("__t.player.locked && document.getElementById('intro').hidden")
        await pg.evaluate("window.beforePad=__t.player.pos.clone();testPad.axes=[0,-.85,.6,0]")
        await pg.wait_for_function("__t.player.pos.distanceTo(beforePad)>.2 && Math.abs(__t.player.yaw)>.1")
        await pg.evaluate("testPad.axes=[0,0,0,0]")
        await press(pg,9)
        await pg.wait_for_selector('#intro',state='visible')
        await press(pg,9)
        await pg.wait_for_function("__t.player.locked")
        await do_wake(pg)
        await quest_log.at(pg,872.7,3.23,'Sit at your desk')
        await press(pg,0)
        await pg.wait_for_function("__t.player.seat?.desk")
        await press(pg,0)
        await pg.wait_for_selector('#desk-terminal[open]')
        await pg.locator('[data-tab=hhkb]').focus()
        await press(pg,13)
        assert await pg.evaluate("document.activeElement.dataset.tab==='drone'")
        await press(pg,0)
        await pg.get_by_role('button',name='Open salvage boxes · 3D workbench').focus()
        await press(pg,0)
        await pg.wait_for_selector('.db-view canvas',state='visible')
        await pg.locator('.db-card summary').focus()
        assert await pg.locator('.db-card').evaluate('(el)=>el.open')
        await press(pg,0)
        assert not await pg.locator('.db-card').evaluate('(el)=>el.open')
        await press(pg,0)
        assert await pg.locator('.db-card').evaluate('(el)=>el.open')
        await pg.locator('[data-box="0"]').focus()
        await press(pg,0)
        await pg.locator('[data-part="0"]').focus()
        await press(pg,0)
        await pg.locator('.db-slot').focus()
        await press(pg,15)
        assert await pg.locator('.db-slot').input_value()=='Build mat'
        await press(pg,13)
        assert await pg.evaluate("document.activeElement.classList.contains('db-dry')")
        await press(pg,0)
        assert '1 / 10' in await pg.locator('.db-count').inner_text()
        await press(pg,1)
        await pg.wait_for_function("__t.player.locked && !document.getElementById('desk-terminal').open")
        await press(pg,3)
        await pg.wait_for_function("document.getElementById('desk-terminal').open && document.getElementById('desk-title').textContent==='Quest log'")
        assert not errors,errors
        await ctx.close()
        await b.close()
        print('PASS simulated standard gamepad: enter, stick movement and look, pause, desk, navigate and assemble, back, quest log')
if __name__ == '__main__': asyncio.run(main())
