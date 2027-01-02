"""KT plays Mall World: every scene in story order with KT on facecam (KT, 27 Dec 2026).

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 mall-world/tools/film_kt_plays.py

Films what film_highlights.py and film_playthrough.py do not (the Event, the guards, Gate 0, the Angel Machine, the call, Kudos's side, Flight 222), takes the
rest from those two, then lays KT's facecam, her lines and the music over it. Finished groups are kept in WORK, so a
stopped run goes on where it left off; delete a group's .json to film it again. FILM=0 only puts the video together.
Her moves and lines are scripted. The facecam is KT Live's own 3D model, with her jacket zipped.
"""
import asyncio, base64, hashlib, json, math, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'tests')]; sys.argv = [sys.argv[0]]
import film, quest_log, film_highlights as hl, film_playthrough as pt
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/tmp/kt-plays.mp4'); WORK = os.environ.get('WORK', '/tmp/ktp'); HIGH = os.environ.get('HIGHLIGHTS', '/tmp/mw-highlights'); MUSIC = os.path.join(HERE, '..', 'media', 'kt-plays-music.m4a')
pt.CLEAN += '#zone,#hud,#hud *,button{opacity:0!important}'   # the place's own label and buttons, under our captions
film.FPS = 1 if os.environ.get('STILLS') else 24; hl.film.FPS = film.FPS; hl.SUB = 24 if film.FPS == 1 else 1
W, H = film.W, film.H

async def event(b):
    ctx, pg, errors, f = await film.open_game(b, "Object.defineProperty(navigator,'webdriver',{get:()=>false});localStorage.setItem('mw-quiet','0');localStorage.setItem('mw-cut',JSON.stringify([]));")
    await pg.add_style_tag(content=hl.BARE); await pg.evaluate(hl.KEEP); await pg.evaluate("void(document.getElementById('dream-quiet').checked=false)")
    await pg.evaluate('void(__t.director.skip())'); await f.stand(874.6, 3.0, 1.57); await f.skip(.7); await pg.evaluate('__t.morning.startEvent()'); await f.skip(2.6)
    f.scene('event', 'THE EVENT', 'the grid goes down')
    for _ in range(round(8.4 * film.FPS)):
        for _ in range(hl.SUB): await pg.evaluate('__vclock.step(%f)' % (1000 / film.FPS / hl.SUB))
        await pg.screenshot(path=os.path.join(f.dir, '%04d.jpg' % f.n), type='jpeg', quality=92); f.n += 1
    s = f.scenes; await ctx.close(); return s, errors

async def guards(b):
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-depths',JSON.stringify({arrived:true,exits:3,ended:true}));")
    await pg.add_style_tag(content=hl.BARE); await pg.evaluate(hl.KEEP)
    await f.stand(690, -308, 0); await f.skip(.3); await pg.wait_for_function('__t.pursuit.level && __t.pursuit.level.guards.length===3', timeout=60000, polling=200)
    put = "([z,mode])=>void Object.assign(__t.pursuit.level.guards[0],{x:690.6,z,yaw:0,mode,t:0,see:0,path:[],pathAt:-9,wait:0,goal:null,last:[__t.player.pos.x,__t.player.pos.z],since:0,speed:mode==='chase'?4:0,blind:0})"
    await pg.evaluate('__t.pursuit.level.watcher.blind=999'); await f.stand(690, -318, 0, -.02); await pg.evaluate(put, [-326, 'patrol'])
    f.scene('guards', 'YOU’RE BEING FOLLOWED', 'guards on the lower floor'); await f.frames(2)
    # he runs at her and she runs toward us, with him behind her
    await pg.evaluate(put, [-325.5, 'chase']); await pg.keyboard.down('ShiftLeft'); await f.walk(2, 'KeyS'); await pg.keyboard.up('ShiftLeft')
    s = f.scenes; await ctx.close(); return s, errors

async def gate0(b):
    ctx, pg, errors, f = await hl.page(b, 'heist.html?debug', '!!window.__heist')
    await pg.evaluate("window.__heistHold=1;__heist.step(2)"); await pg.click('#start', force=True); await pg.evaluate('__heist.step(10)'); await pg.evaluate(hl.KEEP); await pg.wait_for_timeout(300)
    await pg.evaluate("__heist.put(16.6,25.4,0);__heist.view.yaw=.3;__heist.view.pitch=-.12;__heist.touch.crouch=true;__heist.step(20)"); f.scene('gate0', 'GATE 0', 'a quiet little heist')
    await pg.keyboard.down('w'); await hl.roll(f, 3.4, '__heist.w.guards.forEach(g=>g.sus=0);__heist.tick(h)'); await pg.keyboard.up('w'); s = f.scenes; await ctx.close(); return s, errors

