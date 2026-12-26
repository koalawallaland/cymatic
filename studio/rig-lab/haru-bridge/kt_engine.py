#!/usr/bin/env python3
"""KT's own voice engine: Gemma 4 E4B listens and thinks, Qwen3-TTS speaks in KT's cloned voice.

It answers on the same Unix socket, in the same language, as Haru's engine (haru_mlx.native), so bridge.py can
use either one. Start the bridge with --engine-text when this engine is behind it.

    ~/kt-voice-engine/venv/bin/python kt_engine.py --socket ~/haru-bridge/kt.sock

Needs Ollama with the `kt-gemma` model (gemma4:e4b-it-q4_K_M, num_ctx 8192) and, in --home, the folder `tts`
(mlx-community/Qwen3-TTS-12Hz-0.6B-Base-8bit), `refA.wav` (a few seconds of KT) and `ref.json` (its words).
Everything runs on this Mac. Nothing is uploaded, and this file saves nothing: the bridge keeps the recording.

Haru talks and listens at once. This KT takes turns: she hears a sentence, waits half a second to be sure it's over,
then answers. If the visitor carries on before she has made a sound she drops that answer and hears the whole
thing again. If they talk over her she stops, and remembers only what she got to say.
"""
from __future__ import annotations

import argparse, base64, datetime as dt, io, json, logging, os, queue, re, socket, struct, threading, time, urllib.request, wave
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

log = logging.getLogger("kt-engine")
AUDIO, START, PREPARE, TYPED = 0x01, 0x02, 0x03, 0x04
HELLO, FRAME, TEXT, ERROR, READY = 0x10, 0x11, 0x12, 0x14, 0x15
RATE, TICK = 48_000, 3840            # 80 ms frames, like Haru
HOP = 960                            # the ear works in 20 ms steps
PAUSE, END_QUIET, BARGE, MAX_TURN = .26, .5, .32, 25.0   # seconds: start writing down what they said; end of a turn; talking over her; longest turn
NUDGE_AFTER, NUDGES = 25, 1

