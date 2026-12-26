import asyncio, sys, os, re
THREE_DIR = os.environ.get('THREE_DIR')  # serve three.js from a local package when the CDN is out of reach
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/mall-world/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
FAST = "localStorage.setItem('mall-pixel','1');localStorage.setItem('mw-view','first');localStorage.setItem('mw-quiet','0');localStorage.setItem('mw-panels-over-world','0');localStorage.setItem('mw-seq',JSON.stringify(['collapse','firstlisten','door019']));"
POWERED = "try{if(!sessionStorage.getItem('seeded')){" + FAST + "for(const k of ['mw-teeth','mw-workshop','mw-bloom','mw-field','mw-dex'])localStorage.removeItem(k);localStorage.setItem('mw-opening',JSON.stringify({step:'powered',got:['inverter','cable','fuse']}));sessionStorage.setItem('seeded','1')}}catch(e){}"
fails = []
def check(name, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {got}'))
    if not ok: fails.append(name)
async def label(pg): return await pg.evaluate("document.getElementById('use').hidden?'':document.getElementById('use').textContent")
async def at(pg, x, z, wait=900):
    await pg.evaluate(f"(()=>{{__t.player.pos.x={x};__t.player.pos.z={z};__t.player.vel.set(0,0,0)}})()"); await pg.wait_for_timeout(wait); return await label(pg)
async def use(pg, wait=700): await pg.evaluate("document.getElementById('use').click()"); await pg.wait_for_timeout(wait)
async def chore(pg, name, task, x, z, tries=80):
    """Do one morning task the way a player does: walk to it, then keep pressing Use (sit down, each step, each wait) until it is done."""
    if await pg.evaluate(f"__t.morning.done.includes('{task}')"): check(name, True); return ['(already done from the chair)']
    if not await pg.evaluate("!!__t.player.seat?.desk && ['pc','speaker','news','sculpts','eat'].includes('" + task + "')"): await pg.evaluate("__t.player.stand()")
    first = await at(pg, x, z); seen = [first]
    for _ in range(tries):
        if await pg.evaluate(f"__t.morning.done.includes('{task}')"): break
        if await pg.evaluate("document.getElementById('desk-terminal')?.open"): await pg.click("#desk-close"); await pg.wait_for_timeout(350)
        l = await label(pg)
        if l and l not in seen: seen.append(l)
        if l and not await pg.evaluate("document.getElementById('use').classList.contains('waiting')"): await use(pg, 250)
        else: await pg.wait_for_timeout(300)
    if await pg.evaluate("document.getElementById('desk-terminal')?.open"): await pg.click("#desk-close"); await pg.wait_for_timeout(350)
    check(name, await pg.evaluate(f"__t.morning.done.includes('{task}')"), seen)
    return seen
async def step(pg, name, x, z, expect):
    l = await at(pg, x, z); check(name, expect in l, l)
    if expect in l: await use(pg)
async def thread(pg): return await pg.evaluate("document.getElementById('thread').textContent")
async def start(b, url, seed, errs):
    c = await b.new_context(viewport={'width': 430, 'height': 800}, has_touch=True, is_mobile=True); await c.add_init_script(seed)
    if THREE_DIR:
        async def route(r):
            path = os.path.join(THREE_DIR, re.search(r'three@[^/]+/(.*)$', r.request.url).group(1).split('?')[0])
            await (r.fulfill(path=path, content_type='text/javascript') if os.path.exists(path) else r.abort())
        await c.route(re.compile(r'three@'), route)
    pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
    await pg.goto(url); await pg.wait_for_function("!document.getElementById('enter').disabled", timeout=120000)
    await pg.click('#enter'); await pg.wait_for_function("window.__t", timeout=60000); await pg.wait_for_timeout(1500); await pg.evaluate("__t.player.locked=true"); return pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []
        # ---------- 1. the normal morning, the event, limbo ----------
        pg = await start(b, BASE + '?morning&debug', "try{" + FAST + "}catch(e){}", errs)
        check('morning: nothing from limbo on screen', await pg.evaluate("document.body.classList.contains('mw-day') && getComputedStyle(document.getElementById('keys-btn')).display==='none' && document.getElementById('pd-dock').hidden && document.getElementById('thread').textContent===''"))
        check('morning: phone top bar is folded', await pg.evaluate("document.getElementById('hud').classList.contains('fold')"))
        check('morning: followers are chatting', await pg.evaluate("document.querySelectorAll('#chatwin li').length>0"))
        check('Boba: waits by the door before the leash', await pg.evaluate("(()=>{let d;__t.scene.traverse(o=>{if(o.userData&&o.userData.boba)d=o});return !!d&&d.userData.boba.target.sit===1&&Math.abs(d.position.x-866.7)<.6})()"))
        await pg.evaluate("__t.morning.sound.ctx"); await pg.wait_for_timeout(1200); check('sound: the ordinary morning has no 8-bit figure', await pg.evaluate("__t.chip.played") == 0, await pg.evaluate("__t.chip.played"))
        # KT, 21 Dec: wake up, then radio, water, garden and shoes, then Boba; the street is off-colour; Boba leads to the
        # drone trays; back home there is a note on the floor (Jung's real line) and glowing mushrooms in the garden.
        check('wake: the eyes open on a fresh morning', await pg.evaluate("__t.wake.woke"))
        l = await at(pg, 866, 4.3); check('morning: Boba waits until the four small things are done', 'Take Boba out' not in l, l)
        for name, x, z, lab in [('radio', 873.6, 2.2, 'Turn on the radio'), ('purifier', 864.2, -1.55, 'water purifier'), ('garden', 864.2, -2.7, 'Switch on the garden'), ('shoes', 864.6, 4.0, 'Put on your shoes')]:
            await step(pg, 'morning: ' + name, x, z, lab)
        check('morning: the FM radio is playing', '♪' in await pg.evaluate("__t.morning.signals.radio"), await pg.evaluate("__t.morning.signals.radio"))
        check('morning: all four done before the walk', await pg.evaluate("['radio','purifier','garden','shoes'].every(t=>__t.morning.done.includes(t))"))
        await step(pg, 'morning: walk the dog', 866, 4.3, 'Take Boba out'); check('walk: keys in hand on the way out', await pg.evaluate("document.getElementById('wake-keys').classList.contains('go')")); check('morning: the front door goes down to the lobby', await pg.evaluate("__t.lobby.inside")); l = await at(pg, 1300, 44.6); check('lobby: the glass doors go outside', 'Out to the street' in l, l); await use(pg, 2500)
        check('walk: the street is lilac-pink', await pg.evaluate("__t.wake.tint > .1"), await pg.evaluate("__t.wake.tint"))
        stopped = said = ''
        for i in range(160):   # walk the sidewalk at a player's pace so Boba can lead
            await pg.evaluate("__t.player.pos.x=Math.min(__t.player.pos.x+.12,872.5);__t.player.pos.z=6.6;__t.player.vel.set(0,0,0)"); await pg.wait_for_timeout(110)
            said = await pg.evaluate("document.getElementById('said').textContent")
            if 'A tray of drone parts' in said: stopped = said; break
        check('walk: Boba stops at the first drone tray', bool(stopped), said)   # collecting all three is in boba_walk.py
        await at(pg, 885.5, 7.5); await step(pg, 'morning: back in', 866, 6.1, 'Head home')
        await pg.wait_for_timeout(800); check('home: a note on the floor', await pg.evaluate("__t.wake.noteShown"))
        check('home: glowing mushrooms in the garden', await pg.evaluate("__t.wake.mushrooms"))
        await step(pg, 'home: pick up the note', 868.6, 2.9, 'Pick up the note')
        txt = await pg.evaluate("document.getElementById('wake-note').hidden?'':document.getElementById('wake-note').textContent")
        check('note: Jung’s own line from Aion, credited', 'happens outside, as fate' in txt and 'Aion' in txt and 'refuse to confront' not in txt, txt)
        await pg.click('#wake-note button'); await pg.wait_for_timeout(500); check('note: kept, and the game goes on', await pg.evaluate("__t.wake.noteRead && !__t.wake.noteOpen"))
        await step(pg, 'garden: look closer at the mushrooms', 864.25, -2.25, 'Look closer at the mushrooms')
        check('garden: the mushrooms say find the others', 'There are others out there like you. Find them.' in await pg.evaluate("document.getElementById('said').textContent"))
        steps = await chore(pg, 'morning: make coffee, step by step', 'kettle', 868.5, -3.9); check('morning: coffee is several actions, not one tap', len(steps) >= 6 and 'Fill the kettle' in steps[0], steps)
        seen = await chore(pg, 'morning: email, seated at the desk', 'pc', 874.6, 3.0); check('morning: the desk asks you to sit first', 'Sit at your desk' in seen[0] and await pg.evaluate("__t.player.seat?.id==='desk-chair'"), seen)
        for task in ['speaker', 'news', 'sculpts']: await chore(pg, 'morning: ' + task + ' from the chair', task, 874.6, 3.0)
        check('morning: still seated, low eye line', await pg.evaluate("!!__t.player.seat && __t.player.eye < 1.3"), await pg.evaluate("__t.player.eye"))
        await pg.evaluate("__t.player.stand()")
        await pg.evaluate("__t.player.jump()"); await pg.wait_for_function("__t.player.lift>.2", timeout=20000); check('body: jump leaves the floor', True); await pg.wait_for_function("__t.player.lift===0", timeout=20000); check('body: and lands', True)
        await at(pg, 873.7, -3.4); check('body: the bed offers a seat', 'Sit on the bed' in await label(pg), await label(pg)); await use(pg); check('body: seated on the bed', await pg.evaluate("__t.player.seat?.id") == 'bed'); check('body: Use stands you up', 'Stand up' in await label(pg), await label(pg)); await use(pg); check('body: standing again', await pg.evaluate("!__t.player.seat"))
        await at(pg, 873.35, -3.9); check('the note by the bed', 'Read the note' in await label(pg), await label(pg)); await use(pg)
        await at(pg, 876.3, 2.4); check('easter egg: the framed photo by the desk', 'Look at the photo' in await label(pg), await label(pg)); await use(pg)
        await pg.evaluate("__t.morning.startEvent()")   # the finished drone does this (family_breakfast.py plays it)
        await pg.wait_for_function("__t.morning.alertOpen", timeout=240000); check('event: tension rose', await pg.evaluate("MallWorldState.tension>50"), await pg.evaluate("MallWorldState.tension"))
        await pg.evaluate("document.getElementById('alert').click()"); await pg.wait_for_function("__t.morning.phase==='limbo'", timeout=120000)
        await pg.wait_for_function("document.querySelectorAll('#chatwin li.them').length>0", timeout=240000); check('limbo: someone who is not a follower speaks', True)
        check('limbo: instrument button appears', await pg.evaluate("getComputedStyle(document.getElementById('keys-btn')).display!=='none'"))
        await pg.context.close()
        # ---------- 2. from "your place has power" to Chamber 019 ----------
        pg = await start(b, BASE + '?debug', POWERED, errs); T = "__t"
        check('thread: card', 'card' in await thread(pg), await thread(pg))
        await step(pg, 'card on the Pomera', 873.6, 3.0, 'Read the card'); await pg.evaluate("document.querySelector('#ws-close').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('enter').click()"); await pg.wait_for_timeout(600); await pg.evaluate("__t.player.locked=true")
        for key, x, z in await pg.evaluate("__t.workshop.pickups.map(p=>[p.key,p.x,p.z])"): await step(pg, 'part: ' + key, x + .6, z + .6, 'Take')
        check('thread: the wall hums', 'hums' in await thread(pg), await thread(pg))
        await step(pg, 'door: listen', 876.3, .6, 'Listen at the door')
        for i in [0, 2, 4]: await pg.evaluate(f"__t.keys.play({i})"); await pg.wait_for_timeout(350)
        await pg.wait_for_timeout(600); await step(pg, 'door: opens to 110 220 330', 876.3, .6, 'Go to the workshop')
        await step(pg, 'bench: assemble', 960, -2.3, 'Assemble'); await step(pg, 'bench: operate', 960, -2.3, 'Operate')
        await pg.evaluate("document.querySelectorAll('#ws-q button')[2].click()"); await pg.wait_for_function("document.getElementById('ws-out').textContent.length>30", timeout=120000)
        check('Hare answers', True); await pg.evaluate("document.querySelector('#ws-close').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.getElementById('enter').click()"); await pg.wait_for_timeout(600); await pg.evaluate("__t.player.locked=true")
        check('thread: heal the ground', 'heal' in await thread(pg), await thread(pg))
        hs = [s for s in await pg.evaluate("__t.hail.stones.map(s=>[s.patch.def.id,s.x,s.z,s.rings])") if s[0] == 'atrium'][0]
        await step(pg, 'hail: cut one open', hs[1], hs[2] + 1.2, 'Cut the hailstone'); await pg.wait_for_function("document.querySelector('#hail .count').textContent.includes('pad')", timeout=120000)
        check('hail: rings name the pad', f'pad {hs[3]}' in await pg.evaluate("document.querySelector('#hail .count').textContent")); await pg.evaluate("document.querySelector('#hail button').click()")
        pt = [x for x in await pg.evaluate("__t.bloom.patches.map(p=>[p.def.id,p.x,p.z,p.def.pad])") if x[0] == 'atrium'][0]
        await step(pg, 'ground: seed the patch', pt[1], pt[2] + 1.4, 'Seed the patch')
        await pg.evaluate("__t.keys.play((%d+1)%%6)" % pt[3]); await pg.wait_for_timeout(450); check('ground: a wrong note grows nothing', await pg.evaluate("__t.bloom.patches[1].p===0"))
        for i in range(17): await pg.evaluate(f"__t.keys.play({pt[3]})"); await pg.wait_for_timeout(420)
        check('ground: held after steady feeding', await pg.evaluate("__t.bloom.healed===1"), await pg.evaluate("__t.bloom.patches[1].p")); await pg.evaluate("__t.bloom.close()")
        await at(pg, 866, 10, 1200); check('street: dusk once the ground is held (neon, wet road)', await pg.evaluate("__t.street.dusk"))
        check('thread: velvet case', 'velvet' in await thread(pg), await thread(pg))
        await step(pg, 'tooth: velvet case', 963.6, -2.6, 'Open the velvet case'); await step(pg, 'tooth: fit it', 956.1, -2.9, 'Fit the receiver')
        await step(pg, 'door 019: perceived', 3, 21.6, 'signature')
        for i in await pg.evaluate("__t.dentition.state.sig"): await pg.evaluate(f"__t.keys.play({i})"); await pg.wait_for_timeout(350)
        await pg.wait_for_timeout(600); await step(pg, 'door 019: opens to the signature', 3, 21.6, 'Enter Chamber 019'); await pg.wait_for_timeout(600)
        check('Chamber 019: zone label', 'CHAMBER 019' in await pg.evaluate("document.getElementById('zone').textContent"))
        await step(pg, 'receiver: listen', 1040, -.2, 'Listen through the tooth')
        for i in range(5): await pg.evaluate(f"document.querySelectorAll('#teeth .tray button')[{i}].click()"); await pg.wait_for_timeout(200)
        check('receiver: the reveal', await pg.evaluate("__t.dentition.heard"))
        check('thread: ground still to hold', 'ground held' in await thread(pg), await thread(pg))
        # ---------- the places dreamers recognise ----------
        await pg.evaluate("document.querySelector('#teeth .close').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.getElementById('enter').click()"); await pg.wait_for_timeout(600); await pg.evaluate("__t.player.locked=true")
        await step(pg, 'elevator: call', -3, 21.9, 'Call the elevator')
        check('elevator: cabin', await pg.evaluate("__t.depths.where()") == 'cab'); await step(pg, 'elevator: press a floor', 1120.8, 39.5, 'Use elevator controls'); await pg.wait_for_function("__t.depths.where()===''", timeout=120000)
        check('elevator: it loops back to the atrium', await pg.evaluate("__t.depths.state.loops>=1 && !__t.depths.arrived"))
        await pg.wait_for_timeout(500); check('zone label restored', 'ATRIUM' in await pg.evaluate("document.getElementById('zone').textContent"))
        await at(pg, -3, 21.9); await use(pg); await pg.evaluate("(()=>{__t.player.pos.x=1120;__t.player.pos.z=40.9;__t.player.vel.set(0,0,0)})()"); await pg.wait_for_function("__t.depths.arrived", timeout=240000)
        await pg.wait_for_timeout(800); check('standing still goes down: the lower floor', await pg.evaluate("__t.depths.where()") == 'lower' and 'NOT LISTED' in await pg.evaluate("document.getElementById('zone').textContent"))
        await step(pg, 'lower floor: payphone', 1112, -4.9, 'Pick up the phone'); await step(pg, 'lower floor: escalator', 1137, 0, 'Ride the escalator')
        await pg.wait_for_function("__t.depths.where()==='top'", timeout=300000); await pg.wait_for_timeout(600); await step(pg, 'exit: push through', 1183, 0, 'Push through the exit')
        check('exit: returns you inside', await pg.evaluate("__t.depths.where()==='lower' && __t.depths.exits===1"))
        await pg.wait_for_function("['lower','exit'].every(k=>__t.book.pages.some(p=>p.id===k))", timeout=60000); check('Book: both places are pages', True)
        await step(pg, 'lower floor: elevator back up', 1099.5, 0, 'Call the elevator'); check('back in the atrium', await pg.evaluate("__t.depths.where()") == '')
        # ---------- the one path: the quiet frame ----------
        # since 4 Dec (cae08ca, 48abd54) the drone dock stays visible in the quiet frame; since 18 Dec, with power on, the first objective names the scout (drones first), then the car
        QUIET = POWERED.replace("localStorage.setItem('mw-quiet','0');localStorage.setItem('mw-panels-over-world','0');", "localStorage.removeItem('mw-quiet');localStorage.removeItem('mw-depths');")
        await pg.context.close(); pg = await start(b, BASE + '?debug', QUIET, errs); await pg.wait_for_timeout(1500)
        shown = await pg.evaluate("['hud','dream-hud','sig','chatwin','atmosphere','thread','book-toast'].filter(i=>{const e=document.getElementById(i);return e&&getComputedStyle(e).display!=='none'})")
        check('quiet frame: the panels are parked', await pg.evaluate("document.body.classList.contains('mw-quiet')") and not shown, shown)
        check('quiet frame: one line says what is next (power is on, so the scout: drones first)', 'scout' in (await pg.evaluate("document.getElementById('obj-text').textContent")).lower(), await pg.evaluate("document.getElementById('obj-text').textContent"))
        check('street elevator: not there before the ground is held', not await pg.evaluate("__t.depths.doorShown"))
        check('look: limbo is 8-bit until the ground is held', await pg.evaluate("__t.modes.amount") == 1, await pg.evaluate("__t.modes.amount"))
        await pg.evaluate("__t.morning.sound.ctx"); c0 = await pg.evaluate("__t.chip.played"); await pg.wait_for_timeout(1800); c1 = await pg.evaluate("__t.chip.played"); check('sound: the remembered street plays its 8-bit figure', c1 > c0, (c0, c1))
        await at(pg, 866, 10, 1000); check('street: no dusk before the ground is held', not await pg.evaluate("__t.street.dusk"))
        hx, hz = await pg.evaluate("(()=>{const p=__t.bloom.patches[0];return [p.x+Math.cos(1.1)*3.1,p.z+Math.sin(1.1)*3.1]})()"); l = await at(pg, hx, hz); check('quiet frame: hailstones wait', 'hail' not in l.lower(), l)
        await pg.evaluate("document.querySelector('#quiet-bar button').click()"); await pg.wait_for_timeout(400); check('quiet frame: ☰ brings every control back', await pg.evaluate("getComputedStyle(document.getElementById('hud')).display!=='none'"))
        await pg.evaluate("document.querySelector('#quiet-bar button').click()"); await pg.wait_for_timeout(300)
        await at(pg, -3, 21.9); await use(pg); await pg.evaluate("(()=>{__t.player.pos.x=1120;__t.player.pos.z=40.9;__t.player.vel.set(0,0,0)})()"); await pg.wait_for_function("__t.depths.arrived", timeout=300000); await pg.wait_for_timeout(600)
        check('look: the lower floor is 8-bit (remembered)', await pg.evaluate("__t.modes.amount") == 1, await pg.evaluate("__t.modes.amount"))
        c0 = await pg.evaluate("__t.chip.played"); await pg.wait_for_timeout(1500); c1 = await pg.evaluate("__t.chip.played"); check('sound: the lower floor keeps its own music (no 8-bit figure over it)', c1 == c0, (c0, c1))
        check('lower floor: nothing tells you what to do', await pg.evaluate("document.getElementById('obj-text').textContent") == '')
        check('lower floor: sound layers are running', await pg.evaluate("!!__t.depths.sound"))
        await pg.evaluate("__t.depths.state.exits=3"); await pg.wait_for_timeout(400); check('ending: the payphone rings after the third exit', await pg.evaluate("__t.depths.ringing"))
        await step(pg, 'ending: answer the phone', 1112, -4.9, 'Answer the phone'); await pg.wait_for_function("document.querySelector('#chapter-end .pick').classList.contains('on')", timeout=120000)
        check('ending: the chapter card', 'CHAPTER I' in await pg.evaluate("document.getElementById('chapter-end').textContent"))
        await pg.click('#chapter-end .go'); await pg.wait_for_timeout(1200); await pg.evaluate("__t.player.locked=true")
        check('ending: continuing is a choice', await pg.evaluate("__t.depths.next && document.getElementById('chapter-end').hidden && !__t.player.frozen"))
        await pg.wait_for_function("__t.book.pages.some(p=>p.id==='ch1')", timeout=60000); check('Book: the chapter entry', True)
        print('lights on:', await pg.evaluate("__t.polish.lightsOn"), ' pixel ratio:', await pg.evaluate("__t.polish.ratio"))
        check('no script errors', not errs, errs[:4]); await b.close()
    print(f"\n{'ALL PASSED' if not fails else str(len(fails)) + ' FAILED: ' + ', '.join(fails)}"); sys.exit(1 if fails else 0)
if __name__ == "__main__": asyncio.run(main())
