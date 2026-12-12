"""KT's own Model Y drives along her street (BUILD-OUT step 1). Driving off after the Event cuts the power until it is wired again.
Usage: THREE_DIR=... python3 mall-world/tests/street_drive.py [base-url]"""
import asyncio, sys
from playwright.async_api import async_playwright
from playthrough import start, at, use, label, ARGS, POWERED, FAST, BASE

fails = []
def check(name, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {got}'))
    if not ok: fails.append(name)

CAR = "(()=>{const d=__t.streetDrive,s=d.state;return {x:s.x,z:s.z,h:s.h,v:s.v,driving:d.driving,home:d.home,step:__t.morning.step,grid:__t.morning.signals.grid,px:__t.player.pos.x,pz:__t.player.pos.z,real:__t.street.real}})()"
async def hold(pg, key, ms):
    await pg.evaluate(f"__t.player.keys.add('{key}')"); await pg.wait_for_timeout(ms); await pg.evaluate(f"__t.player.keys.delete('{key}')")

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        # ---- After the Event, power on: the car is wired to her place. ----
        pg = await start(b, BASE + '?debug', POWERED, errs)
        c0 = await pg.evaluate(CAR)
        check('limbo: car is at the kerb, power on', c0['home'] and c0['step'] == 'powered' and c0['grid'] == 2, c0)
        l = await at(pg, c0['x'] + .4, c0['z'] + 2.6)
        check('standing by the car offers Drive', 'Drive' in l, l)
        await use(pg); c = await pg.evaluate(CAR)
        check('Drive puts KT in the car', c['driving'], c)
        check('in the seat the button reads Get out', 'Get out' in await label(pg), await label(pg))
        check('sitting in the parked car leaves the power on', c['step'] == 'powered', c)
        await hold(pg, 'KeyW', 2600); await pg.wait_for_timeout(300); c = await pg.evaluate(CAR)
        check('W drives it forward along the road', abs(c['x'] - c0['x']) > 3 and 9.3 <= c['z'] <= 15.1, c)
        check('driving off cuts the power (step back to wire, grid 0)', c['step'] == 'wire' and c['grid'] == 0, c)
        await pg.evaluate("__t.streetDrive.place(__t.streetDrive.state.x, 12.2)"); await hold(pg, 'KeyW', 6000); c = await pg.evaluate(CAR)
        check('the end of the block stops the car', 847.5 < c['x'] < 850, c)
        await use(pg, 500); c = await pg.evaluate(CAR)
        check('Get out leaves KT beside the car, on foot', not c['driving'] and 1.5 < ((c['px'] - c['x']) ** 2 + (c['pz'] - c['z']) ** 2) ** .5 < 3, c)
        l = await at(pg, c['x'] + .4, c['z'] + 2.4)
        check('parked away from home there is no wiring', 'Wire' not in l, l)
        # Park it back by her door and wire it again.
        await pg.evaluate(f"__t.streetDrive.place({c0['x']}, {c0['z']}, {c0['h']})"); await pg.wait_for_timeout(300)
        l = await at(pg, c0['x'] + .4, c0['z'] + 2.6)
        check('parked back by the door: Wire the car', 'Wire the car' in l, l)
        await use(pg, 900); c = await pg.evaluate(CAR)
        check('wiring it again restores the power', c['step'] == 'powered' and c['grid'] == 2, c)
        await pg.context.close()
        # ---- The ordinary morning: she can take it up the block before the Event too. ----
        pg = await start(b, BASE + '?morning&debug', "try{" + FAST + "}catch(e){}", errs)
        await pg.evaluate("__t.morning.outside()"); await pg.wait_for_timeout(600)
        c0 = await pg.evaluate(CAR)
        l = await at(pg, c0['x'] + .4, c0['z'] + 2.6)
        check('morning: standing by the car offers Drive', 'Drive' in l, l)
        await use(pg); await pg.evaluate(f"__t.streetDrive.place({c0['x']}, 12.2)")   # pulled out into the lane, clear of the neighbour's parked car
        await hold(pg, 'KeyW', 7000); c = await pg.evaluate(CAR)
        check('morning: it drives the length of the block, and no power is cut', c['driving'] and 847.5 < c['x'] < 850 and c['step'] != 'wire' and c['grid'] == 1, c)
        await pg.evaluate("__t.player.keys.add('KeyA')"); await hold(pg, 'KeyW', 2500); await pg.evaluate("__t.player.keys.delete('KeyA')"); c = await pg.evaluate(CAR)
        check('steering never leaves the road', 9.3 <= c['z'] <= 15.1, c)
        await b.close()
    real = [e for e in errs if 'favicon' not in e]
    check('no page errors', not real, real[:3])
    print(f"\n{'PASS' if not fails else 'FAIL'}: {len(fails)} failing")
    sys.exit(1 if fails else 0)
asyncio.run(main())
