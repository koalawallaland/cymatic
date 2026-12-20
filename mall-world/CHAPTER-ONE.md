# Chapter I — After Closing: the finish list

Owner: Claude (KT, 6 Dec: freeze side features, one finish list, Claude owns it, play-test after every change).
Rule while this list is open: **no new Mall World features.** Fixes to Chapter I beats only. Anything else goes to `wiki/ideas.md`.
Every change to the chapter re-runs `tests/playthrough.py` (see TOOLCHAIN) and `npm test` before its PR.

Build under test: live `mall-world/` (review-engine). The beta, the public preview (3D since 7 Dec) and Roblox are downstream until KT says otherwise.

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

## Drones first (Astra's correction, adopted by KT 7 Dec)

Astra's review (forwarded by KT, 7 Dec) says the tuning path made a side quest the centre of the game, and that Chapter I should teach drones, engineering, the grid and the descent instead. **KT said yes on 7 Dec** (decisions), replacing the 6 Dec one-path order; the beats table above is the old path until the new one is built. KT also said yes to the descent trigger (the drone finds the entrance and loses signal on the way down) and to bringing the Eyes Above broadcast back (done 7 Dec). Nothing is deleted either way; tuning, the HHKB, cymatics and the shrines become optional quests.

Proposed order, with what the repo has today (Claude checked 7 Dec; ladder: collected → prototyped → integrated → tested → released):

| # | Proposed beat | What exists now | State |
|---|---|---|---|
| 1 | Morning: coffee, breakfast, Boba's walk | Beat 1 above | tested (headless) |
| 2 | Salvage: parts from downed drones | Three trays, ten modules (`dream-morning-experience.js`) | tested (`tests/drone_bench.py`) |
| 3 | Assembly at KT's bench, with her drone.glb | Bench UI (`drone-bench.js`) still builds its own parts; once finished, the scout that follows and flies is KT's Meshy `drone.glb` (`scout-model.js`) | integrated; bench model still to swap |
| 4 | First flight over Lantern Lane | Two ways, one save: a flown 3D flight over KT's street from where the scout hovers (`wilshire-flight.js`, since 9 Dec), and the older grid survey at the west window (`dream-first-flight.js`) | tested (`tests/scout_follow.py`); no map pin yet |
| 5 | The Event | Beat 2 above | tested (headless) |
| 6 | Emergency power from the car | `dream-modes.js` wire → powered, but it comes after Continue, not before the descent | integrated, wrong place |
| 7 | Eyes Above again over the changed street | The Lantern Lane relay flight over the dark street (`lantern-mission.js`), from the west window once home has power | integrated; flown on a panel, not in the 3D street, and optional |
| 8 | The drone finds the anomaly | nothing | missing |
| 9 | After Closing: elevator, lower floor, escalator, payphone | Beats 5–9 above | tested (headless) |

Rows 3, 4 and 7 re-checked against the code on 18 Dec.

What Claude found that differs from the recovered evidence:
- Both recovered bugs are already fixed on main (462d431): the elevator call beats an optional tray pickup, and damaged Concourse map data no longer stops the map.
- The Eyes Above broadcast (4c204da) was taken out an hour after it went in (599d94b), and **came back on 7 Dec at KT's word**: the desk computer's music page has "Watch broadcast" (`broadcast/`).
- The November 14 ZIP and the original reference images have not been compared with the repo; Claude can do that once they're in `wiki/raw/`.

The build order is Astra's: drone.glb into the bench → a real launch, flight and landing from the balcony → the flight puts Lantern Lane on the map → the Event and emergency power move before the descent → a second flight over the changed street → the drone finds the way down and loses signal on the descent → radio, patch tuning and the HHKB become optional quests → `npm test`, `tests/playthrough.py` and screenshots of the flight, assembly, map reveal and the changed street before KT approves.

## Chapter I release gate

