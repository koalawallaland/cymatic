"""The note that comes in through the broken window in Limbo: it can be found, read, kept, and never comes back.
    python3 -m http.server 8769 (repo root); THREE_DIR=… python3 mall-world/tests/limbo_note.py"""
import asyncio, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'tools'), HERE]; sys.argv = sys.argv[:1]
import film, quest_log
from playwright.async_api import async_playwright
async def main():
    bad = []
    def ok(name, good, note=''): print('  ok ' if good else 'FAIL ', name, note); bad.append(name) if not good else None
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS); ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'contact',got:[]}));"); E = pg.evaluate
        for _ in range(40):
            await f.skip(.3)
            if await E("__t.morning.phase==='limbo'"): break
        await f.skip(1); ok('it is on the floor in Limbo', await E('__t.wake.note2Shown'))
        await f.stand(866.1, 1.0, math.pi / 2, 0); await f.skip(.5); ok('she can pick it up', 'note' in (await E("document.getElementById('use').textContent")).lower())
        await f.use(); await f.skip(.3); text = await E("document.querySelector('#wake-note article').innerText")
        ok('both writers are credited', 'Jung' in text and 'Kopp' in text and text.index('Jung') < text.index('innocence') < text.index('Kopp'))
        await E("document.querySelector('#wake-note button').click()"); await f.skip(.5)
        ok('kept, and gone from the floor', await E("!__t.wake.noteOpen && !__t.wake.note2Shown && localStorage.getItem('mw-note2-v1')==='1'"))
        ok("the morning's note is still its own", await E("localStorage.getItem('mw-note-v1')===null")); ok('no page errors', not errors, str(errors[:2])); await b.close()
    print('ALL PASSED' if not bad else 'FAILED: ' + ', '.join(bad)); sys.exit(bool(bad))
asyncio.run(main())
