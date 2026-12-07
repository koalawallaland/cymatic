# Chapter I — After Closing: the finish list

Owner: Claude (KT, 6 Dec: freeze side features, one finish list, Claude owns it, play-test after every change).
Rule while this list is open: **no new Mall World features.** Fixes to Chapter I beats only. Anything else goes to `wiki/ideas.md`.
Every change to the chapter re-runs `tests/playthrough.py` (see TOOLCHAIN) and `npm test` before its PR.

Build under test: live `mall-world/` (review-engine). The beta, the 8-bit preview and Roblox are downstream until KT says otherwise.

## The beats (from ONE-PATH and the 2 Dec chapter build)

| # | Beat | State | Evidence |
|---|---|---|---|
| 1 | Morning in the condo (coffee, Boba's walk, desk) | Works headless | playthrough 6 Dec, 90/90 |
| 2 | The event, then limbo arrives (8-bit) | Works headless | playthrough |
| 3 | Radio: tune the three tones | Works headless | playthrough |
| 4 | The glowing patch by the kerb: tune the ground by ear | Works headless; **not heard by a person** | playthrough checks state only |
| 5 | Elevator by the front door (amber arrow) | Works headless | playthrough |
| 6 | Floors loop; stand still and it descends (THE THINGS WE KEEP) | Works headless | playthrough |
| 7 | Lower floor, escalator, exit that puts you back inside (×3) | Works headless | playthrough |
| 8 | Payphone rings, "You can stop looking for the way out now." | Works headless | playthrough |
| 9 | END OF CHAPTER I card, Continue / Not yet, Book page | Works headless | playthrough |

Fixed 6 Dec: two playthrough checks were stale, not broken. On 4 Dec the drone dock was made visible in the quiet frame (cae08ca) and the first objective was rewritten to name the glowing patch (48abd54). The test now expects both.

## Chapter I release gate

The one checklist for shipping Chapter I (Astra's release order, 6 Dec; KT approves the release). FEATURES.md and RELEASES.md point here. The RF pet, the Cherry Blossom archive and a citywide grid are not part of it and don't block it.

1. [ ] Save and reload restore location, story phase, objective and inventory together
2. [ ] Payphone: handset animation and the caption *A telephone is ringing nearby.*, also when muted; objective *Answer the telephone.*
3. [ ] Unrelated quest counters collapse while a Chapter I objective is showing (nothing deleted underneath)
4. [ ] Elevator cab: *Use elevator controls* instead of the tag prompt
5. [ ] After Continue: the right objective for where Continue actually goes
6. [ ] The polish items below
7. [ ] Unscripted play on a phone and a Mac, a controller test, and the full regression suite (`npm test`, `tests/features.py`, `tests/playthrough.py`)
8. [ ] The dev build checked
9. [ ] Release candidate shown to KT with known issues and test results; KT approves; tag `mall-world-v0.1`

## What stands between this and "Chapter I is done"

1. **Nobody has played it start to finish on a real phone or Mac.** This is the biggest gap. Needs KT, about 15 minutes, headphones on. Claude sends the link and a one-screen checklist; KT reports what felt wrong.
2. **Sound by ear.** Tuning by beating and unison, the elevator silence, the lower-floor layers: all checked by state only.
3. **Boba's walk** looks stiff. PR #147 (real Samoyed walk) has conflicts; Claude rebases it and re-runs the playthrough.
4. **Eyes Above drone.** Since #208 (6 Dec) the bench build carries through to a short survey flight from the balcony. #203 makes the build button show whenever you open the desk computer at the desk. It's a morning side quest, not part of the chapter's path.
5. **Boss.** Chapter I has none by design (ONE-PATH: it ends on the payphone). The nearest thing in the repo is Server Hall 019-B (stall four racks with the instrument), which comes after Continue. The pitch leaves the villains open (how many, which zones, AI or the human behind it). If boss mechanics and assets exist elsewhere (Astra's projects, a doc, a chat), they need to land in `wiki/raw/` before Chapter II planning.
6. **Placeholder words.** 48 `[ph]` lines remain in the engine; the ones on the Chapter I path are in `dream-bloom.js` and `dream-modes.js`. Astra rewrites or KT approves as-is.
7. **Look.** Much of the world is flat-colour boxes. Polish after 1–3, not before.

## Parked until this list is done

Everything else in Mall World: the concourse and plaza, poolrooms, Zeptoverse rooms, Lantern Tide, Relic 247, the prism organ, The Interval (#187), Roblox ports (#123, #139). Nothing is deleted.
