# Known issues (newest first)

- 2026-12-07 · The preview still links out to the separate `scout-preview.html` street scene until the in-world balcony flight (#232) lands; until then the scout flight feels like a different game.
- 2026-12-07 · Home page Chess ("Play KT" / sync) never worked, so it is hidden on `home.html` (`<section id="chess" hidden>`); markup and script are kept so KT can fix it later. Remove `hidden` to bring it back.
- 2026-12-07 · `npm test`: waitlist.test.mjs and wall.test.mjs fail on a fresh clone after `npm ci` (Cannot find package '@electric-sql/pglite'); not in package.json deps. 137/139 pass otherwise.
- 2026-12-06 · Mall World Chapter I: the payphone ring has no visual cue, reloading mid-chapter starts you in the atrium, and the drone and Dew Engine panels compete with the objective (full list in `mall-world/CHAPTER-ONE.md`).
- 2026-12-06 · Vertical slice gaps: no RF pet, no Cherry Blossom archive, no written Irin encounter, no city grid to restore; the dev build (`mall-world-beta/`) is a stale copy from before 6 Dec.
- 2026-12-06 · Feynman Studio's interactions are covered by structural/unit checks but have not yet been touched on a real phone; the canvas and control layout still need KT's device playtest.
- 2026-12-06 · The Moon Relay iOS app (`apps/moon-relay-ios/`) was written without Xcode and has never been built or run on a device. Apple streams motion from one AirPod at a time (two throws per pair), and Automatic Ear Detection must be off. Toss thresholds are guesses until tried with a real throw.
- 2026-12-06 · Mall World Chapter I has never been played start to finish on a real phone or Mac, and its sound has never been heard by a person.
- 2026-12-06 · koalawallaland.github.io still 404s: it needs its own repo named koalawallaland.github.io (with a redirect to /cymatic/), which this session can't create.
- 2026-12-06 · The desk's mini keyboard keys are 6–8 px on phones by design (a miniature); the full-size keys are on works/keycaps.
- 2026-12-06 · Without the mic, the cymatics pulse on a steady beat, not the song's own (YouTube won't share its audio). iPhones may route the page's own music to the earpiece while the mic is on, so mic sync works best with music on another speaker.
- 2026-12-06 · The plaza shares the world's sky, so it is sunset there, not night, until time of day is per place.
- 2026-12-06 · The escalator reel's real location is unconfirmed; City National Plaza (ex-ARCO Plaza) is the closest public match, not a confirmed one.
- 2026-12-05 · transformers.js photo stencil: the AI path (background removal) can't be tested in the sandbox (Hugging Face Hub blocked); only the plain-threshold fallback is tested.
- 2026-12-05 · postprocessing on phones is untested on a real device; it turns itself off after ~3 s of slow frames. `?fx=0` forces it off.
- 2026-12-05 · Companion drones are small in footage; they read mostly through their dialogue boxes.
- 2026-12-05 · `mall-world/tests/preview.py` waits for `#enter` and fails on main (pre-existing).
- Instagram links can't be opened by the web reader; ask KT for a screenshot or the caption.
