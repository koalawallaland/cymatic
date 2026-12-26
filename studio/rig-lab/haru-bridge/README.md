# Talk to KT: the bridge and her voice

Lets visitors of KT Live (`studio/rig-lab/`) talk to KT. Everything runs on KT's Mac mini: this bridge sits between the
browser and a voice engine, and a tunnel makes the bridge reachable.

```
visitor's browser ──wss──▶ tunnel ──▶ bridge.py (127.0.0.1:8791) ──unix socket──▶ kt_engine.py      (KT's own voice)
                                                                            or ──▶ haru_mlx.native  (Haru, the backup)
```

## Turn her on (on the Mac mini)

- **KT Voice ON** on the Desktop runs `kt-voice.sh kt`: her own voice. Gemma 4 E4B (through Ollama) listens and thinks, and
  Qwen3-TTS 0.6B speaks in a voice cloned from KT's own recording.
- **KT Voice BACKUP (Haru)** runs `kt-voice.sh haru`: the earlier voice. Only one runs at a time.
- **KT Voice OFF** takes either one offline.
- **She stays on by herself.** `kt-keep.sh` runs at login and every minute (`com.koalawallaland.ktvoice.plist` in
  `~/Library/LaunchAgents`). If she should be on and isn't, or the tunnel is down, it fixes that; OFF tells it to leave her alone. It keeps the Mac
  awake while she's online. Log: `~/haru-bridge/keep.log`. To remove it:
  `launchctl bootout gui/$(id -u)/com.koalawallaland.ktvoice`, then delete the plist.

The Mac runs its own copies in `~/haru-bridge/`. The voice model, the reference recording and its Python live in
`~/kt-voice-engine/`; none of that is in this repo. Her words (`VOICE`, `FACTS`, `RULES`) are at the top of `kt_engine.py`.

The two engines behave differently. Haru talks and listens at once. KT's own voice takes turns: it answers about two seconds
after the visitor stops, stops when they talk over it, and gets typed messages as text instead of hearing the Mac read them.
When a visitor's words match `DANGER` (ways people say they want to die or hurt themselves), she gives a written answer
(`DANGER_SAYS`) with where to get help, picks it up again if she is cut off, and stays gentle for the rest of the visit. It is a
word list, so it can miss things; for anything it misses, `RULES` tells her to drop the jokes and point to real help.

Try a change without touching the live one: run `kt_engine.py --socket /tmp/t.sock`, then
`bridge.py --engine-socket /tmp/t.sock --engine-text --port 8792 --log-dir /tmp/chats`, then `talk_test.py --port 8792`
(a pretend visitor who pauses, coughs and interrupts; `--play trail` and `--hard` for the other two scripts).
The public address goes in `studio/rig-lab/haru-endpoint.json`; an empty `url` shows KT's voice as offline.

## Rules it enforces
- One conversation at a time (either engine takes one client). Others wait in line, up to `--line-max 8` (two per address), and
  see their place and the longest it could take. Someone silent for 75 seconds is let go when others are waiting.
- People come first: the automatic playtester (a headless browser, or `"tester": true`) is hung up on when a person arrives, and
  never waits in line. `GET /line` tells the page and the playtester who is ahead: counts only, nothing about anyone.
- 5 minutes max, ends after 30 s without audio, 6 conversations per visitor per hour.
- Only the site's origin (and local testing) may connect.
- Visitors must tick the recording notice before the mic turns on; the bridge refuses a start without it.

## Recordings (abuse review)
Each conversation is saved on the Mac only, in `~/haru-bridge/conversations/DATE/TIME-id/`:
`visitor.wav`, `kt.wav`, `kt-words.txt` (KT's words with timestamps) and `meta.json`
(start/end, reason, browser, a salted hash of the visitor's IP; the raw IP is never stored).
Folders older than 30 days are deleted automatically (`--keep-days`).

With Haru, KT's personality is the card in `bridge.py` (`KT_CARD`); pass `--card file.json` to change it,
and `--voice file.flac` for a custom voice reference (3 s or longer).

When someone taps "Watch KT play live", the page starts with `"mode":"play"` and a scene name, and she gets the
`PLAY` card with that scene from `PLAY_SCENES` instead. Change what she knows about a scene there.

## Reviewing saved chats

`review.py` builds `~/haru-bridge/conversations/index.html`: every saved chat, newest first, with its length, how it ended, what the visitor typed, KT's words and both audio tracks. Anything that looks like an email address or phone number is highlighted. The bridge rebuilds the page after each chat when `review.py` sits next to `bridge.py`; to build it by hand, run `python3 review.py --open`. It reads only the conversations folder and never uses the network.

`/health` answers `ok <version>` (`BRIDGE_VERSION` in `bridge.py`). If the version there is older than the one in this folder, the Mac's copy needs replacing.