async def angel(b):
    ctx, pg, errors, f = await hl.page(b, 'angel-machine.html?test', '!!window.__angel')
    await pg.wait_for_timeout(2500); await pg.add_style_tag(content='#stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-height:none!important;border-radius:0!important;z-index:999!important}'); await pg.wait_for_timeout(1200)
    await pg.evaluate("()=>{const g=document.getElementById('introGo');g&&g.click()}"); await pg.evaluate("()=>{for(let e=document.getElementById('stage').parentElement;e;e=e.parentElement){e.style.transform='none';e.style.filter='none';e.style.contain='none'}}"); await pg.wait_for_timeout(1500)
    await pg.evaluate(hl.KEEP); await pg.evaluate('()=>void __hold()'); await pg.wait_for_timeout(200); f.scene('angel', 'THE ANGEL MACHINE', 'eight locks, one angel')
    async def ring(i):
        if i == round(1.2 * film.FPS): await pg.evaluate("()=>document.getElementById('ring').click()")
    await hl.roll(f, 4.2, '__tick(h)', ring); s = f.scenes; await ctx.close(); return s, errors

async def boba(b):
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-tags-v1',%s);" % json.dumps(json.dumps(pt.TAGS)))
    await pg.add_style_tag(content=hl.BARE); await pg.evaluate(hl.KEEP)
    await f.at(873.6, 2.2, 'Turn on the radio'); await f.use(); await f.skip(1.2)
    for x, z, label in ((864.2, -1.55, 'water purifier'), (864.2, -2.7, 'Switch on the garden'), (864.6, 4.0, 'Put on your shoes')): await f.at(x, z, label); await f.use(); await f.skip(1.5)
    await f.at(866, 4.3, 'Take Boba out'); await f.use(); await f.skip(3)
    f.scene('street', 'WALK BOBA', 'past her own stencils'); await f.stand(864.7, 6.6, -math.pi / 2 + .09, .05); await f.walk(2.9)   # along the sidewalk, past the portrait and clear of the hedge
    s = f.scenes; await ctx.close(); return s, errors

async def flight(b):
    """The top of the Coast Road: the scout lifts off the car, flies the lights around the mountain and comes home by the moon."""
    ctx, pg, errors, f = await hl.page(b, 'coast-drive.html?film&open', '!!window.__step'); await pg.click('#play', force=True); info = lambda: pg.evaluate('__coast.info()')
    skip = lambda n: pg.evaluate('n=>{for(let i=0;i<n;i++)__step(33.33,true);__step(1)}', n)
    await skip(300); await pg.evaluate('void __coast.put(2150,12)')
    for _ in range(120):
        await pg.evaluate('()=>{for(let i=0;i<15;i++){__coast.pilot(26);__step(33.33,true)}__step(1)}')
        if (await info())['top']: break
    await pg.evaluate('void __coast.auto(null)')
    for _ in range(140):   # the summit scene, up to where the scout leaves the roof
        if await pg.evaluate("__coast.fly.group.visible"): break
        await skip(6)
    await pg.evaluate(hl.KEEP); f.scene('lift', 'THE DRONE FLIGHT', 'up from the roof of the car'); await hl.roll(f, 3, '__step(h*1000)')
    while (await info())['mode'] != 'fly': await skip(3)
    await pg.evaluate('void(__coast.S.autoFly=true)'); await skip(60); f.scene('lights', None); await hl.roll(f, 3.4, '__step(h*1000)')
    await skip(300); f.scene('sea', None); await hl.roll(f, 3, '__step(h*1000)')
    while (await info())['mode'] == 'fly': await skip(3)
    await skip(24); f.scene('moon', None); await hl.roll(f, 3.4, '__step(h*1000)'); s = f.scenes; await ctx.close(); return s, errors

async def night(b): return await pt.chase(b, '#hearts,#pauseB,#obj,#hint,#brake,#boost,#speedo,#clean,#pass,#beam,#skip,#mwEye,#rear,#say,#sub,#stage a,#stage button,canvas~*{opacity:0!important}')

