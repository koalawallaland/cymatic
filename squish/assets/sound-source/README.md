# SQUISH wax-cracking sounds

`../wax-crack-1.ogg`, `-2`, `-3` and `-big` are original sounds, synthesized from noise and short damped tones by
`make_wax.py` (no recordings or samples), made for KT on 4 Dec 2026. They replace four earlier sounds of unknown
origin that had no credit. Dedicated to the public domain under CC0 1.0: use them for anything, no credit needed.

Re-make them: `python3 make_wax.py` (needs numpy), then encode each WAV with
`ffmpeg -i wax-crack-1.wav -c:a libvorbis -q:a 5 wax-crack-1.ogg`.
