#!/usr/bin/env python3
"""Try KT's Mandarin card on the real Haru, offline: no bridge, no tunnel, no visitors, nothing recorded.

    ~/haru/Haru/haru_mlx/.venv/bin/python try_zh.py --voice ~/haru-bridge/kt-voice.m4a --out ~/haru-zh-test

Stop KT's voice first: a 24 GB Mac can't hold two copies of Haru, and a second one makes the live KT time out.
A built-in Taiwan Mandarin Mac voice plays the visitor. Each case changes one thing about how KT starts.
Writes one stereo WAV per case (visitor left, KT right) and prints KT's words and the share that is Chinese.
"""
import argparse, re, subprocess, tempfile, time
from pathlib import Path
import numpy as np
import bridge
from haru_mlx.audio import load_audio, prepare_reference, save_audio
from haru_mlx.models import load_model
from haru_mlx.hub import DEFAULT_REPO
from haru_mlx.prompt import card_templates, render_card
from haru_mlx.session import DuplexConfig, DuplexSession

LINES = [(7, "嗨，KT，你好！"), (9, "宇宙裡面你最喜歡什麼？為什麼？"), (12, "可以幫我看一下塔羅牌嗎？我在想要不要換工作。")]
# A Mandarin voice sample. Only a stand-in to test with: the real one has to be KT's own voice.
SAMPLE = "其實我今天早上起床的時候，外面下著小雨，我就泡了一杯茶，坐在窗邊發呆。你知道嗎，雨打在屋頂上的聲音，每一滴都不太一樣。"
p = argparse.ArgumentParser(); p.add_argument("--voice", required=True); p.add_argument("--out", default="."); p.add_argument("--say", default="Meijia")
p.add_argument("--clip", help="a Mandarin clip in KT's voice"); p.add_argument("--clip2", help="another one, to compare")
p.add_argument("--cases", default="clip,clip-friend,clip,clip-friend,clip,clip-friend,clip,clip-friend"); a = p.parse_args()
out = Path(a.out).expanduser(); out.mkdir(parents=True, exist_ok=True); rate = 24000


def mac_voice(text, d):
    subprocess.run(["say", "-v", a.say, "-o", f"{d}/u.wav", "--file-format=WAVE", "--data-format=LEI16@24000", text], check=True)
    return np.asarray(load_audio(f"{d}/u.wav"), np.float32).reshape(-1)


with tempfile.TemporaryDirectory() as d:
    user, marks = [], []
    for wait, text in LINES:
        user.append(np.zeros(int(wait * rate), np.float32)); marks.append((sum(map(len, user)) / rate, text)); user.append(mac_voice(text, d))
    zh = prepare_reference(mac_voice(SAMPLE, d))
user = np.concatenate(user + [np.zeros(14 * rate, np.float32)])
kt = prepare_reference(load_audio(str(Path(a.voice).expanduser())))
clip = prepare_reference(load_audio(str(Path(a.clip).expanduser()))) if a.clip else None
clip2 = prepare_reference(load_audio(str(Path(a.clip2).expanduser()))) if a.clip2 else None
FRIEND = "對方是 KT 認識很久的老朋友，兩人很熟，常常一起聊天。"
PERSONAL = r"住哪|住在?哪|哪里住|哪里来|哪边来|哪来|来自|哪里人|哪个国家|哪國|哪個國家|国籍|叫什么|名字|几岁|多大|哪里住|住哪裡|哪裡"
#                 voice sample, guidance, KT opens
CASES = {"kt": (kt, 1.5, True), "kt-loose": (kt, 1.0, True), "kt-waits": (kt, 1.5, False), "no-sample": (None, 1.5, True), "zh-sample": (zh, 1.5, True),
         "clip": (clip, 1.5, True), "clip-friend": (clip, 1.5, True), "clip2": (clip2, 1.5, True), "clip2-waits": (clip2, 1.5, False),
         "clip2-calm": (clip2, 1.5, True)}
t = time.time(); model = load_model(DEFAULT_REPO, quantize=8); print(f"loaded in {time.time() - t:.0f} s", flush=True)
n = model.config.frame_samples; count = -(-len(user) // n); user = np.pad(user, (0, count * n - len(user)))
b = bridge.Bridge(argparse.Namespace(log_dir=str(out), card=None, backchannel=None, guidance=1.5, voice=a.voice))
for seed, name in enumerate(a.cases.split(","), 1):
    ref, guidance, first = CASES[name]; req, draws = b.zh_request()
    if name.endswith("friend"): req["card"]["relationship"] = FRIEND
    s = DuplexSession(model, render_card(req["card"], card_templates()["templates"]["zh"]), ref,
                      DuplexConfig(guidance_scale=guidance, speak_first=first, max_frames=count + 1, seed=seed,
                                   temperature=.45 if name.endswith("calm") else .7))
    frames = [s.start()] + [s.step(user[i * n:(i + 1) * n]) for i in range(count - 1)]
    save_audio(out / f"{seed}-{name}.wav", np.stack([user, np.concatenate([f.audio for f in frames])], 1))
    ms = np.array([1000 * f.seconds for f in frames[1:]]); said = "".join(f.text for f in frames)
    han, words = len(re.findall(r"[\u4e00-\u9fff]", said)), len(re.findall(r"[A-Za-z']+", said))
    print(f"\n=== {seed} {name}: {han} Chinese characters, {words} English words; asks something personal: {re.findall(PERSONAL, said) or "no"}; frame ms p50 {np.median(ms):.0f} p95 {np.percentile(ms, 95):.0f} (limit 133)")
    print("draws:", draws["tarot_zh"], draws["iching_zh"]); edges = [0] + [m for m, _ in marks] + [1e9]
    for k, (lo, hi) in enumerate(zip(edges, edges[1:])):
        if k: print(f"  VISITOR {marks[k - 1][0]:.0f}s: {marks[k - 1][1]}")
        print("  KT:", "".join(f.text for f in frames if lo <= f.index * n / rate < hi).strip() or "(nothing)", flush=True)