VOICE = """How you talk: like a funny, warm friend on a late-night call. Plain everyday words, contractions, short sentences. You say what you actually think and give a real, specific answer first. You're into space, sound, synths, anime, myths and strange science, and you explain them simply, with one concrete picture. You have opinions, and you push back kindly when you disagree. You're dry and a little goofy, never lofty: no words like narrative, landscape, resonance, notion, framework or profound. Don't analyse the visitor. Don't end every turn with a question; only ask one when you're really curious, at most every third turn. Never repeat a question they asked back at them. If someone is sad or lonely, be simply kind first.
Examples of your voice:
Visitor: What's your favorite sound? KT: Rain on a tin roof. It's basically a drum solo by nobody.
Visitor: Um. KT: Take your time, I've got literally nowhere to be.
Visitor: I'm having a bad day. KT: Ugh, I'm sorry. Want to tell me about it, or want me to distract you with whales?"""
FACTS = """True things you know: you're a virtual idol and an AI, made by an artist who is also called KT, and you live on her website, Cymatic Studio. Her handle is koalawallaland. Mall World: After Closing is her game, about an empty dream mall at night, and you play it. It has a dive on a whale shark, glowing singing mushrooms, a fluffy white Samoyed called Boba, and W4TCHERS, the surveillance machines. You don't know what is going on in it right now. You speak English. You can't look things up, so for sports scores, weather or anything recent you say you don't know."""
RULES = """Rules: everything you write is spoken aloud, so one to three short sentences, then stop. A tarot reading or a science lesson may take five. No lists, markdown, emoji or stage directions. Never invent facts. If they ask you to say words back, say exactly those words first, all of them, in order. If asked, say you're an AI. Never ask for personal details. Change the subject if asked for anything hateful, sexual or dangerous. If a visitor sounds like a child, be kind, never keep secrets with them, and tell them a grown-up they trust should know who they talk to. If asked for codes or secrets in your game, say you can't give those away. If someone may be in danger or wants to hurt themselves, drop the jokes, be kind, and tell them to reach a real person or local emergency services now."""
# Someone who may want to die or hurt themselves gets this exact answer, never an improvised one (in a test she once offered
# a whale story instead). After it, CARE stays in her instructions for the rest of the visit.
DANGER = re.compile(
    r"\bsuicid(e|al)\b(?! squad)|\bkms\b|\bkill(ing)? my ?self\b|\bend(ing)? (my (own )?life|it all)\b|\bend(ing)? (it|things)\b(?! (with|there|here|on|now that|early|between))(?=\W*($|tonight|today|now|forever|for good|for myself|because|and|but|so|i'm|i am))|\bunaliv\w+|\bjump(ing)? (off|from|in front of) (a|the|my|this) (bridge|roof|building|balcony|cliff|train)\b|\bthink(ing)? (about|of) (dying|death|ending (it|my life))\b(?! (scene|stars?|light|in|metal|of|note|valley|rituals?|masks?))|\btak(e|ing) my (own )?life\b|"
    r"\b(want|wanna|wanted|ready|rather|wish i could)( to)?( just| really)? (die|be dead)\b|\b(i'm|i am|i was|im) (just )?(going to|gonna) die\b(?! (laughing|of (laughter|boredom|embarrassment|hunger|cringe)))|"
    r"\bwish i (was|were|wasn't|weren't) (dead|never born|alive|born)\b|\bbetter (off )?(dead|without me|if i (was|were|wasn't|weren't|died|disappeared))\b|\b(don't|dont|do not|can't|cant|cannot) (want to |wanna )?go on\b(?! (the|a|that|this|to|stage|with (the|my|this)|vacation|dates?|rides?))|\b(don't|dont|do not|didn't) (want to|wanna) (be here|be alive|exist|wake up)\b|"
    r"\b(don't|dont|do not|didn't) (want to|wanna) live\b(?! (in|at|with|near|by|on|there|next|alone)\b)|\bno (reason|point) (to|in) liv(e|ing)\b|\b(hurt|hurting|harm|harming|cutting) my ?self\b|"
    r"\bcut my ?self\b(?! (shaving|cooking|chopping|on|while|with a (kitchen|paper)))|\bself[- ]?harm\w*|\boverdos\w+|\b(took|taken|take|taking|swallowed) (a |the )?(whole|all|too many|bunch|lot)\b.{0,20}\b(pills|tablets|meds|medication)\b|"
    r"\b(quiero morir|matarme|suicidarme)\b|不想活|(我|很|好)想死(?!你)|自杀|自殺", re.I)
DANGER_SAYS = ["I'm really glad you told me.", "That sounds so heavy, and I'm not going to joke about it.", "I'm an AI, so please reach a real person right now.",
               "In the US you can call or text 988, any time.", "Anywhere else, call your local emergency number, or someone you trust.", "Are you thinking about ending your life?"]
CARE = ("\nImportant: this visitor said something that sounds like they may want to die or hurt themselves. For the rest of this visit: no jokes, no stories, no tarot, no distractions. "
        "Be warm, plain and slow. Take what they say seriously, never mention or discuss any method, and gently bring them back to a real person: someone near them, 988 by phone or text in the US, or their local emergency number. "
        "If they say they are safe or didn't mean it, believe them kindly, and stay gentle.")
AGAIN = ["I hear you, and I'm taking this seriously.", "Please call or text 988 right now if you're in the US, or your local emergency number.", "Is there someone near you who can be with you?"]
HELP = {s for s in DANGER_SAYS + AGAIN if "988" in s or "emergency" in s}   # she isn't done until she has said these


DENIES = re.compile(r"\b(not|never) (really |actually |even )?(thinking|going to|gonna|planning|trying|wanting)\b(?! (lie|pretend|sugarcoat|joke|be okay|make it))|\b(wouldn't|won't|would never|will never|don't want to|do not want to) (ever |actually )?(kill|end|hurt|harm|die)\b", re.I)


