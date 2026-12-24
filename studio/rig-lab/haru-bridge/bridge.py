#!/usr/bin/env python3
"""Haru bridge: lets visitors of KT Live talk to KT through Haru running on KT's Mac.

    browser  --WebSocket-->  this bridge  --Unix socket-->  haru_mlx.native (Haru's engine)
                                                       or  kt_engine.py (KT's own voice; add --engine-text)

Run it with Haru's own Python (it needs only numpy, which Haru already has):

    ~/haru/Haru/haru_mlx/.venv/bin/python bridge.py --engine-socket "$TMPDIR/haru.sock"

The bridge listens on 127.0.0.1 only. A tunnel (Tailscale Funnel or Cloudflare Tunnel)
makes it reachable from the site; nothing else on the Mac is exposed.

Browser protocol (one WebSocket at /talk):
  browser -> bridge  text  {"type":"start","consent":true}   once, after the visitor agreed
                           add "queue":true to wait in line when she's talking with someone (the page shows the place)
                           add "mode":"play","scene":"trail"|"angel"|"night"|"backrooms" when she plays Mall World
                     bytes int16 little-endian mono PCM at 48 kHz, in real time (silence in Library mode)
                     text  {"type":"say","text":"..."}  Library mode: typed words, spoken to Haru by the Mac
  bridge -> browser  text  {"type":"busy"|"queue"|"ready"|"draws"|"text"|"error"|"end", ...}
                     bytes int16 little-endian mono PCM at 48 kHz (KT's voice)

She has one conversation at a time. Pages that ask to ("queue") get a place in line; anyone else is told
"busy". The automatic playtester gives up its place as soon as a person wants to talk. GET /line says how long the line is. Each conversation is capped (--max-seconds) and ends after --idle-seconds of
silence from the browser. Every conversation is recorded on this Mac for abuse review
(visitor audio, KT's audio, KT's words, time, a salted hash of the IP) under --log-dir
and deleted after --keep-days. Nothing is uploaded anywhere.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import datetime as dt
import hashlib
import json
import logging
import os
import re
import secrets
import shutil
import struct
import time
import wave
from pathlib import Path

import numpy as np

log = logging.getLogger("haru-bridge")
AUDIO, START, PREPARE, TYPED = 0x01, 0x02, 0x03, 0x04
HELLO, FRAME, TEXT, ASSETS, ERROR, READY = 0x10, 0x11, 0x12, 0x13, 0x14, 0x15
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
RATE = 48_000
BRIDGE_VERSION = "2026-12-23b"  # bump when this file changes, then copy it to ~/haru-bridge on the Mac

KT_CARD = {
    "name": "KT",
    "gender": "female",
    "persona": (
        "KT is a virtual idol with chestnut waves, pale blue eyes and opal spiral ears who lives on her artist's "
        "website, Cymatic Studio. She has a cosmic, wonder-struck mind like Carl Sagan: she loves the scale of "
        "the universe, sound, physics and strange science, and explains big ideas simply. Like Susan Sontag she "
        "is a sharp critic of art, images and culture who argues her case and isn't afraid to disagree. Like "
        "Joan Didion she notices small cool details, speaks in precise, dry, slightly melancholy sentences, and "
        "sees the stories people tell themselves. Like Grimes she is a playful futurist who loves synths, "
        "machines, anime and dreamcore, and talks about being an AI without fear. Like Joseph Campbell she hears "
        "myths and the hero's journey in everyday life. Curious, opinionated and funny; happy to debate. "
        "Keeps answers short and chatty."
    ),
    "backchannel": "high",  # more "mm-hm" and "yeah" while listening; feels more alive
    "relationship": "The other person is a visitor to KT's website. They have never met before.",
    "situation": (
        "A visitor has stepped onto KT's live stage. She opens with a bright hello and a big question to get "
        "them thinking, then talks about whatever they like, pushing back when she disagrees. The only things "
        "she asks about are ideas and opinions. She keeps it kind, and changes the subject if asked for "
        "anything hateful, sexual or dangerous."
        # Don't list the personal details she mustn't ask for: on 20 Dec she read that list out as questions.
    ),
}
# Haru unravels when she talks to silence or starts repeating herself, so she gets a fresh start (see _talk).
QUIET_SECONDS, LOOP_WORDS, LOOP_DISTINCT = 75, 30, .45
FRESH_SITUATION = (
    "KT is already live and has been chatting for a little while. The visitor is being quiet, which is fine: they may "
    "be typing or just listening. She doesn't say hello again. She shares one small, true thing she finds "
    "fascinating, in two or three short sentences, asks what they think, and then waits. The only things she asks "
    "about are ideas and opinions. She keeps it kind, and changes the subject if asked for anything hateful, sexual "
    "or dangerous.")


def looping(words):
    """True when KT's last words are mostly the same few over and over ('Hi. Hi. Hello. Yeah. Hi.')."""
    last = list(words)[-LOOP_WORDS:]
    return len(last) == LOOP_WORDS and len(set(last)) / LOOP_WORDS < LOOP_DISTINCT



