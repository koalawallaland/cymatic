"""Films KT's highlights: the pink drink, the whale shark, the daycare, exploring the mall, the mushrooms, the drone, the
winding road and the plane (KT, 27 Dec 2026), with the frame-stepping clock (see film.py).

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 mall-world/tools/film_highlights.py

OUT sets the video path. STILLS=1 takes one frame a second and no video, to check framing. ONLY=drink,whale films just those.
Each group's frames are kept in WORK (default /tmp/mw-highlights), so a stopped run goes on where it left off.
"""
import asyncio, json, math, os, re, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'tests')]; sys.argv = [sys.argv[0]]
import film, quest_log
import film_playthrough as pt
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/tmp/mall-world-highlights.mp4'); STILLS = os.environ.get('STILLS'); ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))
film.FPS = 1 if STILLS else 24; ROOT = os.environ.get('WORK', '/tmp/mw-highlights') + ('-stills' if STILLS else '')
BARE = '.film-bare *:not(.film-keep){opacity:0!important}'   # the picture alone, no buttons, maps or labels
KEEP = "()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];document.body.classList.add('film-bare');for(let e=c;e&&e!==document.body;e=e.parentElement)e.classList.add('film-keep')}"
PARTS = '["Airframe","Motor set ×4","ESC","Flight controller","IMU","Radio module","Camera module","GNSS receiver","Battery module","Propeller set ×4"]'   # every part of the scout seated on the bench
SUB = 24 if STILLS else 1   # stills still move the page in small steps
# A clock for pages that have none of their own: nothing moves until __tick(seconds).
CLOCK = '''(()=>{const RAF=requestAnimationFrame.bind(window),PN=performance.now.bind(performance);let on=false,base=0,t=0,q=[];
window.requestAnimationFrame=f=>on?(q.push(f),q.length):RAF(f);performance.now=()=>on?base+t*1000:PN();
window.__hold=()=>{base=PN();on=true;return new Promise(r=>RAF(()=>RAF(r)))};window.__tick=d=>{t+=d;const f=q;q=[];f.forEach(k=>k(base+t*1000))}})()'''

async def page(b, url, ready, css='', init=''):
    ctx, pg, errors = await quest_log.start(b, "localStorage.setItem('mw-quiet','1');" + init, desktop=True)
    await pg.add_init_script(CLOCK); await pg.set_viewport_size({'width': film.W, 'height': film.H}); await pg.goto(quest_log.BASE.rstrip('/') + '/' + url, wait_until='domcontentloaded')
    await pg.wait_for_function(ready, polling=200, timeout=150000); await pg.add_style_tag(content=css or BARE); return ctx, pg, errors, film.Film(pg)
async def roll(f, seconds, step, every=None):
    """`step` is JavaScript that moves the page h seconds and draws it."""
    for i in range(max(1, round(seconds * film.FPS))):
        if every: await every(i)
        for _ in range(SUB): await f.pg.evaluate('h=>{%s}' % step, 1 / film.FPS / SUB)
        await f.pg.screenshot(path=os.path.join(f.dir, '%04d.jpg' % f.n), type='jpeg', quality=92); f.n += 1

async def drink(b):
    ctx, pg, errors, f = await page(b, 'dive.html?hold', 'window.__dive&&document.body.classList.contains("ready")', '#bar,#hint,#title,#again,#ask,#gate p,#gate .do,#gate .five,.ask{opacity:0!important}')
    G = 'const g=__dive.gate;for(let l=h;l>.0005;l-=.04)g.step(Math.min(.04,l));g.draw()'
    await pg.evaluate('()=>void __dive.enter()'); await pg.wait_for_function('__dive.gate&&__dive.gate.G.on', polling=100); await pg.evaluate("()=>{const g=__dive.gate;for(let i=0;i<4000&&g.G.at!=='cup';i++){if(g.G.at==='tape')g.act(-1);g.step(.04)}g.draw()}"); await pg.wait_for_timeout(500)
    f.scene('drink', 'THE PINK DRINK', 'a room she remembers'); await roll(f, 1.6, G); await pg.evaluate('__dive.gate.act(-1)'); await roll(f, 3.2, G)
    await pg.evaluate("()=>{const g=__dive.gate;for(let i=0;i<400&&g.G.at!=='guess';i++)g.step(.04)}"); f.scene('cards', None); await roll(f, .6, G); await pg.evaluate('__dive.gate.act(2)'); await roll(f, 1.6, G)
    s = f.scenes; await ctx.close(); return s, errors

