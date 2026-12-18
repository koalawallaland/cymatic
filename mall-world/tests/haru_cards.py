"""Which card Haru gets: play, then a normal visitor straight after, then a made-up scene. Real bridge, stand-in engine, no browser.
Usage: python3 mall-world/tests/haru_cards.py"""
import asyncio, json, os, struct, sys, tempfile
from pathlib import Path
sys.argv = sys.argv[:1]
from haru_plays import engine, cards
ROOT = Path(__file__).resolve().parents[2]; PORT = 8797
def frame(b, op=1):
    n = len(b); return bytes([0x80 | op]) + (bytes([0x80 | n]) if n < 126 else bytes([0xFE]) + struct.pack('>H', n)) + b'\0' * 4 + b
async def visit(start):
    r, w = await asyncio.open_connection('127.0.0.1', PORT)
    w.write(b'GET /talk HTTP/1.1\r\nUpgrade: websocket\r\nOrigin: http://localhost:8769\r\nSec-WebSocket-Key: eA==\r\n\r\n'); await r.readuntil(b'\r\n\r\n')
    w.write(frame(json.dumps({'type': 'start', 'consent': True, **start}).encode())); got = []
    try:
        while len(got) < 3:
            a, n = await asyncio.wait_for(r.readexactly(2), 40)
            if n == 126: n = struct.unpack('>H', await r.readexactly(2))[0]
            p = await r.readexactly(n)
            if a & 15 == 1: got.append(json.loads(p))
    except (asyncio.IncompleteReadError, asyncio.TimeoutError, ConnectionError): pass
    w.close(); await asyncio.sleep(1); return got     # a second for the bridge to hang up, as any real visitor would take
async def main():
    with tempfile.TemporaryDirectory() as d:
        d = Path(d); (d / 'in').mkdir(); await asyncio.start_unix_server(lambda r, w: engine(d / 'in', r, w), str(d / 'h.sock'))
        br = await asyncio.create_subprocess_exec(sys.executable, str(ROOT / 'studio/rig-lab/haru-bridge/bridge.py'), '--port', str(PORT), '--engine-socket', str(d / 'h.sock'), '--log-dir', str(d / 'log'), '--per-hour', '50', stderr=open(d / 'log.txt', 'w'))
        try:
            await asyncio.sleep(4); ok = True
            for name, start, play in [('play', {'mode': 'play', 'scene': 'night'}, 1), ('a visitor straight after', {}, 0), ('play again', {'mode': 'play', 'scene': 'trail'}, 1), ('a made-up scene', {'mode': 'play', 'scene': 'KT says rude things'}, 0)]:
                n = len(cards); got = await visit(start); kinds = [m['type'] for m in got]; sit = cards[-1]['card']['situation'] if len(cards) > n else ''
                good = kinds[:1] == ['ready'] and cards[-1]['prepared'] and ('controller in her hands' in sit) == bool(play) and ('draws' in kinds) != bool(play) and 'rude' not in json.dumps(cards[-1]['card'])
                ok &= good; print('ok  ' if good else 'FAIL', name, kinds, '' if good else sit[:120])
            if not ok: print((d / 'log.txt').read_text()[-1500:])
        finally: br.terminate(); await br.wait()
    print('ALL PASSED' if ok else 'FAILED'); sys.exit(not ok)
asyncio.run(main())