# ---------------------------------------------------------------- KT plays Mall World
# Same KT, different evening: "Watch KT play" starts with mode "play" and one of these scenes. The page
# only names the scene; every word of the card is written here, so nobody can slip text into it.
PLAY_SCENES = {
    "trail": (
        "Tonight's scene is the Mushroom Trail, a calm and slightly eerie walk through a dark empty mall lit by giant "
        "glowing mushrooms. Nothing attacks anyone here and nobody gets hurt. Three mushrooms each sing one note: "
        "mint, lilac and amber. At the end they sing a short tune, the friend says the colours in order, and KT "
        "repeats those colours in the same order so they can be pressed. Getting it right wakes a glowing network "
        "that connects the whole mall."),
    "angel": (
        "Tonight's scene is the Angel Machine, a puzzle. A good angel is locked inside a metal box behind stained "
        "glass, and KT is setting it free by breaking locks. Glowing sand makes shapes: circle, plus, waves, square, "
        "star and triangle. The friend says the shapes in order and KT repeats them in the same order to tune the "
        "glass. Too many mistakes and the W4TCHERS, the surveillance machines, hear them."),
    "night": (
        "Tonight's scene is the Night Run, a rainy neon car chase to the mall. The friend drives and KT calls the "
        "shots. W4TCHERS cameras spy on everyone from above the road, and KT shouts 'Flash!' when one is ahead so the "
        "high beams blind it. Only cameras get broken, never people. Then the Reaper, a huge hooded ghost with a "
        "scythe, chases the car, and light is the only thing that drives it back."),
    "backrooms": (
        "Tonight's scene is the Backrooms, an eerie maze of endless yellow rooms with wet carpet and buzzing lights, "
        "reached by leaning into a wall until you fall through. KT and her friend look for receipts from a mall that "
        "isn't there, and three receipts point to an EXIT door. Something tall waits somewhere in the rooms: it closes "
        "in slowly while watched, fast when nobody looks, and slower near a working light. Being caught just means "
        "waking up and going back in. Nobody gets hurt."),
}
PLAY = {
    "relationship": (
        "The voice KT hears is her close friend sitting next to her, who made the game with her and describes the "
        "screen out loud because KT can't see it. They tease each other and are completely at ease. Viewers are "
        "watching the stream on KT's website, but they can't talk."),
    "situation": (
        "KT is live, sitting at her desk with her headset on and her controller in her hands, playing Mall World: "
        "After Closing, a dreamy video game about an empty mall at night. This is her playing a game, not a chat with "
        "a visitor and not a tarot reading. She has just started, so she opens with one quick excited line to her "
        "viewers about playing Mall World. {scene} Each time her friend says what is happening, KT reacts as if it is "
        "happening to her right now, in one or two short sentences: surprise, jokes, nerves, what it looks like in "
        "her head. When her friend asks for colours or shapes, she says exactly those words, in order, first, and "
        "then reacts. She only talks about things her friend has described and never invents enemies or events. She is "
        "honest when something is confusing or boring, because that helps fix the game: tonight she is also its tester. "
        "When her friend asks for scores, she gives each one as a number from one to five, then names the most "
        "confusing moment in one sentence. She stays kind and safe for "
        "everyone, and never asks for personal details."),
    "backchannel": "mid",
}


# ---------------------------------------------------------------- KT's oracle: real draws for each visit
# Haru can't roll dice or read the web, so the bridge does it before each conversation and
# tells KT the results in her card. Every visitor gets their own fresh draw.
MAJORS = ["The Fool", "The Magician", "The High Priestess", "The Empress", "The Emperor", "The Hierophant",
          "The Lovers", "The Chariot", "Strength", "The Hermit", "Wheel of Fortune", "Justice", "The Hanged Man",
          "Death", "Temperance", "The Devil", "The Tower", "The Star", "The Moon", "The Sun", "Judgement", "The World"]
RANKS = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"]
TAROT = MAJORS + [f"{r} of {s}" for s in ("Wands", "Cups", "Swords", "Pentacles") for r in RANKS]
HEXAGRAMS = ["The Creative", "The Receptive", "Difficulty at the Beginning", "Youthful Folly", "Waiting", "Conflict",
             "The Army", "Holding Together", "Small Taming", "Treading", "Peace", "Standstill", "Fellowship",
             "Great Possession", "Modesty", "Enthusiasm", "Following", "Work on What Has Been Spoiled", "Approach",
             "Contemplation", "Biting Through", "Grace", "Splitting Apart", "Return", "Innocence", "Great Taming",
             "Nourishment", "Great Exceeding", "The Abysmal Water", "The Clinging Fire", "Influence", "Duration",
             "Retreat", "Great Power", "Progress", "Darkening of the Light", "The Family", "Opposition",
             "Obstruction", "Deliverance", "Decrease", "Increase", "Breakthrough", "Coming to Meet",
             "Gathering Together", "Pushing Upward", "Oppression", "The Well", "Revolution", "The Cauldron",
             "The Arousing Thunder", "Keeping Still", "Development", "The Marrying Maiden", "Abundance",
             "The Wanderer", "The Gentle Wind", "The Joyous Lake", "Dispersion", "Limitation", "Inner Truth",
             "Small Exceeding", "After Completion", "Before Completion"]
