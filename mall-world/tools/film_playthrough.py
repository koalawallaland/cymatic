"""Films a full playthrough preview of Mall World with the frame-stepping clock (see film.py).

Written 22 Dec 2026 for KT's "full playthrough demo preview": the way down (the dream dive that opens the game the
first time), the morning at home, walking Boba, tagging the walls and
blinding a W4TCHER, salvaging drone parts and building the scout, then a tour of the mall after closing and the places beyond it,
Kingyo Hall and Sky Node, the coast, home again, and the Resonance map.

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 mall-world/tools/film_playthrough.py

OUT sets the video path (default /tmp/mall-world-playthrough.mp4); STILLS=1 takes a frame a second and no video, to
check framing first. ONLY=name,name films just those scenes' groups, in the order of GROUPS below.
The Backrooms and Hillsdale pages are not in it: they don't have the film clock yet.
"""
import asyncio, json, math, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'tests')]; sys.argv = [sys.argv[0]]
import film, quest_log
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/tmp/mall-world-playthrough.mp4'); STILLS = os.environ.get('STILLS')
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))
if STILLS: film.FPS = 1
PINK, LIME, LILAC = (255, 20, 147), (216, 255, 62), (230, 212, 247)
GX, SX = 2200, 12000
CLEAN = '#objective,#use,#hint,[role=status]:not(#zone){opacity:0!important}'   # a clean frame: no quest line, prompt or toast
TAGS = {"tags": [{"k": "kt", "c": "hotpink", "p": [864.4, 1.6, 5.25], "n": [0, 0, 1], "r": .02, "s": 1},
                 {"k": "perception", "c": "chartreuse", "p": [871.2, 1.6, 5.25], "n": [0, 0, 1], "r": .03, "s": .9},
                 {"k": "ekoalat", "c": "lilac", "p": [873.4, 2.4, 5.25], "n": [0, 0, 1], "r": -.02, "s": .9}], "blind": [], "blindPaint": {}}


def want(group): return not ONLY or group in ONLY


def look(x, z, lx, ly, lz):
    dx, dy, dz = lx - x, ly - 1.6, lz - z
    return math.atan2(-dx, -dz), max(-1.3, min(1.3, math.atan2(dy, math.hypot(dx, dz))))


async def until(f, cond, seconds):
    for _ in range(round(seconds * 10)):
        if await f.pg.evaluate(cond): return True
        await f.skip(.1)
    return False


async def go(f, place, settle=4.0):
    """Travel with the place picker, as a player would, and let a lazily built place finish building."""
    await f.pg.evaluate("d=>{const s=document.getElementById('destination');s.value=d;s.dispatchEvent(new Event('change'))}", place)
    for _ in range(round(settle / .5)):
        await f.pg.wait_for_timeout(500); await f.skip(.5)
    return await f.pg.evaluate("[__t.player.pos.x,__t.player.pos.z]")


async def tour(f, place, quarter, caption, sub=None, seconds=2.8):
    """Arrive at a place, face one of the four directions checked on the contact sheet, and walk in."""
    x, z = await go(f, place)
    f.scene(place, caption, sub)
    await f.stand(x, z, quarter * math.pi / 2, .02); await f.walk(seconds)


async def chore(f, x, z, label):
    try: await f.at(x, z, label); await f.use()
    except RuntimeError: return   # already done, or the prompt moved
    for _ in range(15): await f.pg.evaluate('__vclock.step(33.3)')   # off camera: let the game take the press (prompts update on frames)


DIVE = [  # (start s, seconds, caption, sub): moments of dive.html's one clock (see AT in dive.js)
    (2.0, 4.5, 'THE WAY DOWN', 'through the arches'), (15.5, 5.0, 'ONTO THE WHALE SHARK', None),
    (27.0, 4.5, 'A SEA OF JELLYFISH', 'brush one and it rings'), (45.0, 4.0, 'THREE MAGENTA RIMS', None),
    (56.0, 4.0, 'DOWN AN ATRIUM WITH NO FLOOR', None), (81.0, 4.5, 'OPEN YOUR EYES', None)]


