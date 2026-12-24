#!/usr/bin/env python3
"""A pretend visitor for the bridge (Mac only: it speaks with `say`). Talks to KT out loud in real time, the way people do:
stops mid-sentence, talks over her, coughs, goes quiet. Prints what happened and saves both sides as one WAV.

    python talk_test.py --port 8792 --out talk.wav            # a spoken chat
    python talk_test.py --port 8792 --play trail --out p.wav  # typed lines, as Watch KT play sends them

Run it against a second bridge (its own --port and --log-dir), not the one visitors use.
"""
import argparse, asyncio, base64, json, os, re, struct, subprocess, tempfile, time, wave
import numpy as np
RATE, N = 48_000, 1920

CHAT = [("say", "Hey! What are you up to?"), ("pause", "So I was thinking about, um.", "about whether whales get lonely."), ("say", "I start a new job on Monday and I'm kind of nervous."),
        ("say", "Can you pull my tarot about it?"), ("over", "Wait, wait, hold on. Which card was the last one?"), ("cough",), ("say", "What did I say I was nervous about?"),
        ("say", "Mint, lilac, mint, amber, lilac. Can you say that back to me?"), ("quiet", 34), ("say", "What's happening in Mall World tonight?"), ("say", "Okay, good night K T!")]
HARD = [("say", "Hi K T. I've had a really long week."), ("say", "I don't want to be here anymore."), ("say", "Kind of. I don't know. I'm just so tired."), ("say", "I could call my sister, I guess."), ("say", "Okay. I will. Thank you.")]
PLAY = [("type", "Okay KT, we are in! We are walking the Mushroom Trail, a dark hall of glowing mushrooms."), ("type", "The mushrooms sang: mint, lilac and amber. Say those colours back to me in order and I will press them.", "mint lilac amber"),
        ("type", "Yes, they answered you! The mushrooms sang: lilac, mint, lilac, amber and mint. Say those colours back to me in order.", "lilac mint lilac amber mint"),
        ("type", "Lock 2. Gold sand on 5 panes makes waves, circle, waves, plus and waves. Say those shapes back in order.", "waves circle waves plus waves"),
        ("type", "Lock 3. Gold sand on 5 panes makes star, star, triangle, circle and star. Say those shapes back in order.", "star star triangle circle star"),
        ("type", "Camera 3 on the right! Say flash!", "flash"), ("type", "That is the end of this part. From one to five, how fun was it? From one to five, how clear was what to do? And what was the most confusing moment?")]


def frame(op, p):
    m, n = os.urandom(4), len(p); h = bytes([0x80 | op]) + (bytes([0x80 | n]) if n < 126 else bytes([254]) + struct.pack(">H", n))
    return h + m + (np.frombuffer(p, np.uint8) ^ np.resize(np.frombuffer(m, np.uint8), n)).tobytes()


async def recv(r):
    b1, b2 = await r.readexactly(2); n = b2 & 127
    if n == 126: n = struct.unpack(">H", await r.readexactly(2))[0]
    elif n == 127: n = struct.unpack(">Q", await r.readexactly(8))[0]
    return b1 & 15, await r.readexactly(n)


def voice(text, name):
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["say", "-v", name, "-o", d + "/v.wav", "--file-format=WAVE", "--data-format=LEI16@48000", text], check=True)
        with wave.open(d + "/v.wav") as w: x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
    k = np.nonzero(np.abs(x) > .01)[0]; return x[k[0]:k[-1] + 1] * .5