async def breakfast(b):
    """After the Event: the stove is gas, so KT cooks for two with Sonny beside her, and they eat on the sofa."""
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'contact'}));localStorage.setItem('mw-family-v1',JSON.stringify({v:1,beat:'cook'}));")
    await pg.add_style_tag(content=hl.BARE); await pg.evaluate(hl.KEEP); await pg.wait_for_function('window.__t.family', timeout=60000)
    await f.at(866, -3.7, 'match'); await f.use(); await f.skip(2); await f.at(866, -3.7, 'bread'); await f.use(); await f.skip(1)
    await f.at(866, -3.7, 'eggs'); await f.stand(866, -3.6, 0, -.12); await f.skip(1)
    await pg.evaluate("void Object.defineProperty(__t.player,'view',{configurable:true,get:()=>window.__shot||null,set(){}})"); await pg.evaluate("void(window.__shot={wide:{from:[864.75,1.66,-4.35],at:[866.5,1.08,-3.95]},tall:{from:[864.75,1.66,-4.35],at:[866.5,1.08,-3.95]}})"); await f.skip(1)
    f.scene('cook', 'BREAKFAST FOR TWO', 'the stove is gas, so it still works'); await f.frames(.6); await f.use(); await f.frames(3)
    await pg.evaluate('void(delete __t.player.view,__t.player.view=null)'); await f.skip(2); await f.at(866, -3.7, 'Plate it'); await f.use(); await f.skip(7); await f.at(866.4, .4, 'Sit down with Sonny'); await f.use(); await f.skip(3)
    f.scene('eat', None); await f.frames(.5); await f.use(); await f.frames(3.2)
    s = f.scenes; await ctx.close(); return s, errors

async def glitch(b):
    """A W4TCHER gets into the daycare. KT's own words fill the screen (KT, 25 Dec 2026), and she steps between it and Sonny."""
    ctx, pg, errors, f = await hl.page(b, 'daycare.html?hold&seed=5', '!!window.__day'); run = lambda n: pg.evaluate('n=>{for(let i=0;i<n;i++)__day.frame(1/30)}', n)
    await pg.click('[data-r=sonny]'); await run(30); await pg.click('#drop button'); await run(60)
    await pg.evaluate("()=>{const g=__day.game;g.night.map(v=>v.id).filter((id,i,a)=>id&&a.indexOf(id)===i).slice(0,3).forEach((id,k)=>g.s.babies.push({id,slot:k}));g.s.gap=99;g.act('move',{x:-.6,z:.6})}"); await run(60)
    await pg.evaluate('void __day.world.turn(Math.PI*.65,0)'); await pg.evaluate(hl.KEEP); f.scene('glitch', 'A W4TCHER GOT IN', 'past the shutter and into the playroom'); await hl.roll(f, 1.2, '__day.world.turn(0,0);__day.frame(h)')
    await pg.evaluate("()=>{const g=__day.game;g.s.visitor={id:g.night.find(v=>v.tell).id,tell:'watcher',at:1,t:0};g.act('letin',{});__day.frame(1/30);const e=document.getElementById('banner');window.__hold=e.cloneNode(true);__hold.id='banner';__hold.style.animation='none';e.style.display='none';document.body.append(__hold);for(const n of [__hold,...__hold.querySelectorAll('*')])n.classList.add('film-keep')}")
    await hl.roll(f, 2.6, '__day.world.turn(0,0);__day.frame(h)'); await pg.evaluate("()=>{__hold.remove();__day.game.act('come',{})}"); await hl.roll(f, 2.6, '__day.world.turn(0,0);__day.frame(h)')
    s = f.scenes; await ctx.close(); return s, errors

async def call(b):
    """The small pool: the scout throws its picture on the steam and Kudos is on it, a shape against the light."""
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-lantern-lane-v1',JSON.stringify({version:1,restored:true}));localStorage.setItem('mw-kudos-v1',JSON.stringify({v:1,up:true,met:false}));localStorage.setItem('mw-chapter-demo-v1',JSON.stringify({v:1,beat:'lower'}));")
    await pg.goto(quest_log.BASE + '?chapter=1&debug&film', wait_until='domcontentloaded'); await pg.wait_for_function("window.__vclock&&window.__t&&__t.signal&&document.getElementById('enter')&&!document.getElementById('enter').disabled", polling=200, timeout=90000)
    await pg.click('#enter'); await pg.wait_for_function('__t.player.locked', polling=200, timeout=30000); await pg.add_style_tag(content=film.HIDE_HUD); await pg.add_style_tag(content=hl.BARE); await pg.evaluate(hl.KEEP); await f.skip(2)
    await f.stand(713.3, -334.9, math.pi - .12, .05); await pg.wait_for_timeout(1500); await f.skip(1); f.scene('call', 'SOMEONE ON THE LINE', 'the scout’s picture, on the steam'); await f.frames(1.2)
    for k in range(3):
        for _ in range(300):
            if await pg.evaluate('__t.signal.clear>.8'): break
            await f.skip(.1)
        await pg.keyboard.press('KeyE'); await (f.frames(.7) if k else f.skip(.5))
    await f.skip(1); await f.frames(1.6); s = f.scenes; await ctx.close(); return s, errors

