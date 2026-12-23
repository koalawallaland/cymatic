"""The Concourse and the pool flowers, headless.

Rides the plaza escalator down, walks every room of the level below (so the minimap fills in),
finds the P2 gap and rides back up; then scoops a flower off the Poolrooms water, floats it, and stirs a basin.
    python3 -m http.server 8769   # at the repo root
    THREE_DIR=…/node_modules/three python3 mall-world/tests/concourse.py [shots-dir]
"""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import quest_log
from quest_log import start, at, use, ARGS
quest_log.BASE = os.environ.get('MW_BASE', 'http://localhost:8769/mall-world/')
from playwright.async_api import async_playwright

SHOTS = sys.argv[1] if len(sys.argv) > 1 else None

async def shot(pg, name, yaw=None, pitch=0):
    if yaw is not None: await pg.evaluate("([y,p])=>{__t.player.yaw=y;__t.player.pitch=p}", [yaw, pitch])
    await pg.wait_for_timeout(700)
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, name + '.jpg'), quality=85)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        ctx, pg, errors = await start(browser, "localStorage.setItem('mw-quiet','1');localStorage.removeItem('mw-concourse-v1')", desktop=True)
        await pg.click('#enter'); await pg.evaluate("document.getElementById('guards').checked=false")   # the guards have their own test (pursuit.py)
        await at(pg, 708, -231.5, 'Ride the escalator down')
        await shot(pg, '01-plaza', 0, -.25)
        await use(pg); await pg.wait_for_timeout(1200)
        z = await pg.evaluate("__t.player.pos.z")
        assert z < -300, z
        assert await pg.evaluate("__t.concourse.inside")
        await shot(pg, '02-bay', 0, 0)
        await shot(pg, '03-board', 1.5708 * 1, 0)   # turn to the west wall: YOU ARE HERE
        for x, z, name in [(690, -320, 'north'), (690, -342, 'food'), (703.5, -342, 'poolway'), (719, -336.4, 'pools'), (690, -358, 'south'), (708, -360, 'service'), (723, -380, 'ramp'), (721, -412, 'p2')]:
            await pg.evaluate("([x,z])=>{__t.player.stand();__t.player.pos.set(x,1.6,z);__t.player.vel.set(0,0,0)}", [x, z])
            await pg.wait_for_timeout(500)
            await shot(pg, '04-' + name, 0 if name != 'service' else -1.5708)
        seen = await pg.evaluate("__t.concourse.seen")
        assert len(seen) == 9, seen
        assert 'P2' in await pg.evaluate("__t.concourse.label"), await pg.evaluate("__t.concourse.label")
        assert await pg.evaluate("!document.querySelector('canvas[aria-hidden=true]').hidden")
        await at(pg, 721, -422.5, 'Noclip into Level 0')
        await shot(pg, '05-gap', 0, 0)
        await at(pg, 690, -303.6, 'Ride the escalator up')
        await use(pg); await pg.wait_for_timeout(1200)
        assert abs(await pg.evaluate("__t.player.pos.z") + 231) < 5
        # the pools
        await pg.evaluate("(()=>{const f=__t.poolflowers.flowers.find(f=>f.b===0);f.g.position.x=723;f.g.position.z=-341;f.vx=f.vz=0})()")   # one drifts near the edge
        await at(pg, 723, -338.6, 'Scoop up the')
        await shot(pg, '06-pool', 0, -.5)
        await use(pg)
        await pg.wait_for_function("document.getElementById('use').textContent.includes('Float the')", timeout=20000)
        await shot(pg, '07-held', 0, -.4)
        await use(pg)
        await pg.evaluate("__t.poolflowers.flowers.forEach(f=>{if(f.b===0&&f.state==='water')f.g.position.x=Math.min(f.g.position.x,718)})")
        await pg.evaluate("__t.player.stand();__t.player.pos.set(733.6,1.6,-346);__t.player.yaw=Math.PI/2;__t.player.pitch=-.5")
        await pg.wait_for_timeout(400)
        label = await pg.evaluate("document.getElementById('use').textContent")
        assert 'Stir' in label, label
        await use(pg); await pg.wait_for_timeout(3500); await shot(pg, '08-whirlpool')
        assert not errors, errors
        print('ok · rooms mapped:', seen)
        await browser.close()

asyncio.run(main())