async def dive(b):
    """The way down: dive.html held (?hold), moved on its own clock with __dive.step and drawn once per frame."""
    ctx, pg, errors = await quest_log.start(b, "localStorage.setItem('mw-quiet','1');", desktop=True)
    await pg.set_viewport_size({'width': film.W, 'height': film.H})
    await pg.goto(quest_log.BASE.replace('index.html', '').rstrip('/') + '/dive.html?hold', wait_until='domcontentloaded')
    await pg.wait_for_function('window.__dive && document.body.classList.contains("ready")', polling=200, timeout=120000)
    await pg.add_style_tag(content='#bar,#hint,#title,#ask,#again{opacity:0!important}')   # a clean frame: no buttons or steering hint
    f = film.Film(pg)
    for start, seconds, caption, sub in DIVE:
        await pg.evaluate('t=>__dive.seek(t)', start); await pg.wait_for_timeout(400)
        f.scene('dive%02d' % round(start), caption, sub)
        for _ in range(max(1, round(seconds * film.FPS))):
            await pg.evaluate('h=>{if(!__dive.S.done){__dive.step(h)};__dive.draw()}', 1 / film.FPS)
            await pg.screenshot(path=os.path.join(f.dir, '%04d.jpg' % f.n), type='jpeg', quality=92); f.n += 1
    s = f.scenes; await ctx.close(); return s, errors


async def morning(b):
    """Home in the morning, the walk with Boba, the walls and the watchers."""
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-tags-v1',%s);localStorage.setItem('mw-tags-v1-pick','camgirls');" % json.dumps(json.dumps(TAGS)))
    await pg.add_style_tag(content=CLEAN)
    f.scene('wake', 'WAKE UP', 'Koalawallaland · a normal morning')
    await f.stand(869.0, 3.6, *look(869.0, 3.6, 870, 1.8, -4)); await f.frames(1.2); await f.walk(1.6)
    f.scene('radio', 'THE MORNING', 'radio on · water · garden · shoes')
    await f.at(873.6, 2.2, 'Turn on the radio'); await f.frames(.5); await f.use(); await f.frames(1.6)
    await chore(f, 864.2, -1.55, 'water purifier'); await chore(f, 864.2, -2.7, 'Switch on the garden'); await chore(f, 864.6, 4.0, 'Put on your shoes')
    await f.at(866, 4.3, 'Take Boba out'); await f.use(); await f.skip(3)
    f.scene('street', 'WALK BOBA', 'and tag the walls · hot pink · chartreuse · lilac')
    await f.stand(859.5, 7.0, -math.pi / 2 + .35, .05); await f.walk(5.0)
    f.scene('watcher', 'BLIND THE W4TCHERS', 'the watched watch back')
    await f.stand(866.8, 7.4, 0, .7); await f.frames(.6); await f.use(); await f.frames(2.4)
    f.scene('tag', 'WE ARE ALL CAM GIRLS')
    await f.stand(868.0, 6.7, 0, .02); await f.frames(.3); await f.use(); await f.frames(.6); await f.walk(1.4, 'KeyS')
    try: await bench(f)
    except Exception as e: print('bench skipped:', str(e)[:120])
    s = f.scenes; await ctx.close(); return s, errors