async def other(b):
    """Kudos in Odaiba, first person: he touches the mushrooms, tunes a cap, and the light runs both ways across the painted sky."""
    ctx, pg, errors, f = await hl.page(b, 'other-end.html?test&look=keep', "document.documentElement.dataset.ready==='1'"); run = lambda t: pg.evaluate('t=>void __oe.run(t)', t); roll = lambda t, js='', every=None: hl.roll(f, t, js + ';__oe.tick(h)', every)
    await pg.click('#begin', force=True); await pg.evaluate(hl.KEEP); await run(1); await pg.evaluate('void Object.assign(__oe.me,{x:70.6,z:.9,yaw:Math.PI/2+.05})'); await run(.4)
    f.scene('walk', 'THE OTHER END', 'you are Kudos, in Odaiba'); await pg.keyboard.down('KeyW'); await roll(1.1); await pg.keyboard.up('KeyW'); await roll(.3); await pg.evaluate('void(__oe.down(),__oe.up())'); await roll(1.9)
    await pg.evaluate("()=>{for(let k=__oe.S.woke;k<4;k++)__oe.web.wake(k,true);__oe.S.woke=4;Object.assign(__oe.me,{x:12.6,z:4.4,yaw:1.72,pitch:.12});__oe.S.dip=0}"); await run(1); f.scene('hall', None); await pg.keyboard.down('KeyW'); await roll(2.2); await pg.keyboard.up('KeyW')
    await pg.evaluate("document.getElementById('skip').click()"); await run(2.6); f.scene('cap', None); await pg.evaluate('void __oe.down()'); await roll(2.05); await pg.evaluate('void __oe.up()'); await roll(.7)
    await pg.evaluate("document.getElementById('skip').click()"); await run(2.9); f.scene('light', 'BOTH ENDS', 'light and words, both ways'); beat = {round(1.9 * film.FPS)}
    async def answer(i):
        if i in beat: await pg.evaluate('void __oe.down()')
    await roll(3.2, every=answer)
    await pg.evaluate("()=>{const l=__oe.link;l.i=3;l.at='both';l.t=0;l.sent=l.came=0;l.sync=.5;__oe.S.warm=.8;__oe.web.st.fine=.7}"); await run(2.2); await pg.evaluate('()=>{__oe.link.sync=1}'); await run(.7); f.scene('joined', None); await roll(3.6)
    s = f.scenes; await ctx.close(); return s, errors

async def flight222(b):
    """The mushrooms fly the little plane, and it lands where Kudos is."""
    ctx, pg, errors, f = await hl.page(b, 'flight222.html?test&look=keep', '!!document.documentElement.dataset.ready', init="localStorage.setItem('mw-coast-flown','1');"); ev = lambda js: pg.evaluate('()=>{const f=__f222;%s}' % js); roll = lambda t, js='': hl.roll(f, t, js + ';__f222.run(h,1/h);__f222.draw()')
    await pg.click('#board', force=True); await pg.evaluate(hl.KEEP); await ev('f.run(7.9)'); f.scene('seat', 'FLIGHT 222', 'the mushrooms are flying'); await roll(2)
    await ev("f.until('gusts');f.run(.4)")
    for _ in range(200):
        if await ev('return f.info().side'): break
        await ev('f.run(.1)')
    f.scene('gust', None); await roll(2.6, 'const g=__f222.info().side;__f222.holds.l=g>0;__f222.holds.r=g<0'); await ev("f.holds.l=f.holds.r=false;f.to('cockpit');f.run(3)"); f.scene('city', None); await roll(1.8)
    await ev("f.until('terrace');f.until('run',40);f.run(1.2)"); f.scene('run', 'TOGETHER', 'he is waiting on the terrace'); await roll(2.8, '__f222.holds.go=true'); await ev("f.holds.go=true;f.until('close',30);f.holds.go=false;f.run(1.2)"); f.scene('close', None); await roll(3.6)
    s = f.scenes; await ctx.close(); return s, errors

