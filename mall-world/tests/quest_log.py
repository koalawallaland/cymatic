"""Quest visibility and saved salvage regression, using the actual web engine.

Serve the repo root locally and run this script with its Mall World URL.
Optional CHROMIUM and THREE_DIR select a local browser and Three.js package.
"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
from wake_chores import do_wake

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/mall-world/'
THREE_DIR = os.environ.get('THREE_DIR')
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']

async def start(browser, seed, desktop=False):
    ctx = await browser.new_context(viewport={'width': 1280, 'height': 800} if desktop else {'width': 430, 'height': 800}, has_touch=not desktop, is_mobile=not desktop)
    await ctx.add_init_script(seed)
    if desktop:
        # Headless Chromium does not grant native mouse capture. Drive the same
        # desktop handlers with its pointer-lock event shim, not the touch path.
        await ctx.add_init_script("""let mockPointerLock=null;
          Object.defineProperty(document,'pointerLockElement',{get:()=>mockPointerLock});
          HTMLElement.prototype.requestPointerLock=function(){
            mockPointerLock=this;document.dispatchEvent(new Event('pointerlockchange'));return Promise.resolve();
          };
          document.exitPointerLock=function(){
            mockPointerLock=null;document.dispatchEvent(new Event('pointerlockchange'));
          };""")
    if THREE_DIR:
        async def route(r):
            path = os.path.join(THREE_DIR, re.search(r'three@[^/]+/(.*)$', r.request.url).group(1).split('?')[0])
            await (r.fulfill(path=path, content_type='text/javascript') if os.path.exists(path) else r.abort())
        await ctx.route(re.compile(r'three@'), route)
        # Other CDN packages (postprocessing, Rapier, ...) from the same node_modules folder, when installed there.
        MODS = os.path.dirname(THREE_DIR)
        async def npm_route(r):
            m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url)
            path = m and os.path.join(MODS, m.group(1), m.group(2).split('?')[0])
            await (r.fulfill(path=path, content_type='text/javascript') if path and os.path.exists(path) else r.continue_())
        await ctx.route(re.compile(r'cdn\.jsdelivr\.net/npm/(?!three@)'), npm_route)
    pg = await ctx.new_page()
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    await pg.goto(BASE+'?debug', wait_until='domcontentloaded')
    await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=120000)
    return ctx, pg, errors

async def at(pg, x, z, label):
    await pg.evaluate("([x,z])=>{__t.player.stand();__t.player.pos.set(x,1.6,z);__t.player.vel.set(0,0,0)}", [x,z])
    await pg.wait_for_function("label=>!document.getElementById('use').hidden && document.getElementById('use').textContent.includes(label)", arg=label, timeout=20000)

async def use(pg):
    await pg.evaluate("document.getElementById('use').click()")
    await pg.wait_for_timeout(250)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        ctx, pg, errors = await start(browser, "localStorage.setItem('mw-quiet','1')")
        await pg.click('#pause-quests')
        await pg.wait_for_selector('#desk-terminal[open]')
        assert 'Morning routine' in await pg.locator('#desk-content').inner_text()
        assert 'Drone modules · 0/10' in await pg.locator('#desk-content').inner_text()
        await pg.click('[data-go=hhkb]')
        assert await pg.locator('#hhkb-next').is_disabled()
        assert await pg.locator('[data-tab=pc]').is_hidden()
        await pg.click('#desk-close')
        assert await pg.locator('#intro').is_visible(), 'closing journal from pause must remain paused'
        await pg.click('#enter')
        await pg.wait_for_function("__t.player.locked")
        assert await pg.locator('#quest-button').is_visible()
        await pg.click('#quest-button')
        await pg.wait_for_selector('#desk-terminal[open]')
        await pg.click('#desk-close')
        await pg.wait_for_function("__t.player.locked")
        print('PASS quiet-mode journal available from pause and in game; no remote desk progression', flush=True)
        street_turn = await pg.evaluate("async () => (await import('@mall/dream-street')).STREET.turn")
        await do_wake(pg)
        await at(pg, 866, 4.3, 'Take Boba out')
        await use(pg)
        await pg.wait_for_function("__t.lobby.inside")
        assert await pg.evaluate("__t.morning.walkStage===1"), 'lobby must not count as the sidewalk turn'
        await at(pg, 1300, 44.6, 'Out to the street')
        await use(pg)
        await pg.wait_for_function("turn => !__t.lobby.inside && __t.player.pos.x < turn", arg=street_turn)
        assert await pg.evaluate("__t.morning.walkStage===1 && !document.querySelector('#use').textContent.includes('Head home')"), 'no return prompt before the turn'
        await pg.evaluate("turn => __t.player.pos.set(turn + 1.5,1.6,7.5)", street_turn)
        await pg.wait_for_function("__t.morning.walkStage===2")
        await at(pg, 866, 6.1, 'Head home')
        await use(pg)
        await pg.wait_for_function("__t.morning.done.includes('door') && __t.morning.walkStage===0 && __t.lobby.inside")
        await at(pg, 1300, 35.5, 'Upstairs to my place')
        await use(pg)
        await pg.wait_for_function("turn => !__t.lobby.inside && __t.player.pos.x < turn", arg=street_turn)
        print('PASS lobby does not trigger Head home; sidewalk turn enables it and returning works', flush=True)
        await at(pg, 870.1, 6.85, 'Collect · Mechanical tray')
        await use(pg)
        await pg.wait_for_function("__t.experience.collected.length===3")
        assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-morning-sidequests-v1')).caches.includes(0)")
        await pg.click('#quest-button')
        assert 'Drone modules · 3/10' in await pg.locator('#desk-content').inner_text()
        assert not errors, errors
        print('PASS missed tray remains collectible after the dog walk and journal shows saved recovery', flush=True)
        await ctx.close()
        ctx, pg, errors = await start(browser, "localStorage.setItem('mw-quiet','1');localStorage.setItem('mw-opening',JSON.stringify({step:'parts',got:['inverter']}));localStorage.setItem('mw-morning-sidequests-v1',JSON.stringify({caches:[0],hhkb:2,stowed:['Airframe']}))")
        await pg.click('#enter')
        await pg.wait_for_function("__t.player.locked && __t.morning.phase==='limbo'")
        # Chapter I folds the counters away (gate item 3); the dock itself stays on, ready for the camera button below
        assert await pg.evaluate("!document.getElementById('pd-dock').hidden") and await pg.locator('#mission').is_hidden()
        await pg.click('#quest-button')
        info = await pg.locator('#desk-content').inner_text()
        assert 'The signal · restore power' in info and 'inverter' in info and 'Drone modules · 3/10' in info and 'HHKB build · 2/6' in info and 'Dew Engine' in info, info
        await pg.click('[data-go=drone]')
        assert '◇ Vault · Airframe' in await pg.locator('#desk-content').inner_text()
        await pg.click('#desk-close')
        await at(pg, 876.5, 6.85, 'Collect · Electronics recycling box')
        await use(pg)
        await pg.wait_for_function("__t.experience.collected.length===7")
        await pg.evaluate("__t.player.pos.set(10.5,1.6,19);__t.player.vel.set(0,0,0)")
        await pg.wait_for_function("!document.getElementById('drone-prompt').hidden")
        assert await pg.locator('#drone-prompt').is_visible()
        assert 'Befriend scout drone' in await pg.locator('#drone-prompt').inner_text()
        await pg.click('#drone-prompt')
        await pg.wait_for_function("__t.port.drones.count===1")
        assert await pg.locator('#dock-cam').is_visible()
        assert not errors, errors
        print('PASS Limbo save: preserved power/HHKB/vault state, recovered more salvage, visible scout prompt and camera control', flush=True)
        await ctx.close()
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
