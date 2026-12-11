"""Chapter I release gate, item 1: a reload mid-chapter restores location, story phase, objective and inventory together.
Usage: THREE_DIR=... python3 mall-world/tests/resume.py [base-url]"""
import asyncio, sys
from playwright.async_api import async_playwright
from playthrough import start, step, ARGS, POWERED, FAST, BASE

fails = []
def check(name, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {got}'))
    if not ok: fails.append(name)

STATE = """(()=>{const p=__t.player.pos,ls=k=>localStorage.getItem(k);return {x:p.x,z:p.z,yaw:__t.player.yaw,phase:__t.morning.phase,step:__t.morning.step,
  got:[...__t.morning.got].sort(),objective:__t.modes.objective(),drones:ls('mall-drones-v1'),bench:Object.keys(localStorage).filter(k=>/drone|bench|workshop|scout|lantern/i.test(k)).sort().map(k=>k+'='+ls(k)),restored:__t.resume.restored}})()"""

async def reload(pg, errs):
    await pg.reload(); await pg.wait_for_function("!document.getElementById('enter').disabled", timeout=120000)
    await pg.click('#enter'); await pg.wait_for_function("window.__t", timeout=60000); await pg.wait_for_timeout(1500)
    await pg.evaluate("__t.player.locked=true")

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        # 1. An old limbo save with no spot yet comes back at home, not the atrium.
        pg = await start(b, BASE + '?debug', POWERED, errs)
        s = await pg.evaluate(STATE)
        check('no saved spot: back at home', s['restored'] == 'home' and abs(s['x'] - 870) < 7.4 and abs(s['z']) < 5.4, s)
        # Pick something up first, so there is inventory to lose: read the card, take one workshop part.
        await step(pg, 'card on the Pomera', 873.6, 3.0, 'Read the card'); await pg.evaluate("document.querySelector('#ws-close')?.click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('enter').click()"); await pg.wait_for_timeout(600); await pg.evaluate("__t.player.locked=true")
        key, x, z = (await pg.evaluate("__t.workshop.pickups.map(p=>[p.key,p.x,p.z])"))[0]
        await step(pg, 'part: ' + key, x + .6, z + .6, 'Take')
        held = await pg.evaluate("localStorage.getItem('mw-workshop')")
        check('a part is in the inventory', bool(held) and key in held, held)
        # 2. Stand somewhere else, let the game keep the spot, reload.
        await pg.evaluate("__t.player.pos.set(864.3,__t.player.pos.y,-1.2);__t.player.yaw=1.1"); await pg.wait_for_timeout(2600)
        before = await pg.evaluate(STATE)
        check('the spot is kept while playing', await pg.evaluate("!!localStorage.getItem('mw-where')"))
        await reload(pg, errs)
        after = await pg.evaluate(STATE)
        check('reload: same place', after['restored'] == 'saved' and abs(after['x'] - before['x']) < .3 and abs(after['z'] - before['z']) < .3, (before['x'], before['z'], after['x'], after['z']))
        check('reload: the place picker agrees', await pg.evaluate("document.getElementById('destination').value") != 'atrium', await pg.evaluate("document.getElementById('destination').value"))
        check('reload: same facing', abs(after['yaw'] - before['yaw']) < .05, (before['yaw'], after['yaw']))
        for k in ('phase', 'step', 'got', 'objective', 'drones', 'bench'):
            check(f'reload: same {k}', after[k] == before[k], (before[k], after[k]))
        # 3. A place with its own entrance (the character studio here) doesn't overwrite the last ordinary spot.
        spot = await pg.evaluate("localStorage.getItem('mw-where')")
        await pg.evaluate("const d=document.getElementById('destination');d.value='studio';d.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(300)
        kept = await pg.evaluate("__t.resume.save()")
        check('busy (studio): spot not overwritten', kept is False and await pg.evaluate("localStorage.getItem('mw-where')") == spot, kept)
        await pg.context.close()
        # 4. A fresh morning forgets the old spot.
        pg = await start(b, BASE + '?morning&debug', "try{" + FAST + "localStorage.setItem('mw-where',JSON.stringify({v:1,x:0,z:16,yaw:0}))}catch(e){}", errs)
        s = await pg.evaluate(STATE)
        check('morning: starts at home, old spot forgotten', s['phase'] == 'day' and abs(s['x'] - 870) < 7.4 and not await pg.evaluate("localStorage.getItem('mw-where')"), s)
        await b.close()
    real = [e for e in errs if 'favicon' not in e]
    check('no page errors', not real, real[:3])
    print(f"\n{'PASS' if not fails else 'FAIL'}: {len(fails)} failing")
    sys.exit(1 if fails else 0)
asyncio.run(main())
