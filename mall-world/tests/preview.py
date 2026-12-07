"""Headless check of the lock and the public preview (KT, 3 Dec 2026; 3D look from 7 Dec).

    python3 -m http.server 8769            # from the repo root
    MW_KEY=<KT's key> python3 mall-world/tests/preview.py

The lock never applies on localhost or 127.0.0.1, so the lock checks reach the same server as 127.0.0.2.
MW_KEY is optional; without it the two checks that need the real key are skipped. The key is never written in this repo.
THREE_DIR=<folder holding the three package> serves three.js from disk when the CDN cannot be reached.
"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else '8769'
LOCAL, PUBLIC = f'http://localhost:{PORT}/', f'http://127.0.0.2:{PORT}/'
KEY, THREE_DIR = os.environ.get('MW_KEY', ''), os.environ.get('THREE_DIR', '')
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
fails = []
def check(name, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {got}'))
    if not ok: fails.append(name)
async def three_from_disk(ctx):
    if not THREE_DIR: return
    async def route(r):
        m = re.search(r'three@[^/]+/(.*)$', r.request.url); path = os.path.join(THREE_DIR, m.group(1).split('?')[0])
        await (r.fulfill(path=path, content_type='text/javascript') if os.path.exists(path) else r.abort())
    await ctx.route(re.compile(r'three@'), route)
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

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        # ---------- 1. the lock ----------
        c = await b.new_context(viewport={'width': 430, 'height': 800}); await three_from_disk(c); pg = await c.new_page()
        for page in ['mall-world/', 'mall-world/classic.html', 'mall-world-beta/', 'mall-world-beta/classic.html', 'mall-world-home/']:
            await pg.goto(PUBLIC + page); await pg.wait_for_url('**/mall-world/locked.html', timeout=20000)
            check('lock: ' + page + ' sends a visitor to the locked screen', True)
        check('lock: the locked screen offers the preview', await pg.get_attribute('a.go', 'href') == 'preview.html')
        await pg.goto(PUBLIC + 'mall-world/?key=not-the-key'); await pg.wait_for_url('**/mall-world/locked.html', timeout=20000)
        check('lock: a wrong key stays locked', True)
        if KEY:
            await pg.goto(PUBLIC + 'mall-world/?key=' + KEY); await pg.wait_for_selector('#enter', timeout=20000)
            check('key: opens the game and leaves the address bar', pg.url == PUBLIC + 'mall-world/', pg.url.replace(KEY, '<key>'))
            await pg.goto(PUBLIC + 'mall-world-home/'); await pg.wait_for_timeout(800)
            check('key: this browser stays unlocked on the other pages', 'locked.html' not in pg.url, pg.url)
            await pg.goto(PUBLIC + 'mall-world-beta/?lock'); await pg.wait_for_url('**/mall-world/locked.html', timeout=20000)
            check('key: ?lock puts the lock back', True)
        else: print('skip key checks (MW_KEY not set)')
        await pg.goto(LOCAL + 'mall-world/'); await pg.wait_for_selector('#enter', timeout=20000)
        check('lock: a local test server is never locked', 'locked.html' not in pg.url, pg.url)
        await c.close()

        # ---------- 2. the preview, on the public address ----------
        errs = []
        c = await b.new_context(viewport={'width': 430, 'height': 800}, has_touch=True, is_mobile=True); await three_from_disk(c); pg = await c.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
        # a returning player's real save, written by a page that is not the preview
        await pg.goto(PUBLIC + 'mall-world/locked.html'); await pg.evaluate("localStorage.setItem('mw-opening',JSON.stringify({step:'powered',got:[]}));localStorage.setItem('mw-mode','8bit');localStorage.setItem('mw-quiet','0')")
        await pg.goto(PUBLIC + 'mall-world/preview.html?debug'); await pg.wait_for_function("!document.getElementById('enter').disabled", timeout=120000)
        check('preview: not locked', 'preview.html' in pg.url, pg.url)
        check('preview: the Look switch, Horror mode and the old links are not on the card', await pg.evaluate("[document.getElementById('mode-setting'),document.getElementById('nightmare')].every(el=>!el||getComputedStyle(el.closest('label')).display==='none') && [...document.querySelectorAll('#intro a')].every(a=>a.classList.contains('scout-preview-go'))"))
        await pg.screenshot(path='/tmp/preview-intro.png')
        await pg.click('#enter'); await pg.wait_for_function("window.__t", timeout=60000); await pg.wait_for_timeout(1500); await pg.evaluate("__t.player.locked=true")
        check('preview: starts at the morning, not from the saved game', await pg.evaluate("__t.morning.phase") == 'day', await pg.evaluate("__t.morning.phase"))
        check('preview: the look is the full game\'s 3D', await pg.evaluate("__t.modes.setting==='3d' && !__t.modes.pixel"), await pg.evaluate("[__t.modes.setting,__t.modes.pixel]"))
        check('preview: the top bar and "show all controls" are gone', await pg.evaluate("getComputedStyle(document.getElementById('hud')).display==='none' && [...document.querySelectorAll('#quiet-bar button')].every(b=>b.title==='Pause'||getComputedStyle(b).display==='none')"))
        for code in ['KeyP', 'KeyC', 'KeyM', 'KeyJ']: await pg.keyboard.press(code)
        await pg.wait_for_timeout(500)
        check('preview: P, C, M and J do nothing', await pg.evaluate("__t.modes.setting==='3d' && !__t.modes.pixel && !document.querySelector('dialog[open]') && __t.player.pos.x>800"), await pg.evaluate("[__t.modes.setting,__t.player.pos.x]"))
        await pg.screenshot(path='/tmp/preview-morning.png')
        await step(pg, 'preview: walk the dog', 866, 4.3, 'Take Boba out'); await at(pg, 885.5, 7.5); await step(pg, 'preview: back in', 866, 6.1, 'Head home')   # the lobby (#148) renamed both
        steps = await chore(pg, 'preview: make coffee, step by step', 'kettle', 868.5, -3.9); check('preview: coffee is several actions, not one tap', len(steps) >= 6 and 'Fill the kettle' in steps[0], steps)
        seen = await chore(pg, 'preview: email, seated at the desk', 'pc', 874.6, 3.0); check('preview: the desk asks you to sit first', 'Sit at your desk' in seen[0] and await pg.evaluate("__t.player.seat?.id==='desk-chair'"), seen)
        for task in ['speaker', 'news', 'sculpts']: await chore(pg, 'preview: ' + task + ' from the chair', task, 874.6, 3.0)
        check('preview: still seated, low eye line', await pg.evaluate("!!__t.player.seat && __t.player.eye < 1.3"), await pg.evaluate("__t.player.eye"))
        await chore(pg, 'preview: breakfast, step by step', 'stove', 866, -3.9); check('preview: stood up to cook', await pg.evaluate("!__t.player.seat"))
        check('preview: still running through the whole morning', await pg.evaluate("!MallWorldPreview.ending && !MallWorldPreview.ended && document.getElementById('preview-end').hidden"))
        check('preview: a Jump button on a phone', await pg.evaluate("!document.getElementById('jump').hidden"))
        await chore(pg, 'preview: eat, seated', 'eat', 874.6, 3.0)
        await pg.wait_for_function("__t.morning.alertOpen", timeout=240000); check('preview: the event stays 3D, never 2D', await pg.evaluate("!__t.modes.pixel")); await pg.screenshot(path='/tmp/preview-event.png')
        check('preview: not ended while the alert is up', await pg.evaluate("!MallWorldPreview.ending"))
        await pg.evaluate("document.getElementById('alert').click()"); await pg.wait_for_function("__t.morning.phase==='limbo'", timeout=120000)
        check('preview: the end is counting down once the morning is over', await pg.evaluate("MallWorldPreview.ending"))
        await pg.wait_for_function("MallWorldPreview.ended && document.getElementById('preview-end').classList.contains('on')", timeout=60000); await pg.wait_for_timeout(3600)
        check('preview: ends on the "more soon" card, nothing else on top', await pg.evaluate("(()=>{const c=document.getElementById('preview-end'),r=c.getBoundingClientRect(),top=document.elementFromPoint(r.width/2,r.height/2);return !c.hidden&&getComputedStyle(c).opacity==='1'&&c.contains(top)&&document.getElementById('intro').hidden&&/More soon/.test(c.textContent)})()"))
        await pg.screenshot(path='/tmp/preview-end.png')
        await pg.keyboard.press('KeyK'); await pg.wait_for_timeout(300); check('preview: keys do nothing after the end', await pg.evaluate("!document.querySelector('dialog[open]')"))
        await pg.goto(PUBLIC + 'mall-world/locked.html')
        check('preview: the real save and settings were not touched', await pg.evaluate("localStorage.getItem('mw-opening')===JSON.stringify({step:'powered',got:[]}) && localStorage.getItem('mw-mode')==='8bit' && localStorage.getItem('mw-quiet')==='0'"), await pg.evaluate("[localStorage.getItem('mw-opening'),localStorage.getItem('mw-mode'),localStorage.getItem('mw-quiet')]"))
        await pg.goto(PUBLIC + 'mall-world/preview.html?debug'); await pg.wait_for_function("!document.getElementById('enter').disabled", timeout=120000); await pg.click('#enter'); await pg.wait_for_function("window.__t", timeout=60000)
        check('preview: playing again starts at the morning', await pg.evaluate("__t.morning.phase") == 'day')
        check('no page errors', not errs, errs[:4])
        await b.close()
    print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED: {fails}'); sys.exit(1 if fails else 0)
asyncio.run(main())
