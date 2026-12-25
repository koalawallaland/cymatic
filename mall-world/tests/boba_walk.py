"""Boba's walk is about the drone parts: he waits at each tray until KT picks it up, then turns for home.
  python3 -m http.server 8769   then   THREE_DIR=<three package> python3 mall-world/tests/boba_walk.py"""
import asyncio, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'tools')]; sys.argv = sys.argv[:1]
import film, quest_log
from playwright.async_api import async_playwright
SEEN = "['radio','purifier','garden','shoes'].every(t=>__t.morning.done.includes(t))"
INFO = "(()=>{let d;__t.scene.traverse(o=>{if(o.userData&&o.userData.boba)d=o});const u=document.getElementById('use');return{walk:__t.morning.walkStage,dog:d.position.x,said:document.getElementById('said').textContent,use:u.hidden?'':u.textContent,obj:document.getElementById('obj-text')?.textContent||''}})()"
fails = []
def ok(c, m, extra=''): print(('ok   ' if c else 'FAIL ') + m, '' if c else extra, flush=True); (c or fails.append(m))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS); _, pg, errs, f = await film.open_game(b); await pg.set_viewport_size({'width': 240, 'height': 135}); E = pg.evaluate
        for x, z, label in [(873.6, 2.2, 'Turn on the radio'), (864.2, -1.55, 'water purifier'), (864.2, -2.7, 'Switch on the garden'), (864.6, 4.0, 'Put on your shoes')]:
            for _ in range(8):   # some chores take several presses
                try: await f.at(x, z, label, 30)
                except RuntimeError: break
                await f.use(); await f.skip(2)
        ok(await E(SEEN), 'the four small chores are done'); await f.at(866, 4.3, 'Take Boba out'); await f.use(); await f.skip(3)
        # The door goes down to the lobby in the full game; step straight onto the sidewalk.
        await f.stand(866.5, 6.0, -math.pi / 2, .05); x, got = 866.5, []
        for _ in range(900):
            s = await E(INFO)
            if s['walk'] == 2: break
            if 'Collect' in s['use']:
                await f.skip(3); w = await E(INFO); got.append(abs(w['dog'] - s['dog']) < .5 and w['walk'] == 1); await f.use(); await f.skip(.6)
            else: x += .1; await E("x=>{__t.player.pos.x=x;__t.player.pos.z=6}", x)
            await E('__vclock.step(33.333);__vclock.step(33.333)')
        ok(len(got) == 3 and all(got), 'he waits at all three trays until she picks them up', got); ok(s['walk'] == 2 and 'radars and flight logs' in s['said'], 'then the walk turns for home', s)
        ok('Take Boba home' in s['obj'], 'and the objective says so', s['obj']); caches = await E("JSON.parse(localStorage.getItem('mw-morning-sidequests-v1')).caches"); ok(sorted(caches) == [0, 1, 2], 'the parts are saved', caches)
        # Coming back with all three parts already upstairs: an ordinary walk, not an instant 'home'.
        await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_function('window.__vclock && document.getElementById("enter") && !document.getElementById("enter").disabled', polling=200, timeout=90000); await pg.click('#enter'); await f.skip(2.5)
        await f.at(866, 4.3, 'Take Boba out'); await f.use(); await f.skip(3); await f.stand(866.5, 6.0, -math.pi / 2, .05); await f.skip(2); s = await E(INFO)
        ok(s['walk'] == 1 and 'Walk Boba' in s['obj'], 'with the parts already home he still gets his walk', s); await E("__t.player.pos.x=885.5"); await f.skip(1); s = await E(INFO); ok(s['walk'] == 2 and 'Take Boba home' in s['obj'], 'and it turns home at the usual place', s)
        ok(not errs, 'no page errors', errs[:3]); await b.close()
asyncio.run(main()); print(len(fails), 'failed'); sys.exit(bool(fails))
