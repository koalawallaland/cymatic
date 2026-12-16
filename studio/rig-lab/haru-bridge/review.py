#!/usr/bin/env python3
"""Saved-chat review page for KT's Haru bridge.

Builds one local page, conversations/index.html, listing every saved chat (newest first) with its
time, length, how it ended, what the visitor typed, KT's words and both audio tracks. Lines that
look like personal details (an email address or a phone number) are highlighted, so they are quick
to find and delete. Nothing leaves the Mac: the page is a plain file that opens in any browser.

    python3 review.py                 # build ~/haru-bridge/conversations/index.html
    python3 review.py --open          # build it and open it
    python3 review.py --log-dir DIR   # another conversations folder

The bridge rebuilds the page after each chat when this file sits next to bridge.py.
"""
from __future__ import annotations

import argparse
import html
import json
import re
import subprocess
import sys
from pathlib import Path

PERSONAL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+|(?:\+?\d[\d ().-]{7,}\d)")
CSS = """
:root{color-scheme:dark}body{margin:0;background:#15121e;color:#f9eff9;font:15px/1.5 system-ui,-apple-system,sans-serif}
main{max-width:900px;margin:auto;padding:24px 16px 60px}h1{margin:0 0 4px;font-size:28px}p.lead{color:#bdb0cb;margin:0 0 18px}
h2{font-size:15px;color:#f3a9d8;margin:26px 0 8px;letter-spacing:.06em}
details{border:1px solid #473951;background:#211b2c;border-radius:12px;margin:8px 0}
summary{cursor:pointer;padding:11px 14px;display:flex;gap:10px;flex-wrap:wrap;align-items:baseline}
summary b{font-variant-numeric:tabular-nums}summary span{color:#bdb0cb;font-size:13px}
.flag{color:#15121e;background:#ffc1cd;border-radius:99px;padding:1px 8px;font-size:12px;font-weight:700}
.body{padding:0 14px 14px}.body audio{width:100%;margin:4px 0 8px}.body label{font-size:12px;color:#bdb0cb}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#15121e;border-radius:8px;padding:10px;font:13px/1.5 ui-monospace,Menlo,monospace;margin:6px 0}
mark{background:#ffc1cd;color:#15121e;border-radius:3px}.typed{color:#daed9f}.path{font-size:12px;color:#bdb0cb;overflow-wrap:anywhere}
"""


def _lines(text: str) -> str:
    out = []
    for raw in text.splitlines():
        if re.match(r"\[\s*[\d.]+s\]\s*\[draws\]", raw):
            continue  # the tarot/I Ching draw: not something to review
        line = html.escape(raw)
        line = PERSONAL.sub(lambda m: f"<mark>{m.group(0)}</mark>", line)
        if "[visitor typed]" in raw:
            line = f'<span class="typed">{line}</span>'
        out.append(line)
    return "\n".join(out)


def chats(root: Path):
    for day in sorted(root.glob("????-??-??"), reverse=True):
        for d in sorted((p for p in day.iterdir() if p.is_dir()), reverse=True):
            meta = {}
            try:
                meta = json.loads((d / "meta.json").read_text())
            except (OSError, ValueError):
                pass
            words = ""
            try:
                words = (d / "kt-words.txt").read_text(encoding="utf-8", errors="replace")
            except OSError:
                pass
            yield day.name, d, meta, words


def build(root: Path) -> Path:
    root = Path(root).expanduser()
    root.mkdir(parents=True, exist_ok=True)
    days: dict[str, list[str]] = {}
    total = flagged = 0
    for day, d, meta, words in chats(root):
        total += 1
        hit = bool(PERSONAL.search(words))
        flagged += hit
        typed = words.count("[visitor typed]")
        rel = f"{day}/{d.name}"
        when = (meta.get("started", "")[11:16] or d.name[:6]) if meta else d.name[:6]
        secs = meta.get("seconds")
        audio = "".join(
            f'<label>{label}</label><audio controls preload="none" src="{html.escape(rel)}/{name}"></audio>'
            for label, name in (("Visitor", "visitor.wav"), ("KT", "kt.wav")) if (d / name).exists())
        days.setdefault(day, []).append(
            f'<details><summary><b>{html.escape(when)}</b>'
            f'<span>{f"{secs:.0f} s" if isinstance(secs, (int, float)) else "length unknown"}</span>'
            f'<span>{html.escape(str(meta.get("reason", "still open or unfinished")))}</span>'
            + (f"<span>{typed} typed</span>" if typed else "")
            + ('<span class="flag">personal detail?</span>' if hit else "")
            + f'</summary><div class="body">{audio}<pre>{_lines(words) or "(no words saved)"}</pre>'
            f'<div class="path">Folder: {html.escape(str(d))}</div></div></details>')
    body = "".join(f"<h2>{html.escape(day)}</h2>" + "".join(items) for day, items in days.items())
    page = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>KT chats · review</title><style>{CSS}</style></head><body><main><h1>KT's saved chats</h1>"
            f'<p class="lead">{total} chat{"s" if total != 1 else ""} from the last 30 days'
            + (f", {flagged} with something that looks like a personal detail (highlighted)" if flagged else "")
            + ". Green lines are what visitors typed in Library mode. Chats older than 30 days are deleted automatically."
            f" To remove one now, delete its folder.</p>{body or '<p>No chats saved yet.</p>'}</main></body></html>")
    out = root / "index.html"
    tmp = out.with_suffix(".tmp")
    tmp.write_text(page, encoding="utf-8")
    tmp.replace(out)
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--log-dir", default="~/haru-bridge/conversations")
    p.add_argument("--open", action="store_true", help="open the page when built (macOS)")
    a = p.parse_args()
    out = build(Path(a.log_dir))
    print(out)
    if a.open and sys.platform == "darwin":
        subprocess.run(["open", str(out)], check=False)


if __name__ == "__main__":
    main()