async def forklift(b):
    """Night Shift: a pallet onto its shelf, the truck nobody ordered, and the W4TCHER back out the way it came."""
    ctx, pg, errors, f = await hl.page(b, 'night-shift.html?test&look=keep', "document.documentElement.dataset.ready==='1'"); ev = lambda js: pg.evaluate('()=>{const n=__ns,K=n.keys,P=window.P;%s}' % js); roll = lambda t, js='': hl.roll(f, t, '{const n=__ns,K=n.keys,P=window.P;%s}__ns.step(h);__ns.paint()' % js)
    await pg.click('#start', force=True); await pg.evaluate(hl.KEEP); await pg.evaluate("()=>{const e=document.getElementById('shout');for(let p=e;p&&p!==document.body;p=p.parentElement)p.classList.add('film-keep');e.querySelectorAll('*').forEach(x=>x.classList.add('film-keep'))}"); await pg.add_style_tag(content='#shout{right:300px!important}#shout b{font-size:58px!important}')
    # steer toward a point, and only go once she faces it
    await pg.evaluate("()=>{const n=__ns,w=a=>Math.atan2(Math.sin(a),Math.cos(a));window.P={at(x,z,go=.35){const s=n.game.s,a=w(Math.atan2(x-s.x,z-s.z)-s.yaw);n.keys.clear();if(Math.abs(a)>.05)n.keys.add(a>0?'KeyA':'KeyD');if(Math.abs(a)<go)n.keys.add('KeyW')}}}")
    await ev("Object.assign(n.game.s,{load:'caps',x:-1.6,z:-3.5,yaw:Math.PI,lift:1.25});n.run(2.5)"); f.scene('shelf', 'NIGHT SHIFT', 'forklift work, after hours'); await roll(3.2, "const s=n.game.s;K.clear();if(s.load){if(s.lift<1.68&&!window.__up)K.add('KeyR');else{window.__up=1;K.add(s.z>-6.2?'KeyW':'KeyF')}}")
    await ev("K.clear();n.again(true);n.run(3)"); f.scene('truck', None); await roll(2.3); await ev('n.run(.45)'); f.scene('window', None); await roll(1.7); await ev('n.run(.4)'); f.scene('line', None); await roll(2.9)
    await ev("n.run(.5);for(let i=0;i<900&&n.game.s.phase==='hunt'&&!(n.game.s.glitch.dazed>0);i++){const g=n.game.s.glitch;P.at(g.x,g.z);n.step(1/30)}"); f.scene('catch', None); await roll(3, "const s=n.game.s,g=s.glitch;if(s.phase==='hunt')P.at(g.x,g.z);else{K.clear();if(s.lift<1.5)K.add('KeyR')}")
    await ev("if(n.game.s.phase!=='held')throw Error('not caught: '+n.game.s.phase);for(let i=0;i<1200&&(Math.hypot(n.game.s.x-5.6,n.game.s.z-1)>.3);i++){P.at(5.6,1);if(n.game.s.lift<1.35)K.add('KeyR');n.step(1/30)}for(let i=0;i<300&&Math.abs(n.game.s.yaw-Math.PI/2)>.06;i++){K.clear();K.add(n.game.s.yaw<Math.PI/2?'KeyA':'KeyD');n.step(1/30)}K.clear();n.run(.2)"); f.scene('out', None); await roll(2, "K.clear();K.add('KeyW')")
    await ev("for(let i=0;i<400&&n.game.s.x<12;i++){K.clear();K.add('KeyW');n.step(1/30)}for(let i=0;i<90;i++){K.clear();K.add('KeyF');n.step(1/30)}for(let i=0;i<400&&!n.ended;i++){K.clear();K.add('KeyS');n.step(1/30)}K.clear();n.run(.1)"); f.scene('shut', None); await roll(1.3); await ev('n.run(1.3)'); f.scene('home', None); await hl.roll(f, 2.2, '__ns.step(h);__ns.at(-2.6,1.6,4.3,-1.7,1.2,0,46)')   # the two of them on the left, clear of the facecam
    s = f.scenes; await ctx.close(); return s, errors

