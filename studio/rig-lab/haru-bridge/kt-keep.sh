#!/bin/zsh
# KT's helper: every minute, macOS runs this (com.koalawallaland.ktvoice.plist). If KT should be online and isn't, it starts her.
# "KT Voice ON" and "BACKUP" write ~/haru-bridge/voice-wanted; "KT Voice OFF" removes it, and then this does nothing.
# Log: ~/haru-bridge/keep.log
export PATH="/opt/homebrew/bin:$PATH"
B="${KT_HOME:-$HOME/haru-bridge}"; PORT="${KT_PORT:-8791}"
say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$B/keep.log"; }
WHO=$(cat "$B/voice-wanted" 2>/dev/null) || exit 0
[[ "$WHO" == kt || "$WHO" == haru ]] || exit 0
TS=(tailscale --socket="$B/tailscale/tailscaled.sock")
starting() { [[ -d "$B/.starting" && -z $(find "$B/.starting" -maxdepth 0 -mmin +5) ]]; }
starting && exit 0

# running: both programs are there and the port answers, even if slowly. A slow answer alone must not cut off a visitor.
running() {
  pgrep -f -- "--socket $B/$WHO.sock" >/dev/null && pgrep -f "bridge.py --engine-socket $B/$WHO.sock" >/dev/null || return 1
  curl -s -m 5 "localhost:$PORT/health" | grep -q "^ok" && { rm -f "$B/.keep-slow"; return 0; }
  local n=$(( $(cat "$B/.keep-slow" 2>/dev/null || echo 0) + 1 )); echo $n > "$B/.keep-slow"; (( n < 4 ))   # stuck for four checks, about 3 minutes
}
reachable() { "${TS[@]}" status --json 2>/dev/null | grep -q '"BackendState": "Running"' && "${TS[@]}" funnel status 2>/dev/null | grep -q "Funnel on"; }

WHY=""
if ! running; then WHY="down"; elif ! reachable; then WHY="cut off from the internet"; else rm -f "$B/.keep-fails"; exit 0; fi

# Haru can't start while the Haru app is open, and starting it would pop up a question every minute.
[[ "$WHO" == haru ]] && pgrep -f "Haru.app/Contents/MacOS/Haru" >/dev/null && exit 0

# After five failed starts in a row, try only every half hour.
F=$(cat "$B/.keep-fails" 2>/dev/null || echo 0)
(( F >= 5 )) && [[ -z $(find "$B/.keep-fails" -mmin +30) ]] && exit 0

sleep 3; starting && exit 0                          # someone just clicked ON
[[ -f "$B/voice-wanted" ]] || exit 0                 # or OFF
say "KT was $WHY; starting $WHO"
if [[ "$WHY" == down ]]; then pkill -f "bridge.py --engine-socket $B/$WHO.sock"; pkill -f -- "--socket $B/$WHO.sock"; rm -f "$B/.keep-slow"; sleep 1; fi
if KT_HELPER=1 "$B/kt-voice.sh" "$WHO" >> "$B/keep.log" 2>&1; then rm -f "$B/.keep-fails"; say "done"
else echo $((F + 1)) > "$B/.keep-fails"; say "start failed ($((F + 1)) in a row)"; fi