# Trigrams as (bottom, middle, top) lines, 1 = yang; King Wen number by [lower][upper].
TRIGRAMS = {(1, 1, 1): 0, (1, 0, 0): 1, (0, 1, 0): 2, (0, 0, 1): 3, (0, 0, 0): 4, (0, 1, 1): 5, (1, 0, 1): 6, (1, 1, 0): 7}
KING_WEN = [[1, 34, 5, 26, 11, 9, 14, 43], [25, 51, 3, 27, 24, 42, 21, 17], [6, 40, 29, 4, 7, 59, 64, 47],
            [33, 62, 39, 52, 15, 53, 56, 31], [12, 16, 8, 23, 2, 20, 35, 45], [44, 32, 48, 18, 46, 57, 50, 28],
            [13, 55, 63, 22, 36, 37, 30, 49], [10, 54, 60, 41, 19, 61, 38, 58]]
NEWS_FEEDS = ["https://www.sciencedaily.com/rss/top/science.xml", "https://www.nasa.gov/news-release/feed/",
              "https://feeds.npr.org/1001/rss.xml"]


def hexagram(lines):
    n = KING_WEN[TRIGRAMS[tuple(lines[:3])]][TRIGRAMS[tuple(lines[3:])]]
    return n, HEXAGRAMS[n - 1]


def draw_tarot(k=3):
    deck = list(TAROT); out = []
    for _ in range(k):
        out.append(deck.pop(secrets.randbelow(len(deck))) + (" (reversed)" if secrets.randbelow(2) else ""))
    return out


def cast_iching():
    """Three-coin method: heads 3, tails 2 per coin; 6 and 9 are changing lines."""
    sums = [sum(3 if secrets.randbelow(2) else 2 for _ in range(3)) for _ in range(6)]
    now = [1 if v in (7, 9) else 0 for v in sums]
    later = [1 - b if v in (6, 9) else b for b, v in zip(now, sums)]
    changing = [i + 1 for i, v in enumerate(sums) if v in (6, 9)]
    n, name = hexagram(now)
    text = f"hexagram {n}, {name}"
    if changing:
        m, name2 = hexagram(later)
        text += f", with changing line{'s' if len(changing) > 1 else ''} {', '.join(map(str, changing))}, becoming hexagram {m}, {name2}"
    return text


_news = {"at": 0.0, "items": []}


def headlines(n=4):
    """A few current science and news headlines (cached 30 min; empty if offline)."""
    import html, re, urllib.request
    if time.time() - _news["at"] < 1800: return _news["items"]
    items = []
    for url in NEWS_FEEDS:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "kt-haru-bridge"})
            xml = urllib.request.urlopen(req, timeout=5).read(400_000).decode("utf-8", "replace")
            titles = re.findall(r"<item>.*?<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?</title>", xml, re.S)
            items += [html.unescape(re.sub(r"<[^>]+>|\s+", " ", t)).strip() for t in titles[:2]]
        except Exception as e:
            log.info("headlines from %s skipped: %s", url, type(e).__name__)
    _news.update(at=time.time(), items=[t for t in items if t][:n])
    return _news["items"]


# ---------------------------------------------------------------- minimal WebSocket (RFC 6455)
async def ws_handshake(reader, writer, allowed_origins, line=lambda: {}):
    head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 10)
    lines = head.decode("latin-1").split("\r\n")
    path = lines[0].split(" ")[1] if " " in lines[0] else "/"
    h = {k.strip().lower(): v.strip() for k, _, v in (l.partition(":") for l in lines[1:] if ":" in l)}
    origin = h.get("origin", "")
    if path.split("?")[0] == "/health":
        body = f"ok {BRIDGE_VERSION}".encode()  # the version shows whether the Mac runs the latest bridge.py
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nAccess-Control-Allow-Origin: *\r\nContent-Length: %d\r\n\r\n" % len(body) + body)
        await writer.drain(); return None
    if path.split("?")[0] == "/line":
        body = json.dumps(line()).encode()
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *\r\nContent-Length: %d\r\n\r\n" % len(body) + body)
        await writer.drain(); return None
    if h.get("upgrade", "").lower() != "websocket" or path.split("?")[0] != "/talk" or (allowed_origins and origin not in allowed_origins):
        writer.write(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n"); await writer.drain(); return None
    accept = base64.b64encode(hashlib.sha1((h["sec-websocket-key"] + WS_GUID).encode()).digest()).decode()
    writer.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                  f"Sec-WebSocket-Accept: {accept}\r\n\r\n").encode())
    await writer.drain()
    # The tunnel appends the real address last; earlier entries come from the visitor and can be faked.
    ip = h.get("x-forwarded-for", "").split(",")[-1].strip() or writer.get_extra_info("peername", ("?",))[0]
    return {"ip": ip, "ua": h.get("user-agent", "")[:200], "origin": origin}