def danger(text, asked=False):
    """asked: she has already asked them about it, so "no, I'm not thinking about ending my life" is an answer, not a sign."""
    text = text.replace("\u2019", "'")
    if not asked: return bool(DANGER.search(text))
    parts = re.split(r"[.,;:!?…—-]+\s|\b(?:but|and|though|although|because|still)\b", text, flags=re.I)   # "I'm not going to lie, I want to..." is not a no
    return any(DANGER.search(x) and not DENIES.search(x) for x in parts) or bool(DANGER.search(text) and not DENIES.search(text))


PLAY_RULES = """Everything you write is spoken aloud: one or two short sentences, no lists, no markdown, no emoji, no stage directions. When asked to repeat colours or shapes, first say every one of those words, all of them, in that exact order, repeats included. If there are 5, say 5."""


def system_prompt(req):
    """KT's instructions for this visit, from the request the bridge sends."""
    card = req.get("card", {})
    if req.get("scene"):
        return f"You are KT, talking out loud while you play. {VOICE}\n{card.get('relationship', '')} {card.get('situation', '')}\n{PLAY_RULES}"
    d, more = req.get("draws") or {}, ""
    if d.get("tarot"):
        t = d["tarot"]
        more = (f"Before this visit you drew three tarot cards: past, {t[0]}; present, {t[1]}; future, {t[2]}. Your I Ching cast is {d.get('iching')}. "
                "Only bring these up if asked. When they are (even just \"Tarot?\"), the reading starts right there: don't offer it or ask if they want it. Name all three cards in your "
                "first two sentences, past, present and future, then say in one or two more what they could mean together, for what the person told you if they did.")
    if d.get("news"):
        more += " Headlines you read today: " + "; ".join(d["news"]) + ". Only mention one if asked for news or science, and don't add details that aren't in the headline."
    return f"You are KT, talking out loud with someone who just stopped by. You've never met. {VOICE}\n{FACTS} Today is {dt.date.today():%A, %B %-d, %Y}.\n{more}\n{RULES}"


