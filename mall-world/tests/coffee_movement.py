"""Focused movement regression for the full web engine.

Run alongside a local HTTP server from the repository root. THREE_DIR can
point to a local Three.js 0.165.0 package; CHROMIUM can select a local browser.
Uses debug coordinates to arrange the reported stance and real keyboard
events thereafter. The two coffee events exercise the actual animation and
mug handlers; the complete chore remains covered by playthrough.py.
"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/mall-world/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
THREE_DIR = os.environ.get('THREE_DIR')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        c = await b.new_context(viewport={'width': 840, 'height': 560})
        if THREE_DIR:
            async def route(r):
                path = os.path.join(THREE_DIR, re.search(r'three@[^/]+/(.*)$', r.request.url).group(1).split('?')[0])
                await (r.fulfill(path=path,content_type='text/javascript') if os.path.exists(path) else r.abort())
            await c.route(re.compile(r'three@'), route)
        pg = await c.new_page()
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto(BASE + '?debug&morning', wait_until='domcontentloaded')
        await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled",timeout=120000)
        await pg.click('#enter')
        await pg.wait_for_function("__t.player.locked && document.pointerLockElement",timeout=15000)
        await pg.wait_for_function("__t.avatar.ready",timeout=120000)
        print('PASS desktop pointer lock and avatar loaded',flush=True)
        await pg.evaluate("Object.assign(__t.player,{yaw:0,pitch:0});__t.player.pos.set(868.65,1.6,-3.74);__t.player.vel.set(0,0,0)")
        await pg.keyboard.down('s')
        await pg.wait_for_function("__t.player.pos.z > -3.55",timeout=20000)
        await pg.keyboard.up('s')
        print('PASS real S key escapes the old overlapping counter position',flush=True)

        await pg.evaluate("__t.player.pos.set(868.65,1.6,-3.5);__t.player.vel.set(0,0,0);dispatchEvent(new CustomEvent('mallworld:step',{detail:{id:'kettle',fx:'pour'}}))")
        await pg.wait_for_function("__t.experience.pouring")
        await pg.keyboard.down('s')
        await pg.wait_for_function("!__t.experience.pouring && __t.player.pos.z > -3.40",timeout=20000)
        await pg.keyboard.up('s')
        print('PASS movement releases optional pour animation',flush=True)
        await pg.evaluate("dispatchEvent(new CustomEvent('mallworld:step',{detail:{id:'kettle',fx:'take'}}))")
        await pg.wait_for_function("__t.experience.carrying && !document.getElementById('mug-action').hidden")
        z = await pg.evaluate('__t.player.pos.z')
        await pg.keyboard.down('s')
        await pg.keyboard.press('u')
        await pg.wait_for_function("__t.experience.sipping",timeout=10000)
        await pg.wait_for_function(f"__t.experience.sipping && __t.player.pos.z > {z + .04}",timeout=15000)
        await pg.keyboard.up('s')
        assert await pg.evaluate('__t.experience.carrying'), 'walking/sipping dropped the mug'
        assert not errors, errors
        print('PASS real S + U keys move while sipping; mug remains carried, no page errors',flush=True)
        await b.close()

if __name__ == '__main__':
    asyncio.run(main())