async def bench(f):
    """The salvage trays by the kerb, home to the desk, and the scout built on the 3D workbench (as film_bench.py does)."""
    pg = f.pg
    async def step(n): 
        for _ in range(n): await pg.evaluate('__vclock.step(33.3)')
    f.scene('trays', 'SALVAGE THE TRAYS', 'drone parts left by the kerb')
    await f.stand(866.0, 6.85, math.pi, .05); await f.at(870.1, 6.85, 'Mechanical tray'); await f.frames(.4); await f.use(); await f.frames(1.4)
    for x, label in [(876.5, 'Electronics recycling box'), (882.3, 'Optics and radio tray')]: await chore(f, x, 6.85, label)
    await pg.evaluate("__t.player.pos.set(885.5,1.6,7.5)")
    for _ in range(200):
        if await pg.evaluate("__t.morning.walkStage===2"): break
        await step(3)
    await chore(f, 866, 6.1, 'Head home'); await chore(f, 872.7, 3.23, 'Sit at your desk')
    await pg.keyboard.press('o'); await step(10); await pg.click('[data-tab=drone]'); await step(5)
    await pg.get_by_role('button', name='Open salvage boxes · 3D workbench').click()
    for _ in range(600):
        await step(1)
        if await pg.locator('.db-view canvas').count() and await pg.locator('.db-view canvas').is_visible(): break
    await step(20); view = pg.locator('.db-view'); await view.scroll_into_view_if_needed()
    f.scene('bench', 'BUILD A SCOUT DRONE', 'open the salvage · seat each part')
    await f.frames(.6); await pg.locator('.db-card summary').click(); await f.frames(.4)
    for i in range(3): await pg.click(f'[data-box="{i}"]'); await view.scroll_into_view_if_needed(); await f.frames(.5)
    for idx, mount in enumerate(['Build mat', 'Arm ends']):   # seat the first parts as a player does: pick, mount, dry fit
        try:
            await pg.click(f'[data-part="{idx}"]', timeout=4000); await f.frames(.3)
            await pg.evaluate("m=>{const s=document.querySelector('.db-slot');s.value=m;s.dispatchEvent(new Event('change'))}", mount); await f.frames(.2)
            await pg.click('.db-dry', timeout=4000); await view.scroll_into_view_if_needed(); await f.frames(.7)
            if idx == 1:
                for _ in range(4): await pg.click('.db-driver button', timeout=4000); await f.frames(.35)
        except Exception as e: print('part', idx, 'skipped:', str(e)[:80]); await f.frames(.4)


