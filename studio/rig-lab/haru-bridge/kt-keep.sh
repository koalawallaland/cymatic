#!/bin/zsh
# KT's helper: every minute, macOS runs this (com.koalawallaland.ktvoice.plist). If KT should be online and isn't, it starts her.
# "KT Voice ON" and "BACKUP" write ~/haru-bridge/voice-wanted; "KT Voice OFF" removes it, and then this does nothing.
# Log: ~/haru-bridge/keep.log
export PATH="/opt/homebrew/bin:$PATH"
B="${KT_HOME:-$HOME/haru-bridge}"; PORT="${KT_PORT:-8791}"
say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$B/keep.log"; }
WHO=$(cat "$B/voice-wanted" 2>/dev/null) || exit 0
[[ "$WHO" == kt || "$WHO" == haru ]] || exit 0
[[ -d "$B/.starting" && -z $(find "$B/.starting" -maxdepth 0 -mmin +5) ]] && exit 0

well() { curl -s -m 5 "localhost:$PORT/health" | grep -q "^ok" && pgrep -f -- "--socket $B/$WHO.sock" >/dev/null; }
well && { rm -f "$B/.keep-fails"; exit 0; }
sleep 5; well && exit 0   # a hiccup, not a stop

# Haru can't start while the Haru app is open, and starting it would pop up a question every minute.
[[ "$WHO" == haru ]] && pgrep -f "Haru.app/Contents/MacOS/Haru" >/dev/null && exit 0

# After five failed starts in a row, try only every half hour.
F=$(cat "$B/.keep-fails" 2>/dev/null || echo 0)
(( F >= 5 )) && [[ -z $(find "$B/.keep-fails" -mmin +30) ]] && exit 0
[[ -f "$B/voice-wanted" ]] || exit 0

say "KT was down; starting $WHO"
pkill -f "bridge.py --engine-socket $B/$WHO.sock"; pkill -f -- "--socket $B/$WHO.sock"; sleep 1
if "$B/kt-voice.sh" "$WHO" >> "$B/keep.log" 2>&1; then rm -f "$B/.keep-fails"; say "KT is back"
else echo $((F + 1)) > "$B/.keep-fails"; say "start failed ($((F + 1)) in a row)"; fi
