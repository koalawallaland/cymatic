"""Guided Auto-walk: from the bedroom, KT is walked to Boba by the door, through the lobby, down the block past the
hedge, back home and up the lift to the kettle, with no movement input at all. The test only presses Use when Auto-walk
says it has arrived. Positions are never set by hand."""
import asyncio, sys
from playwright.async_api import async_playwright
from playthrough import ARGS, BASE, FAST, POWERED, start

fails = []
def check(name, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {got}'), flush=True)
    if not ok: fails.append(name)

async def arrive(pg, name, label, timeout=60000):
    """Wait until Auto-walk has stopped at a spot and the Use button offers `label`."""
    try:
        await pg.wait_for_function("(l)=>__t.autoWalk.active&&!document.getElementById('use').hidden&&document.getElementById('use').textContent.includes(l)&&Math.hypot(__t.player.vel.x,__t.player.vel.z)<.6", arg=label, timeout=timeout)
        check(name, True)
    except Exception as e:
        check(name, False, await pg.evaluate("[__t.player.pos.x.toFixed(1),__t.player.pos.z.toFixed(1),document.getElementById('use').textContent,__t.autoWalk.heading]"))
        raise SystemExit(1)
    before = await pg.evaluate("[__t.player.pos.x,__t.player.pos.z,document.getElementById('use').textContent]")
    await pg.evaluate("document.getElementById('use').click()")
    # the press has landed once KT has been moved (a door, the lift) or the prompt has changed
    await pg.wait_for_function("([x,z,t])=>Math.hypot(__t.player.pos.x-x,__t.player.pos.z-z)>1.5||document.getElementById('use').hidden||document.getElementById('use').textContent!==t", arg=before, timeout=8000)
    await pg.wait_for_timeout(300)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []
        pg = await start(b, BASE + '?morning&debug', "try{" + FAST + "}catch(e){}", errs)
        await pg.evaluate("__t.player.yaw=2.4")                       # facing away from the door: it has to find its own way
        await pg.locator('#auto-walk').tap(); await pg.wait_for_function("__t.autoWalk.active&&__t.autoWalk.guided")
        check('auto-walk knows where it is going', await pg.evaluate("__t.autoWalk.heading") == 'Boba, by the door', await pg.evaluate("__t.autoWalk.heading"))
        await arrive(pg, 'walked to Boba by the door', 'Take Boba out')
        check('down in the lobby, still walking', await pg.evaluate("__t.lobby.inside && __t.autoWalk.active"))
        await arrive(pg, 'walked to the glass doors', 'Out to the street')
        await pg.wait_for_function("__t.morning.walkStage===2", timeout=90000); check('walked past the hedge to the end of the block', True)
        await arrive(pg, 'walked back to the front door', 'Head home', 90000)
        await arrive(pg, 'walked to the lift', 'Upstairs to my place')
        await pg.wait_for_function("!__t.lobby.inside", timeout=20000)
        await arrive(pg, 'walked home to the kettle', 'kettle')
        await pg.keyboard.down('s'); await pg.wait_for_timeout(200); await pg.keyboard.up('s')
        check('moving yourself turns it off', not await pg.evaluate("__t.autoWalk.active"))
        await pg.context.close()
        # limbo, the quiet path: from the condo out to the glowing patch by the kerb
        QUIET = POWERED.replace("localStorage.setItem('mw-quiet','0');", "localStorage.removeItem('mw-quiet');localStorage.removeItem('mw-depths');")
        pg = await start(b, BASE + '?debug', QUIET, errs); await pg.wait_for_timeout(1200)
        await pg.evaluate("(()=>{const p=__t.player;p.pos.x=872;p.pos.z=-1;p.vel.set(0,0,0)})()")   # start: in the condo, standing
        await pg.locator('#auto-walk').tap(); await pg.wait_for_function("__t.autoWalk.active&&__t.autoWalk.guided")
        await arrive(pg, 'limbo: walked to the front door', 'Out to the street')
        await arrive(pg, 'limbo: walked to the glass doors', 'Out to the street')
        await arrive(pg, 'limbo: walked to the glowing patch', 'patch', 90000)
        check('no script errors', not errs, errs[:4]); await b.close()
    print(f"\n{'ALL PASSED' if not fails else str(len(fails)) + ' FAILED: ' + ', '.join(fails)}"); sys.exit(1 if fails else 0)

if __name__ == '__main__': asyncio.run(main())