OWN = {'forklift': (forklift, None), 'call': (call, None), 'other': (other, None), 'flight222': (flight222, None), 'breakfast': (breakfast, None), 'glitch': (glitch, None), 'flight': (flight, None), 'event': (event, None), 'guards': (guards, None), 'gate0': (gate0, None), 'angel': (angel, None), 'shrine': (pt.shrine, {'shrine'}), 'chase': (night, None), 'boba': (boba, None), 'kingyo': (pt.limbo, {'kingyo'}), 'skynode': (pt.limbo, {'skynode'})}
# name on the page, group, its clips, trim [start, seconds or None] per clip, KT's line, her face
# KT's own story order (25 and 29 Dec 2026): the guards and pools early, Kudos's half of the mushrooms after hers, and the mountain drone before
# the Angel Machine. The side places come once both ends are joined, because that is when the mushrooms can carry you to them.
SHOTS = [
    ('The Pink Drink', 'H', 'drink', {}, 'Okay, it glows. Cheers!', 'curious'),
    ('The Whale Shark', 'H', 'whale', {}, 'This mall has no bottom floor.', 'wow'),
    ('The Balcony Garden', 'H', 'balcony', {}, 'My tomatoes made it!', 'happy'),
    ('Walk Boba', 'K', 'boba', {}, 'Morning walk with Boba.', 'happy'),
    ('The Event', 'K', 'event', {}, 'Why is the window glowing?', 'shock'),
    ('Breakfast with Sonny', 'K', 'breakfast', {}, 'One for you, one for me.', 'love'),
    ('The Scout', 'H', 'drone', {}, 'I built her myself.', 'victory'),
    ('The Reaper', 'K', 'chase', {'drive': (0, 2.8), 'reaper': (6.1, 2.4), 'reaper2': (2.4, None)}, 'High beams. Now!', 'locked'),
    ('Sonny’s Daycare', 'H', 'daycare', {}, 'Look at these babies.', 'love'),
    ('Get Away From Her!', 'K', 'glitch', {}, None, 'locked'),
    ('The Mall After Closing', 'H', 'mall', {'atrium': (0, None), 'concourse': (0, None)}, 'Best time to be at the mall.', 'happy'),
    ('You’re Being Followed', 'K', 'guards', {}, 'Nope nope nope!', 'shock'),
    ('The Poolrooms', 'H', 'mall', {'pools': (0, None)}, 'Closed. Sure it is.', 'smug'),
    ('He Picks Up', 'K', 'call', {}, 'It’s him. It’s him!', 'love'),
    ('The Mushroom Trail', 'H', 'mushrooms', {}, 'Touch one. It answers.', 'curious'),
    ('The Other End', 'K', 'other', {'walk': (0, None), 'hall': (0, None), 'cap': (0, None)}, 'That’s Kudos. He’s in Odaiba.', 'soft'),
    ('Both Ends', 'K', 'other', {'light': (0, None), 'joined': (0, None)}, 'He can see us!', 'wow'),
    ('Kingyo Hall', 'K', 'kingyo', {'kingyo': (0, 3), 'prism': (0, 2.6), 'bamboo': (0, 2.4)}, 'Dinner time, fishies.', 'happy'),
    ('Sky Node', 'K', 'skynode', {'panels': (0, 2.4), 'answer': (0, 2.4), 'window': (0, 2)}, 'Every panel is a message.', 'curious'),
    ('The Pink Shrine', 'K', 'shrine', {'shrine': (0, 3), 'bow': (0, 4)}, 'It’s always spring here.', 'love'),
    ('Ciao Garden', 'H', 'garden', {}, 'Everybody’s out today.', 'love'),
    ('The Old Mill', 'H', 'mill', {}, 'I can hear the creek.', 'soft'),
    ('Gate 0', 'K', 'gate0', {}, 'Quiet shoes on.', 'smug'),
    ('Night Shift', 'K', 'forklift', {}, 'I’m certified, you know.', 'smug'),
    ('The Winding Road', 'H', 'road', {}, 'Who built this road?', 'laugh'),
    ('The Drone Flight', 'K', 'flight', {}, 'Go, go, go! Look at that moon.', 'victory'),
    ('The Angel Machine', 'K', 'angel', {}, 'Hang on. I’ll get you out.', 'soft'),
    ('The Plane', 'H', 'plane', {'gate': (0, None), 'plane': (.7, None)}, 'Gate 22. Nobody’s here.', 'shock'),
    ('Flight 222', 'K', 'flight222', {'seat': (0, None), 'gust': (0, None), 'city': (0, None)}, 'Nobody’s driving. They are.', 'wow'),
    ('Together', 'K', 'flight222', {'run': (0, None), 'close': (0, None)}, 'Hi, Kudos.', 'love'),
]

FACE = '''<!doctype html><meta charset=utf-8><style>body{margin:0;background:#c8a2d6}</style><canvas id=c width=320 height=320></canvas>
<script type=importmap>{"imports":{"three":"/studio-room/vendor/three.module.min.js","@mall/dream-glb":"/mall-world/review-engine/dream-glb.js","three/addons/":"/studio-room/vendor/addons/"}}</script>
<script type=module>
import * as T from 'three';import {loadKTModel} from '/studio/rig-lab/kt-model.js?v=night4';import {neutralPose} from '/studio/rig-lab/face-solver.js?v=live4';
let now=0;performance.now=()=>now;let seed=7;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
const c=document.getElementById('c'),R=new T.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});R.outputColorSpace=T.SRGBColorSpace;R.setClearColor('#cbb0de',1);R.setSize(320,320,false);
const S=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.01,50);S.add(new T.HemisphereLight(0xffeaff,0xaca0bd,2.15));for(const [k,i,p] of [[0xfff1ea,2.15,[2,3,4]],[0xd9d8ff,1.15,[-3,1.5,1]],[0xffd1ed,1.2,[-2,2,-3]]]){const l=new T.DirectionalLight(k,i);l.position.set(...p);S.add(l)}
const rig=await loadKTModel();S.add(rig.root);rig.setPlaying(true);rig.desk?.setBackdrop?.(true);
window.__face=(t,dt,talk,mood)=>{now=t*1000;if(mood)rig.face?.express(mood,2.6,.9);const p=neutralPose(),s=Math.sin(t/1.9)*.05;p.yaw=(talk?-.08:-.24)+s;p.gazeX=talk?-.05:-.5;p.gazeY=-.12;p.roll=s*.6;p.pitch=talk?.02:-.05;p.smile=p.mouthL=p.mouthR=.25;if(talk)p.jaw=Math.max(0,.34+.34*Math.sin(t*17)+.2*Math.sin(t*7.3));rig.update(p);const h=.76,y=rig.seatedFaceY-h*.21;cam.position.set(0,y+.05,h/.592);cam.lookAt(0,y,0);R.render(S,cam);return c.toDataURL('image/jpeg',.94)};
for(let i=0;i<60;i++)window.__face(i/30,1/30,false);window.__ready=true;
</script>'''

