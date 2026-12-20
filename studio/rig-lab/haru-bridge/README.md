# Haru bridge — Talk to KT

Lets visitors of KT Live (`studio/rig-lab/`) talk to KT in Haru's voice. Haru runs on KT's Mac mini;
this bridge sits between the browser and Haru's engine, and a tunnel makes the bridge reachable.

```
visitor's browser ──wss──▶ tunnel ──▶ bridge.py (127.0.0.1:8791) ──unix socket──▶ haru_mlx.native
```

## Run it (on the Mac mini)

1. Start Haru's engine (or open the Haru app, but then the app holds the one connection):
   `cd ~/haru/Haru/haru_mlx && .venv/bin/python -m haru_mlx.native --quantize 8`
2. Start the bridge with the same Python (it only needs numpy):
   `.venv/bin/python /path/to/bridge.py --engine-socket "$TMPDIR/haru.sock"`
3. Expose port 8791 with the tunnel, and put its `wss://…/talk` address in
   `studio/rig-lab/haru-endpoint.json`. Empty `url` = the page shows KT's voice as offline.

Test without the tunnel: open `http://localhost:8769/studio/rig-lab/?haru=ws://localhost:8791/talk`.

## Rules it enforces
- One conversation at a time (Haru's engine takes one client). Others see "busy".
- 5 minutes max, ends after 30 s without audio, 6 conversations per visitor per hour.
- Only the site's origin (and local testing) may connect.
- Visitors must tick the recording notice before the mic turns on; the bridge refuses a start without it.

## Recordings (abuse review)
Each conversation is saved on the Mac only, in `~/haru-bridge/conversations/DATE/TIME-id/`:
`visitor.wav`, `kt.wav`, `kt-words.txt` (KT's words with timestamps) and `meta.json`
(start/end, reason, browser, a salted hash of the visitor's IP; the raw IP is never stored).
Folders older than 30 days are deleted automatically (`--keep-days`).

KT's personality is the card in `bridge.py` (`KT_CARD`); pass `--card file.json` to change it,
and `--voice file.flac` for a custom voice reference (3 s or longer).

When someone taps "Watch KT play live", the page starts with `"mode":"play"` and a scene name, and she gets the
`PLAY` card with that scene from `PLAY_SCENES` instead. Change what she knows about a scene there.

## Reviewing saved chats

`review.py` builds `~/haru-bridge/conversations/index.html`: every saved chat, newest first, with its length, how it ended, what the visitor typed, KT's words and both audio tracks. Anything that looks like an email address or phone number is highlighted. The bridge rebuilds the page after each chat when `review.py` sits next to `bridge.py`; to build it by hand, run `python3 review.py --open`. It reads only the conversations folder and never uses the network.

`/health` answers `ok <version>` (`BRIDGE_VERSION` in `bridge.py`). If the version there is older than the one in this folder, the Mac's copy needs replacing.
