"""You're being followed: guards and a W4TCHER in the concourse and the upper mall, played headless.
    python3 -m http.server 8769 (repo root); THREE_DIR=… python3 mall-world/tests/pursuit.py [shots-dir] [phone]"""
import asyncio, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'tools'), HERE]
SHOTS = next((a for a in sys.argv[1:] if a != 'phone'), None); PHONE = 'phone' in sys.argv; sys.argv = sys.argv[:1]
import film, quest_log
from playwright.async_api import async_playwright
async def main():
    bad = []
    def ok(name, good, note=''): print('  ok ' if good else 'FAIL ', name, note, flush=True); bad.append(name) if not good else None
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS)
        ctx, pg, errors, f = await film.open_game(b, "localStorage.setItem('mw-opening',JSON.stringify({step:'powered'}));if(!localStorage.getItem('mw-depths'))localStorage.setItem('mw-depths',JSON.stringify({arrived:true,exits:3,ended:true}));localStorage.setItem('mw-concourse-v1',JSON.stringify(['bay','north','food','poolway','pools','south','service','ramp','p2']));")
        if PHONE: await pg.set_viewport_size({'width': 390, 'height': 844})
        E = pg.evaluate
        async def step(s):
            for _ in range(max(1, round(s * 30))): await E('__vclock.step(33.333)')
        async def shot(n):
            if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, n + '.jpg'), type='jpeg', quality=90)
        async def ready(): await step(.2); await pg.wait_for_function('__t.pursuit.level && __t.pursuit.level.guards.length===3', timeout=60000, polling=200)
        async def put(i, x, z, yaw, mode='patrol', **k): await E("([i,x,z,yaw,mode,k])=>void Object.assign(__t.pursuit.level.guards[i],{x,z,yaw,mode,t:0,see:0,path:[],pathAt:-9,wait:mode==='patrol'?5:0,goal:null,last:[__t.player.pos.x,__t.player.pos.z],since:0,speed:mode==='chase'?4:0,blind:0},k)", [i, x, z, yaw, mode, k])
        g = lambda i, k: E(f'__t.pursuit.level.guards[{i}].{k}')
        use = lambda: E("document.getElementById('use').hidden?'':document.getElementById('use').textContent")
        async def until(js, secs):
            for _ in range(round(secs * 30)):
                await step(1 / 30)
                if await E(js): return True
            return False
        lonely = "__t.pursuit.level.watcher.blind=999"
        await f.stand(690, -308, 0); await ready(); ok('three guards on their rounds in the concourse', True)
        # their rounds: on the floor, out of walls, and moving
        await f.stand(690, -298, math.pi); a = await E('__t.pursuit.level.guards.map(g=>[g.x,g.z])'); inside = True
        for _ in range(14): await step(1); inside &= await E('__t.pursuit.level.guards.every(g=>__t.pursuit.level.grid.free(g.x,g.z))')
        c = await E('__t.pursuit.level.guards.map(g=>[g.x,g.z])'); ok('they walk', all(math.dist(p_, q) > .8 for p_, q in zip(a, c)), str([round(math.dist(p_, q), 1) for p_, q in zip(a, c)])); ok('never through a wall', inside)
        # seen, chased, scanned
        await E(lonely); await f.stand(690, -316, 0); await put(0, 690.2, -323, 0); ok('he spots her in the open', await until("__t.pursuit.level.guards[0].mode==='spot'", 6)); await step(.4); await shot('1-spotted')
        ok('he runs her down', await until("__t.pursuit.level.guards[0].mode==='wind'", 6)); await step(.3); await shot('2-wand')
        ok('standing still, she is scanned', await until("document.querySelector('#pursuit .word').textContent==='Scanned'", 3)); await step(.5); await shot('3-scanned')
        await step(3); ok('she wakes by the escalator, free to move', await E('Math.hypot(__t.player.pos.x-690,__t.player.pos.z+303.6)<1 && !__t.player.frozen')); ok('Seen went up', await E("(JSON.parse(localStorage.getItem('mw-world'))||{seen:0}).seen") > 15)
        # hide
        await f.stand(692, -312.5, -math.pi / 2); await put(0, 690, -333, math.pi); await step(.3); ok('a locker offers to hide her', 'Hide' in await use()); await shot('4-locker'); await pg.keyboard.press('KeyE'); await step(.7); ok('she is inside', await E('__t.pursuit.hidden && !__t.avatar.body.visible'))
        await put(0, 690.4, -318, 0, 'chase', since=3); await step(2.0); await shot('5-inside'); await step(6); ok('he searches and does not find her', await E('__t.pursuit.hidden') and await g(0, 'mode') in ('search', 'patrol'), await g(0, 'mode'))
        ok('he gives up', await until("__t.pursuit.level.guards[0].mode==='patrol'", 22)); await pg.keyboard.press('KeyE'); await step(.5); ok('she steps out', await E('!__t.pursuit.hidden && !__t.player.seat && __t.avatar.body.visible'))
        # paint a visor
        await f.stand(690, -316, 0); await put(0, 690, -318.4, 0); await step(1 / 30); ok('his visor can be painted', 'visor' in await use(), await use()); await pg.keyboard.press('KeyE'); await step(.25); await shot('6-paint'); ok('he is blind', await g(0, 'blind') > 5); await step(1.2); await shot('7-blinded'); ok('blind, he cannot catch her', await g(0, 'mode') == 'blind')
        # the dodge
        await f.stand(690, -316, 0); await put(0, 690, -317.6, 0, 'wind', blind=0); dodged = False
        for _ in range(40):
            await step(1 / 30)
            if await g(0, 'mode') == 'swing': await pg.keyboard.down('KeyD'); await E('__t.player.dash()')
            if await g(0, 'mode') == 'stumble': dodged = True; break
        await pg.keyboard.up('KeyD'); ok('a dash through the swing is a perfect dodge', dodged); await step(.3); await shot('8-dodge')
        # the W4TCHER calls them
        await put(0, 690, -360, 0); await f.stand(690, -311, 0, .1); await E("void Object.assign(__t.pursuit.level.watcher,{x:690,z:-316,yaw:0,see:0,blind:0,said:0})"); ok('the W4TCHER sees her and calls', await until("document.querySelector('#pursuit .word').textContent.includes('called')", 5), str(await E('(w=>[w.x,w.z,w.yaw,w.see,w.blind,w.said,__t.pursuit.you.hidden])(__t.pursuit.level.watcher)'))); await shot('9-watcher'); ok('a guard comes to look', await until("__t.pursuit.level.guards.some(g=>g.mode==='wonder')", 1))
        await f.stand(690, -312.6, 0); await E("void Object.assign(__t.pursuit.level.watcher,{x:690,z:-315,yaw:0,said:9})"); ok('its lens can be painted', await until("document.getElementById('use').textContent.includes('lens')", 2)); await E(lonely)
        # three tapes
        for i, (x, z, yaw) in enumerate([(699.7, -336.2, -math.pi / 2), (734.6, -326.4, -math.pi / 2), (706.4, -421.5, math.pi / 2)]):
            await f.stand(x, z, yaw, -.1)
            for k in range(3): await put(k, *[(690, -309), (709.6, -350), (723, -368)][k] if i else [(690, -362), (725, -350), (723, -400)][k], 0)
            await step(.15); await shot(f'10-deck{i}'); ok(f'tape {i + 1} can be pulled', 'tape' in await use(), await use()); await pg.keyboard.press('KeyE'); await step(.3)
        ok('three tapes and they lose her file', await E("document.querySelector('#pursuit .word').textContent") == 'They lost your file'); await shot('10-deck3'); await step(6.5); ok('the guards go home', await E('__t.pursuit.level.guards.every(g=>!g.body.visible)')); await shot('11-forgotten')
        # the upper mall, and being followed into it
        await f.stand(-30, 2, math.pi / 2); await ready(); ok('guards in the Hotel, Toilet World and Tokyo after Chapter I', await E("__t.pursuit.level.id") == 'wings'); await E(lonely); await f.stand(-20, 5, math.pi / 2); await put(0, -26, 5, math.pi / 2, 'chase'); await step(.5); await shot('12-hotel')
        await f.stand(-10, 0, -math.pi / 2); lost = await until("!['spot','chase','wind','swing','rest'].includes(__t.pursuit.level.guards[0].mode)", 12); ok('the atrium is safe: he stops at its edge', lost and await g(0, 'x') < -15, '%.1f' % await g(0, 'x'))
        await E('__t.pursuit.reset()'); await f.stand(0, -30, 0); await put(2, 0, -36, 0, 'chase'); await step(.3); await f.stand(690, -304, 0); await step(.4); ok('nobody lands on top of her', await E("__t.pursuit.level.guards.every(g=>Math.hypot(g.x-690,g.z+304)>8)")); await f.stand(690, -318, math.pi); await step(5)
        ok('leave with one on you and they follow you down', await until("__t.pursuit.level.id==='concourse' && __t.pursuit.level.guards.filter(g=>['search','wonder','spot'].includes(g.mode)&&g.z>-316).length===2", 20)); await step(.4); await shot('13-followed')
        await E("document.getElementById('guards').checked=false"); await step(.2); ok('the switch turns them off', await E('!__t.pursuit.level'))
        ok('no page errors', not errors, str(errors[:2])); await b.close()
    print('ALL PASSED' if not bad else 'FAILED: ' + ', '.join(bad)); sys.exit(bool(bad))
asyncio.run(main())