async def limbo(b):
    """The slip into limbo, the drones, then the mall after closing and everywhere it leads."""
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'parts',got:['inverter']}));")
    await pg.add_style_tag(content=CLEAN)
    await pg.add_style_tag(content='#vn,#premium-hud,#drone-toast{opacity:0!important}')   # the tour skips the dialogue box and pop-ups
    await until(f, "__t.morning.phase==='limbo'", 12)
    if want('tour'):
        await tour(f, 'atrium', 0, 'THE MALL AFTER CLOSING', 'the atrium · stream desk · keycap creatures')
        await tour(f, 'hotel', 3, 'HOTEL LOBBY')
        await tour(f, 'toilets', 0, 'TOILET WORLD')
        await tour(f, 'premium', 1, 'MALL WORLD PREMIUM™', 'complimentary trial · full privacy included')
        await tour(f, 'tokyo', 2, 'TOKYO', 'the night gallery and observation lounge')
    if want('kingyo'):
        await go(f, 'goldfish', 1.0); await until(f, "!!(__t.kingyo && __t.kingyo.built && __t.kingyo.ready)", 60); await f.skip(1.5)
        f.scene('kingyo', 'KINGYO HALL · 8F', 'a goldfish museum at the top of the escalator')
        await f.stand(GX, -3.5, 0, .22); await f.walk(3.0)
        f.scene('prism', 'FEED THE PRISM TANK')
        await f.stand(GX + 3.4, -32.2, look(3.4, -32.2, 0, 1.6, -40)[0], .1); await f.frames(.5); await f.use(); await f.frames(2.6)
        f.scene('bamboo', 'THE BAMBOO SPIRAL')
        await f.stand(GX - .2, -70.0, look(-.2, -70.0, -1.2, 1.6, -79)[0], .05); await f.walk(2.6)
    if want('skynode'):
        await pg.evaluate("(()=>{const s=document.getElementById('destination');s.value='skynode';s.dispatchEvent(new Event('change'))})()")
        await until(f, "!!(__t.skynode && __t.skynode.riding)", 60)
        f.scene('lift', 'SKY NODE · 45F', 'a gallery 200 m over the city')
        await f.frames(2.4); await until(f, "__t.skynode.hall.lift.state==='open'", 60)
        f.scene('panels', 'THE PANEL WALL', 'every panel is a transmission')
        await f.stand(SX + 2.5, -17, *look(2.5, -17, -9, 4.2, -34)); await f.walk(2.4)
        f.scene('send', 'SEND A SIGNAL')
        await f.stand(SX, -55.9, *look(0, -55.9, 0, 1.0, -57)); await f.frames(.3); await f.use(); await f.frames(.5)
        await f.stand(SX + 3.2, -45.5, *look(3.2, -45.5, 0, 4.4, -58)); await f.frames(2.4)
        f.scene('answer', 'SOMETHING ANSWERS')
        await until(f, "__t.skynode.hall.control.st.replies>=1", 20)
        await f.stand(SX - 6.5, -46.5, *look(-6.5, -46.5, 0, 3.2, -60)); await f.frames(2.4)
        f.scene('window', 'THE WINDOW')
        await f.stand(SX, -146.5, *look(0, -146.5, 0, -40, -260)); await f.frames(2.0)
    if want('coast'):
        await tour(f, 'airport', 0, 'SUNSET TERMINAL', 'gate 22 · boarding')
        await tour(f, 'aircraft', 0, 'FLIGHT 220')
        await tour(f, 'standard', 0, 'THE STANDARD', 'rooftop · downtown LA')
        await tour(f, 'delgrounds', 0, 'THE DEL', 'grounds and beach')
        await tour(f, 'catalina', 2, 'CATALINA · AVALON')
        await tour(f, 'belmont', 0, 'MISSION BEACH', 'Belmont Park · coastal flood warning')
        await tour(f, 'plaza', 0, 'THE PLAZA', 'concourse escalator · shops · food court')
        await tour(f, 'condo', 0, 'HOME AGAIN', 'Koalawallaland · my place')
    if want('map'):
        await pg.evaluate("document.getElementById('atlas-open').click()")
        for _ in range(200):
            if await pg.evaluate("document.getElementById('atlas').open && document.getElementById('atlas').dataset.streets==='loaded'"): break
            await pg.wait_for_timeout(150)
        await pg.evaluate("(()=>{const s=document.getElementById('atlas-sound');if(s){s.checked=false;s.dispatchEvent(new Event('change'))}})()")
        f.scene('map', 'THE RESONANCE MAP', 'tune a frequency · travel there')
        lo = await pg.evaluate("+document.getElementById('atlas-tune').min"); hi = await pg.evaluate("+document.getElementById('atlas-tune').max")
        async def sweep(i):
            n = round(3.2 * film.FPS); v = lo + (hi - lo) * (.15 + .7 * i / max(1, n - 1))
            await pg.evaluate("v=>{const t=document.getElementById('atlas-tune');t.value=v;t.dispatchEvent(new Event('input'))}", v)
        await f.frames(3.2, sweep)
    s = f.scenes; await ctx.close(); return s, errors


async def pools(b):
    """Down the plaza escalator, through the food court and into the Poolrooms, all one mall; then the dash."""
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));")
    await pg.add_style_tag(content=CLEAN + '#vn,#drone-toast,#tag-kit{opacity:0!important}')
    f.scene('plaza', 'DOWN THE ESCALATOR', 'the plaza · running since 1972')
    await f.stand(708, -226.5, 0, -.12); await f.walk(1.6)
    await f.at(708, -231.5, 'Ride the escalator down'); await f.use(); await pg.wait_for_timeout(2500); await f.skip(1)
    f.scene('food', 'THE LOWER CONCOURSE', 'shops · food court · this way to the pools')
    await f.stand(692.5, -341.8, -math.pi / 2, 0); await f.walk(3.4)
    f.scene('pools', 'POOLROOMS', 'part of the mall now · water still running')
    await f.stand(708.2, -339.2, -1.32, -.04); await f.walk(3.2)
    f.scene('dash', 'DASH · SPRINT', 'shift to dash · hold to run')
    await f.stand(711.5, -335.6, -math.pi / 2, -.08); await pg.keyboard.down('KeyW'); await f.frames(.5)
    for _ in range(2): await pg.keyboard.press('ShiftLeft'); await f.frames(.42)
    await pg.keyboard.down('ShiftLeft'); await f.frames(1.5); await pg.keyboard.up('ShiftLeft'); await pg.keyboard.up('KeyW'); await f.frames(.5)
    s = f.scenes; await ctx.close(); return s, errors