async def whale(b):
    ctx, pg, errors, f = await page(b, 'dive.html?hold', 'window.__dive&&document.body.classList.contains("ready")', '#bar,#hint,#title,#ask,#again{opacity:0!important}')
    for at, seconds, cap, sub in ((15.6, 3.2, 'THE WHALE SHARK', 'the way down'), (22, 3, None, None), (30, 2.6, None, None), (55.5, 4, None, None)):
        await pg.evaluate('t=>__dive.seek(t)', at); await pg.wait_for_timeout(300); f.scene('whale%d' % at, cap, sub); await roll(f, seconds, 'if(!__dive.S.done)__dive.step(h);__dive.draw()')
    s = f.scenes; await ctx.close(); return s, errors

async def daycare(b):
    ctx, pg, errors, f = await page(b, 'daycare.html?hold&seed=5', '!!window.__day')
    await pg.click('[data-r=sonny]'); await pg.evaluate('()=>{for(let i=0;i<30;i++)__day.frame(1/30)}'); await pg.click('#drop button'); await pg.evaluate('()=>{for(let i=0;i<60;i++)__day.frame(1/30)}')
    # five babies already signed in, and Sonny among them
    await pg.evaluate("()=>{const g=__day.game;g.night.map(v=>v.id).filter((id,i,a)=>id&&a.indexOf(id)===i).slice(0,5).forEach((id,k)=>g.s.babies.push({id,slot:k}));g.s.gap=99;for(let i=0;i<90;i++)__day.frame(1/30)}")
    await pg.evaluate(KEEP)
    await pg.evaluate('()=>void __day.world.turn(0,.62)')   # tip down, so the babies on the floor are all in the picture
    f.scene('daycare', 'SONNY’S DAYCARE', 'inside the mall'); await roll(f, 3.2, '__day.world.turn(.16*h,0);__day.frame(h)')
    await pg.evaluate("()=>{__day.game.act('move',{x:.3,z:.4})}"); await roll(f, 3, '__day.world.turn(-.06*h,0);__day.frame(h)')
    s = f.scenes; await ctx.close(); return s, errors

async def mall(b):
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'powered',got:[]}));localStorage.setItem('mw-dive-v1','1');")
    await pg.add_style_tag(content=BARE); await pg.evaluate(KEEP)
    x, z = await pt.go(f, 'atrium'); f.scene('atrium', 'THE MALL AFTER CLOSING', 'the atrium'); await f.stand(x, z, 0, .02); await f.walk(3.4)
    f.scene('concourse', 'DOWN TO THE SHOPS'); await f.stand(690, -308, 0, -.02); await f.walk(3)
    f.scene('pools', 'THE POOLROOMS'); await f.stand(708.2, -339.2, -1.32, -.04); await f.walk(2.8)
    s = f.scenes; await ctx.close(); return s, errors

async def mill(b):
    ctx, pg, errors, f = await page(b, 'oldmill.html?debug&hold', 'window.__om?.kt'); await pg.evaluate('__om.kt.loaded'); await pg.click('#start'); await pg.wait_for_timeout(300); await pg.evaluate('()=>void __hold()'); await pg.wait_for_timeout(200)
    await pg.evaluate("()=>{Object.assign(__om.me,{u:-12,v:-11.2,lvl:0,stair:null,yaw:-Math.PI/2,pitch:-.04});__om.keys.add('KeyW');__om.frame(30,1/30,false)}")
    await pg.evaluate(KEEP)
    f.scene('mill', 'THE OLD MILL', 'one of the lost malls'); await roll(f, 4, '__om.frame(1,h,true)'); s = f.scenes; await ctx.close(); return s, errors