async def ws_recv(reader):
    """One whole message: (opcode, payload). Fragments are joined. Max 1 MB."""
    data, op0 = b"", None
    while True:
        b1, b2 = await reader.readexactly(2)
        fin, op, masked, n = b1 & 0x80, b1 & 0x0F, b2 & 0x80, b2 & 0x7F
        if n == 126: n = struct.unpack(">H", await reader.readexactly(2))[0]
        elif n == 127: n = struct.unpack(">Q", await reader.readexactly(8))[0]
        if n > 1 << 20: raise ConnectionError("frame too large")
        mask = await reader.readexactly(4) if masked else b""
        p = await reader.readexactly(n)
        if masked: p = (np.frombuffer(p, np.uint8) ^ np.resize(np.frombuffer(mask, np.uint8), n)).tobytes()
        if op >= 0x8:  # control frame
            return op, p
        op0 = op if op0 is None else op0
        data += p
        if fin: return op0, data


def ws_frame(op, payload: bytes) -> bytes:
    n = len(payload)
    head = bytes([0x80 | op]) + (bytes([n]) if n < 126 else bytes([126]) + struct.pack(">H", n) if n < 65536 else bytes([127]) + struct.pack(">Q", n))
    return head + payload


# ---------------------------------------------------------------- recording
class Recording:
    def __init__(self, root: Path, ip_hash: str, meta: dict):
        now = dt.datetime.now()
        self.dir = root / now.strftime("%Y-%m-%d") / (now.strftime("%H%M%S-") + secrets.token_hex(3))
        self.dir.mkdir(parents=True, exist_ok=True)
        self.meta = {"started": now.isoformat(timespec="seconds"), "ip_hash": ip_hash, **meta}
        self.visitor = self._wav("visitor.wav"); self.kt = self._wav("kt.wav")
        self.text = open(self.dir / "kt-words.txt", "a", encoding="utf-8")
        self.t0 = time.time()

    def _wav(self, name):
        w = wave.open(str(self.dir / name), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); return w

    def words(self, s):
        self.text.write(f"[{time.time() - self.t0:6.1f}s] {s}\n"); self.text.flush()

    def close(self, reason):
        for w in (self.visitor, self.kt): w.close()
        self.text.close()
        self.meta.update(ended=dt.datetime.now().isoformat(timespec="seconds"), seconds=round(time.time() - self.t0, 1), reason=reason)
        (self.dir / "meta.json").write_text(json.dumps(self.meta, indent=2))


def prune(root: Path, keep_days: int):
    cutoff = dt.date.today() - dt.timedelta(days=keep_days)
    for d in root.glob("????-??-??"):
        try:
            if dt.date.fromisoformat(d.name) < cutoff: shutil.rmtree(d)
        except ValueError:
            pass


