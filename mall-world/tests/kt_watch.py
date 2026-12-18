"""Watch KT play on KT Live: her 3D model beside the game on her own stage, with the real bridge and a stand-in engine.
Usage: THREE_DIR=... python3 mall-world/tests/kt_watch.py [site-root-url] [offline|trail|angel|night|stop ...]   (SHOTS=<dir>)"""
import asyncio, os, sys, tempfile
from pathlib import Path
ARGV = sys.argv[1:]; sys.argv = sys.argv[:1]
from playwright.async_api import async_playwright
from quest_log import ARGS
from spores import routes
from haru_plays import engine, heard, wrong, cards, seat
BASE = ARGV[0] if ARGV else 'http://localhost:8769/'; ONLY = ARGV[1:] or ['offline', 'trail', 'angel', 'night', 'stop', 'novoice']
ROOT = Path(__file__).resolve().parents[2]; SHOTS = os.environ.get('SHOTS'); fails = []; took = {}
SAVE = '{"v":1,"awake":5,"rooted":{"hotel":5}}'
def check(n, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  -> {got}'), flush=True)
    if not ok: fails.append(n)
async def main():
    with tempfile.TemporaryDirectory() as d:
        d = Path(d); inbox = d / 'in'; inbox.mkdir(); tts = d / 'say'
        tts.write_text(f"""#!/usr/bin/env python3
import sys,wave,time,pathlib
a=sys.argv; t=pathlib.Path(a[a.index('-f')+1]).read_text(); pathlib.Path({str(inbox)!r},f'{{time.time():.6f}}.txt').write_text(t)
w=wave.open(a[a.index('-o')+1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000); w.writeframes(bytes(9600)); w.close()
"""); tts.chmod(0o755)
        await asyncio.start_unix_server(lambda r, w: engine(inbox, r, w), str(d / 'haru.sock'))
        br = await asyncio.create_subprocess_exec(sys.executable, os.environ.get('BRIDGE') or str(ROOT / 'studio/rig-lab/haru-bridge/bridge.py'), '--engine-socket', str(d / 'haru.sock'), '--tts', str(tts), '--log-dir', str(d / 'log'), '--per-hour', '50', stderr=open(d / 'bridge.log', 'w'))
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS + ['--autoplay-policy=no-user-gesture-required'])
            for name in ONLY:
                phone = name in ('offline', 'trail') or name.startswith('phone-'); scene = name.split('-')[-1] if name.split('-')[-1] in ('trail', 'angel', 'night') else 'trail'
                c = await b.new_context(viewport={'width': 320, 'height': 560} if name in ('trail', 'phone-night', 'phone-angel') else {'width': 390, 'height': 844} if phone else {'width': 1280, 'height': 860}, has_touch=phone, is_mobile=phone); await routes(c)
                errs = []; pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:300])); heard.clear(); wrong['n'] = 1
                C = lambda n, ok, got='': check(f'{name}: {n}', ok, got); btn = pg.locator(f'[data-watch={scene}]')
                port = 8799 if name == 'offline' else 8791
                await pg.goto(f'{BASE}studio/rig-lab/?haru=ws://localhost:{port}/talk', wait_until='domcontentloaded'); await pg.evaluate(f"localStorage.setItem('mw-spores','{SAVE}');localStorage.setItem('kt-live-angel-promo',String(Date.now()))")
                await pg.wait_for_function("['ONLINE','OFFLINE'].includes(document.getElementById('haruState').textContent)&&document.getElementById('fallback').hidden", timeout=120000)
                if name != 'offline':
                    C('needs the recording box first', await btn.is_disabled()); await pg.check('#talkConsent')
                seat['down'] = name == 'novoice'      # the page says online, but Haru's engine won't take the call
                C('can be started', await btn.is_enabled()); await btn.click()
                C('only one thing at a time', await pg.locator('#talkStart').is_disabled() and await btn.is_disabled())
                jaw = 0; said = ''; cut = 0
                for k in range(330):
                    await pg.wait_for_timeout(1000)
                    jaw = max(jaw, await pg.evaluate("+document.querySelector('#meters [data-key=jaw] output').textContent")); said += await pg.evaluate("document.getElementById('caption').textContent") + ' '
                    cut = max(cut, await pg.evaluate("(e=>e.hidden?0:e.scrollHeight-e.clientHeight)(document.getElementById('caption'))"))
                    if SHOTS and k in (15, 30, 40, 75): await pg.screenshot(path=f'{SHOTS}/watch-{name}-{k}.png', timeout=90000)
                    if k == 20:
                        C('KT stays on stage beside the game', await pg.evaluate("(()=>{const a=document.getElementById('avatarWrap').getBoundingClientRect(),g=document.getElementById('play').getBoundingClientRect();return a.width>100&&a.height>100&&g.width>200&&(a.left>=g.right-1||a.top>=g.bottom-1)})()"))
                        C('no sideways scroll', await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
                    if name == 'stop' and k == 22: await pg.click('#watchStop')
                    if not await pg.evaluate("document.getElementById('stage').classList.contains('playing')"): break
                k2 = k; st = await pg.inner_text('#watchStatus')
                C('ends the right way', ('Stopped' if name == 'stop' else "That's a wrap") in st, st)
                C("the visitor's own save comes back", await pg.evaluate("localStorage.getItem('mw-spores')") == SAVE and await pg.evaluate("localStorage.getItem('mw-haru-backup')") is None)
                if name == 'novoice': C('she plays on quietly instead of getting stuck', not heard and 'Game:' not in st and k2 < 150, (k2, heard[:2]))
                elif name == 'offline': C('nothing is sent', not heard, heard[:2])
                else:
                    if not os.environ.get('BRIDGE'):   # BRIDGE=<older bridge.py> checks the page still works before the Mac's copy is replaced
                        k = cards[-1]; sit = k['card']['situation']
                        C('Haru knows she is playing this scene', {'trail': 'Mushroom Trail', 'angel': 'Angel Machine', 'night': 'Night Run'}[scene] in sit and 'controller in her hands' in sit and 'tarot deck' not in sit and 'visitor to KT' not in k['card']['relationship'], sit[:200])
                        C('she read the play card before starting', k['prepared']); C('the friend starts the scene, not a stranger', any('we are in' in h for h in heard), heard[:1])
                    if name != 'stop': C('questions and news reach her while her line is quiet', len(heard) >= (7 if scene == 'angel' else 8), len(heard))   # the angel script has 7 lines in a clean run; took[name] = k2
                    C('she is told what happens and her words are captioned', len(heard) > 0 and ('Oh wow' in said or name == 'stop'), said[-200:]); C('her mouth moves with her voice', jaw > 20, jaw)
                C('captions are never cut off', cut <= 1, cut)
                await pg.wait_for_timeout(1500); C('talking and watching are both open again', await btn.is_enabled() and (name == 'offline' or await pg.locator('#talkStart').is_enabled()))
                if SHOTS: await pg.screenshot(path=f'{SHOTS}/watch-{name}-end.png', full_page=True, timeout=90000)
                C('no script errors', not errs, errs[:3]); await c.close()
            await b.close()
        br.terminate(); await br.wait()
        if fails: print((d / 'bridge.log').read_text()[-1500:])
    print('seconds per scene', took)
    print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED: ' + '; '.join(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