async def mushrooms(b):
    ctx, pg, errors, f = await page(b, 'unreal/mushroom-trail/?test', '!!window.__trail')
    await pg.wait_for_timeout(1500); await pg.click('#start'); await pg.wait_for_timeout(1200); await pg.evaluate('()=>void __hold()'); await pg.wait_for_timeout(200)
    await pg.evaluate(KEEP)
    f.scene('trail', 'THE MUSHROOM TRAIL', 'they answer when you touch them'); await pg.keyboard.down('w'); await roll(f, 3, '__tick(h)'); await pg.keyboard.up('w')
    for i in range(3):
        await pg.keyboard.press(' '); await roll(f, 1.3, '__tick(h)')
    s = f.scenes; await ctx.close(); return s, errors

async def drone(b):
    """The scout KT built follows her down Wilshire, she sends it up, and it flies the avenue."""
    seed = "(()=>{localStorage.setItem('mw-drone-workbench-v1',JSON.stringify({opened:[],manual:true,seated:%s,checked:true}))})();" % PARTS
    ctx, pg, errors, f = await film.open_game(b, seed); await pg.add_style_tag(content=BARE); await pg.evaluate(KEEP); await pg.evaluate("document.querySelector('#wilshire-flight canvas')?.classList.add('film-keep')")
    await f.stand(864, 12.6, -math.pi / 2, .02); await pt.until(f, '__t.scoutFollow.visible', 60); await f.skip(1.5)
    f.scene('scout', 'THE SCOUT', 'built on her own workbench'); await f.walk(3.4)
    print('    she walked from x 864 to', await pg.evaluate('__t.player.pos.x'))
    await pt.until(f, "document.getElementById('use').textContent.includes('Send the scout up')", 20); await f.use(); f.scene('launch', 'EYES ABOVE', None); await pt.until(f, "__t.wilshire.state==='air'", 20)
    await f.walk(4.2)
    s = f.scenes; await ctx.close(); return s, errors

async def road(b):
    ctx, pg, errors, f = await page(b, 'coast-drive.html?film&open', '!!window.__step'); await pg.wait_for_timeout(2500); ev = pg.evaluate
    await ev('void __step(33,true)'); await pg.evaluate("document.querySelector('#play').click()"); await ev('()=>{for(let i=0;i<200;i++)__step(33.3,true)}'); n = 0
    await pg.evaluate(KEEP)
    for s, t, v, cap, sub in ((900, 3.2, 22, 'THE WINDING ROAD', 'up an impossible mountain'), (1980, 3.4, 22, None, None)):
        await ev('s=>{__coast.put(s,17);__coast.tide(__coast.at(s).y-13);__coast.S.night=Math.min(1,Math.max(0,(__coast.car.y-28)/222));for(let i=0;i<20;i++){__coast.pilot(20);__step(33.3,true)}}', s)
        f.scene('road%d' % s, cap, sub); await roll(f, t, '__coast.pilot(%d);__step(h*1000)' % v)
    s = f.scenes; await ctx.close(); return s, errors

async def plane(b):
    ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'powered',got:[]}));localStorage.setItem('mw-dive-v1','1');")
    await pg.add_style_tag(content=BARE); await pg.evaluate(KEEP)
    await pt.go(f, 'airport'); f.scene('gate', 'GATE 22', 'now boarding'); await f.walk(2.4)
    await pt.go(f, 'aircraft'); f.scene('plane', 'THE PLANE AT THE GATE'); await f.walk(4)
    s = f.scenes; await ctx.close(); return s, errors

