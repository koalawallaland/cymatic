"""Films the 3D drone workbench build in the full game with the frame-stepping clock.

Written 9 Dec 2026 for KT's build footage. It walks the morning the way tests/drone_bench.py does (Boba, the
three salvage trays, home, the desk), opens the workbench, then seats all ten parts and runs the fit check.

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 mall-world/tools/film_bench.py

OUT sets the video path (default /tmp/mw-bench.mp4). SCOUT=1 takes a few stills and stops after three parts.
The 30-second clip takes 30 to 40 minutes on a machine with no graphics card. Progress goes to OUT + '.log'.
"""
import asyncio, os, sys, shutil, re
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE, os.path.join(HERE,'..','tests')]; sys.argv=[sys.argv[0]]
import film, quest_log
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/mw-bench.mp4'); SCOUT=os.environ.get('SCOUT')
def log(*a): open(OUT+'.log','a').write(' '.join(map(str,a))+'\n')
async def main():
    shutil.rmtree(film.WORK, ignore_errors=True); os.makedirs(film.WORK)
    async with async_playwright() as p:
        b=await p.chromium.launch(args=quest_log.ARGS)
        ctx,pg,errors=await quest_log.start(b,"localStorage.setItem('mw-quiet','1');",desktop=True)
        await ctx.route(re.compile(r'https://(fonts\.googleapis|fonts\.gstatic|www\.youtube|i\.ytimg|.*supabase).*'),lambda r:r.abort())
        await pg.set_viewport_size({'width':film.W,'height':film.H}); pg.set_default_timeout(240000)
        await pg.goto(quest_log.BASE+'?debug&film',wait_until='domcontentloaded')
        await pg.wait_for_function('window.__vclock && document.getElementById("enter") && !document.getElementById("enter").disabled',polling=200,timeout=120000)
        await pg.click('#enter'); await pg.wait_for_function('window.__t && __t.player.locked',polling=200,timeout=60000)
        async def step(n=1):
            for _ in range(n): await pg.evaluate('__vclock.step(33.3)'); await pg.wait_for_timeout(30)
        async def until(expr,maxn=1500):
            for _ in range(maxn):
                await step()
                if await pg.evaluate(expr): return True
            raise RuntimeError('never: '+expr)
        await step(60)
        f=film.Film(pg)
        async def at(x,z,label):
            await pg.evaluate("([x,z])=>{__t.player.stand();__t.player.pos.set(x,1.6,z);__t.player.vel.set(0,0,0)}",[x,z])
            for _ in range(400):
                await step()
                if await pg.evaluate("label=>!document.getElementById('use').hidden && document.getElementById('use').textContent.includes(label)",label): return
            raise RuntimeError('no action '+label)
        async def use(): await pg.evaluate("document.getElementById('use').click()"); await step(8)
        await at(866,4.3,'Take Boba out'); await use(); log('boba')
        for x,label in [(870.1,'Mechanical tray'),(876.5,'Electronics recycling box'),(882.3,'Optics and radio tray')]:
            await at(x,6.85,label); await use()
        await pg.evaluate("__t.player.pos.set(885.5,1.6,7.5)"); await until("__t.morning.walkStage===2"); log('trays')
        await at(866,6.1,'Head home'); await use(); await at(872.7,3.23,'Sit at your desk'); await use(); log('desk')
        await pg.keyboard.press('o'); await step(10)
        await pg.click('[data-tab=drone]'); await step(5)
        await pg.get_by_role('button',name='Open salvage boxes · 3D workbench').click()
        for _ in range(600):
            await step()
            if await pg.locator('.db-view canvas').count() and await pg.locator('.db-view canvas').is_visible(): break
        await step(20); log('bench open')
        view=pg.locator('.db-view')
        async def frames(sec):
            if SCOUT: await step(int(sec*10))
            else: await f.frames(sec)
        n=0
        async def snap(name):
            if SCOUT: await pg.screenshot(path=f'{OUT}-{name}.jpg',type='jpeg',quality=85)
        await view.scroll_into_view_if_needed(); await snap('0-open')
        f.scene('boxes'); await frames(1.5)
        await pg.locator('.db-card summary').click(); await frames(.6)
        for idx in range(3): await pg.click(f'[data-box="{idx}"]'); await view.scroll_into_view_if_needed(); await frames(1.0)
        await snap('1-boxes')
        mounts=['Build mat','Arm ends','Lower deck','Center deck','Sensor shelf','Tail rail','Nose mount','Top shelf','Battery saddle','Rotor hubs']
        for idx,(mount,turns) in enumerate(zip(mounts,[0,0,1,0,2,1,0,3,0,0])):
            f.scene('part%02d'%idx)
            await pg.click(f'[data-part="{idx}"]'); await view.scroll_into_view_if_needed(); await frames(.4)
            await pg.select_option('.db-slot',mount); await frames(.3)
            for _ in range(turns): await pg.click('.db-rotate'); await frames(.25)
            await pg.click('.db-dry'); await view.scroll_into_view_if_needed(); await frames(.8)
            if idx==1:
                for _ in range(4): await pg.click('.db-driver button'); await frames(.3)
            log('part',idx, await pg.locator('.db-count').inner_text())
            await snap('p%d'%idx)
            if SCOUT and idx==2: break
        if not SCOUT:
            f.scene('check'); await pg.click('.db-check'); await view.scroll_into_view_if_needed(); await frames(3.0)
        log('count',await pg.locator('.db-count').inner_text(),'errors',errors[:3])
        scenes=f.scenes; await ctx.close(); await b.close()
    if not SCOUT:
        film.render(scenes,OUT,title=[('EYES ABOVE',130,film.PINK),('WORKBENCH BUILD TEST',44,film.LIME)],end=[('MALL WORLD',96,film.PINK),('filmed in the live build',40,film.LILAC)])
        log('wrote',OUT)
asyncio.run(main())
