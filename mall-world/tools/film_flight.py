"""Films the in-world scout flight in the public preview (preview.html) with the frame-stepping clock.

Written 9 Dec 2026 for KT's flight test footage. It drives the flight the way a player does: launch, steer with
W and D to Lantern Lane, scan, steer home with S and A, land. Captions are off, so the game's own flight panel
tells the story.

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 mall-world/tools/film_flight.py

OUT sets the video path (default /tmp/mw-flight.mp4). STILLS=<folder> takes seven stills and no video, to check
framing first. A frame takes about two seconds on a machine with no graphics card, so the 21-second clip takes
about 20 minutes. If the flight's controls or state names change, update the selectors below.
"""
import asyncio, os, sys, shutil
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE, os.path.join(HERE,'..','tests')]; sys.argv=[sys.argv[0]]
import film, quest_log
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/mw-flight.mp4'); STILLS=os.environ.get('STILLS')
async def main():
    shutil.rmtree(film.WORK, ignore_errors=True); os.makedirs(film.WORK)
    async with async_playwright() as p:
        b=await p.chromium.launch(args=quest_log.ARGS)
        ctx,pg,errors=None,None,[]
        ctx=await b.new_context(viewport={'width':film.W,'height':film.H})
        import re
        T=os.environ['THREE_DIR']
        async def route(r):
            path=os.path.join(T,re.search(r'three@[^/]+/(.*)$',r.request.url).group(1).split('?')[0]); await (r.fulfill(path=path,content_type='text/javascript') if os.path.exists(path) else r.abort())
        await ctx.route(re.compile(r'three@'),route)
        MODS=os.path.dirname(T)
        async def npm(r):
            m=re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$',r.request.url); path=m and os.path.join(MODS,m.group(1),m.group(2).split('?')[0])
            await (r.fulfill(path=path,content_type='text/javascript') if path and os.path.exists(path) else r.continue_())
        await ctx.route(re.compile(r'cdn\.jsdelivr\.net/npm/(?!three@)'),npm)
        await ctx.route(re.compile(r'https://(fonts\.googleapis|fonts\.gstatic|www\.youtube|i\.ytimg|.*supabase).*'),lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errors.append(str(e)[:200]))
        await pg.goto('http://localhost:8769/mall-world/preview.html?debug&film',wait_until='domcontentloaded')
        await pg.wait_for_function('window.__vclock',polling=200,timeout=60000)
        btn=pg.get_by_role('button',name='Go to the balcony'); 
        for _ in range(600):
            await pg.evaluate('__vclock.step(33.3)')
            if await btn.count() and await btn.is_enabled(): break
            await pg.wait_for_timeout(150)
        await btn.click()
        for _ in range(900):
            await pg.evaluate('__vclock.step(33.3)')
            if await pg.evaluate("window.__t && __t.wilshire && __t.wilshire.state==='ready'"): break
            await pg.wait_for_timeout(100)
        pg.set_default_timeout(240000)
        f=film.Film(pg); await f.skip(.2)
        still=0
        async def snap(name):
            if STILLS: await pg.screenshot(path=os.path.join(STILLS,name+'.jpg'),type='jpeg',quality=85)
        if STILLS:
            os.makedirs(STILLS,exist_ok=True); F=lambda s: f.skip(s)
        async def run(sec):
            if STILLS: await f.skip(sec)
            else: await f.frames(sec)
        async def steer(key,pred,maxs=8):
            await pg.keyboard.down(key)
            for _ in range(int(maxs*film.FPS)):
                if STILLS: await pg.evaluate('__vclock.step(33.3)')
                else: await f.frames(1/film.FPS)
                if f.n%30==0: open(OUT+'.log','a').write('%s %d\n'%(f.dir,f.n))
                if await pg.evaluate(pred): break
            await pg.keyboard.up(key)
        pilot=pg.locator('#wilshire-flight')
        f.scene('pad'); await run(2.5); await snap('1-pad')
        f.scene('launch'); await pilot.locator('[data-flight=launch]').click(); await run(2.2); await snap('2-launch')
        f.scene('out'); await steer('w','__t.wilshire.lightPosition.x>=880'); await snap('3-out'); await steer('d','__t.wilshire.lightPosition.z>=11.65'); await run(.8); await snap('4-over')
        f.scene('scan'); await pilot.locator('[data-flight=scan]').click(); await run(2.4); await snap('5-scan')
        f.scene('back'); await steer('s','__t.wilshire.lightPosition.x<=864.2'); await steer('a','__t.wilshire.lightPosition.z<=7.62'); await run(.6); await snap('6-home')
        f.scene('land'); await pilot.locator('[data-flight=land]').click(); await run(2.6); await snap('7-land')
        print('state',await pg.evaluate("__t.wilshire.state"),'errors',errors[:3])
        scenes=f.scenes; await ctx.close(); await b.close()
    if not STILLS:
        film.render(scenes,OUT,title=[('EYES ABOVE',130,film.PINK),('SCOUT FLIGHT TEST',44,film.LIME)],end=[('MALL WORLD',96,film.PINK),('filmed in the live build',40,film.LILAC)])
        print('wrote',OUT)
asyncio.run(main())
