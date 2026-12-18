"""The recruited Reaper on KT's team, and found teeth as the currency, at phone and desktop size.
    THREE_DIR=... python3 mall-world/tests/reaper_ally_teeth.py [url]   (SHOTS=<dir> saves screenshots)"""
import asyncio, os, sys
import playthrough as P
from playthrough import start, at, ARGS, BASE, check
from gate345 import QUIET
from playwright.async_api import async_playwright
SHOTS = os.environ.get('SHOTS')
SEED = QUIET + ";try{if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('mallworld-progress','{\"reaperAlly\":true}')}}catch(e){}"

async def run(b, name, vp, errs):
    pg = await start(b, BASE + '?debug', SEED, errs); await pg.set_viewport_size(vp)
    async def shot(n):
        if SHOTS: await pg.screenshot(path=f'{SHOTS}/{name}-{n}.png')
    async def wait(js, ms=20000):
        try: await pg.wait_for_function(js, timeout=ms); return True
        except Exception: return False
    async def face(x, z): await pg.evaluate("([x,z])=>{const p=__t.player;p.yaw=Math.atan2(p.pos.x-x,p.pos.z-z);p.pitch=0}", [x, z])
    await at(pg, 0, 12); await face(0, 0)
    check(f'{name}: the Reaper flies with KT in the atrium', await wait('__t.reaperAlly.visible')); await pg.wait_for_timeout(2500)
    check(f'{name}: and is on the screen', await pg.evaluate("(()=>{const a=__t.reaperAlly.position.clone(),c=__t.foundTeeth&&__t.camera;a.project(c);return Math.abs(a.x)<.85&&Math.abs(a.y)<.85&&a.z<1})()")); await shot('ally')
    # teeth: each one can be walked to, and is clear of furniture
    t0 = await pg.evaluate("(()=>{const t=__t.foundTeeth.teeth[0];return [t.x,t.z]})()")
    await at(pg, t0[0] + 2.4, t0[1] + .6); await face(*t0); await pg.wait_for_timeout(900); await shot('tooth')
    for i in range(12):
        x, z = await pg.evaluate("i=>{const t=__t.foundTeeth.teeth[i];return [t.x,t.z]}", i); await at(pg, x + .5, z, 100)
        if not await wait(f'__t.foundTeeth.state.found.includes({i})', 8000): check(f'{name}: tooth {i} is picked up', False)
        if i == 0: await pg.wait_for_timeout(300); await shot('tag')
    check(f'{name}: twelve teeth in hand', await pg.evaluate('__t.foundTeeth.held') == 12)
    async def counter(where, label, out):
        x, z = await pg.evaluate(f'__t.foundTeeth.{where}'); await at(pg, x, z + 3.6); await face(x, z); await pg.wait_for_timeout(700); await shot(out + '-counter')
        await at(pg, x, z + 1.7); await face(x, z); ok = await wait(f"!document.getElementById('use').hidden&&document.getElementById('use').textContent.includes('{label}')"); check(f'{name}: prompt at {label}', ok); await pg.evaluate("document.getElementById('use').click()"); check(f'{name}: {label} opens', await wait("document.getElementById('tooth-box').open", 5000))
    await counter('WINDOW', 'Claims window', 'claims')
    for i in range(3): await pg.click('#tooth-box [data-do]'); await pg.wait_for_timeout(150); (i == 0) and await shot('denied')
    check(f'{name}: three claims, three denials, window closed', await pg.evaluate("__t.foundTeeth.held===9&&document.querySelector('#tooth-box [data-do]').disabled&&/ended because you tried/.test(document.querySelector('#tooth-box .out').textContent)"))
    fits = "(()=>{const d=document.getElementById('tooth-box'),r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1})()"
    check(f'{name}: the card fits', await pg.evaluate(fits)); await pg.click('#tooth-box [data-x]')
    check(f'{name}: play resumes', await wait("document.getElementById('intro').hidden", 5000))
    await counter('JAR', 'The Tooth Jar', 'jar')
    for i in range(3): await pg.click('#tooth-box [data-do]'); await pg.wait_for_timeout(150)
    await shot('clinic'); check(f'{name}: nine teeth open the clinic', await pg.evaluate("__t.foundTeeth.held===0&&__t.foundTeeth.state.visits===3&&/clinic is open/.test(document.getElementById('tooth-box').textContent)")); check(f'{name}: the clinic card fits', await pg.evaluate(fits))
    await pg.click('#tooth-box [data-x]'); x, z = await pg.evaluate('__t.foundTeeth.JAR'); await at(pg, x, z + 4); await face(x, z); await pg.wait_for_timeout(900); await shot('open')
    # the Reaper against a W4TCHERS camera
    cam = await pg.evaluate("(()=>{const c=__t.tags.cams.find(c=>!__t.tags.blinded.includes(c.i)&&c.i===2);return [c.root.position.x,c.root.position.z]})()"); await at(pg, cam[0] + 1.2, cam[1] + 5); await face(*cam); await pg.evaluate('__t.player.pitch=.38')
    check(f'{name}: it flies on the street', await wait('__t.reaperAlly.visible')); ok = await wait("document.getElementById('use').textContent.includes('Send the Reaper')&&!document.getElementById('use').hidden"); check(f'{name}: prompt to send it', ok, await pg.evaluate("document.getElementById('use').textContent"))
    n = await pg.evaluate('__t.tags.blinded.length'); await pg.evaluate("document.getElementById('use').click()"); await wait('__t.reaperAlly.busy', 4000); await pg.wait_for_timeout(700); await shot('send')
    check(f'{name}: a W4TCHERS camera goes blind', await wait(f'__t.tags.blinded.length==={n + 1}')); await pg.wait_for_timeout(500); await shot('blind')
    check(f'{name}: the patrol drone can be jammed', await pg.evaluate("typeof __t.port.drones.stun==='function'"))
    # and it all survives a reload
    await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=120000)
    check(f'{name}: teeth and blind cameras survive a reload', await pg.evaluate(f'__t.foundTeeth.state.visits===3&&__t.foundTeeth.state.found.length===12&&__t.tags.blinded.length==={n + 1}')); await pg.context.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []
        await run(b, 'phone', {'width': 390, 'height': 844}, errs); await run(b, 'desktop', {'width': 1280, 'height': 800}, errs)
        check('no script errors', not errs, errs[:4]); await b.close()
    print(f"\n{'ALL PASSED' if not P.fails else str(len(P.fails)) + ' FAILED: ' + ', '.join(P.fails)}"); sys.exit(1 if P.fails else 0)
if __name__ == '__main__': asyncio.run(main())