async def balcony(b):
    """The balcony garden, pots grown in, with the sun going down over limbo."""
    pods = [{'crop': c, 'age': a, 'dry': 0} for c, a in (('basil', 4), ('shiso', 3), ('scallion', 4), ('bok', 2), ('berry', 6), ('berry', 4), ('tomato', 4), ('tomato', 2), ('lettuce', 3), ('micro', 1), ('mizuna', 2), ('tomato', 6.5))]
    save = json.dumps({'day': 47, 'done': 7, 'charge': 1.6, 'tank': 6, 'lights': 'full', 'make': .5, 'pantry': {}, 'pods': pods})
    ctx, pg, errors, f = await page(b, 'balcony.html', '!!window.__b?.view', init="localStorage.setItem('mw-balcony',%s);" % json.dumps(save))
    await pg.wait_for_timeout(2500); await pg.evaluate("()=>{let e=__b.view.canvas.parentElement;e.style.cssText+=';position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;border-radius:0!important;margin:0!important;z-index:99';for(let p=e.parentElement;p;p=p.parentElement){p.style.transform='none';p.style.filter='none';p.style.overflow='visible'}}"); await pg.wait_for_timeout(1500); await pg.evaluate('()=>void __hold()'); await pg.wait_for_timeout(200); await pg.evaluate(KEEP); await pg.evaluate('__b.view.time(2.5,0)')
    r = await pg.evaluate('(()=>{const r=__b.view.canvas.getBoundingClientRect();return [r.left+r.width*.62,r.top+r.height*.4]})()'); await pg.mouse.move(*r); await pg.mouse.down()
    async def pan(i): await pg.mouse.move(r[0] - 10 - i / film.FPS * 34, r[1])
    f.scene('balcony', 'THE BALCONY GARDEN', 'grown over limbo'); await roll(f, 4.4, '__tick(h);__b.view.render()', pan); await pg.mouse.up()
    s = f.scenes; await ctx.close(); return s, errors

async def garden(b):
    """Ciao Garden with its little ones out."""
    ctx, pg, errors, f = await page(b, 'ciao-garden.html?film&hour=17', '!!window.__g')
    await pg.evaluate("()=>{const s=__g.s,G=__g.G;s.eggs=[];s.pals=G.KINDS.slice(0,6).map((kind,i)=>({id:i+1,kind,name:G.NAMES[i],hue:(i*.17+.05)%1,love:9,rainbow:i===2}));s.next=9;G.save(s)}")
    await pg.reload(); await pg.wait_for_function('!!window.__g', polling=200, timeout=150000); await pg.add_style_tag(content=BARE); await pg.wait_for_timeout(1500); await pg.click('#play'); await pg.evaluate(KEEP); await pg.evaluate('()=>{for(let i=0;i<120;i++)__g.step(1/30,false)}')
    f.scene('garden', 'CIAO GARDEN', 'a quiet place that grows'); await roll(f, 4.6, '__g.step(h)'); s = f.scenes; await ctx.close(); return s, errors

GROUPS = [('balcony', balcony), ('drink', drink), ('whale', whale), ('mall', mall), ('drone', drone), ('daycare', daycare), ('garden', garden), ('mill', mill), ('mushrooms', mushrooms), ('road', road), ('plane', plane)]
async def main():
    os.makedirs(ROOT, exist_ok=True); scenes = []
    async with async_playwright() as p:
        for name, make in GROUPS:
            done = os.path.join(ROOT, name + '.json')
            if ONLY and name not in ONLY or os.path.exists(done): continue
            film.WORK = os.path.join(ROOT, name) + '/'; shutil.rmtree(film.WORK, ignore_errors=True)
            b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            try:
                s, errors = await make(b); json.dump(s, open(done, 'w')); print(name, 'filmed', sum(len(os.listdir(d)) for d, *_ in s), 'frames', errors[:2], flush=True)
            except Exception as e: print(name, 'FAILED', str(e)[:300], flush=True)
            await b.close()
    for name, _ in GROUPS:
        d = os.path.join(ROOT, name + '.json')
        if os.path.exists(d): scenes += [tuple(x) for x in json.load(open(d))]
    if not STILLS and not ONLY: film.render(scenes, OUT, title=[('MALL WORLD', 150, pt.PINK), ('AFTER CLOSING', 56, pt.LIME)], end=[('MALL WORLD', 96, pt.PINK), ('koalawallaland.github.io/cymatic', 40, pt.LILAC)]); print('wrote', OUT)
if __name__ == '__main__': asyncio.run(main())
