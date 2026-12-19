# Bentov Resonance Laboratory

Seven instruments in the browser. No accounts, no uploads, no purchases. Results save to the shared Cymatic Research ledger (`kwl-assets/research-session.js`, source `bentov`).

| File | Holds |
|---|---|
| `math.js` | Every model and estimator. No DOM. Also swings the pendulums in `mall-world/bentov-game.js`. |
| `head.js` | Instrument 03, The Head. |
| `lab.js`, `ui.js` | The instruments, and the knobs, screens, audio and ledger they share. |
| `archive.js` | The archive records and the notes on the 1983 Gateway report. Paraphrase only, each with its limit. |

## What each model leaves out

- **Pendulums:** Kuramoto phase model with equal coupling to everyone. Good for "do they lock", not for clock mechanics.
- **Heart and aorta:** a lossless tube with a fixed reflection at each end, a half-sine push, and the body as one spring (Q = 5, our guess). Most of its 7 Hz comes from that spring, not the echo; the page says so.
- **Chest test:** phone accelerometer, resampled to 50 Hz, 256-point spectrum. "Near 7 Hz" is the share of power from 6 to 8 Hz out of 1 to 15 Hz. Uncalibrated. It gives no heart rate unless the beats repeat clearly. While recording it shows the live signal, warns about movement, and beeps once at the start and three times at the end (falling notes mean it didn't work).
- **The Head, 2024 route:** 100 smell neurons at 10 spikes a second (our guess), 15 of them firing 10% more in a bump 10 ms wide (our guess) that peaks 10 ms after the pulse lands. The share, the 10% and the 20 ms are from Jammal Salameh et al., Science 2024, in mice. The study didn't measure people, so the human settings are an extrapolation. "Clear" means the counts lean toward the expected shape by more than 4 standard errors.
- **The Head, Bentov's route:** sound at 1,500 m/s in a head-sized box, so the lowest standing wave is speed / (2 × length); and the brain as one spring at 15 Hz with Q = 5, fitted from Laksari et al. 2015 (k = 83.59, c = 0.18). The heartbeat is a smooth 0.28 s push. Real beats have sharper edges and valve sounds up to a few hundred Hz, still far below 5,000. His kHz pitch and billionth-of-a-gauss field were read in a later summary, not in the 1976 paper.
- **Head motion test:** the chest test with the phone on the forehead. Same estimator, same limits.
- **Plate, drum, string:** ideal shapes and idealised edges. Pitch comes from normalised autocorrelation.
- **Blind session:** binaural beat or plain tone, chosen with `crypto.getRandomValues`, hidden until the ratings are in. A listener may hear the difference, so the guess is saved too.
- **Sound opens a gap:** a standard Haldane honeycomb. The bands, gap and Chern number are computed. The step from sound wave to second-neighbour hopping is one line of ours, not the calculation in arXiv:2612.16299.
- **Time sense:** interval production, mean of actual / target, and its scatter.

## Still open

The 1978 interview and Bentov's original recordings have not been found. The Gateway paragraph numbers came from a machine-read copy and need checking against the scan. The chest and head tests have only been tried with simulated motion.

Tests: `node --test tests/bentov-lab.test.mjs`
