#!/usr/bin/env bash
# say.sh <voice> "<text>" <name>
# Speaks <text> in one of VibeVoice-Realtime's built-in voices and writes tools/vibevoice/out/<name>.wav
# (and <name>.mp3 when ffmpeg is installed). English works best; keep lines longer than three words.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
VOICE="${1:?Give a voice, e.g. Emma, Grace, Carter, Davis, Frank, Mike}"
TEXT="${2:?Give the line to speak, in quotes}"
NAME="${3:?Give an output name, e.g. angel-awake}"
VENDOR="$HERE/.vendor/VibeVoice"
[ -x "$HERE/.venv/bin/python" ] || { echo "Run tools/vibevoice/setup.sh first."; exit 1; }

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
printf '%s\n' "$TEXT" > "$TMP/$NAME.txt"
mkdir -p "$HERE/out"
( cd "$VENDOR" && "$HERE/.venv/bin/python" demo/realtime_model_inference_from_file.py \
    --model_path microsoft/VibeVoice-Realtime-0.5B --txt_path "$TMP/$NAME.txt" \
    --speaker_name "en-${VOICE}" --output_dir "$TMP/out" )
WAV="$(ls "$TMP"/out/*.wav | head -1)"
mv "$WAV" "$HERE/out/$NAME.wav"
if command -v ffmpeg >/dev/null 2>&1; then
  ffmpeg -loglevel error -y -i "$HERE/out/$NAME.wav" -c:a libmp3lame -q:a 4 "$HERE/out/$NAME.mp3"
  echo "Wrote $HERE/out/$NAME.mp3"
else
  echo "Wrote $HERE/out/$NAME.wav"
fi
