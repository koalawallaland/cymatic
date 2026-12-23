#!/usr/bin/env python3
"""Sit with the real KT as a visitor who says nothing, and print what she says.

    python3 try_quiet.py --port 8792 --seconds 240 [--type 150:"You okay?"]
Run a spare bridge for it (another --port and --log-dir), never the live one.
"""
import argparse, asyncio, base64, json, os, struct, time

def fr(op,p):
    m=os.urandom(4); h=bytes([0x80|op]); l=len(p); h+=bytes([0x80|l]) if l<126 else bytes([0x80|126])+struct.pack(">H",l)
    return h+m+bytes(c^m[i%4] for i,c in enumerate(p))
last = 0
def show(t, m):
    global last
    if m['type'] == 'text':
        if t - last > 12: print(f'\n  ({t:.0f}s) ', end=''); last = t
        print(m['text'], end='', flush=True)
    else: print(f'\n  [{t:.1f}s {m["type"]}]', end='', flush=True)


async def chat(port, secs, typed=()):
    r,w=await asyncio.open_connection('127.0.0.1',port)
    w.write(f"GET /talk HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\nOrigin: https://koalawallaland.github.io\r\n\r\n".encode())
    await r.readuntil(b"\r\n\r\n")
    w.write(fr(1,json.dumps({"type":"start","consent":True}).encode()))
    async def rd():
        while True:
            h=await r.readexactly(2); l=h[1]&127
            if l==126: l=struct.unpack(">H",await r.readexactly(2))[0]
            elif l==127: l=struct.unpack(">Q",await r.readexactly(8))[0]
            p=await r.readexactly(l)
            if h[0]&15==1: show(time.time()-t0,json.loads(p))
    t0=time.time(); T=asyncio.ensure_future(rd()); typed=list(typed)
    sent = 0
    while time.time()-t0<secs and not T.done():
        due = int((time.time()-t0)/.04)
        for _ in range(min(due-sent, 10)): w.write(fr(2,b'\0'*3840))
        sent = due; await asyncio.sleep(.02)
        if typed and time.time()-t0>typed[0][0]: typed_now = typed.pop(0); print(f"\n  <{typed_now[0]}s VISITOR TYPED: {typed_now[1]}>"); w.write(fr(1,json.dumps({"type": "say", "text": typed_now[1]}).encode()))
    T.cancel(); w.close()

p = argparse.ArgumentParser(); p.add_argument("--port", type=int, required=True); p.add_argument("--seconds", type=int, default=240); p.add_argument("--type", action="append", default=[])
a = p.parse_args(); asyncio.run(chat(a.port, a.seconds, [(float(t.split(":", 1)[0]), t.split(":", 1)[1]) for t in a.type])); print()
