"""KT's movement: captured walk, run and standing blend by speed, and no pose laid over them can pile up on itself.
    python3 -m http.server 8769 (repo root); THREE_DIR=… python3 mall-world/tests/kt_movement.py"""
import asyncio, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'tools'), HERE]
ARGS = sys.argv[1:]; sys.argv = sys.argv[:1]
import film, quest_log
from playwright.async_api import async_playwright
BONES = "(()=>{const q={};__t.avatar.body.traverse(o=>{if(/^(Shoulder|Elbow|Hip|Knee)[LR]$|^(Chest|Head)$/.test(o.name))q[o.name]=o.quaternion.toArray()});return q})()"
deg = lambda a, b: {k: math.degrees(2 * math.acos(min(1, abs(sum(x * y for x, y in zip(a[k], b[k])))))) for k in a}
async def main():
    bad = []
    def ok(name, good, note=''): print('  ok ' if good else 'FAIL ', name, note); bad.append(name) if not good else None
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS); ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));")
        if '--guards' not in ARGS: await pg.evaluate("document.getElementById('guards') && (document.getElementById('guards').checked=false)")   # a guard would catch her mid-test; pursuit.py covers them
        async def step(s):
            for _ in range(round(s * 30)): await pg.evaluate('__vclock.step(33.333)')
        await f.stand(709, -330, 0); await step(1.5)
        ok('KT is on screen', await pg.evaluate('__t.avatar.third && __t.avatar.body.visible'))
        calm = await pg.evaluate(BONES); await pg.evaluate('__t.avatar.actor.brace=1'); await step(1.2); one = await pg.evaluate(BONES); await step(5); six = await pg.evaluate(BONES)
        grew = {k: abs(deg(calm, six)[k] - deg(calm, one)[k]) for k in calm}
        ok('a long flinch holds still instead of winding up', max(grew.values()) < 25, 'most: %s %.0f deg' % max(grew.items(), key=lambda t: t[1]))
        ok('both arms flinch alike', abs(deg(calm, six)['ShoulderL'] - deg(calm, six)['ShoulderR']) < 30)
        await pg.evaluate('__t.avatar.actor.brace=0'); await step(3); back = await pg.evaluate(BONES)
        ok('she comes back to rest after it', max(deg(calm, back).values()) < 30, '%.0f deg' % max(deg(calm, back).values()))
        for keys, name, lo, hi in ((['KeyW'], 'walk', 1.3, 1.8), (['KeyW', 'ShiftLeft'], 'run', 3.6, 6.6)):
            await f.stand(709, -328, 0); await step(.3)
            for k in keys: await pg.keyboard.down(k)
            await step(1.0); z0 = await pg.evaluate('__t.player.pos.z'); seen = []
            for _ in range(20): await step(1 / 30); seen.append(await pg.evaluate(BONES))
            z1 = await pg.evaluate('__t.player.pos.z')
            if '--guards' in ARGS: print('    word:', await pg.evaluate("document.querySelector('#pursuit .word')?.textContent"), 'frozen:', await pg.evaluate('__t.player.frozen'))
            for k in keys: await pg.keyboard.up(k)
            v = abs(z1 - z0) / (20 / 30); swing = max(deg(seen[0], s)['HipL'] for s in seen)
            ok(f'she {name}s at a {name}', lo < v < hi, '%.1f m/s' % v); ok(f'her legs carry the {name}', swing > 18, '%.0f deg' % swing)
            jump = max(max(deg(a, c).values()) for a, c in zip(seen, seen[1:])); ok(f'no pop in the {name}', jump < 40, '%.0f deg a frame' % jump)
        await step(1.2); ok('she stops', await pg.evaluate('Math.hypot(__t.player.vel.x,__t.player.vel.z)') < .05)
        ok('no page errors', not errors, str(errors[:2])); await b.close()
    print('ALL PASSED' if not bad else 'FAILED: ' + ', '.join(bad)); sys.exit(bool(bad))
asyncio.run(main())