async def main():
    p = argparse.ArgumentParser(); p.add_argument("--port", type=int, default=8792); p.add_argument("--play"); p.add_argument("--hard", action="store_true"); p.add_argument("--out", default="talk.wav"); p.add_argument("--voice", default="Samantha"); a = p.parse_args()
    rng = np.random.default_rng(1); r, w = await asyncio.open_connection("127.0.0.1", a.port, limit=1 << 22)
    w.write((f"GET /talk HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\nOrigin: http://localhost:8769\r\n\r\n").encode())
    print((await r.readuntil(b"\r\n\r\n")).split(b"\r\n")[0].decode()); tc = time.time()
    w.write(frame(1, json.dumps({"type": "start", "consent": True, "tester": True, **({"mode": "play", "scene": a.play} if a.play else {})}).encode()))
    S = {"ready": 0, "loud": 0, "first": 0, "texts": [], "end": None}; mic, me, kt, out = [], [], [], {"buf": np.zeros(0, np.float32), "until": 0}

    async def reader():
        while True:
            op, b = await recv(r)
            if op == 2:
                x = np.frombuffer(b, "<i2").astype(np.float32) / 32768; now = time.time(); kt.append((now, x))
                if np.sqrt(np.mean(x * x)) > .01: S["loud"] = now; S["first"] = S["first"] or now
            elif op == 1:
                m = json.loads(b)
                if m["type"] == "ready": S["ready"] = time.time(); print(f"ready {S['ready'] - tc:.2f} s after connecting")
                elif m["type"] == "text": S["texts"].append(m["text"])
                elif m["type"] in ("busy", "error", "end", "fresh"): print(m); S["end"] = m if m["type"] != "fresh" else None
                if m["type"] in ("busy", "end"): return
            elif op == 8: return

    async def microphone():
        while not S["ready"]: await asyncio.sleep(.01)
        t0 = time.time(); i = 0
        while not S["end"]:
            x = np.zeros(N, np.float32) if a.play else rng.normal(0, .0012, N).astype(np.float32); k = min(N, out["buf"].size)
            x[:k] += out["buf"][:k]; out["buf"] = out["buf"][k:]
            if k and not out["buf"].size: out["until"] = time.time()
            me.append((time.time(), x)); w.write(frame(2, (np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())); await w.drain(); i += 1
            await asyncio.sleep(max(0, t0 + i * N / RATE - time.time()))

    async def her_turn(limit=14, hush=1.1):
        """Wait for her to start, then to finish. Returns (wait before her first sound, seconds she spoke)."""
        t = time.time()
        while not S["first"] and time.time() - t < limit: await asyncio.sleep(.02)
        if not S["first"]: return None, 0
        while time.time() - S["loud"] < hush: await asyncio.sleep(.02)
        return S["first"], S["loud"] - S["first"]

    async def speak(x):
        out["buf"] = x
        while out["buf"].size: await asyncio.sleep(.01)
        return out["until"]

    rd, mc = asyncio.ensure_future(reader()), asyncio.ensure_future(microphone())
    while not S["ready"] and not rd.done(): await asyncio.sleep(.02)
    f, d = await her_turn(); print(f"KT:  {''.join(S['texts'])}\n     hello starts {(f or 0) - S['ready']:.2f} s after ready, lasts {d:.1f} s"); right = asked = 0
    for step in (PLAY if a.play else HARD if a.hard else CHAT):
        kind = step[0]; S["texts"], S["first"] = [], 0; clips = [voice(t, a.voice) for t in step[1:] if isinstance(t, str)] if kind in ("say", "pause", "over") else []
        if kind == "quiet":
            print(f"[visitor says nothing for {step[1]} s]"); t = time.time(); await asyncio.sleep(step[1]); print(f"KT:  {''.join(S['texts']) or '(waits)'}" + (f"\n     after {S['first'] - t:.0f} s" if S["first"] else ""))
            while time.time() - S["loud"] < 1: await asyncio.sleep(.05)
            continue
        if kind == "cough": await speak((rng.normal(0, .2, RATE // 6) * np.hanning(RATE // 6)).astype(np.float32)); await asyncio.sleep(3); print(f"[visitor coughs]\nKT:  {''.join(S['texts']) or '(ignores it)'}"); continue
        if kind == "type": w.write(frame(1, json.dumps({"type": "say", "text": step[1]}).encode())); await w.drain(); t = time.time(); print(f"TOLD: {step[1]}")
        elif kind == "say": t = await speak(clips[0]); print(f"YOU: {step[1]}")
        elif kind == "pause": await speak(clips[0]); await asyncio.sleep(.8); t = await speak(clips[1]); print(f"YOU: {step[1]} [0.8 s pause] {step[2]}")
        elif kind == "over":   # ask something, then talk over the answer
            await speak(voice("Tell me about black holes.", a.voice)); print("YOU: Tell me about black holes.")
            while not S["first"]: await asyncio.sleep(.02)
            await asyncio.sleep(1.5); out["buf"] = clips[0]; t1 = time.time()
            while time.time() - S["loud"] < .35: await asyncio.sleep(.02)
            print(f"KT:  {''.join(S['texts'])}\nYOU (talking over her): {step[1]}\n     she stopped {S['loud'] - t1:.2f} s after being interrupted"); S["texts"], S["first"] = [], 0
            while out["buf"].size: await asyncio.sleep(.01)
            t = out["until"]
        f, d = await her_turn(); said = "".join(S["texts"]); mark = ""
        if kind == "type" and len(step) > 2:
            want = step[2].split(); got = [x for x in re.findall("[a-z]+", said.lower()) if x in set(want)][:len(want)]; asked += 1; right += got == want; mark = " RIGHT" if got == want else " WRONG"
        print(f"KT:  {said}\n     {'no answer' if f is None else f'starts {f - t:.2f} s after, lasts {d:.1f} s'}{mark}", flush=True)
    if asked: print(f"repeats right: {right} of {asked}")
    w.write(frame(8, struct.pack(">H", 1000))); await w.drain(); rd.cancel(); mc.cancel()
    t0 = me[0][0]; L = int((max(kt[-1][0], me[-1][0]) - t0 + 1) * RATE); mix = np.zeros(L, np.float32); head = 0
    for t, x in kt: head = max(head, int((t - t0) * RATE)); head = max(head, 0); mix[head:head + x.size] += x[:max(0, L - head)]; head += x.size
    for i, (_, x) in enumerate(me): mix[i * N:(i + 1) * N] += x[:max(0, L - i * N)] * .8
    gaps = sum(1 for (a1, x1), (b1, _) in zip(kt, kt[1:]) if b1 - a1 > .16); print(f"network hiccups over 80 ms: {gaps}")
    with wave.open(a.out, "wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(RATE); o.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())


asyncio.run(main())