async def drones(b):
    """Stray drones in limbo: befriend the scout, then see the mall through it."""
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'parts',got:['inverter']}));")
    await pg.add_style_tag(content='#objective,#use,#hint{opacity:0!important}'); await until(f, "__t.morning.phase==='limbo'", 12)
    f.scene('scout', 'BEFRIEND DRONES IN LIMBO', 'scout · hauler · jammer')
    await f.stand(7.6, 20.4, -.95, .02); await f.walk(.9); await pg.keyboard.press('KeyF'); await f.frames(2.0)
    f.scene('dronecam', 'DRONE CAM', 'see the mall from above'); await f.stand(3, 17.5, .2, 0); await pg.keyboard.press('KeyX'); await f.walk(3.0)
    s = f.scenes; await ctx.close(); return s, errors


async def slip(b):
    """The slip into limbo, as the cutscene plays it (automated browsers normally skip cutscenes, so say we aren't one)."""
    ctx, pg, errors, f = await film.open_game(b, "Object.defineProperty(navigator,'webdriver',{get:()=>false});localStorage.setItem('mw-opening',JSON.stringify({step:'parts',got:['inverter']}));")
    await pg.evaluate("(async()=>{const m=await import('@mall/dream-cutscene');__t.player.pos.set(869,1.6,3.2);__t.director.play('limbo-film',m.limboScene({player:__t.player}))})()"); await pg.wait_for_timeout(300)
    f.scene('limbo', None)
    for _ in range(18 * film.FPS):
        await f.frames(1 / film.FPS)
        if f.n > film.FPS and not await pg.evaluate("document.body.classList.contains('mw-cut')"): break
    s = f.scenes; await ctx.close(); return s, errors


async def shrine(b):
    """The Pink Shrine and its ghost deer."""
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-shrine-seen','1');localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));")
    await pg.add_style_tag(content=CLEAN + '#shrine-frame{display:none}')
    await go(f, 'shrine', 1.0); await until(f, "!!(__t.shrine && __t.shrine.ready)", 60); await f.skip(1.5); NX = -9000
    f.scene('shrine', 'THE PINK SHRINE', 'always spring · nothing follows you here')
    await f.stand(NX, 5, 0, .04); await f.walk(3.0)
    f.scene('pagoda', 'THROUGH THE BLOSSOM')
    await f.stand(NX + 5.5, -31, *look(5.5, -31, 0, 7, -52)); await f.frames(2.6)
    await pg.keyboard.press('KeyV'); await f.skip(.3)   # first person, so she isn't in the way
    f.scene('deer', 'GHOST DEER', 'the third eye follows you')
    await pg.evaluate("(()=>{const d=__t.shrine.place.deer[0];d.g.position.set(-5,0,-14);d.heading=.2;d.goal=[2,-15];d.home=[-2,-14];d.wait=0})()")
    await f.stand(NX - 3.2, -10.6, *look(-3.2, -10.6, -3.4, 1.1, -14)); await f.frames(2.6)
    f.scene('bow', 'BOW · THEY BOW BACK')
    d = await pg.evaluate("(()=>{const d=__t.shrine.place.deer[0];d.wait=9;const p=d.g.position;return [p.x,p.z,Math.cos(d.heading),-Math.sin(d.heading)]})()")
    x, z = d[0] + d[2] * 2.1, d[1] + d[3] * 2.1;
    await f.stand(NX + x, z, *look(x, z, d[0] + d[2] * .4, 1.2, d[1] + d[3] * .4)); await f.frames(2.2); await pg.evaluate("__t.shrine.act('deer0')"); await f.frames(2.2)
    s = f.scenes; await ctx.close(); return s, errors


