"""The morning in KT's order (25 Dec 2026): the drone is built, the Event comes, then Sonny.

Phone size, quiet frame. Checks: no breakfast before the Event, the finished drone starts it, the radio waits for Sonny,
waking / cooking / eating / decks step by step, the objective naming each, a reload keeping the place, and Sonny by the car
once the block has power. SHOTS=folder saves a picture of each beat.
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
from chapter_drones import start, label, obj, at, use, chore, check, fails, BASE, ARGS, CLEAR
from wake_chores import do_wake
SHOTS = os.environ.get('SHOTS')
HEALED = "localStorage.setItem('mw-opening',JSON.stringify({step:'contact'}));localStorage.setItem('mw-bloom',JSON.stringify({street:1}));"

async def look(pg, name, x, z, yaw, pitch=0):
    if not SHOTS: return
    await pg.evaluate(f"(()=>{{const p=__t.player;if(!p.seat){{p.pos.x={x};p.pos.z={z}}}p.vel.set(0,0,0);p.yaw={yaw};p.pitch={pitch}}})()"); await pg.wait_for_timeout(1500); await pg.screenshot(path=f'{SHOTS}/{name}.png')
async def step(pg, want, tries=60):
    for _ in range(tries):
        l = await label(pg)
        if want in l: await use(pg, 500); return True
        await pg.wait_for_timeout(300)
    print('   wanted', want, 'got', await label(pg)); return False

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=ARGS); errs = []
        pg = await start(b, BASE + '?morning&debug', CLEAR + "}", errs)
        await pg.wait_for_function("window.__t.family", timeout=60000); await pg.wait_for_timeout(2500)
        check('day: Sonny is asleep in the big bed', await pg.evaluate("__t.family.place==='bed'&&__t.family.root.visible"))
        await look(pg, '1-asleep', 873.2, -1.3, -.85, -.42)
        await do_wake(pg)
        await at(pg, 866, 4.3); await use(pg); await at(pg, 1300, 44.6); await use(pg)
        for x in (870.1, 876.5, 882.3): await at(pg, x, 6.85); await use(pg)
        await at(pg, 885.5, 7.5); await at(pg, 866, 6.1); await use(pg, 1200)
        check('day: coffee', await chore(pg, 'kettle', 868.5, -3.9))
        await pg.wait_for_timeout(700); o = await obj(pg); check('day: then the desk and the drone', 'build the scout' in o, o)
        check('day: no breakfast yet', 'breakfast' not in (await at(pg, 866, -3.9)).lower())
        await at(pg, 872.75, 2.35); check('day: the desk offers its chair', await step(pg, 'Sit at your desk'))
        await pg.evaluate("""async()=>{const m=await import('./review-engine/drone-bench.js?v=autobuild1');
          localStorage.setItem(m.DRONE_BENCH_KEY,JSON.stringify({opened:[],manual:false,seated:m.DRONE_BENCH_PARTS,checked:true}))}""")
        kept = await pg.evaluate("JSON.stringify(Object.fromEntries(Object.entries(localStorage)))"); await pg.context.close()

        # the bench reads its save when the page opens, so come back with the drone built and the morning done
        pg = await start(b, BASE + '?morning&debug', CLEAR + f"for(const [k,v] of Object.entries({kept}))localStorage.setItem(k,v);}}", errs)
        await pg.wait_for_function("window.__t.family", timeout=60000); await do_wake(pg)
        await at(pg, 866, 4.3); await use(pg); await at(pg, 1300, 44.6); await use(pg); await at(pg, 885.5, 7.5); await at(pg, 866, 6.1); await use(pg, 1200)
        check('day: the Event has not come early', await pg.evaluate("__t.morning.phase") == 'day'); await chore(pg, 'kettle', 868.5, -3.9)
        await pg.wait_for_function("__t.morning.phase==='event'", timeout=90000); check('the finished drone brings the Event', True)
        await pg.wait_for_function("__t.morning.alertOpen", timeout=240000); await pg.evaluate("document.getElementById('alert').click()")
        await pg.wait_for_function("__t.morning.phase==='limbo'", timeout=120000); await pg.wait_for_timeout(1500)
        o = await obj(pg); check('limbo: Sonny first', 'Wake her up' in o, o)
        l = await at(pg, 873.6, 2.6); check('limbo: the radio waits', 'radio' not in l.lower(), l)
        await look(pg, '2-dark', 872.6, -1.2, -1.05, -.35)
        await at(pg, 873.5, -2.5); check('wake: at the bed', await step(pg, 'Wake Sonny')); await look(pg, '3-awake', 870.6, 1.2, -.1, -.1)
        o = await obj(pg); check('cook: the objective', 'breakfast for two' in o, o)
        await at(pg, 866, -3.7); check('cook: match', await step(pg, 'match')); check('cook: bread', await step(pg, 'bread')); await look(pg, '4-cooking', 865.2, -2.6, -1.2, -.15); await at(pg, 866, -3.7)
        check('cook: eggs', await step(pg, 'eggs')); check('cook: plates', await step(pg, 'Plate it'))
        o = await obj(pg); check('eat: the objective', 'eat with Sonny' in o, o)
        await pg.context.storage_state(); kept = await pg.evaluate("localStorage.getItem('mw-family-v1')"); check('save: the place is kept', json.loads(kept)['beat'] == 'eat', kept)
        await at(pg, 866.4, .4); check('eat: sit', await step(pg, 'Sit down with Sonny')); await pg.wait_for_timeout(6000); await look(pg, '5-table', 0, 0, 1.75, -.35); await look(pg, '6-beside', 0, 0, 3.0, -.2)
        check('eat: first bites', await step(pg, 'Eat with Sonny')); check('eat: finish', await step(pg, 'Finish breakfast'))
        for s in ('Put both decks', 'same channel', 'Call Sonny'): check('decks: ' + s, await step(pg, s))
        await look(pg, '7-decks', 0, 0, 1.75, -.35)
        await pg.wait_for_timeout(800); o = await obj(pg); check('then the radio', 'Three notes' in o, o)
        l = await at(pg, 873.6, 2.6); check('the radio answers now', 'radio' in l.lower(), l)
        check('no script errors', not errs, errs[:3]); await pg.context.close()

        # the block is back: Sonny is by the car
        errs = []; seed = CLEAR + "localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-eyes-above-survey-v1',JSON.stringify({version:1,street:'Lantern Lane'}));localStorage.setItem('mw-lantern-lane-v1',JSON.stringify({version:1,restored:true}));}"
        pg = await start(b, BASE + '?debug', seed, errs); await pg.wait_for_function("window.__t.family", timeout=60000)
        l = await at(pg, 869.5, 11.6); await pg.wait_for_timeout(1500); check('car: an old save is past breakfast', await pg.evaluate("__t.family.beat") == 'done'); check('car: the drive is offered', 'Drive to the mall' in l, l)
        d = await pg.evaluate("Math.hypot(__t.family.root.position.x-869.5,__t.family.root.position.z-9.4)"); check('car: Sonny is beside it', d < 4, d)
        o = await obj(pg); check('car: the objective', 'Sonny' in o, o); await look(pg, '8-car', 868.6, 11.9, -.55, -.12); await look(pg, '9-street', 860, 11.5, -1.3, .05)
        check('car: no script errors', not errs, errs[:3]); await pg.context.close()

        # saves that got here another way: the healed ground, and a chapter already past the drive
        for name, seed, busy, drive, seen in [
            ('healed, before Sonny was in the story', HEALED, False, True, True),
            ('healed, but Sonny is still asleep', HEALED + "localStorage.setItem('mw-family-v1',JSON.stringify({v:1,beat:'wake'}));", True, False, False),
            ('already at the mushrooms', HEALED + "localStorage.setItem('mw-chapter-demo-v1',JSON.stringify({v:1,beat:'trail'}));", False, False, False),
        ]:
            errs = []; pg = await start(b, BASE + '?debug', CLEAR + seed + '}', errs); await pg.wait_for_function("window.__t.family", timeout=60000)
            l = await at(pg, 869.5, 11.6); await pg.wait_for_timeout(1500); by = await pg.evaluate("__t.family.root.visible&&Math.abs(__t.family.root.position.z-9.4)<4")
            check(name + ': breakfast ' + ('waits' if busy else 'is behind her'), await pg.evaluate("__t.family.busy") == busy); check(name + ': the drive ' + ('is offered' if drive else 'is not offered'), ('Drive to the mall' in l) == drive, l); check(name + ': Sonny ' + ('is' if seen else 'is not') + ' by the car', bool(by) == seen, by)
            check(name + ': no script errors', not errs, errs[:3]); await pg.context.close()
        await b.close()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED: ' + ', '.join(fails)); sys.exit(1 if fails else 0)
if __name__ == '__main__': asyncio.run(main())
