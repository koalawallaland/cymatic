"""Chapter I under the mall (26 Dec 2026): daycare -> escalator bay -> past the guards, on foot -> the scout reaches Kudos -> the trail.
Time only moves when the test steps it, so the sneaking is played at real speed however slow the browser is.
    THREE_DIR=.../node_modules/three python3 mall-world/tests/kudos_signal.py [phone]        SHOTS=folder keeps pictures
"""
import asyncio, math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'tools'), HERE]
PHONE = 'phone' in sys.argv; sys.argv = sys.argv[:1]
import film, quest_log
from playwright.async_api import async_playwright
SHOTS, BASE = os.environ.get('SHOTS'), quest_log.BASE; bad = []
SEED = "localStorage.setItem('mw-quiet','1');localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));localStorage.setItem('mw-lantern-lane-v1',JSON.stringify({version:1,restored:true}));localStorage.setItem('mw-family-v1',JSON.stringify({v:1,beat:'done'}));if(!localStorage.getItem('mw-chapter-demo-v1'))localStorage.setItem('mw-chapter-demo-v1',JSON.stringify({v:1,beat:'lower'}));"
def ok(name, good, note=''): print('ok  ' if good else 'FAIL', name, '' if good else f'[{note}]', flush=True); good or bad.append(name)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS, executable_path=os.environ.get('CHROMIUM')); ctx, pg, errs = await quest_log.start(b, SEED, desktop=not PHONE)
        await pg.set_viewport_size({'width': 390, 'height': 844} if PHONE else {'width': 1280, 'height': 720}); E = pg.evaluate
        # nothing is drawn except the frames we keep: software rendering would make this take half an hour
        DRAW = "k=>{const r=window.__t?.renderer;if(!r)return;r.__draw??=r.render;r.render=k?r.__draw:()=>{}}"
        async def step(s): await E("async n=>{for(let i=0;i<n;i++)await __vclock.step(33.333)}", max(1, round(s * 30)))
        async def shot(n):
            if SHOTS: await E(DRAW, True); await step(.07); await pg.screenshot(path=f'{SHOTS}/{"p" if PHONE else "d"}-{n}.png'); await E(DRAW, False)
        async def enter(q='?chapter=1&debug&film'):
            await pg.goto(BASE + q, wait_until='domcontentloaded'); await pg.wait_for_function("window.__vclock&&window.__t&&document.getElementById('enter')&&!document.getElementById('enter').disabled", polling=200, timeout=90000)
            await pg.wait_for_function('__t.signal', polling=200, timeout=60000); t = await E("[document.querySelector('#intro h1').textContent,document.getElementById('enter').textContent]"); await shot('0-card' if q.startswith('?ch') else 'x'); await E(DRAW, False); await pg.click('#enter'); await step(1); return t
        tap = lambda: E("document.getElementById('use').click()") if PHONE else pg.keyboard.press('KeyE')   # the phone has no E key
        use = lambda: E("document.getElementById('use').hidden?'':document.getElementById('use').textContent.replace(/^E /,'')")
        obj = lambda: E('__t.modes.objective()')
        t = await enter(); ok('the card says where she is', t == ['Under the mall.', 'Go in'], t); ok('she stands at the foot of the escalator', await E('Math.hypot(__t.player.pos.x-690,__t.player.pos.z+307.6)<2')); ok('no way back up in her face', 'Ride' not in await use(), await use())
        ok('the objective is the guards and the Poolrooms', 'Poolrooms' in await obj(), await obj()); await pg.wait_for_function('(__vclock.step(33),__t.pursuit.level&&__t.pursuit.level.guards.length===3)', polling=300, timeout=60000)
        # a scan: lights out, up again by the escalator, and one guard fewer
        await E("(()=>{const p=__t.player,g=__t.pursuit.level.guards[0];p.pos.set(690,1.6,-316);Object.assign(g,{x:690,z:-317.2,yaw:0,mode:'wind',t:0,see:1,since:0,blind:0,last:[690,-316]})})()")
        for _ in range(40):
            await step(.2)
            if await E('__t.player.frozen'): break
        ok('a guard can scan her', await E('__t.player.frozen')); await step(1.5); ok('the lights go out', await E("document.querySelector('#pursuit .dark').classList.contains('on')")); await step(2)
        ok('she wakes by the escalator, and one of them has gone', await E("!__t.player.frozen&&!document.querySelector('#pursuit .dark').classList.contains('on')&&__t.pursuit.level.guards.length===2&&__t.player.pos.z>-306"))
        # on foot, straight there and never hiding: the worst sneak in the mall
        await E("import('./review-engine/pursuit-core.js?v=1').then(m=>{window.__path=m.findPath;window.__grid=__t.pursuit.level.grid})")
        scans = secs = 0; there = False; await pg.focus('body'); keep = 0
        while not there and secs < 420:
            s = await E("(()=>{const p=__t.player;const w=__path(__grid,p.pos.x,p.pos.z,713,-335.4)||[];let q=w[0]||[713,-335.4];for(const k of w){const [x,z]=k;if(__grid.walkable(p.pos.x,p.pos.z,x,z))q=k;else break}p.yaw=Math.atan2(p.pos.x-q[0],p.pos.z-q[1]);return {d:Math.hypot(p.pos.x-713,p.pos.z+335.4),frozen:!!p.frozen}})()")
            if s['frozen']: scans += 1; await pg.keyboard.up('KeyW'); await step(3); secs += 3; continue
            there = s['d'] < 1.6; await pg.keyboard.down('KeyW'); await step(.2); secs += .2; keep += 1
            if keep == 40: await shot('1-sneak')
        await pg.keyboard.up('KeyW'); print(f'     {secs:.0f} s on foot, scanned {scans} times'); ok('a player can walk it', there); ok('someone who never hides still gets there', scans <= 3, scans)
        await E("__t.player.pos.set(715,1.6,-335.1);__t.player.yaw=Math.PI;__t.player.pitch=.02")
        await E("(()=>{const g=__t.pursuit.level.guards[0];Object.assign(g,{x:715,z:-337,yaw:0,mode:'chase',t:0,see:1,since:0,blind:0,last:[715,-335]});__t.player.yaw=0})()"); await step(.07); u = await use(); ok('with a guard on her the button is the paint, not the scout', 'scout' not in u and 'Lose' not in u, u)
        await E("(()=>{__t.pursuit.level.guards.forEach((g,i)=>Object.assign(g,{x:731,z:-404-i,mode:'patrol',see:0,since:99,wait:9,path:[]}));__t.player.frozen=false;__t.player.pos.set(715,1.6,-335.1);__t.player.yaw=Math.PI})()"); await step(.3)
        for _ in range(80):
            if await use() == 'Send the scout up': break
            await step(.5)
        ok('the scout can go up', await use() == 'Send the scout up', await use()); await shot('2-pool'); await tap(); await step(2.5); ok('the guards leave', await E('__t.pursuit.rest&&!__t.pursuit.level'))
        await pg.wait_for_timeout(1500); await step(1); ok('the objective says to hold it when it clears', 'hold it' in await obj(), await obj()); await tap() if await E('__t.signal.clear<.6') else None; ok('a snowy hold does not count', await E('__t.signal.caught') == 0)
        # wander off mid-call, out of the mall and back; then a reload: the scout is still up
        await E("__t.player.pos.set(690,1.6,-342)"); await step(.3); ok('walked off: sent back to the pool', 'Go back' in await obj(), await obj())
        await E("__t.player.pos.set(708,1.6,-232)"); await step(.3); ok('upstairs: sent back down', 'escalator back down' in await obj(), await obj()); ok('and the pause card can bring her back', await E("getComputedStyle(document.querySelector('.chapter-lower')).display!=='none'")); ok('the guards are not switched off for good', not await E('__t.pursuit.rest'))
        await enter(); ok('a reload mid-call comes back to the pool', await E("__t.signal.step==='tune'&&Math.hypot(__t.player.pos.x-715,__t.player.pos.z+335)<2")); await E("__t.player.yaw=Math.PI"); await pg.wait_for_timeout(1500); await step(2.5)
        n = "(async()=>{const v=__t.signal,c=CanvasRenderingContext2D.prototype,f=c.fillRect;let k=0;c.fillRect=function(...a){if(this.canvas.width===320&&this.canvas.height===200&&a[3]===200)k++;return f.apply(this,a)};for(let i=0;i<60;i++)__vclock.step(33.333);c.fillRect=f;return k})()"
        full = await E(n); await E("(()=>{const q=document.getElementById('dream-quiet');q.checked=true;q.dispatchEvent(new Event('change',{bubbles:true}))})()"); await step(.2); calm = await E(n); ok('Reduced effects calms the snow', calm < full * .6, (full, calm)); await E("(()=>{const q=document.getElementById('dream-quiet');q.checked=false;q.dispatchEvent(new Event('change',{bubbles:true}))})()")
        waits = 0
        for k in range(3):
            for _ in range(300):
                if await E('__t.signal.clear>.8'): break
                await step(.1); waits += .1
            await step(.05); await shot(f'3-catch{k}'); await tap(); await step(.4); ok(f'catch {k + 1}', await E('__t.signal.caught') == k + 1); await step(1.2)
        print(f'     {waits:.0f} s waiting for the picture'); await step(1.5); await shot('4-talk'); ok('he speaks', await E("__t.signal.line&&__t.signal.line[0]==='Kudos'")); lines = 1
        for _ in range(20):
            u = await use()
            if u not in ('Keep talking', '“I will.”'): break
            if lines == 5: await shot('5-talk')
            await tap(); await step(.5); lines += 1
        ok('the whole call plays', await E('__t.signal.met'), lines); await step(3.5); ok('then the mushrooms', 'mushrooms' in await obj(), await obj()); await E("__t.player.pos.set(717.6,1.6,-336.2);__t.player.yaw=-2.5;__t.player.pitch=-.35"); await step(.6); await shot('6-caps')
        await enter(); ok('after a reload she is by the pool and it is still done', await E("__t.signal.step==='follow'&&Math.hypot(__t.player.pos.x-715,__t.player.pos.z+335)<2"))
        await E("__t.player.pos.set(717.8,1.6,-335.9)"); await step(.3); ok('the mushrooms can be followed', await use() == 'Follow the mushrooms', await use()); await tap(); await step(.2)
        await pg.wait_for_url(re.compile(r'mushroom-trail/.*chapter=1'), wait_until='commit', timeout=90000); ok('they lead to the trail', '"trail"' in await E("localStorage.getItem('mw-chapter-demo-v1')")); ok('no script errors', not errs, errs[:3])
        # the scene can't load: the chapter still goes on
        await E("localStorage.setItem('mw-chapter-demo-v1',JSON.stringify({v:1,beat:'lower'}))"); await pg.route('**/dream-signal.js*', lambda r: r.abort()); await pg.goto(BASE + '?chapter=1&debug', wait_until='domcontentloaded')
        link = pg.get_by_role('link', name='Continue Chapter I · Mushroom Trail'); await link.wait_for(timeout=90000); await link.click(); await pg.wait_for_url(re.compile('mushroom-trail'), wait_until='commit', timeout=60000); ok('without the scene there is still a way on', True); await b.close()
    print('ALL PASSED' if not bad else f'{len(bad)} FAILED: ' + '; '.join(bad)); sys.exit(bool(bad))
if __name__ == '__main__': asyncio.run(main())