def clips(src, group, trims):
    """The group's finished clips (captions already on), as [path, start, seconds]."""
    root = HIGH if src == 'H' else WORK; got = []; scenes = json.load(open(os.path.join(root, group + '.json')))
    if any(not os.path.exists(d + '.mp4') for d, *_ in scenes): film.WORK = os.path.join(root, group) + '/'; film.render([tuple(x) for x in scenes], os.path.join(root, group + '-all.mp4'))   # draws the captions, once
    for d, *_ in scenes:
        name = os.path.basename(d).split('-', 1)[1]
        if trims and name not in trims: continue
        got.append((d + '.mp4', *(trims.get(name) or (0, None))))
    return got
def seconds(path): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]))

async def shoot():
    async with async_playwright() as p:
        for name, (fn, only) in OWN.items():
            done = os.path.join(WORK, name + '.json')
            if os.path.exists(done) or os.environ.get('ONLY') and name not in os.environ['ONLY'].split(','): continue
            film.WORK = os.path.join(WORK, name) + '/'; shutil.rmtree(film.WORK, ignore_errors=True); os.makedirs(film.WORK); pt.ONLY = only or set()
            b = await p.chromium.launch(args=quest_log.ARGS)
            try: s, e = await fn(b); json.dump(s, open(done, 'w')); print(name, 'filmed', sum(len(os.listdir(d)) for d, *_ in s), e[:2], flush=True)
            except Exception as x: print(name, 'FAILED', str(x)[:300], flush=True)
            await b.close()

async def facecam(path, total, says):
    """KT at her desk for the whole video. `says` is [(start, end, mood)]: she turns to you and talks while a line is up."""
    n = round(total * film.FPS); keep = path[:-4]; os.makedirs(keep, exist_ok=True)   # every frame is kept, so a stopped run goes on where it left off
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS); pg = await b.new_page(viewport={'width': 340, 'height': 340})
        async def stage(route): await route.fulfill(body=FACE, content_type='text/html')
        await pg.route('**/kt-face-stage', stage); await pg.goto('http://127.0.0.1:8769/kt-face-stage'); await pg.wait_for_function('window.__ready', timeout=120000); fired = set()
        for i in range(n):
            jpg = keep + '/%05d.jpg' % i
            if os.path.exists(jpg): continue
            t = i / film.FPS; now = next((k for k, (a, z, _) in enumerate(says) if a <= t < z), None); mood = None
            if now is not None and now not in fired: fired.add(now); mood = says[now][2]
            talk = now is not None and t < says[now][0] + min(1.7, says[now][1] - says[now][0])
            u = await pg.evaluate('([t,k,m])=>__face(t,0,k,m)', [3 + t, talk, mood]); open(jpg + '.tmp', 'wb').write(base64.b64decode(u.split(',')[1])); os.rename(jpg + '.tmp', jpg)
            if i % 600 == 0: print('  facecam', i, 'of', n, flush=True)
        await b.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(film.FPS), '-i', keep + '/%05d.jpg', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', path + '.tmp.mp4'], check=True); os.rename(path + '.tmp.mp4', path); shutil.rmtree(keep)

CAM = (W - 28 - 256, H - 36 - 256, 256)   # x, y, size
def art():
    """The facecam's rounded mask and its pink edge, and each line in a frosted plum pill above it (the game's cutscene card)."""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    x, y, s = CAM; big = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(big).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), 88, fill=255); big.resize((s, s), Image.LANCZOS).save(WORK + '/mask.png')
    ring = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(g).rounded_rectangle((x - 2, y - 2, x + s + 1, y + s + 1), 24, outline=(255, 143, 220, 200), width=6); ring.alpha_composite(g.filter(ImageFilter.GaussianBlur(8))); ImageDraw.Draw(ring).rounded_rectangle((x - 2, y - 2, x + s + 1, y + s + 1), 24, outline=(255, 180, 230, 255), width=3); ring.save(WORK + '/ring.png')
    F = ImageFont.truetype(os.path.join(film.HERE_FONTS, 'fraunces-latin-500-italic.woff'), 30)
    def pill(text, path):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        if not text.strip(): im.save(path); return
        d = ImageDraw.Draw(im); w = d.textlength(text, font=F) + 44; box = (x + s - w, y - 62, x + s, y - 12)
        glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(glow).rounded_rectangle(box, 25, fill=(255, 143, 220, 110)); im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(12)))
        d = ImageDraw.Draw(im); d.rounded_rectangle(box, 25, fill=(44, 26, 70, 236), outline=(255, 209, 243, 160), width=1); d.text((box[0] + 22, (box[1] + box[3]) / 2), text, font=F, fill=(255, 255, 255), anchor='lm'); im.save(path)
    return pill