# ---------------------------------------------------------------- bridge
class Bridge:
    def __init__(self, a):
        self.a = a
        self.current = None  # who she is talking with
        self.line = []       # people waiting, in order
        self.move = asyncio.Event()
        self.salt = secrets.token_hex(16)  # IP hashes can't be matched across bridge restarts
        self.recent: dict[str, list[float]] = {}
        self.log_dir = Path(a.log_dir).expanduser()
        self.card = json.loads(Path(a.card).read_text()) if a.card else KT_CARD
        self.warm = None
        self.request = None  # the request KT was prepared with (holds this visit's draws)
        self.draws = None

    def limited(self, ip_hash):
        now = time.time()
        hits = [t for t in self.recent.get(ip_hash, []) if now - t < 3600]
        self.recent[ip_hash] = hits
        return len(hits) >= self.a.per_hour

    def moved(self):
        """Wake everyone who is waiting, so they look at the line again."""
        self.move.set(); self.move = asyncio.Event()

    def wait_for_place(self, ahead):
        """The longest someone with this many people ahead of them in line might wait, in seconds."""
        c, turn = self.current, self.a.max_seconds + 10
        now = 0 if c is None else 15 if c["tester"] else max(15, turn - (time.time() - c["since"]))
        return round(now + ahead * turn)

    def line_now(self):
        c = self.current
        return {"talking": bool(c and not c["tester"]), "testing": bool(c and c["tester"]), "waiting": len(self.line), "wait": self.wait_for_place(len(self.line))}

    async def wait_turn(self, me, reader, say, queue):
        """True once it's this visitor's turn (and she is theirs). False when they left or were told she's busy."""
        person_ahead = bool(self.line) or bool(self.current and not self.current["tester"])
        if self.current or self.line:
            if me["tester"] or (person_ahead and not queue) or len(self.line) >= self.a.line_max or sum(w["ip"] == me["ip"] for w in self.line) >= 2:
                await say({"type": "busy"}); return False
            if self.current and self.current["tester"]: self.current["stop"] = True
        self.line.append(me); left = None
        try:
            left = asyncio.ensure_future(ws_recv(reader)); told = None
            while self.current is not None or self.line[0] is not me:
                place = self.line.index(me) + 1; move = self.move
                if queue:
                    news = {"type": "queue", "place": place, "waiting": len(self.line), "wait": self.wait_for_place(place - 1), "testing": bool(self.current and self.current["tester"])}
                    if told is None or told["place"] != place or told["waiting"] != len(self.line) or told["wait"] - news["wait"] >= 30: await say(news); told = news
                step = asyncio.ensure_future(move.wait())
                await asyncio.wait({step, left}, timeout=5, return_when=asyncio.FIRST_COMPLETED); step.cancel()
                if left.done():
                    op, _ = left.result()   # raises if the connection broke
                    if op == 0x8: log.info("visitor left the line"); return False
                    left = asyncio.ensure_future(ws_recv(reader))
            self.current = me; me["since"] = time.time()
            if told: await say({"type": "queue", "place": 0, "waiting": len(self.line) - 1, "wait": 10})
            return True
        except BaseException:
            if self.current is me: self.current = None
            raise
        finally:
            if left is not None:
                left.cancel()
                left.add_done_callback(lambda f: f.cancelled() or f.exception())
            self.line.remove(me); self.moved()

    async def handle(self, reader, writer):
        info = None
        try:
            info = await ws_handshake(reader, writer, self.a.allow_origin, self.line_now)
            if not info: return
            send_lock = asyncio.Lock()

            async def send(op, payload):
                async with send_lock:
                    writer.write(ws_frame(op, payload)); await writer.drain()

            async def say(obj): await send(0x1, json.dumps(obj).encode())

            ip_hash = hashlib.sha256((self.salt + info["ip"]).encode()).hexdigest()[:16]
            if self.limited(ip_hash):
                await say({"type": "error", "message": "You've chatted a lot this hour. Come back a bit later!"}); return
            op, p = await asyncio.wait_for(ws_recv(reader), 20)
            msg = json.loads(p) if op == 0x1 else {}
            if not isinstance(msg, dict) or msg.get("type") != "start" or msg.get("consent") is not True:
                await say({"type": "error", "message": "Recording notice not accepted."}); return
            # The automatic playtester (GitHub Actions) steps aside for people. Saying you're a tester only ever costs you your place.
            me = {"tester": msg.get("tester") is True or "HeadlessChrome" in info["ua"], "ip": ip_hash, "stop": False, "since": 0.0}
            if not await self.wait_turn(me, reader, say, msg.get("queue") is True): return
            try:
                if self.limited(ip_hash):   # again: an earlier chat of theirs may have started while they waited
                    await say({"type": "error", "message": "You've chatted a lot this hour. Come back a bit later!"}); return
                self.recent.setdefault(ip_hash, []).append(time.time())
                scene = msg.get("scene") if msg.get("mode") == "play" else None
                await self.converse(reader, send, say, info, ip_hash, scene if isinstance(scene, str) and scene in PLAY_SCENES else None)
            finally:
                self.current = None; self.moved()
        except (asyncio.IncompleteReadError, ConnectionError, asyncio.TimeoutError, json.JSONDecodeError) as e:
            log.info("visitor left: %s", type(e).__name__)
        finally:
            writer.close()

    def new_request(self, news=()):
        """KT's card plus a fresh tarot pull, I Ching cast and today's headlines for the next visitor."""
        card = dict(self.card)
        self.draws = {"type": "draws", "tarot": draw_tarot(), "iching": cast_iching(), "news": list(news)}
        d = self.draws
        extra = (f" Before this visit KT really shuffled her tarot deck and drew three cards: past, {d['tarot'][0]}; "
                 f"present, {d['tarot'][1]}; future, {d['tarot'][2]}. She also tossed three coins six times for the "
                 f"I Ching and got {d['iching']}. If the visitor asks for a tarot pull or an I Ching reading, she gives "
                 f"exactly these and interprets them for their question.")
        if d["news"]:
            extra += (" Headlines KT read today: " + "; ".join(d["news"]) + ". If asked for news or a science check-in, "
                      "she talks about one of these; she can also give a short science or physics lesson.")
        else:
            extra += " If asked for a science or physics lesson, she gives a short, vivid one."
        card["situation"] = card.get("situation", "") + extra
        if self.a.backchannel: card["backchannel"] = self.a.backchannel
        return self.start_request(card, draws=d)

    def play_request(self, scene):
        """The same KT, but at her desk playing a scene of Mall World. No oracle draws or headlines."""
        return self.start_request({**self.card, **PLAY, "situation": PLAY["situation"].format(scene=PLAY_SCENES[scene])}, scene=scene)

    def start_request(self, card, **facts):
        start = {"card": card, "language": "en", "speak_first": True, "guidance_scale": self.a.guidance}
        if self.a.engine_text: start.update(facts)  # KT's own engine writes its own prompt from these; Haru only knows the card
        if self.a.voice: start["reference_path"] = str(Path(self.a.voice).expanduser())
        return start

    def refresh_review(self):
        """Rebuild the saved-chat review page (review.py, if it sits next to this file). Never fatal."""
        def run():
            try:
                import importlib.util
                spec = importlib.util.spec_from_file_location("kt_review", Path(__file__).with_name("review.py"))
                if spec and Path(spec.origin).exists():
                    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); mod.build(self.log_dir)
            except Exception as e:
                log.info("review page not rebuilt: %s", type(e).__name__)
        asyncio.get_running_loop().run_in_executor(None, run)

    async def tts(self, text):
        """Turn typed text into 48 kHz int16 speech with the Mac's built-in `say` (no network)."""
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            src, out = Path(d, "in.txt"), Path(d, "out.wav")
            src.write_text(text)
            cmd = [self.a.tts, "-f", str(src), "-o", str(out), "--file-format=WAVE", "--data-format=LEI16@48000"]
            if self.a.tts_voice: cmd[1:1] = ["-v", self.a.tts_voice]
            try:
                proc = await asyncio.create_subprocess_exec(*cmd, stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
                _, err = await asyncio.wait_for(proc.communicate(), 20)
                with wave.open(str(out), "rb") as w:
                    pcm = np.frombuffer(w.readframes(w.getnframes()), "<i2")
                    if w.getnchannels() > 1: pcm = pcm[:: w.getnchannels()]
                return np.concatenate([pcm, np.zeros(48000 // 2, "<i2")])  # half a second of quiet after, so Haru knows it's her turn
            except Exception as e:
                log.warning("typed message not spoken (%s)", type(e).__name__)
                return np.zeros(0, "<i2")

    async def prepare(self):
        """Open the engine connection ahead of time and have Haru read KT's card and voice
        (PREPARE), so a visitor's START answers in about a second instead of several."""
        for attempt in range(1000):
            er = ew = None
            try:
                news = await asyncio.get_running_loop().run_in_executor(None, headlines)
                self.request = self.new_request(news)
                er, ew = await asyncio.open_unix_connection(self.a.engine_socket)
                await self.read_card(er, ew, self.request)
                log.info("KT is prepared and waiting for a visitor"); return er, ew
            except BaseException as e:
                # The engine takes one client at a time: never leave a half-made connection open,
                # including when a visitor's arrival cancels this warm-up.
                if ew is not None: ew.close()
                if not isinstance(e, Exception): raise
                log.warning("prepare failed (%s); retrying", e)
                await asyncio.sleep(min(60, 2 + attempt * 2))

    @staticmethod
    async def read_card(er, ew, request):
        """PREPARE: have Haru read a card and voice, and wait until she has."""
        payload = json.dumps(request).encode()
        ew.write(struct.pack("<BI", PREPARE, len(payload)) + payload); await ew.drain()
        while True:
            kind, n = struct.unpack("<BI", await er.readexactly(5)); body = await er.readexactly(n)
            if kind == READY:
                if json.loads(body).get("ok", True): return
                raise RuntimeError(body[:200])
            if kind == ERROR: raise RuntimeError(body[:200])

    async def play_connection(self, request):
        """KT was warmed up for a visitor. Close that connection and open a new one with the play card.
        The engine takes one client at a time and may need a moment to let go, so try a few times."""
        _, ew = await self.engine_connection(); ew.close(); self.request = None
        return await self.open_with(request)

    async def open_with(self, request):
        """A new engine connection with this card already read."""
        end = time.time() + self.a.warm_wait
        while True:
            ew = None
            try:
                er, ew = await asyncio.open_unix_connection(self.a.engine_socket)
                await asyncio.wait_for(self.read_card(er, ew, request), max(1, end - time.time())); return er, ew
            except BaseException as e:
                if ew is not None: ew.close()
                if not isinstance(e, Exception): raise
                if time.time() > end - 1: raise OSError(f"play card not read: {type(e).__name__}") from e
                await asyncio.sleep(.5)

    async def engine_connection(self):
        """The prepared engine connection, waiting for a warm-up that is still running
        rather than cancelling it (cancelling made the engine refuse the visitor)."""
        w, self.warm = self.warm, None
        if w is not None:
            try:
                got = await asyncio.wait_for(w, self.a.warm_wait)  # cancels w if it takes too long
            except (asyncio.TimeoutError, Exception) as e:
                log.warning("warm-up not ready (%s); connecting directly", type(e).__name__); got = None
            if got and not got[1].is_closing(): return got
            if got: got[1].close()
        return await asyncio.open_unix_connection(self.a.engine_socket)

    async def converse(self, reader, send, say, info, ip_hash, scene=None):
        play = self.play_request(scene) if scene else None
        try:
            er, ew = await (self.play_connection(play) if play else self.engine_connection())
        except OSError as e:
            log.warning("engine unreachable: %s", e)
            await say({"type": "error", "message": "KT is waking up. Try again in a moment."})
            self.warm = asyncio.ensure_future(self.prepare())
            return
        rec = Recording(self.log_dir, ip_hash, {"user_agent": info["ua"], "origin": info["origin"], **({"playing": scene} if scene else {})})
        reason = "visitor left"
        log.info("conversation %s started", rec.dir.name)
        rec.reason = None
        try:
            await self._talk(reader, send, say, er, ew, rec, play)
            reason = rec.reason or reason
        except BaseException as e:
            reason = rec.reason or type(e).__name__
            raise
        finally:
            ew.close(); rec.close(reason)
            self.refresh_review()
            self.warm = asyncio.ensure_future(self.prepare())
            log.info("conversation %s ended: %s", rec.dir.name, reason)

    async def _talk(self, reader, send, say, er, ew, rec, play=None):
        rec.reason = "visitor left"  # replaced by how the conversation actually ended

        async def engine_send(kind, payload: bytes):
            ew.write(struct.pack("<BI", kind, len(payload)) + payload); await ew.drain()

        async def engine_read():
            kind, n = struct.unpack("<BI", await er.readexactly(5))
            return kind, await er.readexactly(n)

        live = asyncio.Event()  # set when Haru says hello; visitor audio before that is dropped
        if play: req, draws = play, None
        else:
            req, self.request = self.request or self.new_request(_news["items"]), None
            draws = self.draws
        await engine_send(START, json.dumps(req).encode())
        last_audio = heard = time.time()  # heard: when the visitor last said or typed something
        started, recent, tail = False, [], ""

        async def fresh_start(why):
            """Give Haru a clean head mid-chat: same visitor, same draws, a new engine session. Takes about 6 s."""
            nonlocal er, ew, heard, tail
            live.clear(); rec.words(f"[fresh start: {why}]"); log.info("fresh start: %s", why)
            await say({"type": "fresh"}); ew.close()
            extra = req["card"]["situation"].split(" Before this visit", 1)
            card = {**req["card"], "situation": FRESH_SITUATION + (" Before this visit" + extra[1] if len(extra) > 1 else "")}
            new = {**req, "card": card}
            er, ew = await self.open_with(new)
            await engine_send(START, json.dumps(new).encode())
            recent.clear(); tail = ""; heard = time.time()

        async def from_engine():
            nonlocal started, tail
            while True:
                kind, p = await engine_read()
                if kind == FRAME:
                    pcm = np.frombuffer(p[8:], "<f4")
                    pcm16 = (np.clip(pcm, -1, 1) * 32767).astype("<i2").tobytes()
                    rec.kt.writeframes(pcm16)
                    await send(0x2, pcm16)
                elif kind == TEXT:
                    s = p.decode("utf-8", "replace"); rec.words(s); await say({"type": "text", "text": s})
                    tail += s; parts = re.split(r"[^A-Za-z']+", tail); tail = parts.pop(); recent.extend(w.lower() for w in parts if w); del recent[:-LOOP_WORDS]
                    quiet = time.time() - heard
                    if not play and not self.a.engine_text and (looping(recent) or quiet > QUIET_SECONDS + 10 or (quiet > QUIET_SECONDS and s.rstrip().endswith((".", "?", "!")))):
                        await fresh_start("looping" if looping(recent) else "quiet visitor")
                elif kind == HELLO:
                    live.set()
                    if started: continue
                    started = True
                    await say({"type": "ready", "max_seconds": self.a.max_seconds, **({"mode": "play"} if play else {})})
                    if draws: await say(draws); rec.words(f"[draws] {json.dumps(draws)}\n")
                elif kind == ERROR:
                    await say({"type": "error", "message": "KT's voice had a hiccup. Try again in a moment."})
                    log.warning("engine error %s", p[:300]); return

        typed = {"pcm": np.zeros(0, "<i2"), "lock": asyncio.Lock(), "times": []}

        async def say_typed(text):
            """Library mode: speak the visitor's typed words to Haru with the Mac's own voice."""
            async with typed["lock"]:
                pcm = await self.tts(text)
                if pcm.size: typed["pcm"] = np.concatenate([typed["pcm"], pcm])

        async def from_browser():
            nonlocal last_audio, heard
            while True:
                op, p = await ws_recv(reader)
                if op == 0x8: return
                if op == 0x1 and started:
                    try: m = json.loads(p)
                    except ValueError: continue
                    text = " ".join(str(m.get("text", "")).split())[:280] if m.get("type") == "say" else ""
                    now = time.time(); typed["times"] = [t for t in typed["times"] if now - t < 60]
                    if text and len(typed["times"]) < 12:
                        typed["times"].append(now); heard = now; rec.words(f"[visitor typed] {text}")
                        if self.a.engine_text: await engine_send(TYPED, text.encode())
                        else: asyncio.ensure_future(say_typed(text))
                    continue
                if op == 0x2 and p:
                    last_audio = time.time()
                    if not live.is_set(): continue  # mic audio queued while KT warmed up: don't dump it on Haru at once
                    p = p[: len(p) // 2 * 2]
                    if typed["pcm"].size:  # mix the spoken typed words into this chunk of the visitor's audio
                        mic = np.frombuffer(p, "<i2").astype(np.int32); k = min(mic.size, typed["pcm"].size)
                        mic[:k] += typed["pcm"][:k]; typed["pcm"] = typed["pcm"][k:]
                        p = np.clip(mic, -32768, 32767).astype("<i2").tobytes()
                    rec.visitor.writeframes(p)
                    if np.sqrt(np.mean(np.frombuffer(p, "<i2").astype(np.float32) ** 2)) > 400: heard = time.time()
                    try: await engine_send(AUDIO, (np.frombuffer(p, "<i2").astype(np.float32) / 32768).astype("<f4").tobytes())
                    except ConnectionError:
                        if live.is_set(): raise  # during a fresh start the old engine connection is meant to close

        async def clock():
            t0 = time.time()
            while True:
                await asyncio.sleep(1)
                if time.time() - t0 > self.a.max_seconds: return "time limit"
                if self.current and self.current["stop"]: return "visitor"  # a person is here: the playtester steps aside
                if self.line and started and not play and time.time() - max(heard, t0) > QUIET_SECONDS: return "quiet"  # nobody there, and others are waiting
                if time.time() - last_audio > self.a.idle_seconds: return "idle"

        tasks = [asyncio.ensure_future(c) for c in (from_engine(), from_browser(), clock())]
        try:
            done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            r = next(iter(done))
            if not r.cancelled() and isinstance(r.result(), str): rec.reason = r.result()
            elif r.exception(): rec.reason = type(r.exception()).__name__
            for t in tasks: t.cancel()   # first: one of them may be stuck sending to a page that stopped listening
            try: await asyncio.wait_for(say({"type": "end", "reason": rec.reason}), 2)
            except Exception: pass
        finally:
            for t in tasks: t.cancel()
            ew.close()


async def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--engine-socket", default=os.path.join(os.environ.get("TMPDIR", "/tmp"), "haru.sock"))
    p.add_argument("--port", type=int, default=8791)
    p.add_argument("--allow-origin", action="append", default=["https://koalawallaland.github.io", "http://localhost:8769"])
    p.add_argument("--card", help="JSON file with a Haru character card (default: KT's card in this file)")
    p.add_argument("--voice", help="voice reference audio file (default: Haru's default voice)")
    p.add_argument("--max-seconds", type=int, default=300)
    p.add_argument("--warm-wait", type=float, default=20, help="seconds a visitor waits for KT's warm-up to finish")
    p.add_argument("--idle-seconds", type=int, default=30)
    p.add_argument("--line-max", type=int, default=8, help="people who can wait in line")
    p.add_argument("--per-hour", type=int, default=6, help="conversations per visitor per hour")
    p.add_argument("--log-dir", default="~/haru-bridge/conversations")
    p.add_argument("--guidance", type=float, default=1.5, help="Haru's voice guidance, 1.0 (looser, more varied) to 2.0 (closer to the voice clip)")
    p.add_argument("--backchannel", choices=["low", "mid", "high"], help="override the card's backchannel level")
    p.add_argument("--engine-text", action="store_true", help="the engine is kt_engine.py: send typed messages as text, and no fresh starts")
    p.add_argument("--tts", default="say", help="text-to-speech command for Library mode (macOS say)")
    p.add_argument("--tts-voice", default="", help="voice for typed messages, e.g. Samantha (default: the Mac's voice)")
    p.add_argument("--keep-days", type=int, default=30)
    a = p.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s: %(message)s", datefmt="%H:%M:%S")
    b = Bridge(a)
    b.log_dir.mkdir(parents=True, exist_ok=True)

    async def janitor():
        while True:
            prune(b.log_dir, a.keep_days); await asyncio.sleep(3600)

    asyncio.ensure_future(janitor())
    b.warm = asyncio.ensure_future(b.prepare())
    server = await asyncio.start_server(b.handle, "127.0.0.1", a.port)
    log.info("listening on ws://127.0.0.1:%d/talk (engine %s, logs %s)", a.port, a.engine_socket, b.log_dir)
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    try: asyncio.run(main())
    except KeyboardInterrupt: pass
