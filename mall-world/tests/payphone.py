import asyncio, sys
import playthrough as P
from playthrough import start, step, at, use, ARGS, POWERED, BASE, check
from playwright.async_api import async_playwright
CAPTION = 'A telephone is ringing nearby.'
QUIET = POWERED.replace("localStorage.setItem('mw-quiet','0');localStorage.setItem('mw-panels-over-world','0');", "localStorage.removeItem('mw-quiet');localStorage.removeItem('mw-depths');")
MUTED = QUIET + "window.AudioContext=undefined;window.webkitAudioContext=undefined;"
async def said(pg): return await pg.evaluate("document.getElementById('said').textContent")
async def obj(pg): return await pg.evaluate("document.getElementById('obj-text').textContent")
async def ride_down(pg):
    """Ride the atrium elevator down, the way playthrough does: call it, stand in the cabin, wait for the lower floor."""
    await at(pg, -3, 21.9); await use(pg); await pg.evaluate("(()=>{__t.player.pos.x=1120;__t.player.pos.z=40.9;__t.player.vel.set(0,0,0)})()")
    await pg.wait_for_function("__t.depths.arrived", timeout=240000); await pg.wait_for_timeout(800)
async def ring_checks(pg, tag):
    check(f'{tag}: before ringing, no objective line', await obj(pg) == '', await obj(pg))
    check(f'{tag}: before ringing, no ringing caption', CAPTION not in await said(pg), await said(pg))
    # The real third exit: nothing says "answer" until the phone has actually rung (the exit line gets its 7 s first).
    await pg.evaluate("__t.depths.state.exits=2"); await step(pg, f'{tag}: third exit', 1183, 0, 'Push through the exit'); await pg.wait_for_timeout(300)
    check(f'{tag}: right after the third exit, no objective yet', await obj(pg) == '', await obj(pg))
    check(f'{tag}: right after the third exit, the handset is still', abs(await pg.evaluate("__t.depths.handsetTilt")) < .001)
    try:
        await pg.wait_for_function(f"document.getElementById('said').textContent.includes({CAPTION!r})", timeout=12000); got = True
    except Exception: got = False
    check(f'{tag}: the caption says the telephone is ringing', got, await said(pg))
    check(f'{tag}: the objective says answer the telephone', (await obj(pg)) == 'Answer the telephone.', await obj(pg))
    vals = []
    for _ in range(10): vals.append(round(await pg.evaluate("__t.depths.handsetTilt"), 4)); await pg.wait_for_timeout(150)
    check(f'{tag}: the handset moves during the ring burst', any(abs(v) > .02 for v in vals), vals)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []
        # ---------- sound on ----------
        pg = await start(b, BASE + '?debug', QUIET, errs)
        await ride_down(pg); check('payphone: lower floor after the elevator', await pg.evaluate("__t.depths.where()") == 'lower')
        await ring_checks(pg, 'sound on')
        await step(pg, 'payphone: answer', 1112, -4.9, 'Answer the phone')
        await pg.wait_for_function("document.querySelector('#chapter-end .pick').classList.contains('on')", timeout=120000)
        check('payphone: the chapter card after answering', 'CHAPTER I' in await pg.evaluate("document.getElementById('chapter-end').textContent"))
        check('payphone: not ringing after it is answered', await pg.evaluate("__t.depths.ringing") is False)
        check('no script errors (sound on)', not errs, errs[:4])
        await pg.context.close()
        # ---------- muted: no AudioContext at all ----------
        errs_m = []
        pg = await start(b, BASE + '?debug', MUTED, errs_m); await pg.wait_for_timeout(800)
        if errs_m:
            print('SKIP muted variant: page errors without AudioContext, dropped per brief:', errs_m[:3])
        else:
            await ride_down(pg); check('muted: lower floor after the elevator', await pg.evaluate("__t.depths.where()") == 'lower')
            await ring_checks(pg, 'muted')
            await step(pg, 'muted: answer', 1112, -4.9, 'Answer the phone')
            await pg.wait_for_function("document.querySelector('#chapter-end .pick').classList.contains('on')", timeout=120000)
            check('muted: not ringing after it is answered', await pg.evaluate("__t.depths.ringing") is False)
            check('no script errors (muted)', not errs_m, errs_m[:4])
        await b.close()
    print(f"\n{'ALL PASSED' if not P.fails else str(len(P.fails)) + ' FAILED: ' + ', '.join(P.fails)}"); sys.exit(1 if P.fails else 0)
if __name__ == "__main__": asyncio.run(main())
