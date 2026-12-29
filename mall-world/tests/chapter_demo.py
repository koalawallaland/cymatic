"""Same-tab continuity check from a post-blackout save, on desktop and touch sizes.
The chase jumps to its final act; existing reaper_chase.py covers all four. The trail
and all eight shrine locks use the actual player controls and inspect state read-only.
"""
import asyncio, os, re
from pathlib import Path
from playwright.async_api import async_playwright
from spores import routes
from quest_log import ARGS

OUT = Path(os.environ.get('SHOTS','/tmp/mw-chapter-shots'))
BASE = 'http://127.0.0.1:8769/mall-world/'
KEY = 'mw-chapter-demo-v1'


async def run(browser, mobile):
    name = 'touch' if mobile else 'desktop'
    context = await browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},
                                         has_touch=mobile, is_mobile=mobile, reduced_motion='reduce')
    # Instrument the real URL without altering the game or handoff links.
    await context.route(re.compile(r'https://(?!cdn\.jsdelivr\.net)'), lambda r: r.abort())
    await routes(context)
    await context.add_init_script("""try {
      const u=new URL(location.href);
      if (u.origin==='http://127.0.0.1:8769' && !sessionStorage.getItem('chapter-seeded')) {
        localStorage.setItem('mw-opening',JSON.stringify({step:'powered',got:['inverter','cable','fuse']}));
        localStorage.setItem('mw-lantern-lane-v1',JSON.stringify({version:1,restored:true}));   // the scout has found the mall (drones first)
        sessionStorage.setItem('chapter-seeded','1');
      }
      if(u.searchParams.get('chapter')==='1'){
        u.searchParams.set('test','1');u.searchParams.set('debug','1');
        history.replaceState(null,'',u.href);
      }
    } catch {}""")
    if not mobile:
        await context.add_init_script("""let ptr=null;Object.defineProperty(document,'pointerLockElement',{get:()=>ptr});
        HTMLElement.prototype.requestPointerLock=function(){ptr=this;document.dispatchEvent(new Event('pointerlockchange'));return Promise.resolve()};
        document.exitPointerLock=()=>{ptr=null;document.dispatchEvent(new Event('pointerlockchange'))};""")
    if os.environ.get('THREE_DIR'):   # no CDN here: serve three.js and its friends from node_modules
        mods = os.path.dirname(os.environ['THREE_DIR'])
        async def npm(r):
            m = re.search(r'/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); path = m and os.path.join(mods, m.group(1), m.group(2).split('?')[0])
            await (r.fulfill(path=path, content_type='text/javascript') if path and os.path.exists(path) else r.abort())
        await context.route(re.compile(r'cdn\.jsdelivr\.net/npm/'), npm)
    pg = await context.new_page()
    errors = []
    pg.on('pageerror',lambda e: errors.append(str(e)))
    async def shot(beat): await pg.screenshot(path=OUT/f'{name}-{beat}.png')
    async def wait(expr,timeout=45000): await pg.wait_for_function(expr,timeout=timeout,polling=150)
    async def saved(beat): assert await pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).beat") == beat
    await pg.goto(BASE+'index.html?debug',wait_until='domcontentloaded',timeout=90000)
    await wait("window.__t && !document.getElementById('enter').disabled",120000)
    await pg.click('#enter')
    await wait('__t.player.locked')
    await pg.evaluate("""async () => {
      const {STREET}=await import('@mall/dream-street'); const p=__t.player;
      p.pos.set(STREET.carSpot[0], 1.6, STREET.carSpot[1]+2.2); p.vel.set(0,0,0);
    }""")
    await pg.wait_for_timeout(1200)
    print(name, 'at car', await pg.evaluate("({use:document.getElementById('use')?.textContent, hidden:document.getElementById('use')?.hidden, car:__t.player.pos.toArray(), phase:__t.morning.phase, step:__t.morning.step, locked:__t.player.locked})"), flush=True)
    await pg.get_by_role('button',name=re.compile('Drive to the mall')).wait_for(timeout=25000)
    await shot('departure')
    if mobile: await pg.get_by_role('button',name='Drive to the mall').tap()
    else: await pg.keyboard.press('e')
    await pg.wait_for_url(re.compile(r'reaper-chase\.html.*chapter=1'),wait_until='commit',timeout=90000)
    await saved('drive'); print(name, 'in chase', flush=True)
    await wait('window.__chase')
    await pg.evaluate("__chase.act(4);__chase.god(true);__chase.alignReaper();__chase.channel(.99);__chase.hold(true)")
    await wait("(__chase.alignReaper(),__chase().mode==='cine')")
    await pg.evaluate('__chase.skip()')
    await wait('__chase().won')
    await saved('daycare'); print(name, 'chase clear', flush=True)
    await shot('reaper-clear')
    # The next beat remains reachable if this page closes between the win and clicking Continue.
    await pg.reload(wait_until='domcontentloaded',timeout=90000)
    await pg.get_by_role('link',name='Resume Chapter I · Sonny’s Daycare').click()
    await pg.wait_for_url(re.compile(r'daycare\.html.*chapter=1'),wait_until='commit',timeout=90000)
    await wait("window.__day && !document.getElementById('walkIn').hidden",120000)
    await pg.click('#walkIn'); await pg.click('#drop button'); await shot('sonny-safe'); await saved('lower'); print(name, 'Sonny is safe', flush=True)
    await pg.get_by_role('link',name='Into the mall').click()
    # under the mall (kudos_signal.py plays all of it on foot): stand at the pool, catch the signal, hear him out
    await pg.get_by_role('button',name='Go in').wait_for(timeout=120000); await wait('window.__t && __t.signal',60000) if 'debug' in pg.url else None
    if 'debug' not in pg.url: await pg.goto(pg.url+'&debug',wait_until='commit'); await pg.get_by_role('button',name='Go in').wait_for(timeout=120000); await wait('window.__t && __t.signal',60000)
    await pg.get_by_role('button',name='Go in').click(); await pg.evaluate("__t.player.pos.set(715,1.6,-335.1)")
    async def press(match, secs=60):
        await wait(f"!document.getElementById('use').hidden && /{match}/.test(document.getElementById('use').textContent)",secs*1000); await pg.evaluate("document.getElementById('use').click()"); await pg.wait_for_timeout(350)
    await press('Send the scout up')
    for k in range(3): await wait('__t.signal.clear>.76',60000); await pg.evaluate("document.getElementById('use').click()"); await pg.wait_for_timeout(900)
    for _ in range(12):
        if await pg.evaluate('__t.signal.met'): break
        await press('Keep talking|I will')
    await shot('kudos'); await pg.evaluate("__t.player.pos.set(717.9,1.6,-335.9)"); await press('Follow the mushrooms'); await saved('trail'); print(name, 'reached Kudos', flush=True)
    await pg.wait_for_url(re.compile(r'mushroom-trail/.*chapter=1'),wait_until='commit',timeout=90000)
    await wait("window.__spores && !document.getElementById('start').disabled",90000)
    await pg.click('#start'); await pg.click('#auto')
    await pg.wait_for_selector('#spore-play',timeout=240000)
    assert await pg.locator('#arrival .next').is_hidden()
    for round_no in (0,1):
        await wait(f'__spores.turn && __spores.round==={round_no}')
        for i in await pg.evaluate('__spores.tune'):
            await pg.click(f'#spore-play .pads button:nth-child({i+1})')
    link = pg.get_by_role('link',name='Someone is at the other end')
    await link.wait_for()
    await saved('other'); await shot('trail-clear')
    await link.click()
    # Kudos's half has its own test (other_end.py); here only the way through it is checked
    await pg.wait_for_url(re.compile(r'other-end\.html.*chapter=1'),wait_until='commit',timeout=90000)
    await pg.wait_for_function('document.documentElement.dataset.ready',timeout=180000)
    await pg.click('#begin')
    for _ in range(4): await pg.click('#skip')   # the walk, the caps, the line, the ending
    link = pg.locator('#next'); await link.wait_for(timeout=120000)
    await saved('shrine')
    await link.click()
    await pg.wait_for_url(re.compile(r'angel-machine\.html.*chapter=1'),wait_until='commit',timeout=90000)
    await wait('window.__angel')
    if await pg.locator('#introGo').is_visible(): await pg.click('#introGo')
    for lock in range(1,9):
        state = await pg.evaluate('__angel()'); assert state['level']==lock
        await pg.evaluate("""state => {
          state.target.forEach((note,i) => {
            if(!state.locked[i]) for(let j=0;j<=note;j++) document.querySelector('.key[data-i="'+i+'"]').click();
          });
          document.getElementById('ring').click();
        }""", state)
        await wait("__angel().state==='won'")
        if lock<8: await pg.locator('#cardA').evaluate('el=>el.click()')
    await pg.get_by_role('link',name='Return to the atrium').wait_for()
    await saved('return'); await shot('shrine-clear')
    await pg.get_by_role('link',name='Return to the atrium').click(timeout=90000)
    await pg.get_by_role('button',name='Step into the atrium').wait_for(timeout=120000)
    await saved('complete'); await shot('atrium')
    p = await pg.evaluate("JSON.parse(localStorage.getItem('mw-where'))")
    assert abs(p['x'])<2 and abs(p['z']-16)<2,p
    await pg.reload(wait_until='domcontentloaded',timeout=90000)
    await wait("!document.getElementById('enter').disabled")
    await saved('complete')
    assert await pg.evaluate("JSON.parse(localStorage.getItem('mallworld-progress')).angelBoss === 'defeated' && JSON.parse(localStorage.getItem('mw-spores')).awake")
    assert await pg.evaluate("JSON.parse(localStorage.getItem('mw-opening')).got.join(',')")== 'inverter,cable,fuse'
    assert len(context.pages)==1 and not errors, errors
    print(f'PASS {name}: departure, chase win/reload, all cap notes, all 8 locks, atrium return/reload; one tab',flush=True)
    await context.close()


async def main():
    OUT.mkdir(exist_ok=True, parents=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=ARGS)
        for size in (False,True):
            if os.environ.get('ONLY') and os.environ['ONLY']!=('touch' if size else 'desktop'): continue
            await run(browser,size)
        await browser.close()

if __name__=='__main__': asyncio.run(main())
