#!/usr/bin/env bash
# One-time setup of Microsoft's VibeVoice-Realtime-0.5B (MIT) on this Mac, for Mall World voice lines.
# Uses only Microsoft's official repo. Its removed long-form TTS code is not used, nor any fork that restores it.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
VENDOR="$HERE/.vendor/VibeVoice"

PY=""
for c in python3.13 python3.12 python3.11 python3.10 python3; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)'; then
    PY="$(command -v "$c")"; break
  fi
done
if [ -z "$PY" ]; then
  echo "VibeVoice needs Python 3.10 or newer, and none is on your PATH. Try: brew install python@3.12"; exit 1
fi
echo "Using $PY ($("$PY" --version))"

[ -d "$VENDOR" ] || git clone --depth 1 https://github.com/microsoft/VibeVoice.git "$VENDOR"
[ -d "$HERE/.venv" ] || "$PY" -m venv "$HERE/.venv"
"$HERE/.venv/bin/pip" install -q -U pip
"$HERE/.venv/bin/pip" install -q -e "$VENDOR[streamingtts]"

echo
echo "Ready. Voices: $(ls "$VENDOR/demo/voices/streaming_model" | grep '^en-' | sed 's/^en-//; s/_.*//' | tr '\n' ' ')"
echo "Try:   tools/vibevoice/say.sh Emma \"The Angel Machine is awake. Power returns to the East Atrium.\" angel-awake"
echo "The first run downloads the model (about 1 GB) from Hugging Face."