def build():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    os.makedirs(WORK + '/cut', exist_ok=True); enc = ['-c:v', 'libx264', '-crf', '15', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(film.FPS), '-an']
    parts, marks, t = [], [], 0
    def card(name, top, under, dur):
        nonlocal t
        im = Image.new('RGBA', (W, H), (24, 14, 40, 255)); g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(g); d.ellipse((60, 40, 860, 640), fill=(255, 80, 180, 70)); d.ellipse((600, 200, 1300, 800), fill=(90, 220, 240, 50)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(120)))
        d = ImageDraw.Draw(im); font = lambda z: ImageFont.truetype(os.path.join(film.HERE_FONTS, 'fraunces-latin-500-italic.woff'), z); d.text((90, 290), top, font=font(84), fill=(255, 214, 240), anchor='lm'); d.text((94, 372), under, font=font(34), fill=(190, 236, 245), anchor='lm'); im.convert('RGB').save(WORK + '/cut/%s.png' % name)
        o = WORK + '/cut/%s.mp4' % name; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-framerate', str(film.FPS), '-t', str(dur), '-i', WORK + '/cut/%s.png' % name, '-vf', 'fade=t=in:d=0.3'] + enc + [o], check=True); parts.append(o); t += seconds(o)
    says = [(.4, 2.3, 'curious', 'Let me show you my mall!')]; card('title', 'KT plays Mall World', 'thirty scenes after closing', 2.5)
    for k, (title, src, group, trims, line, mood) in enumerate(SHOTS):
        start = t
        for j, (path, a, dur) in enumerate(clips(src, group, trims)):
            o = WORK + '/cut/%02d-%d.mp4' % (k, j); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(a), '-i', path] + (['-t', str(dur)] if dur else []) + enc + [o], check=True); parts.append(o); t += seconds(o)
        marks.append([title, round(start, 2)]); says.append((start + .7, min(t - .2, start + 3.4), mood, line))
    says.append((t + .3, t + 2.6, 'wink', 'Your turn!')); card('end', 'Mall World: After Closing', 'koalawallaland.github.io/cymatic', 3)
    json.dump(marks, open(WORK + '/marks.json', 'w'), ensure_ascii=False); open(WORK + '/list.txt', 'w').write(''.join("file '%s'\n" % p for p in parts)); print('seconds', round(t, 1), marks, flush=True)
    base = WORK + '/base.mp4'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', WORK + '/list.txt', '-c', 'copy', base], check=True); t = seconds(base)
    face = WORK + '/face-%s.mp4' % hashlib.md5(json.dumps([t, says]).encode()).hexdigest()[:8]
    if not os.path.exists(face): asyncio.run(facecam(face, t, [(a, z, m) for a, z, m, _ in says]))
    pill = art(); x, y, s = CAM; cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', base, '-i', face, '-loop', '1', '-i', WORK + '/mask.png', '-loop', '1', '-i', WORK + '/ring.png', '-stream_loop', '-1', '-i', MUSIC]
    fc = f"[1:v]scale={s}:{s}[f];[2:v]format=gray[m];[f][m]alphamerge[c];[0:v][c]overlay={x}:{y}:shortest=1[a];[a][3:v]overlay=shortest=1[v0]"
    for k, (a, z, _, line) in enumerate(says):
        if not line: line = ' '   # her words are already on the screen
        path = WORK + '/say-%02d.png' % k; pill(line, path); cmd += ['-loop', '1', '-t', '%.2f' % (z - a), '-framerate', str(film.FPS), '-i', path]
        fc += f";[{5 + k}:v]format=rgba,fade=t=in:d=0.2:alpha=1,fade=t=out:st={z - a - .25:.2f}:d=0.25:alpha=1,setpts=PTS+{a:.3f}/TB[s{k}];[v{k}][s{k}]overlay=eof_action=pass[v{k + 1}]"
    fc += f";[4:a]atrim=0:{t:.2f},afade=t=in:d=0.5,afade=t=out:st={t - 2.5:.2f}:d=2.5[au]"
    subprocess.run(cmd + ['-filter_complex', fc, '-map', '[v%d]' % len(says), '-map', '[au]', '-t', '%.2f' % t, '-c:v', 'libx264', '-crf', '25', '-maxrate', '2400k', '-bufsize', '4800k', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', OUT], check=True)
    print('wrote', OUT, os.path.getsize(OUT))

if __name__ == '__main__':
    if os.environ.get('FILM') != '0': asyncio.run(shoot())
    if film.FPS > 1 and not os.environ.get('ONLY'): build()
