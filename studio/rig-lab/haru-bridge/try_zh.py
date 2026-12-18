#!/usr/bin/env python3
"""Try KT's Mandarin card on the real Haru, offline: no bridge, no tunnel, no visitors, nothing recorded.

    ~/haru/Haru/haru_mlx/.venv/bin/python try_zh.py --voice ~/haru-bridge/kt-voice.m4a --out ~/haru-zh-test

A built-in Taiwan Mandarin Mac voice plays the visitor. Writes one stereo WAV per seed (visitor left,
KT right) and prints what KT said and how long each 133 ms frame took.
"""
import argparse, subprocess, tempfile, time
from pathlib import Path
import numpy as np
import bridge
from haru_mlx.audio import load_audio, prepare_reference, save_audio
from haru_mlx.models import load_model
from haru_mlx.hub import DEFAULT_REPO
from haru_mlx.prompt import card_templates, render_card
from haru_mlx.session import DuplexConfig, DuplexSession

LINES = [(9, "嗨，KT，你好！"), (12, "宇宙裡面你最喜歡什麼？為什麼？"), (14, "我不同意耶，我覺得聲音比星星更神奇。"),
         (14, "可以幫我看一下塔羅牌嗎？我最近在想要不要換工作。"), (20, "謝謝你，那我先走囉，掰掰！")]

p = argparse.ArgumentParser(); p.add_argument("--voice"); p.add_argument("--out", default="."); p.add_argument("--seeds", default="1,2,3")
p.add_argument("--say", default="Meijia"); p.add_argument("--guidance", type=float, default=1.5); a = p.parse_args()
out = Path(a.out).expanduser(); out.mkdir(parents=True, exist_ok=True)
rate, user, marks = 24000, [], []
with tempfile.TemporaryDirectory() as d:
    for wait, text in LINES:
        user.append(np.zeros(int(wait * rate), np.float32)); marks.append((sum(map(len, user)) / rate, text))
        subprocess.run(["say", "-v", a.say, "-o", f"{d}/u.wav", "--file-format=WAVE", "--data-format=LEI16@24000", text], check=True)
        user.append(np.asarray(load_audio(f"{d}/u.wav"), np.float32).reshape(-1))
user = np.concatenate(user + [np.zeros(8 * rate, np.float32)])
t = time.time(); model = load_model(DEFAULT_REPO, quantize=8); print(f"loaded in {time.time() - t:.0f} s", flush=True)
n = model.config.frame_samples; count = -(-len(user) // n); user = np.pad(user, (0, count * n - len(user)))
ref = prepare_reference(load_audio(str(Path(a.voice).expanduser()))) if a.voice else None
b = bridge.Bridge(argparse.Namespace(log_dir=str(out), card=None, backchannel=None, guidance=a.guidance, voice=a.voice))
for seed in map(int, a.seeds.split(",")):
    req, draws = b.zh_request()
    s = DuplexSession(model, render_card(req["card"], card_templates()["templates"]["zh"]), ref,
                      DuplexConfig(guidance_scale=a.guidance, speak_first=True, max_frames=count + 1, seed=seed))
    frames = [s.start()] + [s.step(user[i * n:(i + 1) * n]) for i in range(count - 1)]
    audio = np.concatenate([f.audio for f in frames]); save_audio(out / f"kt-zh-{seed}.wav", np.stack([user, audio], 1))
    ms = np.array([1000 * f.seconds for f in frames[1:]])
    print(f"\n=== seed {seed}: {count * n / rate:.0f} s, frame ms p50 {np.median(ms):.0f} p95 {np.percentile(ms, 95):.0f} (must stay under 133)")
    print("draws:", draws["tarot_zh"], draws["iching_zh"]); edges = [0] + [m for m, _ in marks] + [1e9]
    for k, (lo, hi) in enumerate(zip(edges, edges[1:])):
        if k: print(f"  VISITOR {marks[k - 1][0]:.0f}s: {marks[k - 1][1]}")
        print("  KT:", "".join(f.text for f in frames if lo <= f.index * n / rate < hi).strip() or "(nothing)", flush=True)
