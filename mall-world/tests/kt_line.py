"""KT's line, against the real bridge and a stand-in engine: places, waits, leaving, and the playtester stepping aside for people.
Usage: python3 mall-world/tests/kt_line.py"""
import asyncio, base64, json, os, struct, sys, tempfile, time, urllib.request
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[2]; PORT = 8797; fails = []; CI = 'Mozilla/5.0 HeadlessChrome/153.0'
def check(n, ok, got=''):
    print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  -> {got}'), flush=True)
    if not ok: fails.append(n)
async def engine(r, w):
    job = None
    async def stream():
        while True: w.write(struct.pack('<BI', 0x11, 8 + 7680) + bytes(8 + 7680)); await w.drain(); await asyncio.sleep(.04)
    try:
        while True:
            k, n = struct.unpack('<BI', await r.readexactly(5)); await r.readexactly(n)
            if k == 3: await asyncio.sleep(.2); w.write(struct.pack('<BI', 0x15, 11) + b'{"ok":true}')
            if k == 2: w.write(struct.pack('<BI', 0x10, 2) + b'{}'); job = asyncio.ensure_future(stream())
    except (asyncio.IncompleteReadError, ConnectionError): pass
    finally:
        if job: job.cancel()
        w.close()
def frame(op, p):
    m, n = os.urandom(4), len(p); h = bytes([0x80 | op]) + (bytes([0x80 | n]) if n < 126 else bytes([254]) + struct.pack('>H', n))
    return h + m + (np.frombuffer(p, np.uint8) ^ np.resize(np.frombuffer(m, np.uint8), n)).tobytes()
class Person:
    async def come(self, ip, ua='Safari', loud=True, **start):
        self.said = []; self.loud = loud; self.r, self.w = await asyncio.open_connection('127.0.0.1', PORT)
        self.w.write((f'GET /talk HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nOrigin: http://localhost:8769\r\nUser-Agent: {ua}\r\nX-Forwarded-For: {ip}\r\n\r\n').encode())
        await self.r.readuntil(b'\r\n\r\n'); self.w.write(frame(1, json.dumps({'type': 'start', 'consent': True, **start}).encode())); self.jobs = [asyncio.ensure_future(self.read()), asyncio.ensure_future(self.mic())]; return self
    async def read(self):
        try:
            while True:
                b = await self.r.readexactly(2); n = b[1] & 127
                if n == 126: n = struct.unpack('>H', await self.r.readexactly(2))[0]
                p = await self.r.readexactly(n)
                if b[0] & 15 == 1: self.said.append(json.loads(p))
        except (asyncio.IncompleteReadError, ConnectionError): self.said.append({'type': 'gone'})
    async def mic(self):
        x = (np.sin(np.arange(1920) / 9) * 3000).astype('<i2').tobytes()
        try:
            while True:
                if self.has('ready'): self.w.write(frame(2, x if self.loud else bytes(3840))); await self.w.drain()
                await asyncio.sleep(.04)
        except ConnectionError: pass
    def has(self, t): return any(m['type'] == t for m in self.said)
    def last(self, t): return next((m for m in reversed(self.said) if m['type'] == t), {})
    def leave(self): self.w.close(); [j.cancel() for j in self.jobs]
async def until(f, s=8):
    end = time.time() + s
    while time.time() < end:
        if f(): return True
        await asyncio.sleep(.05)
    return False