async def chase(b, css=''):
    """The Reaper chase page, on its own frame clock (?film), wide."""
    ctx, pg, errors = await quest_log.start(b, '', desktop=True); await pg.set_viewport_size({'width': film.W, 'height': film.H})
    await pg.goto(quest_log.BASE.replace('index.html', '').rstrip('/') + '/reaper-chase.html?film', wait_until='load')
    await pg.wait_for_function('!!(window.__chase&&window.__step)', polling=300, timeout=120000)
    if css: await pg.add_style_tag(content=css)
    ev = pg.evaluate; f = film.Film(pg)
    async def frames(sec, each=None, shoot=True):
        for i in range(round(sec * film.FPS)):
            if each and await each(i) is False: return
            await ev('__step(%f)' % (1000 / film.FPS))
            if shoot: await pg.screenshot(path=os.path.join(f.dir, '%04d.jpg' % f.n), type='jpeg', quality=92); f.n += 1
    async def until_(js, sec, each=None, shoot=True):
        async def g(i):
            if each: await each(i)
            return bool(await ev(js))
        await frames(sec, g, shoot)
    for _ in range(20): await ev('__step(33)')
    await pg.evaluate("document.getElementById('go').click()"); await frames(7.3, shoot=False); await ev('__chase.god(true)')
    async def hunt(i):
        x = await ev('__chase.camX()')
        if x is not None: await ev(f'__chase.steer({x})')
        s = await ev('__chase()')
        if s['target'] is not None and s['mode'] == 'play': await ev('__chase.charge();__chase.fire()')
    f.scene('drive', 'THE DRIVE TO THE MALL', 'flash the cameras before they lock on'); await until_('__chase().cams<2', 5, hunt); await frames(.6)
    await ev('__chase.cams(5)'); await frames(1.0, shoot=False); await until_('__chase().cams<6', 12, hunt, shoot=False)
    f.scene('reaper', None); await until_("!(__chase().act===2&&__chase().mode==='play')", 12)
    f.scene('reaper2', None); await ev('__chase.boost(true)'); await frames(2.0); await ev('__chase.boost(false)'); await ev('__chase.gap(.17)'); await until_("__chase().reaper!=='strike'", 3); await frames(.8)
    s = f.scenes; await ctx.close(); return s, errors


# Every group, in the order it plays. `limbo` films several at once from one visit.
GROUPS = [('dive', dive), ('morning', morning), ('slip', slip), ('drones', drones), ('tour', limbo), ('pools', pools), ('kingyo', limbo), ('skynode', limbo), ('shrine', shrine), ('chase', chase), ('coast', limbo), ('map', limbo)]


async def record(b, groups=GROUPS):
    """Film the groups in order. Returns the scenes and any page errors."""
    global want
    scenes, errors = [], []
    for name, fn in groups:
        if ONLY and name not in ONLY: continue
        want = lambda g, name=name: g == name
        print('filming', name, flush=True); s, e = await fn(b); errors += e
        moved = []   # each visit numbers its folders from 0, so give the group its own
        for d, cap, sub in s:
            to = os.path.join(film.WORK, 'g%02d-%s' % (len(scenes) + len(moved), os.path.basename(d))); shutil.rmtree(to, ignore_errors=True); os.rename(d, to); moved.append((to, cap, sub))
        scenes += moved
    return scenes, errors


async def main():
    shutil.rmtree(film.WORK, ignore_errors=True); os.makedirs(film.WORK)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS); scenes, errors = await record(b); await b.close()
    if STILLS: print('stills in', film.WORK, 'page errors:', errors[:3]); return
    film.render(scenes, OUT, title=[('MALL WORLD', 150, PINK), ('AFTER CLOSING', 56, LIME), ('a playthrough', 34, LILAC)],
                end=[('MALL WORLD', 96, PINK), ('AFTER CLOSING', 44, LIME), ('koalawallaland.github.io/cymatic', 36, LILAC)])
    print('wrote', OUT, 'page errors:', errors[:3])

if __name__ == '__main__':
    asyncio.run(main())
