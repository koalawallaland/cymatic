# VibeVoice voice lines (local, free)

Microsoft's **VibeVoice-Realtime-0.5B** (MIT licence) turns text into speech on KT's Mac, with no API key or per-line cost. Use it for Mall World voice lines: announcers, the W4TCHERS' Feed, transmissions from the Angel Machine.

## Use
```bash
tools/vibevoice/setup.sh                       # once: clones Microsoft's repo, makes a Python 3.10+ venv
tools/vibevoice/say.sh Emma "The Angel Machine is awake. Power returns to the East Atrium." angel-awake
```
Output lands in `tools/vibevoice/out/` (ignored by git); copy the lines you keep into the game's audio folder. English voices: Carter, Davis, Emma, Frank, Grace, Mike. Microsoft says an M4 Pro runs it in real time; older Macs are slower but fine for files.

## What it is not
- **Speech only.** No sound effects or music: those still need another source (ElevenLabs, or something made by hand).
- **No voice cloning.** Microsoft ships the voices pre-baked to limit deepfakes. We don't work around that.
- **Not the long-form multi-speaker model.** Microsoft removed that code on 5 Sep 2025 after misuse; we don't use the community forks that restore it.
- Microsoft calls it research software and asks for more testing before commercial use, and for generated speech never to be passed off as a real person. Credit it in the game (e.g. "Voices: Microsoft VibeVoice").
