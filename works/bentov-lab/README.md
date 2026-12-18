# Bentov Resonance Laboratory

Six instruments in the browser. No accounts, no uploads, no purchases. Results save to the shared Cymatic Research ledger (`kwl-assets/research-session.js`, source `bentov`).

| File | Holds |
|---|---|
| `math.js` | Every model and estimator. No DOM. Also swings the pendulums in `mall-world/bentov-game.js`. |
| `lab.js`, `ui.js` | The instruments, and the knobs, screens, audio and ledger they share. |
| `archive.js` | The archive records and the notes on the 1983 Gateway report. Paraphrase only, each with its limit. |

## What each model leaves out

- **Pendulums:** Kuramoto phase model with equal coupling to everyone. Good for "do they lock", not for clock mechanics.
- **Heart and aorta:** a lossless tube with a fixed reflection at each end, a half-sine push, and the body as one spring (Q = 5, our guess). Most of its 7 Hz comes from that spring, not the echo; the page says so.
- **Chest test:** phone accelerometer, resampled to 50 Hz, 256-point spectrum. "Near 7 Hz" is the share of power from 6 to 8 Hz out of 1 to 15 Hz. Uncalibrated. It gives no heart rate unless the beats repeat clearly. While recording it shows the live signal, warns about movement, and beeps once at the start and three times at the end (falling notes mean it didn't work).
- **Plate, drum, string:** ideal shapes and idealised edges. Pitch comes from normalised autocorrelation.
- **Blind session:** binaural beat or plain tone, chosen with `crypto.getRandomValues`, hidden until the ratings are in. A listener may hear the difference, so the guess is saved too.
- **Sound opens a gap:** a standard Haldane honeycomb. The bands, gap and Chern number are computed. The step from sound wave to second-neighbour hopping is one line of ours, not the calculation in arXiv:2612.16299.
- **Time sense:** interval production, mean of actual / target, and its scatter.

## Still open

The 1978 interview and Bentov's original recordings have not been found. The Gateway paragraph numbers came from a machine-read copy and need checking against the scan. The chest test has only been tried with simulated motion.

Tests: `node --test tests/bentov-lab.test.mjs`