line = lambda: asyncio.to_thread(lambda: json.loads(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/line').read()))
async def main():
    with tempfile.TemporaryDirectory() as d:
        await asyncio.start_unix_server(engine, d + '/e.sock')
        src = (ROOT / 'studio/rig-lab/haru-bridge/bridge.py').read_text().replace('QUIET_SECONDS, LOOP_WORDS, LOOP_DISTINCT = 75', 'QUIET_SECONDS, LOOP_WORDS, LOOP_DISTINCT = 5').replace('NEWS_FEEDS = [', 'NEWS_FEEDS = [] and ['); Path(d, 'bridge.py').write_text(src)
        br = await asyncio.create_subprocess_exec(sys.executable, d + '/bridge.py', '--engine-socket', d + '/e.sock', '--engine-text', '--port', str(PORT), '--log-dir', d + '/log', '--per-hour', '50', '--line-max', '3', '--max-seconds', '20', stderr=open(d + '/b.log', 'w'))
        try:
            await asyncio.sleep(1.5); check('nobody is there at first', await line() == {'talking': False, 'testing': False, 'waiting': 0, 'wait': 0}, await line())
            bot = await Person().come('9.9.9.9', CI, mode='play', scene='trail'); check('the playtester plays when she is free', await until(lambda: bot.has('ready')), bot.said); check('the line says it is only a test', (await line())['testing'])
            a = await Person().come('1.1.1.1', queue=True); check('the playtester steps aside for a visitor', await until(lambda: bot.last('end').get('reason') == 'visitor'), bot.said); check('and the visitor gets KT', await until(lambda: a.has('ready')), a.said)
            bot2 = await Person().come('9.9.9.9', CI, mode='play', scene='trail'); check('the playtester never cuts in on a visitor', await until(lambda: bot2.has('busy')) and not a.has('end'), bot2.said)
            old = await Person().come('5.5.5.5'); check('a page that cannot wait is told she is busy', await until(lambda: old.has('busy')), old.said)
            b = await Person().come('2.2.2.2', queue=True); await until(lambda: b.has('queue')); c = await Person().come('3.3.3.3', queue=True); await until(lambda: c.has('queue')); e = await Person().come('4.4.4.4', queue=True); await until(lambda: e.has('queue'))
            check('people get their place in line', [p.last('queue').get('place') for p in (b, c, e)] == [1, 2, 3], [p.said for p in (b, c, e)]); w = [p.last('queue')['wait'] for p in (b, c, e)]; check('with the longest they could wait', 14 < w[0] < w[1] < w[2] < 100, w)
            l = await line(); check('the page can see the line', l['talking'] and l['waiting'] == 3, l); f = await Person().come('6.6.6.6', queue=True); check('a full line says busy', await until(lambda: f.has('busy')), f.said)
            c.leave(); check('someone leaves and the rest move up', await until(lambda: e.last('queue').get('place') == 2), e.said); check('the next in line stays next', b.last('queue')['place'] == 1)
            a.leave(); check("when a chat ends, the next person gets KT", await until(lambda: b.has('ready')), b.said); check('and was told it was their turn', any(m.get('place') == 0 for m in b.said)); check('the one behind is next', await until(lambda: e.last('queue').get('place') == 1), e.said); check('only one talks at a time', not e.has('ready'))
            b.loud = False; check('a silent visitor is let go while others wait', await until(lambda: b.last('end').get('reason') == 'quiet', 12), b.said[-2:]); check('and the last one gets KT', await until(lambda: e.has('ready')), e.said)
            e.loud = False; await asyncio.sleep(7); check('silence is fine when nobody waits', not e.has('end'), e.said[-2:]); e.leave(); await asyncio.sleep(.5); check('the line is empty again', await line() == {'talking': False, 'testing': False, 'waiting': 0, 'wait': 0}, await line())
            deaf = await Person().come('8.8.8.8', queue=True); await until(lambda: deaf.has('ready')); deaf.jobs[0].cancel(); h = await Person().come('8.8.4.4', queue=True)   # sends sound but never listens
            check('a page that stops listening does not hold up the line', await until(lambda: h.has('ready'), 30), h.said); h.leave(); deaf.leave(); await asyncio.sleep(1)
            bot3 = await Person().come('9.9.9.9', CI, mode='play', scene='trail'); await until(lambda: bot3.has('ready')); g = await Person().come('7.7.7.7', mode='play', scene='night'); check('watching KT play also sends the playtester away', await until(lambda: g.has('ready')), g.said); g.leave()
        finally: br.terminate(); await br.wait()
        if fails or 'Traceback' in Path(d, 'b.log').read_text(): print(Path(d, 'b.log').read_text()[-3000:]); 'Traceback' in Path(d, 'b.log').read_text() and fails.append('bridge log is clean')
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED'); sys.exit(bool(fails))
asyncio.run(main())
