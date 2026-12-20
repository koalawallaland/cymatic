"""Records Sonny's lines (sonny/lines.js) with Kokoro, a free Apache-2.0 voice that runs offline.

After changing a line:  node tools/sonny-voice/list-lines.mjs && python3 tools/sonny-voice/record.py MODEL VOICES
MODEL and VOICES are kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases.
Needs: pip install kokoro-onnx, and ffmpeg built with rubberband. Lines that already have a clip are kept.
"""
import base64, json, pathlib, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro

here = pathlib.Path(__file__).parent
out = here.parent.parent / 'sonny'
voice = Kokoro(sys.argv[1], sys.argv[2])

def key(s):  # same hash as sonny/voice.js, so lines must be plain ASCII
    h = 2166136261
    for c in s.encode('ascii'): h = ((h ^ c) * 16777619) & 0xffffffff
    return format(h, '08x')

def record(s, pack):
    said = s.replace('911', 'nine one one').replace('meow-tain', 'meowtain').replace('dino-snore', 'dyno snore').replace('moo-vies', 'moovies')
    a, sr = voice.create(said, voice='af_heart', speed=.95 if pack == 'num' else 1.0, lang='en-us')
    a = np.concatenate([np.trim_zeros(a), np.zeros(int(.12 * sr))]).astype(np.float32)
    mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af',
        'rubberband=pitch=1.13:formant=shifted,loudnorm=I=-17:TP=-2,aresample=24000', '-b:a', '40k', '-f', 'mp3', '-'],
        input=a.tobytes(), capture_output=True, check=True).stdout
    return base64.b64encode(mp3).decode()

for pack, lines in json.loads((here / 'lines.json').read_text()).items():
    f = out / f'voice-{pack}.json'
    old = json.loads(f.read_text()) if f.exists() else {}
    f.write_text(json.dumps({key(s): old.get(key(s)) or record(s, pack) for s in lines}))
    print(pack, len(lines))
