"""The LISTEN title card puts the instrument away and gives it back when it ends (playtest 6 Dec).
Usage: THREE_DIR=... python3 mall-world/tests/listen_card.py [base-url]"""
import asyncio, sys
from playwright.async_api import async_playwright
from playthrough import start, ARGS, POWERED, BASE

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        seed = POWERED + "localStorage.setItem('mw-seq',JSON.stringify(['collapse']));"
        pg = await start(b, BASE + '?debug', seed, errs); await pg.wait_for_timeout(1500)
        await pg.evaluate("__t.keys.show()"); await pg.wait_for_timeout(200)
        await pg.evaluate("__t.keys.play(0)"); await pg.wait_for_timeout(800)
        during = await pg.evaluate("__t.keys.open")
        await pg.wait_for_function("!document.querySelector('#seq') || document.querySelector('#seq').hidden", timeout=60000)
        await pg.wait_for_timeout(8000)
        after = await pg.evaluate("__t.keys.open")
        await b.close()
    ok = (not during) and after and not errs
    print(('ok  ' if ok else 'FAIL') + f' LISTEN card: instrument put away ({not during}), given back ({after}), errors {errs[:2]}')
    sys.exit(0 if ok else 1)
asyncio.run(main())
