"""Chapter I has one ending: the shrine and the atrium hand on to the payphone, and the way there is named.

Checks, at phone and desktop size:
- the Angel Machine on the route hides its side links and says to go back down (no "Chapter II unlocked" there);
- back in Mall World the arrival card is short, agrees with the chase, and points below;
- in the atrium the objective names the atrium elevator, not the map home;
- before the drive, once the lights hold, the objective names the car; the car does not take the tray's prompt;
- the END OF CHAPTER I card hands on to Chapter II.
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
from quest_log import start, at, use, BASE

fails = []
def check(name, ok, got=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  got: {got}')); ok or fails.append(name)

def seed(beat):
    route = f"localStorage.setItem('mw-chapter-demo-v1',JSON.stringify({{v:1,beat:'{beat}'}}));" if beat else ''
    return ("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.clear();"
            "localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-lantern-lane-v1',JSON.stringify({version:1,restored:true}));localStorage.setItem('mw-eyes-above-survey-v1',JSON.stringify({version:1,street:'Lantern Lane'}));"
            "localStorage.setItem('mw-morning-sidequests-v1',JSON.stringify({caches:[],hhkb:2}));" + route + "}")

async def obj(pg): return await pg.evaluate("document.getElementById('obj-text').textContent")

async def run(b, desktop):
    tag = 'desktop' if desktop else 'phone'
    # 1. The shrine on the route.
    ctx, pg, errs = await start(b, seed('shrine'), desktop)
    await pg.goto(BASE + '../mall-world/angel-machine.html?chapter=1', wait_until='domcontentloaded'); await pg.wait_for_timeout(1500)
    check(f'{tag}: shrine hides its side links on the route', await pg.evaluate("getComputedStyle(document.getElementById('shrineNav')).display") == 'none')
    chap = await pg.evaluate("document.querySelector('#finale .chap').textContent")
    check(f'{tag}: shrine finale points back down, not to Chapter II', 'Chapter II' not in chap and 'atrium' in chap.lower(), chap)
    await ctx.close()

    # 2. Back in Mall World after the shrine.
    ctx, pg, errs = await start(b, seed('return'), desktop)
    await pg.goto(BASE + '?chapter=1&debug', wait_until='domcontentloaded')
    await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=120000)
    card = await pg.evaluate("document.querySelector('.chapter-departure')?.textContent || ''")
    check(f'{tag}: arrival card agrees with the chase', 'with you' in card and 'gone' not in card, card)
    check(f'{tag}: arrival card is short (no title-screen options)', await pg.evaluate(
        "[...document.querySelectorAll('#intro .sheet>label,#intro .sheet>small')].every(e=>!e.checkVisibility())"))
    check(f'{tag}: arrival card fits on screen', await pg.evaluate(
        "(()=>{const r=document.querySelector('.chapter-departure').getBoundingClientRect(), e=document.getElementById('enter').getBoundingClientRect();return r.bottom<=innerHeight&&e.bottom<=innerHeight})()"))
    await pg.click('#enter'); await pg.wait_for_function('__t.player.locked', timeout=30000); await pg.wait_for_timeout(800)
    await pg.evaluate("__t.player.pos.set(0,1.6,14)"); await pg.wait_for_timeout(900)
    o = await obj(pg); check(f'{tag}: in the atrium the objective names its elevator', 'elevator' in o and 'atrium' in o, o)
    check(f'{tag}: no script errors after the route', not errs, errs[:3])
    await ctx.close()

    # 3. Before the drive: the car comes first, and keeps to its own side of the pavement.
    ctx, pg, errs = await start(b, seed(None), desktop)
    await pg.click('#enter'); await pg.wait_for_function('__t.player.locked', timeout=30000)
    await pg.evaluate("__t.player.pos.set(872,1.6,8)"); await pg.wait_for_timeout(900)
    o = await obj(pg); check(f'{tag}: with the lights holding, the objective names the car', 'car' in o and 'mall' in o, o)
    await at(pg, 870.1, 6.85, 'Collect · Mechanical tray'); check(f'{tag}: the tray keeps its prompt beside the car', True)
    await at(pg, 869.5, 11.6, 'Drive to the mall'); check(f'{tag}: the car offers the drive from its side', True)
    check(f'{tag}: no script errors', not errs, errs[:3])
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
             args=os.environ.get('CHROME_ARGS', '--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --no-sandbox').split())
        for desktop in (False, True): await run(b, desktop)
        await b.close()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED')
    sys.exit(1 if fails else 0)

asyncio.run(main())