The one checklist for shipping Chapter I (Astra's release order, 6 Dec; KT approves the release). FEATURES.md and RELEASES.md point here. The RF pet, the Cherry Blossom archive and a citywide grid are not part of it and don't block it.

1. [x] Save and reload restore location, story phase, objective and inventory together (9 Dec, headless: `tests/resume.py`; still to try on a real phone under item 7)
2. [x] Payphone: handset animation and the caption *A telephone is ringing nearby.*, also when muted; objective *Answer the telephone.* (12 Dec, headless: `tests/payphone.py`; how the rattle and ringer lamp read on a real screen is still to check under item 7)
3. [x] Unrelated quest counters collapse while a Chapter I objective is showing (nothing deleted underneath) (16 Dec, headless: `tests/gate345.py`; ☰ and the quest log still show them, and they return after Continue, once you leave the lower floor)
4. [x] Elevator cab: *Use elevator controls* instead of the tag prompt (16 Dec, headless: `tests/gate345.py`; tags are also off at the front door and the payphone)
5. [x] After Continue: the right objective for where Continue actually goes (16 Dec, headless: `tests/gate345.py`; it leaves you on the lower floor, so *Find a familiar place.*, Astra's line; far from home, the objective now says so and names the map)
6. [x] The polish items below (16 Dec, headless: `tests/polish.py` plus before/after screenshots; still to see on a real phone under item 7)
7. [ ] Unscripted play on a phone and a Mac, a controller test, and the full regression suite (`npm test`, `tests/features.py`, `tests/playthrough.py`)
8. [ ] The dev build checked
9. [ ] Release candidate shown to KT with known issues and test results; KT approves; tag `mall-world-v0.1`

## Playtest 1 · 6 Dec (playtester agent, phone 390×844 and desktop 1440×900)

No blockers: every beat is reachable at both sizes. Screenshots were taken in the session's workspace, not kept in the repo.

**Confusing** (fix in this order)
1. ~~Beat 4: the LISTEN title card put the instrument away on your first note and never gave it back.~~ **Fixed 6 Dec** (`tests/listen_card.py`).
2. Beat 8: the payphone ring is sound only; on a muted phone nothing tells you. Fix per Astra: handset animation and the caption *A telephone is ringing nearby.* (gate item 2).
3. ~~Reloading mid-chapter starts you in the atrium while the objective points elsewhere, with nothing showing the way.~~ **Fixed 9 Dec** (`review-engine/dream-resume.js`, `tests/resume.py`). Still open from its playtest: after a reload far from home the objective card doesn't say home is far (fold into gate item 5); at 390 px the stat panel, mode card and deck panel overlap the objective (polish).
4. In limbo, "Mission · Dew Engine 0/8", "◈ 0/3" and the "EYES ABOVE · 0/10" message compete with the one objective line, and the first two stay up on the lower floor, where nothing should tell you what to do.
5. "Tag · KT" (stencil picker) is the only Use prompt in the elevator cab, exactly when the line says don't press anything; also at the front door and the payphone.
6. The ▦▦▦ dialogue box from LISTEN sits mid-screen into the elevator ride. Check on a device; it hides itself after about 13 s.
7. After Continue on the chapter card there is no objective at all.

**Polish** (all done 16 Dec)
- Phone: subtitles run under the Jump button; keyboard shortcut letters show on touch ("Use computer · O"); the camera fills with KT's hair in the cab and at the kerb.
- Neon signs at dusk double letters ("LAUNDRRY"); "Oh. An exit." is white on a near-white floor; title-card subtitle overlaps "TAP / ANY KEY TO SKIP".
- The morning objective doesn't move on after Boba and coffee; the desktop alert says "tap to dismiss".
- The payphone reads as a navy box and the glowing patch as a flat lime disc.
- For the art reviewer: the duvet print reads close to Unikko at a glance (STATUS says it's original).

## What stands between this and "Chapter I is done"

1. **Nobody has played it start to finish on a real phone or Mac.** This is the biggest gap. Needs KT, about 15 minutes, headphones on. Claude sends the link and a one-screen checklist; KT reports what felt wrong.
2. **Sound by ear.** Tuning by beating and unison, the elevator silence, the lower-floor layers: all checked by state only.
3. **Boba's walk.** Already on main: #146 (Samoyed build) and #155 (speed-matched walk). PR #147 was the same work and is closed (KT, 8 Dec; Astra agreed). If it still looks stiff in play, that is a new fix on top of main.
4. **Eyes Above drone.** Since #208 (6 Dec) the bench build carries through to a short survey flight from the balcony. #203 makes the build button show whenever you open the desk computer at the desk. It's a morning side quest, not part of the chapter's path. **14 Dec:** the build now walks you through it (a Next line, a glowing control, rings at the desk and the west window), after KT couldn't tell what to do.
5. **Boss.** **17 Dec (KT):** Chapter I's boss is the Reaper on the drive to the mall (`reaper-drive.html`, standalone for now). The Angel Machine stays as a shrine right after the Mushroom Trail, with Zener-style note symbols. Path: the drive → Mushroom Trail → Angel Machine. **17 Dec (KT):** the drive comes in two cuts: the lofi mini (`reaper-drive.html`) and the full chase (`reaper-chase.html`), where you burn out LOCK cameras on the boulevard before the Reaper shows up. Before this (15 Dec) the Angel Machine was the first boss, and before that Chapter I had none (ONE-PATH ends on the payphone).
6. **Placeholder words.** 48 `[ph]` lines remain in the engine; the ones on the Chapter I path are in `dream-bloom.js` and `dream-modes.js`. Astra rewrites or KT approves as-is.
7. **Look.** Much of the world is flat-colour boxes. Polish after 1–3, not before.

**18 Dec (KT):** the route in item 5 is now linked in the game, starting at the parked car after the blackout (`DEMO-ROUTE.md`, test `tests/chapter_demo.py`). Gate item 7's play covers it and the elevator and payphone path.

**18 Dec, later:** one ending. The route now reads as one story: car → chase → trail → shrine ("go back down") → atrium (its elevator named) → lower floor → payphone → END OF CHAPTER I, which hands on to Chapter II. Before, the shrine said Chapter II was unlocked and the atrium sent you home by the map. Test `tests/chapter_end.py`.

**19 Dec:** drones first is the main path in the quiet frame: trays → bench → first flight → (desk, breakfast) → Event → radio → capsule parts → wire the car → relay flight (the scout finds the mall) → drive → … → payphone. Rows 2–4, 6 and 7 of the proposed order are now led by the objective; row 8 (the drone finds the anomaly) is the relay flight's last line. Test `tests/chapter_drones.py`.

## Parked until this list is done

Everything else in Mall World: the concourse and plaza, poolrooms, Zeptoverse rooms, Lantern Tide, Relic 247, the prism organ, The Interval (#187), Roblox ports (#123, #139). Nothing is deleted.
