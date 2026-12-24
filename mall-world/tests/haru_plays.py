"""Haru plays, end to end, with the real bridge and a stand-in for Haru's engine (the real one only runs on KT's Mac).
The stand-in greets, then answers each thing the page says: a wrong answer first, then right ones, sometimes chatter.
Usage: THREE_DIR=... python3 mall-world/tests/haru_plays.py [base-url] [scene ...]   (SHOTS=<dir> saves screenshots)
KT_REAL=1 plays with the real KT through her public endpoint instead of the stand-in (exit code 3 if her voice is off),
and checks only what the game does, not what she says. REPORT=<dir> saves her test pass for each scene (.md and .json)."""
import asyncio, json, os, re, struct, sys, tempfile, time, urllib.request
import numpy as np
from pathlib import Path
from playwright.async_api import async_playwright
from quest_log import ARGS
from spores import routes
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/mall-world/'
ONLY = sys.argv[2:] or ['silent', 'trail', 'angel', 'night', 'backrooms']
ROOT = Path(__file__).resolve().parents[2]; SHOTS = os.environ.get('SHOTS'); REAL = bool(os.environ.get('KT_REAL')); REPORT = os.environ.get('REPORT'); SMALL = bool(os.environ.get('SMALL')); fails = []; heard = []   # SMALL: a smaller desktop window, for slow CI machines
def check(n, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  -> {got}'), flush=True)
    if not ok: fails.append(n)
AWAY = 'the test stepped aside'; tries = {}; skipped = []; patience = {'waited': 0}
def her_line():
    """Who is with the real KT right now ({} when her bridge is older or can't say)."""
    try:
        url = json.loads((ROOT / 'studio/rig-lab/haru-endpoint.json').read_text())['url'].replace('wss://', 'https://').replace('/talk', '/line')
        return json.loads(urllib.request.urlopen(url, timeout=8).read())
    except Exception: return {}
async def her_turn():
    """Visitors come first: wait until nobody has been with KT, or waiting for her, for 20 seconds. All the waiting in a run adds up to 25 minutes at most."""
    free = 0
    while patience['waited'] < 25 * 60:
        l = await asyncio.to_thread(her_line); free = 0 if l.get('talking') or l.get('testing') or l.get('waiting') else free + 1
        if free >= 3 or not l: return True
        await asyncio.sleep(10); patience['waited'] += 10
    return False
wrong = {'n': 0}; scene_now = {'id': ''}
PLAN = {'trail': 'Ooh, let us play a wrong one on purpose!', 'angel': 'Just play it straight.', 'night': 'Let one camera through and see what happens!', 'backrooms': 'Let the watcher catch us, I want to see it.'}
def reply(t):
    m = re.search(r'sang: (.*?)\. Say|makes (.*?)\. Say', t)
    if m:
        words = re.findall(r'\w+', (m[1] or m[2]).replace(' and ', ' ')); wrong['n'] += 1
        if wrong['n'] == 1: words = words[::-1]          # the first answer is wrong on purpose
        if wrong['n'] == 3: return 'Hmm. I am thinking about the moon.'    # and one is no answer at all
        return 'Ooh, okay. ' + ', '.join(words) + '!'
    if 'Tester plan' in t: return PLAN.get(scene_now['id'], 'Just play it straight.')
    if 'Tester time' in t: return 'Fun, four out of five! Clear, three. I loved the singing lights. The waiting was a little confusing.'
    return 'Flash! Oh wow, I love that.'
cards = []; seat = {'taken': None}
async def engine(inbox, r, w):
    if seat['taken'] or seat.get('down'): w.write(struct.pack('<BI', 0x14, 4) + b'busy'); w.close(); return    # one client at a time, like the real engine
    me = seat['taken'] = object(); read = None
    async def send(k, p): w.write(struct.pack('<BI', k, len(p)) + p); await w.drain()
    words = []    # the real Haru sends sound the whole time, quiet included
    async def talk(text): words.extend(re.findall(r'\S+\s*', text))
    async def stream():
        t = np.arange(1920) / 48000; loud = (.25 * np.sin(2 * np.pi * 210 * t) * np.sin(np.pi * t / t[-1])).astype('<f4').tobytes(); t0 = time.monotonic(); n = 0; left = 0
        while True:
            if not left and words: await send(0x12, words.pop(0).encode()); left = 5
            await send(0x11, b'\0' * 8 + (loud if left else (np.random.randn(1920) * .0005).astype('<f4').tobytes())); left = max(0, left - 1); n += 1
            await asyncio.sleep(max(0, t0 + n * .04 - time.monotonic()))
    async def mind():
        seen = 0; await talk('Hello! I am KT.')
        while True:
            await asyncio.sleep(.1); files = sorted(inbox.glob('*.txt'))
            if len(files) > seen: t = files[seen].read_text(); seen += 1; heard.append(t); await asyncio.sleep(.5); await talk(reply(t))
    job = None
    for f in inbox.glob('*.txt'): f.unlink()
    try:
        while True:
            k, n = struct.unpack('<BI', await r.readexactly(5)); body = await r.readexactly(n)
            if k == 3: read = body
            if k == 2: cards.append({'card': json.loads(body)['card'], 'prepared': body == read})
            if k == 3: await send(0x15, b'{"ok":true}')
            if k == 2: await send(0x10, b'{}'); job = asyncio.gather(stream(), mind())
    except (asyncio.IncompleteReadError, ConnectionError): pass
    finally:
        if job: job.cancel(); job.add_done_callback(lambda j: j.cancelled() or j.exception())
        await asyncio.sleep(.8)                              # and it takes a moment to let go
        if seat['taken'] is me: seat['taken'] = None
        w.close()
async def main():
    with tempfile.TemporaryDirectory() as d:
        d = Path(d); inbox = d / 'in'; inbox.mkdir(); tts = d / 'say'
        tts.write_text(f"""#!/usr/bin/env python3
import sys,wave,time,pathlib
a=sys.argv; t=pathlib.Path(a[a.index('-f')+1]).read_text(); pathlib.Path({str(inbox)!r},f'{{time.time():.6f}}.txt').write_text(t)
w=wave.open(a[a.index('-o')+1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000); w.writeframes(bytes(9600)); w.close()
"""); tts.chmod(0o755)
        if not REAL: await asyncio.start_unix_server(lambda r, w: engine(inbox, r, w), str(d / 'haru.sock'))
        br = None if REAL else await asyncio.create_subprocess_exec(sys.executable, os.environ.get('BRIDGE') or str(ROOT / 'studio/rig-lab/haru-bridge/bridge.py'), '--engine-socket', str(d / 'haru.sock'), '--tts', str(tts), '--log-dir', str(d / 'log'), '--per-hour', '50', '--max-seconds', '900', stderr=open(d / 'bridge.log', 'w'))
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS + ['--autoplay-policy=no-user-gesture-required'])
            todo = list(ONLY)
            while todo:
                scene = todo.pop(0); tries[scene] = tries.get(scene, 0) + 1
                if REAL and (tries[scene] > 3 or not await her_turn()): print(f'    note: KT was with visitors, so she did not play {scene} this time'); skipped.append(scene); continue
                phone = scene in ('trail', 'silent'); c = await b.new_context(viewport={'width': 390, 'height': 844} if phone else {'width': 800, 'height': 540} if SMALL else {'width': 1280, 'height': 860}, has_touch=phone, is_mobile=phone); await routes(c)
                scene_now['id'] = scene; errs = []; pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:300])); heard.clear(); wrong['n'] = 0 if scene == 'trail' else 1 if scene == 'angel' else 9
                await pg.goto(BASE + ('haru-plays.html?test' if REAL else 'haru-plays.html?test&haru=ws://localhost:8791/talk')); await pg.evaluate("localStorage.setItem('mw-spores','{\"v\":1,\"awake\":5,\"rooted\":{\"hotel\":5}}')")
                try: await pg.wait_for_function("document.body.classList.contains('online')", timeout=60000)
                except Exception:
                    if not REAL: raise
                    print("KT's voice is offline, so she can't play right now."); sys.exit(3)
                C = lambda n, ok, got='': check(f'{scene}: {n}', ok, got)
                if scene == 'silent':
                    C('no scene can start before a choice is made', await pg.locator('[data-scene=trail]').is_disabled()); await pg.check('#silent')
                else: await pg.check('#consent')
                await pg.click(f'[data-scene={"trail" if scene == "silent" else scene}]')
                aside = False
                for k in range(330):
                    await pg.wait_for_timeout(1000)
                    if REAL and 'talking with someone else' in await pg.inner_text('#status'): aside = True; break   # someone got to her first
                    if SHOTS and k in (18, 45, 75): await pg.screenshot(path=f'{SHOTS}/haru-{scene}-{k}.png', timeout=90000)
                    if await pg.evaluate("document.body.dataset.mode==='done'"): break
                await pg.wait_for_timeout(600); log = await pg.inner_text('#log'); st = await pg.inner_text('#status')
                if REAL and (aside or AWAY in st): print(f'    {scene}: a visitor came for KT, so this waits and starts over'); await c.close(); todo.insert(0, scene); continue
                print('    ' + log.replace('\n', ' ')[:1500])
                if SHOTS: await pg.screenshot(path=f'{SHOTS}/haru-{scene}-end.png', full_page=True, timeout=90000)
                C('the scene plays to its end', "That’s a wrap" in st or (REAL and 'five minutes' in st), st); C('notes can be saved', await pg.evaluate("document.getElementById('save').href.startsWith('blob:')"))
                C("the player's own save comes back untouched", await pg.evaluate("localStorage.getItem('mw-spores')") == '{"v":1,"awake":5,"rooted":{"hotel":5}}' and await pg.evaluate("localStorage.getItem('mw-haru-backup')") is None)
                C('no sideways scroll', await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
                if scene == 'silent': C('nothing was sent to Haru', not heard, heard[:2])
                elif not REAL:
                    C('she is told what happens, within the bridge limit', len(heard) > 4 and max(map(len, heard)) <= 280, len(heard)); C('her words are on the page', 'Oh wow' in log); C('her verdict is asked for', any('Tester time' in h for h in heard) and 'singing lights' in log)
                    qa = await pg.evaluate('__haru.last'); C('her scores are heard', (qa.get('scores') or {}) == {'fun': 4, 'clear': 3}, qa.get('scores')); C('what she found confusing is in the bug report', any(b['sev'] == 'polish' and 'confusing' in b['title'] for b in qa['bugs']), [b['title'] for b in qa['bugs']])
                if REAL: pass
                elif scene == 'trail': C('her wrong answer really fails, and her right one works', 'Wrong notes' in log and 'Played back mint, lilac and amber' in log)
                if not REAL and scene in ('trail', 'angel'): C('when she wanders off the autopilot steps in', 'No clear answer' in log)
                if not REAL and scene == 'night': C('her call fires the beams', 'on her call' in log)
                if REAL and scene != 'silent': C('she picks a test plan', "KT's plan: " in log, log[:300])
                if not REAL and scene != 'silent':
                    C('she picks her own test plan', "KT's plan: " + {'trail': 'play a wrong tune', 'angel': 'play it straight', 'night': 'let one camera through', 'backrooms': 'let the Watcher catch us'}[scene] in log, log[:300])
                    if scene == 'trail': C('her plan runs: a wrong tune is refused', 'Her plan worked: the mushrooms would not take a wrong tune' in log)
                    if scene == 'night':
                        # At 1-2 fps the run can end before camera 2 arrives; only judge her plan once the game got there.
                        if 'Let camera 2 slip past, as KT planned' in log or (await pg.evaluate('__haru.last'))['checks']: C('her plan runs: camera 2 is let through', 'Let camera 2 slip past, as KT planned' in log)
                        else: print('    note: camera 2 not reached in this run, so her plan was not judged')
                qa = await pg.evaluate('__haru.last')
                print('    QA: ' + json.dumps({k: qa[k] for k in ('verdict', 'perf', 'helped')}) + ' bugs: ' + '; '.join(f"{b['sev']} {b['title']}" for b in qa['bugs'])[:900])
                C('the test pass has a verdict, and no check she reached failed', qa['verdict']['of'] >= 3 and all(c['ok'] for c in qa['checks'].values()), qa['checks'])
                if len(qa['checks']) < qa['verdict']['of']: print(f"    note: {qa['verdict']['of'] - len(qa['checks'])} check(s) not reached in this run")
                C('no script errors or blockers found by her probe', not any(b['sev'] == 'blocker' or b['title'].startswith('Script error') for b in qa['bugs']), [b['title'] for b in qa['bugs']])
                C('no script errors', not errs, errs[:3])
                if REPORT:
                    Path(REPORT).mkdir(parents=True, exist_ok=True); (Path(REPORT) / f'{scene}.md').write_text(qa['md'])
                    (Path(REPORT) / f'{scene}.json').write_text(json.dumps({'scene': scene, 'real': REAL, 'verdict': qa['verdict'], 'bugs': qa['bugs'], 'checks': qa['checks'], 'helped': qa['helped'], 'ok': not any(f.startswith(scene + ':') for f in fails)}, indent=1))
                await c.close()
            await b.close()
        if br: br.terminate(); await br.wait()
        if fails and br: print((d / 'bridge.log').read_text()[-1500:])
    if REPORT and REAL: Path(REPORT).mkdir(parents=True, exist_ok=True); (Path(REPORT) / 'skipped.txt').write_text(' '.join(skipped))   # the workflow has the stand-in play these
    if skipped: print('Not played by KT: ' + ', '.join(skipped))
    print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED: ' + '; '.join(fails)); sys.exit(1 if fails else 0)
if __name__ == '__main__': asyncio.run(main())