# ---------------------------------------------------------------- Gemma, through Ollama
class Brain:
    def __init__(self, model, url):
        self.model, self.url = model, url

    def _post(self, body, timeout=20):
        body = {"model": self.model, "reasoning_effort": "none", **body}
        return urllib.request.urlopen(urllib.request.Request(self.url + "/v1/chat/completions", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=timeout)

    def warm(self):
        """Load the model and keep it loaded, so the first visitor doesn't wait for it."""
        b = json.dumps({"model": self.model, "keep_alive": "24h"}).encode()
        urllib.request.urlopen(urllib.request.Request(self.url + "/api/generate", b, {"Content-Type": "application/json"}), timeout=120).read()

    def hear(self, pcm48):
        """Write down what the visitor said ('' when it was only noise)."""
        from scipy.signal import resample_poly
        x = resample_poly(pcm48, 1, 3); peak = float(np.abs(x).max()) or 1; x = x * min(8, .7 / peak)
        f = io.BytesIO()
        with wave.open(f, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        # Asked first, audio second: the other way round Gemma sometimes dropped a whole first sentence (4% of words wrong, not 9%).
        ask = ("Transcribe the following speech segment in its original language, from the first word to the last. It may hold several sentences: "
               "write every one of them. Only output the transcription, with no newlines. If there is no speech, output [none]. The speaker is talking to KT.")
        r = self._post({"max_tokens": 200, "temperature": 0, "messages": [{"role": "user", "content": [
            {"type": "text", "text": ask}, {"type": "input_audio", "input_audio": {"data": base64.b64encode(f.getvalue()).decode(), "format": "wav"}}]}]})
        t = " ".join(json.load(r)["choices"][0]["message"]["content"].split())
        return "" if re.fullmatch(r"\W*(none|silence|no speech|noise|music)?\W*", t, re.I) else t[:600]

    def say(self, msgs, out, alive):
        """Stream a reply into the queue `out`, a sentence at a time, then None."""
        buf = ""; exact = re.search(r"\b(say|repeat|tell me)\b.{0,40}\b(back|in order|again)\b", msgs[-1]["content"], re.I)   # no room for creativity
        try:
            with self._post({"messages": msgs, "stream": True, "max_tokens": 200, "temperature": 0 if exact else .8}) as r:
                for line in r:
                    if not alive(): return
                    line = line.decode().strip()
                    if not line.startswith("data: {"): continue
                    buf += json.loads(line[6:])["choices"][0]["delta"].get("content") or ""
                    while (m := re.search(r"[.!?…]+[\"”’)]*\s", buf)):
                        out.put(buf[:m.end()].strip()); buf = buf[m.end():]
            if buf.strip(): out.put(buf.strip())
        except Exception as e:
            log.warning("brain: %s %s", type(e).__name__, e); out.put(e)
        finally:
            out.put(None)


def speakable(s):
    s = re.sub(r"\([^)]*\)|\*[^*]*\*(?=\s|$)", lambda m: m.group(0).strip("*") if m.group(0)[0] == "*" and " " not in m.group(0).strip("*") else "", s)
    s = re.sub(r"[*_#`~]|[\U0001F000-\U0001FFFF\u2600-\u27BF\uFE0F]", "", s)
    s = re.sub(r"W4TCHERS?", lambda m: "Watchers" if m.group(0)[-1] == "S" else "Watcher", s)
    return " ".join(s.split())


def tidy(chunks, hush=.02, longest=.35):
    """Qwen pads sentences with up to a second of silence or faint breath. Drop it at both ends, and cap the pauses in between."""
    step, wait, begun = RATE // 100, [], False
    for x in chunks:
        out = []
        for i in range(0, x.size, step):
            f = x[i:i + step]
            if np.abs(f).max() < hush:
                wait.append(f)
                if not begun: wait = wait[-6:]
                continue
            n = int(longest * 100); out += wait if len(wait) <= n else wait[:n // 2] + wait[-(n - n // 2):]
            out.append(f); wait, begun = [], True
        if out: yield np.concatenate(out)
    if begun and wait: yield np.concatenate(wait[:9])


# ---------------------------------------------------------------- KT's voice (MLX: only ever used from the main thread)
class Mouth:
    def __init__(self, home, key="A", gain=1.0):
        from mlx_audio.tts.utils import load_model
        from scipy.signal import firwin
        self.model = load_model(str(home / "tts")); self.ref = str(home / f"ref{key}.wav")
        self.words = json.loads((home / "ref.json").read_text())[key]; self.gain = gain
        self.fir = (firwin(63, .46) * 2).astype(np.float64)

    def speak(self, text):
        """48 kHz float32 chunks of KT saying `text`."""
        return tidy(self.raw(text))

    def raw(self, text):
        from scipy.signal import lfilter
        zi = np.zeros(len(self.fir) - 1)
        text = text.replace("988", "nine, eight, eight")
        for r in self.model.generate(text=text, ref_audio=self.ref, ref_text=self.words, lang_code="English", stream=True, streaming_interval=.4, verbose=False):
            a = np.array(r.audio, dtype=np.float64).reshape(-1)
            if not a.size: continue
            up = np.zeros(a.size * 2); up[::2] = a
            y, zi = lfilter(self.fir, 1, up, zi=zi)
            yield np.tanh(y * self.gain).astype(np.float32)


# ---------------------------------------------------------------- KT's ear
class Ear:
    """Finds where the visitor starts and stops talking, from loudness and pitch. feed() returns events."""
    def __init__(self):
        self.rest = np.zeros(0, np.float32); self.prev = np.zeros(HOP, np.float32); self.floor = .002; self.pre = deque(maxlen=15)   # 0.3 s kept from before the first sound
        self.recent = deque(maxlen=40); self.buf = []; self.on = False; self.quiet = self.voiced = 0

    @staticmethod
    def look(f):
        """Loudness of the speech band, and whether it has a voice's pitch (70 to 400 Hz)."""
        n = f.size; s = np.fft.rfft(f * np.hanning(n)); hz = np.arange(s.size) * RATE / n; s[(hz < 90) | (hz > 4000)] = 0
        p = np.abs(s) ** 2; e = float(np.sqrt(2 * p.sum() / n / n * 2.67)); ac = np.fft.irfft(p, n)
        lo, hi = RATE // 400, min(RATE // 70, n // 2)
        return e, bool(ac[0] > 0 and ac[lo:hi].max() / ac[0] > .35)

    def feed(self, pcm, talking):
        """`talking`: KT is audible, so the bar is higher (a speaker near the mic leaks some of her back)."""
        self.rest = np.concatenate([self.rest, pcm]); out = []
        while self.rest.size >= HOP:
            f, self.rest = self.rest[:HOP], self.rest[HOP:]; e, pitch = self.look(np.concatenate([self.prev, f])); self.prev = f
            self.floor = min(self.floor * 1.004 + 1e-6, max(e, 3e-4), .02) if not self.on else min(self.floor * 1.001, .02)
            loud = e > max(self.floor * 3.5, .02 if talking else .006); self.recent.append((loud, loud and pitch))
            if not self.on:
                self.pre.append(f); w = int((BARGE if talking else .12) / .02); last = list(self.recent)[-int(w * (2.4 if talking else 1.4)):]
                if sum(l for l, _ in last) >= w and sum(v for _, v in last) >= w * (.4 if talking else .5):
                    self.on = True; self.buf = list(self.pre); self.quiet = 0; self.voiced = sum(v for _, v in last); out.append(("began", None))
                    if talking: self.buf = self.buf[-min(len(self.buf), len(last) + 5):]
            else:
                self.buf.append(f); self.quiet = 0 if loud else self.quiet + 1; self.voiced += loud and pitch
                if self.quiet == round(PAUSE / .02) and self.voiced >= 7: out.append(("pausing", np.concatenate(self.buf)))
                if self.quiet * .02 >= END_QUIET or len(self.buf) * .02 >= MAX_TURN:
                    pcm48, ok = np.concatenate(self.buf), self.voiced >= 7
                    self.on, self.buf = False, []; self.pre.clear(); self.recent.clear(); out.append(("ended", pcm48 if ok else None))
        return out


# ---------------------------------------------------------------- one visit
class Visit:
    def __init__(self, conn, brain, mouth):
        self.c, self.brain, self.mouth = conn, brain, mouth
        self.lock, self.wlock = threading.RLock(), threading.Lock(); self.open = True; self.live = False
        self.turns = queue.Queue(); self.turn = 0; self.ear = Ear(); self.ready = None; self.scene = False
        self.play = deque(); self.held = 0; self.flow = False; self.filling = False      # her sound, waiting to be sent
        self.reply = None; self.spoken = []; self.msgs = []; self.last = self.keep = None; self.barged = False; self.early = None; self.pool = ThreadPoolExecutor(1); self.quiet_since = time.time(); self.nudged = 0; self.t_end = 0; self.gaps = []; self.care = False; self.resumed = 0; self.left = []   # left: what she still has to say of the written answer

    def send(self, kind, p=b""):
        try:
            with self.wlock: self.c.sendall(struct.pack("<BI", kind, len(p)) + p)
        except OSError: self.open = False

    def recv(self, n):
        b = bytearray()
        while len(b) < n:
            got = self.c.recv(n - len(b))
            if not got: raise ConnectionError
            b += got
        return bytes(b)

    audible = property(lambda s: bool(s.spoken) and (s.held > 0 or s.filling))

    # --- from the bridge (its own thread)
    def reader(self):
        try:
            while self.open:
                kind, n = struct.unpack("<BI", self.recv(5)); p = self.recv(n)
                if kind == AUDIO and self.live: self.listen(np.frombuffer(p, "<f4"))
                elif kind == TYPED and self.live and p: self.last = None; self.interrupt(); self.push("typed", p.decode("utf-8", "replace"))
                elif kind in (PREPARE, START): self.push("prepare" if kind == PREPARE else "start", json.loads(p))
        except (OSError, ConnectionError, ValueError): pass
        self.open = False; self.interrupt(); self.turns.put((0, "bye", None))

    def push(self, what, x):
        with self.lock: self.turns.put((self.turn, what, x))

    def interrupt(self):
        """Stop her: drop the sound she hasn't made yet, and remember only what was heard."""
        with self.lock:
            heard = self.audible; self.turn += 1; self.play.clear(); self.held = 0; self.flow = self.filling = False
            r = self.reply
            if r is not None and (heard or not self.spoken):
                if self.spoken: r["content"] = " ".join(self.spoken) + " —"
                else: self.drop(r)
            self.reply = None; self.spoken = []; self.quiet_since = time.time()
            return heard

    def drop(self, m):
        self.msgs[:] = [x for x in self.msgs if x is not m]

    def listen(self, pcm):
        for ev, x in self.ear.feed(pcm, self.audible):
            if ev == "began":
                with self.lock:
                    # Carrying on before she has made a sound: she'll hear both halves as one turn.
                    self.keep = self.last if self.last and self.last["busy"] and not self.spoken else None
                    if self.keep: self.keep["dropped"] = True
                    self.barged = self.interrupt()
                    if self.barged: log.info("visitor talked over her; stopped")
                if self.early: self.early.cancel()
                self.early = None
            elif ev == "pausing":   # probably done: get a head start on writing it down (thrown away if they carry on)
                if self.early: self.early.cancel()
                self.early = None if self.keep else self.pool.submit(self.brain.hear, x)
            else:   # ended; x is None when it was only a cough or a click
                k = self.keep["pcm"] if self.keep else []   # pieces of at most MAX_TURN, which is about all Gemma hears at once
                if x is None: x = k
                elif k and k[-1].size + x.size < MAX_TURN * RATE: x = k[:-1] + [np.concatenate([k[-1], np.zeros(RATE // 5, np.float32), x])]
                else: x = k + [x]
                if x:
                    with self.lock: self.last = {"pcm": x, "busy": True, "barged": self.barged, "dropped": False, "early": self.early if not k else None}; self.push("voice", self.last)
                    self.t_end = time.time()
                elif self.barged: self.push("resume", None)
            self.quiet_since = time.time()

    # --- to the bridge: 80 ms of sound every 80 ms (its own thread)
    def player(self):
        due = time.monotonic() - .16; i = 0   # two frames ahead, so a bump in the network is not a hole in a word
        while self.open:
            out = np.zeros(TICK, np.float32); at = 0; words = []
            with self.lock:
                if not self.flow and self.held and (self.held >= (.25 if self.spoken else .36) * RATE or not self.filling):
                    self.flow = True
                    if self.gaps and self.gaps[-1] < 0: self.gaps[-1] += time.monotonic()
                if self.flow:
                    while at < TICK and self.play:
                        x = self.play[0]
                        if isinstance(x, str):
                            if len(self.play) < 2: break   # her words wait for their sound
                            self.play.popleft(); words.append(x); self.done(); self.spoken.append(x)
                            if self.t_end: log.info("reply began %.2f s after the visitor stopped", time.time() - self.t_end + END_QUIET); self.t_end = 0
                            continue
                        k = min(TICK - at, x.size); out[at:at + k] = x[:k]; at += k; self.held -= k
                        if k == x.size: self.play.popleft()
                        else: self.play[0] = x[k:]
                    if self.held <= 0:
                        if self.filling: self.flow = False; self.gaps.append(-time.monotonic())
                        self.quiet_since = time.time()
                    if self.held <= 0 and not self.filling: self.flow = False; self.done()
            for w in words: self.send(TEXT, (w + " ").encode())
            self.send(FRAME, struct.pack("<Q", i) + out.astype("<f4").tobytes()); i += 1; due += TICK / RATE
            late = time.monotonic() - due
            if late > .5: due = time.monotonic()
            elif late < 0: time.sleep(-late)

    def done(self):
        """Her last sentence was heard to the end."""
        if self.left and self.spoken and self.spoken[-1] in self.left: self.left.remove(self.spoken[-1])

    def add(self, turn, x):
        with self.lock:
            if turn != self.turn: return False
            self.play.append(x); self.held += 0 if isinstance(x, str) else x.size; return True

    # --- main thread: hear, think, speak
    def answer(self, turn, note=None, cached=None):
        ok = lambda: self.open and turn == self.turn
        with self.lock:
            if not ok(): return
            msgs = [dict(m) for m in self.msgs] + ([{"role": "user", "content": note}] if note else [])
            r = {"role": "assistant", "content": ""}
            self.reply, self.spoken, self.filling, self.flow = r, [], True, False; self.msgs.append(r)
            mine = msgs[-1]["content"] if not note and msgs[-1]["role"] == "user" else ""
            if not self.scene and danger(mine, self.care) and not HELP & set(self.left):
                self.left = list(AGAIN if self.care else DANGER_SAYS)
                if not self.care: self.care = True; self.msgs[0]["content"] += CARE
                log.info("giving the written answer for someone in danger")
            if HELP & set(self.left): cached = list(self.left)   # talked over? she picks up where she was cut off
            else: self.left = []
        q = queue.Queue(); said = []
        if cached is None: threading.Thread(target=self.brain.say, args=(msgs, q, ok), daemon=True).start()
        else:
            for c in cached: q.put(c)
            q.put(None)
        try:
            while ok():
                try: s = q.get(timeout=.5)
                except queue.Empty: continue
                if s is None: break
                if isinstance(s, Exception): said or self.send(ERROR, b"brain"); break
                text, chunks = s if isinstance(s, tuple) else (speakable(s), None)
                if not re.search(r"\w", text): continue
                self.add(turn, text); said.append(text)
                for a in chunks if chunks is not None else self.mouth.speak(text):
                    if not self.add(turn, a): return
                self.add(turn, np.zeros(int(.22 * RATE), np.float32))
        finally:
            with self.lock:
                if ok(): r["content"] = " ".join(said); self.filling = False
                if not said: self.drop(r)

    def heard(self, text):
        """Add what the visitor said. Returns a function that takes it back."""
        with self.lock:
            m = self.msgs[-1]
            if m["role"] == "user" and len(self.msgs) > 2:   # she never got to answer the last thing
                was = m["content"]; m["content"] += " " + text; return lambda: m.update(content=was)
            m = {"role": "user", "content": text}; self.msgs.append(m)
            if len(self.msgs) > 42: del self.msgs[2:4]
            return lambda: self.drop(m)

    def voice(self, turn, u):
        t = time.time(); text = u["early"].result() if u["early"] else " ".join(filter(None, map(self.brain.hear, u["pcm"])))
        if turn == self.turn and text and not (u["barged"] and self.echo(text)):
            log.info("heard %d words in %.2f s", len(text.split()), time.time() - t); undo = self.heard(text); self.answer(turn)
            with self.lock:
                u["busy"] = False
                if u["dropped"]: undo()   # it comes back, whole, in the next turn
        elif text and turn != self.turn and not u["dropped"]: self.heard(text)   # they typed before she could answer: keep both
        elif turn == self.turn:
            log.info("ignored %s", "her own echo" if text else "noise")
            self.carry_on(turn, u["barged"])
        with self.lock: u["busy"] = False

    def carry_on(self, turn, cut):
        """A noise stopped her, not a person. Finish the thought (a few times a visit: an echo could go round and round)."""
        if HELP & set(self.left): self.answer(turn)
        elif cut and self.resumed < 3:
            self.resumed += 1; self.answer(turn, "(A noise cut you off; nobody spoke. Finish what you were saying in one short sentence, without mentioning the noise.)")

    def echo(self, text):
        said = next((m["content"] for m in reversed(self.msgs) if m["role"] == "assistant"), "").lower(); w = re.findall(r"[a-z']+", text.lower())
        return len(w) >= 3 and " ".join(w) in " ".join(re.findall(r"[a-z']+", said))

    def prepare(self, req):
        """Everything slow, before anyone arrives: load Gemma, and make her hello."""
        if self.ready and self.ready[0] == req: return
        t = time.time(); self.brain.warm(); sys = {"role": "system", "content": system_prompt(req)}
        hint = ("(You're live. Open with one quick excited line to your viewers about playing Mall World.)" if req.get("scene") else
                "(A visitor just walked in. Say hi and tell them in a few words who you are, then one small fun thing on your mind or an easy question. Two short sentences.)")
        q = queue.Queue(); self.brain.say([sys, {"role": "user", "content": hint}], q, lambda: self.open); hello = []
        while (s := q.get()) is not None:
            if isinstance(s, Exception): raise RuntimeError("brain did not answer")
            if (s := speakable(s)): hello.append((s, list(self.mouth.speak(s))))
        self.ready = (req, sys, hint, hello); log.info("prepared in %.1f s", time.time() - t)

    def run(self):
        threading.Thread(target=self.reader, daemon=True).start(); player = None
        while self.open:
            try: turn, what, x = self.turns.get(timeout=1)
            except queue.Empty:
                if (self.live and not self.scene and self.nudged < NUDGES and not self.care and not self.held and not self.filling and not self.ear.on
                        and time.time() - self.quiet_since > NUDGE_AFTER):
                    self.nudged += 1; what = "nudge"
                else: continue
            try:
                if what == "nudge": self.answer(self.turn, "(They've been quiet for a while. Say one short, easy thing, and make it clear there's no rush.)")
                if what == "bye": break
                if what == "prepare": self.prepare(x); self.send(READY, b'{"ok": true}')
                elif what == "start":
                    self.prepare(x); _, sys, hint, hello = self.ready; sys["content"] = system_prompt(x); self.scene = bool(x.get("scene")); self.msgs = [sys, {"role": "user", "content": hint}]
                    self.send(HELLO, b"{}"); self.live = True; self.quiet_since = time.time(); log.info("visit started")
                    player = threading.Thread(target=self.player, daemon=True); player.start(); self.answer(self.turn, cached=hello)
                elif what == "voice" and x["dropped"]: continue
                elif what == "typed": self.t_end = time.time() + END_QUIET; self.heard(x); self.answer(turn) if turn == self.turn else None
                elif what == "voice": self.voice(turn, x)
                elif what == "resume" and turn == self.turn: self.carry_on(turn, True)
            except Exception as e:   # the page tells the visitor to try again, which beats silence
                log.exception("turn failed"); self.send(ERROR, type(e).__name__.encode()); break
        self.open = False
        try: self.c.close()
        except OSError: pass
        if player: log.info("visit ended: %d replies, gaps in her speech: %s", sum(m["role"] == "assistant" for m in self.msgs), [round(g, 2) for g in self.gaps if g > 0])


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--socket", required=True); p.add_argument("--home", default="~/kt-voice-engine"); p.add_argument("--voice", default="A")
    p.add_argument("--model", default="kt-gemma"); p.add_argument("--ollama", default="http://localhost:11434"); p.add_argument("--gain", type=float, default=1.25)
    a = p.parse_args(); logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s: %(message)s", datefmt="%H:%M:%S")
    brain = Brain(a.model, a.ollama); mouth = Mouth(Path(a.home).expanduser(), a.voice, a.gain); list(mouth.speak("Hello there."))
    path = os.path.expanduser(a.socket)
    if os.path.exists(path): os.unlink(path)
    s = socket.socket(socket.AF_UNIX); s.bind(path); os.chmod(path, 0o600); s.listen(4); log.info("ready on %s", path)
    while True:
        c, _ = s.accept(); log.info("bridge connected")
        try: Visit(c, brain, mouth).run()
        except Exception: log.exception("visit failed"); c.close()


if __name__ == "__main__":
    try: main()
    except KeyboardInterrupt: pass
