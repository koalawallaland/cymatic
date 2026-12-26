# Bentov Resonance Laboratory

Twelve instruments in the browser. No accounts, no purchases, and no uploads except the Tritone Torus tally, which a visitor has to press a button to join. Results save to the shared Cymatic Research ledger (`kwl-assets/research-session.js`, source `bentov`).

| File | Holds |
|---|---|
| `math.js` | Every model and estimator. No DOM. Also swings the pendulums in `mall-world/bentov-game.js`. |
| `head.js` | Instrument 03, The Head. |
| `phonon.js`, `phonon-math.js` | Instrument 05, The Phonon Lattice, and its physics. |
| `code.js`, `code-math.js` | Instrument 07, The Code Bench, and its maths. |
| `chain.js`, `chain-math.js` | Instrument 08, The Doubling Chain, its number list and its maths. |
| `tritone.js`, `tritone-math.js` | Instrument 09, The Tritone Torus, and its lattice, tones and pitch circle. Tally: `supabase/migrations/202612250001_tritone_tally.sql`. |
| `engines.js`, `engines-math.js` | Instrument 10, The Sealed Engines, its rules and its results. `source/` holds the scripts that made the jello network's numbers and the prime waves. |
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
- **The Phonon Lattice:** one row of equal atoms on equal springs, held at both ends. Real crystals are three-dimensional, with more kinds of pattern. The row's top speed is set to each crystal's measured fastest motion (diamond 1332, silicon 520.2, germanium 300.7 waves per centimetre); the patterns below it follow from the springs, not from data. In these crystals that fastest motion really is neighbouring layers moving opposite ways.
  - *Swings:* drawn huge and slow. A state with an exact number of packets has no definite place in its swing, so the moving picture in "Count the packets" is a stand-in; the size (square root of 2n + 1) is right. The leftover motion at zero packets is real.
  - *Sound:* the true pitch lowered by whole octaves (35 for diamond).
  - *Light:* 532 nm in. Peak positions are exact. Brightness is not: shifted light is made common (really about one photon in millions), peak widths are our choice, and the blue-to-yellow ratio is the plain heat factor without the small color correction. Germanium absorbs green, so a real measurement reads its surface.
  - *Bentov's number:* 10^15 vibrations a second for an atom at room temperature, pages 45-46 of *Stalking the Wild Pendulum*, read in a blog's quotation and not yet in the book.
  - *Teaching:* after Liz Howard's Reclaim City: do the real task, report back in your own words, "not sure yet" is an answer, and a wrong try explains itself. Ideas only, no code or text.
- **The Code Bench:** five sober tests of the claim that DMT shows code in laser light. No drug instructions anywhere.
  - *The light:* speckle from random phases across the pupil, so its contrast (1 / √patterns) is real physics. How far the grain slides per diopter is our choice.
  - *In the fog:* reverse correlation on empty fields only, checked against 400 shuffles of the visitor's own answers. A faithful observer is missed about a third of the time, and answering on mid-field brightness alone can pass, so both messages stay cautious.
  - *Two observers:* six fields, three secretly swapped, all 20 ways to sort them counted. The best possible result is 1 in 20, so one run can only hint.
  - *In the brain:* the log map and plane waves. The visitor picks the wave; the model doesn't predict which one appears.
  - *Sealed glyphs:* 1 in 8, 24 tries, answer fixed by a SHA-256 fingerprint before the guess.
- **The Doubling Chain:** chapter 30 of Cleary's *Flower Ornament Scripture* as 104 exponents.
  - *The list:* copied digit for digit from two web copies with the same comma typos, so probably one scan. The printed book is unchecked. 21 lines are not double the line above, from 17 separate slips: 11 carry on into later lines (line 84 only partly), 6 are right again on the next line (two of those lost a digit), and 4 lines are right but follow a miscopied one. Lines 79 to 81 and 84 are restored by hand in `chain-math.js`.
  - *Sound:* the remainder after 108 picks one of eleven notes. That mapping is ours.
  - *The prism:* squared Fourier size of the six remainders, strongest set to 1. The dashed bars were read by eye off the chart in the posts.
  - *The breath:* 320 Hz and 320 Hz plus a difference. Reading an exponent as a pitch is the posts' idea, not ours.
- **The Tritone Torus:** Deutsch's tritone paradox as a game of twelve pairs.
  - *The tones:* six sine waves an octave apart under one bell-shaped loudness curve, half a second each. Two curves half an octave apart, one for each direction of a pair. Deutsch and Repp used more trials than one run of twelve.
  - *The peak:* the twelve votes added as arrows round the circle, compared with all 4,096 ways to vote. Under 5 in 100 counts as clear.
  - *The ring:* 36 cells round and 24 round the tube, so it closes on itself. Neighbours are a semitone, a fifth and a tritone apart, which is not Euler's net.
  - *The tally:* totals per starting note and day, nothing about the visitor, at most 2,000 runs a day. One run per browser is only a flag in that browser, so it can be got around.
- **The Sealed Engines:** fourteen capsules from twelve sources, two of them with nothing to find. "It can't be determined" is a scored answer.
  - *The jello network:* 60 oscillators, 8 links' worth to share out each, 20 in each pushed group. A ridge reader is trained on half the starting states and scored on the other half. The bar (75%, and 15 points over frozen links) was set before the first run. Links have no fading of their own, so a long memory is partly built in; what the test adds is that the motion alone gives it away.
  - *Prime waves:* primes and their powers below 200,000, faded toward the end. A hit is one of the eight tallest peaks within 0.15 of a zeta zero. The fake curve shown is the first of 40 sets.
  - *Oscillator networks:* 400 oscillators, 40 runs each. Primes 16.95 islands on average (spread 1.7), fakes 17.45 (1.8); shuffled labels do as well 23% of the time. A small effect could still hide in there.
  - *Tritone:* one of the Torus's two loudness curves, C then F sharp only.
- **Blind session:** binaural beat or plain tone, chosen with `crypto.getRandomValues`, hidden until the ratings are in. A listener may hear the difference, so the guess is saved too.
- **Sound opens a gap:** a standard Haldane honeycomb. The bands, gap and Chern number are computed. The step from sound wave to second-neighbour hopping is one line of ours, not the calculation in arXiv:2612.16299.
- **Time sense:** interval production, mean of actual / target, and its scatter.

## Still open

The 1978 interview and Bentov's original recordings have not been found. The Gateway paragraph numbers came from a machine-read copy and need checking against the scan. The chest and head tests have only been tried with simulated motion.

Tests: `node --test tests/bentov-lab.test.mjs tests/phonon-lattice.test.mjs tests/code-bench.test.mjs tests/doubling-chain.test.mjs tests/tritone-torus.test.mjs tests/sealed-engines.test.mjs`, and by hand in a browser: `mall-world/tests/bentov_head.py`, `mall-world/tests/phonon_lattice.py`, `mall-world/tests/code_bench.py`, `mall-world/tests/doubling_chain.py`, `mall-world/tests/tritone_torus.py`
