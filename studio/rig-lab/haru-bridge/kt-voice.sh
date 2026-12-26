#!/bin/zsh
# Puts KT's voice online: Tailscale (user mode) + Funnel, her voice engine, the bridge.
#   kt-voice.sh kt     KT's own voice (Gemma 4 + Qwen3-TTS), the normal one
#   kt-voice.sh haru   the backup: Haru
# kt-keep.sh brings her back if she stops, until "KT Voice OFF".
# Logs: ~/haru-bridge/*.log   Turn off with "KT Voice OFF.command".
export PATH="/opt/homebrew/bin:$PATH"
WHO="${1:-kt}"; B="$HOME/haru-bridge"; V="$HOME/kt-voice-engine"; PY="$HOME/haru/Haru/haru_mlx/.venv/bin/python"
TSOCK="$B/tailscale/tailscaled.sock"; TS=(tailscale --socket="$TSOCK")
cd "$B" || { echo "Missing $B"; exit 1; }

# One start at a time: the helper (kt-keep.sh) and a click on the Desktop must not trip over each other.
[[ -d "$B/.starting" && -n $(find "$B/.starting" -maxdepth 0 -mmin +5) ]] && rmdir "$B/.starting"
mkdir "$B/.starting" 2>/dev/null || { echo "KT is already starting. Give her a minute."; exit 1; }
trap 'rmdir "$B/.starting" 2>/dev/null' EXIT

if [[ "$WHO" == haru ]] && pgrep -f "Haru.app/Contents/MacOS/Haru" >/dev/null; then
  ans=$(osascript -e 'button returned of (display dialog "The Haru app is open. KT can only go online when it is closed. Quit Haru now?" buttons {"Cancel","Quit Haru"} default button "Quit Haru")' 2>/dev/null)
  [[ "$ans" == "Quit Haru" ]] || { echo "Left Haru open. KT is still offline."; exit 1; }
  osascript -e 'tell application "Haru" to quit'; sleep 3
fi

# voice-wanted is what the helper keeps running, until "KT Voice OFF". Only a person's click writes it: the helper just obeys.
wanted() { [[ -z "$KT_HELPER" || -f "$B/voice-wanted" ]]; }
[[ -n "$KT_HELPER" ]] || echo "$WHO" > "$B/voice-wanted"
wanted || { echo "KT was turned off."; exit 0; }

if ! pgrep -f "tailscaled --tun=userspace-networking --statedir=$B/tailscale" >/dev/null; then
  echo "Starting Tailscale…"
  nohup tailscaled --tun=userspace-networking --statedir="$B/tailscale" --socket="$TSOCK" --port=0 >> "$B/tailscaled.log" 2>&1 &
  for i in {1..30}; do "${TS[@]}" status --json 2>/dev/null | grep -q '"BackendState": "Running"' && break; sleep 1; done
fi
"${TS[@]}" up --hostname=kt-haru --timeout=20s >/dev/null 2>&1

# Anything on this Mac that should make room for her first (optional, not in the repo).
[[ -x "$B/before-voice.sh" ]] && "$B/before-voice.sh"

if [[ "$WHO" == haru ]]; then
  SOCK="$B/haru.sock"; EXTRA=(--voice "$B/kt-voice.m4a"); OTHER="$B/kt.sock"; LOG="$B/engine.log"
else
  SOCK="$B/kt.sock"; EXTRA=(--engine-text); OTHER="$B/haru.sock"; LOG="$B/kt-engine.log"
fi
# Only one voice at a time: they don't both fit in memory comfortably.
pkill -f "bridge.py --engine-socket $OTHER"; pkill -f -- "--socket $OTHER"; sleep 1
[[ "$WHO" == haru ]] && ollama stop kt-gemma >/dev/null 2>&1

if ! pgrep -f -- "--socket $SOCK" >/dev/null; then
  : > "$LOG"
  if [[ "$WHO" == haru ]]; then
    echo "Starting Haru (takes about 15 s)…"
    (cd "$HOME/haru/Haru/haru_mlx" && nohup "$PY" -m haru_mlx.native --quantize 8 --socket "$SOCK" >> "$LOG" 2>&1 &)
  else
    echo "Starting KT's own voice (takes about 15 s)…"
    curl -s -m 3 localhost:11434/api/version >/dev/null || { echo "Ollama isn't running. Open Ollama, then try again."; exit 1; }
    (nohup "$V/venv/bin/python" "$B/kt_engine.py" --socket "$SOCK" --home "$V" >> "$LOG" 2>&1 &)
  fi
  for i in {1..120}; do grep -q "ready on" "$LOG" && break; sleep 1; done
  grep -q "ready on" "$LOG" || { echo "Her voice did not start; see $LOG"; exit 1; }
fi

wanted || { pkill -f -- "--socket $SOCK"; echo "KT was turned off while she was starting."; exit 0; }
if ! pgrep -f "bridge.py --engine-socket $SOCK" >/dev/null; then
  echo "Starting the bridge…"
  nohup "$PY" "$B/bridge.py" --engine-socket "$SOCK" "${EXTRA[@]}" >> "$B/bridge.log" 2>&1 &
  for i in {1..30}; do curl -s -m 2 localhost:8791/health | grep -q ok && break; sleep 1; done
fi

# Keep the Mac awake for as long as she is online (the screen can still sleep).
P=$(pgrep -f "bridge.py --engine-socket $SOCK" | head -1)
[[ -n "$P" ]] && ! pgrep -f "caffeinate -i -w $P" >/dev/null && (nohup caffeinate -i -w "$P" >/dev/null 2>&1 &)

timeout 30 "${TS[@]}" funnel --bg 8791 >/dev/null 2>&1
if curl -s -m 5 localhost:8791/health | grep -q ok && "${TS[@]}" funnel status 2>/dev/null | grep -q "Funnel on"; then
  echo "KT is online with $([[ "$WHO" == haru ]] && echo "Haru (the backup)" || echo "her own voice"): https://kt-haru.tailedf4ec.ts.net"
else
  echo "Something didn't start; see the logs in $B"; exit 1
fi
