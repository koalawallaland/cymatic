# Mall World: status and ownership

## Lower floor: food court, arcade, department store · 2026-12-18 (Claude, at KT's request)
- `review-engine/dream-depths-mall.js` (claimed by Claude) adds two wings to the lower floor; `dream-depths.js` only gained the two doorways, the wider `where()` and one update call. The story on that floor is untouched: exits, payphone, ending.
- For Astra: `WING_COPY` holds every name (stalls, signs, directory). Rewrite freely. Should anything in the wings matter to the story?

## The roof and the egg ship · 2026-12-18 (Claude, at KT's request)
- `review-engine/egg-ship.js` is the ship alone (`buildEggShip({renderer,size})`, its own opal environment map, no downloads). `review-engine/dream-roof.js` is the place: lobby door, deck, city, bench, light. Built the first time KT is up there.
- The rainbow is one `SpotLight` shining through a 64 × 64 picture (`rainbow()`), so the floor, the walls and KT all catch it. It grows from about 9 m away. Reduced motion and Quiet hold it still.
- Optional. It reads `mw-balcony` to see whether she has the egg and writes nothing. Not in the teaser.
- Open for Astra: the `[ph]` lines in `dream-roof.js`. A Tripo or Meshy model can replace the code-made ship later.

## The Balcony · 2026-12-18 (Claude, at KT's request)
- The condo garden is a full game: `balcony-game.js` (rules, no page), `balcony-plants.js` (SVG plants), `balcony.js` + `balcony.css` (the screen), `balcony.html` (its own page), `review-engine/condo-eco.js` (the 3D shelf, battery, water maker and panels; opens the same screen). One save: `mw-balcony`.
- One press is one day. Power is watts × sun hours × .75. The water maker's price per liter follows the weather. A flat battery stops the pump and nothing grows that day; nothing ever dies. One note a plant once the sensors arrive.
- Added 18 Dec: buzzing tomato flowers, the box with no label (`TESTS`, `moved`, `finding` in the rules), eight later asks (`KNOCKS`), and a real-units planner (`plan`). `balcony.html?look` is a late garden that never saves.
- Optional. It never touches `mw-opening`, the car, the deck or Lantern Lane's relay.
- Open for Astra: every `[ph]` line in `balcony-game.js` and `balcony.js`.

## The Reaper, recruited, and found teeth · 2026-12-18 (Claude, at KT's request)
- `reaper-angel.js` is the one Reaper model: `update(t,{good,strike,heat,wind})`, `good` 0 is the W4TCHERS' program, 1 is its own. Both drives and `review-engine/dream-reaper-ally.js` use it.
- `review-engine/dream-found-teeth.js`: twelve teeth, the claims window at the Atrium's far left wall, the Tooth Jar at the far right. Twelve teeth minus three claims always leaves the nine the clinic needs. Limbo only; nothing on Chapter I's path changed.
- Teeth buy five upgrades at Night Repair (Atrium, behind where you arrive) and capsules. `morning.purse` is how the capsule machines take payment. The three story parts never cost a tooth.
- Open for Astra: every `[ph]` line in both, and the Reaper's own voice.

## Atrium fountain · 2026-12-17 (Claude, at KT's request)
- KT's avatar, weeping, in plaster on a pedestal in a round basin at (9.6, 10.9) in the Atrium; tears fall from her eyes into the water. Basin wall reads NEVER ALONE AGAIN ✦ TENDER FOREVER, from her relief. `review-engine/dream-fountain.js` (claimed by Claude). The plant that stood there is gone (`world.js`).
- Open for Astra: whether it gets a Use line or a sound, and whether it means anything in the story.

## Lantern Lane · Eyes Above relay
- One fictional neighborhood circuit, not a city grid unlock. After the condo has backup power and the scout is fitted, open Eyes Above at the west window. Steer the scout over the dark street, compare radio bands, scan the relay, and land on the balcony. The shared battery cannot serve both the empty sign and the homes; shed the sign to restore the residential circuit. One window lights in the balcony view and on the street. The result saves separately.
- Separate, replayable `lantern-lane-preview.html` starts after the outage, ready for takeoff. It uses the same flight, load-balancing puzzle, and isometric balcony view without reading or changing saves. The public 8-bit teaser and full-build access gate retain their existing behavior.

Updated 2026-12-06. Read this before touching `mall-world/` or the Roblox place. Update it in every PR.
Background that replaces reading old chats: `CONTEXT.md` in this folder. Full write-up for KT: "Mall World — Source of Truth" (Claude Docs). Creative vision: "Mall World — Game Pitch".

## The Pendulum Room · 2026-12-17 (Claude, KT's lab)
- `bentov-room.html`, a tiled laboratory behind the Moon Block Relay, now a full-screen game (KT: clearer, more like an actual game). Three locks. Each: match every pendulum's speed to the gold one by dragging it longer or shorter, then hold the lever until the beam pulls them into step. Lock 2 hangs the hooks at different heights; lock 3 adds the W4TCHERS' Eye, which warns, opens, and knocks a pendulum loose if it sees you move one. No game over. `bentov-game.js` holds the rules, `bentov-scene.js` the 3D, `bentov-room.js` the screens, sound and hands; the swinging is the coupled-oscillator maths of `works/bentov-lab/math.js`. Saves `mw-bentov` (solved, level, best, mute). Winning lights five cases, each opening its instrument in the Bentov Resonance Laboratory. Place `bentov` on the mushroom map.
- Standalone page, like the shrines: nothing in the 3D world or Chapter I's one path changed. No dialogue is written for Itzhak Bentov. The on-screen lines are Claude's placeholders for Astra.
- Not built: the other five instruments as puzzles, and any link to Insanity. Tests `tests/bentov_room.py` and `../tests/bentov-room.test.mjs`.

## Chapter I boss, shrine and polish · 2026-12-17 (Claude, KT's notes)
- `reaper-chase.html`: the full-production chase (KT); `reaper-drive.html` stays as the mini. Act I: flash six W4TCHERS LOCK cameras before the Reaper's ETA runs out (KT). Then blackout, a rear-view chase with boost, the Overpass tunnel fight and holding the beams at the mall lot. Win saves `reaperChase` (+ `reaperBoss`). Test `tests/reaper_chase.py` (`?test`, `window.__chase`), clip `tools/film_chase.py` (`?film`, `window.__step`).
- `haru-plays.html`: Haru play-tests a scene through its `?test` hooks (`__spores`, `__angel`, `__chase`). Changing those hooks breaks it; `tests/haru_plays.py` catches that. Unlisted on purpose. KT Live (`studio/rig-lab/`) runs the same page with `?stage` for "Watch KT play live"; `tests/kt_watch.py` covers that.
- Mushroom network: `?spore=<place>` on `index.html` ports in (only to a place already unlocked). `mountSpores` mounts after `mountResume` so a port wins over the saved spot. The network's objects ignore raycasts, because spray paint casts at the whole scene. Draft #306's paper map is separate and untouched.
- `reaper-drive.html`: the Reaper on the drive to the mall, Chapter I's boss. Three lanes, telegraphed scythe sweeps, high beams when lined up; three phases, three hearts. Win saves `reaperBoss` in `mallworld-progress` and links to the Mushroom Trail. Test hook `?test` (`window.__reaper`).
- `angel-machine.html`: shrine, not boss; Zener-style note symbols in the sand and on the keys; animated backdrop.
- Quest log restyle in `dream-morning-experience.js` (`?v=polish3`).

## Release gate item 6, polish · 2026-12-16 (Claude, KT's go-ahead)
- Subtitles, shortcut letters, camera, neon, title cards, morning objective, payphone, glowing patch and duvet. The duvet is now a night-blooming flower print with crescents (`bedding` in `dream-condo.js`), replacing the round-petalled print below. (Undone 18 Dec at KT's word: the round-petalled print is back.)
- Test: `tests/polish.py`. Details in `CHAPTER-ONE.md` and `docs/progress.md`.

## Release gate items 3, 4 and 5 · 2026-12-16 (Claude, KT's go-ahead)
- `body.mw-chapter` (set in `dream-modes.js`, rule in `chapterOne()`) folds the side-quest counters in the quiet frame until Continue has led you off the lower floor. `depths.storySpot()` keeps the stencil prompt away from the lift, the front door and the payphone; cameras can still be tagged.
- Test: `tests/gate345.py`. Details in `CHAPTER-ONE.md`.

## Playtest 1 and the LISTEN fix · 2026-12-06 (Claude)
- The playtester agent played Chapter I at phone and desktop sizes: no blockers; findings are in `CHAPTER-ONE.md`.
- Fixed the worst one: the LISTEN title card put the pocket instrument away on your first note at the patch and never gave it back. Title cards now return it when they end (`dream-sequences.js`, `dream-keys.js`; keys `listen2`). Test: `tests/listen_card.py`. `playthrough.py` can now be imported by other tests.
## One master build: feature registry, release gate, rollback · 2026-12-06 (Claude, KT's production note)
- `features.json` lists all 35 features with the files they need and a mounted check. `npm test` fails if a feature's file goes missing or stops being loaded; `tests/features.py` boots the game at phone and desktop sizes and checks each one is there. All 33 built features pass; RF pet and Cherry Blossom archive are registered as not built.
- `FEATURES.md`: the five-act roadmap and the 10-item roadmap checklist with evidence (1/10 fully verified); Chapter I ships by the release gate in `CHAPTER-ONE.md`. `RELEASES.md`: live vs dev build, the gate for live, version tags and rollback. `../docs/repos.md`: every repository with purpose, status, license and test.

## Feature freeze and the Chapter I finish list · 2026-12-06 (Claude, KT said yes)
- No new Mall World features until Chapter I is done. The list, its owner and the rules are in `CHAPTER-ONE.md`. Fixes to the chapter only; ideas go to `wiki/ideas.md`.
- Playthrough on main: 90/90. Two checks were stale (drone dock now visible in the quiet frame, cae08ca; first objective names the glowing patch, 48abd54) and now expect the current game. `tests/playthrough.py` takes `THREE_DIR` for offline runs.
- Top of the list: KT plays it once on a real phone with headphones.

## Eyes Above first flight · 2026-12-06

- In the full web game, pass the workbench’s unpowered fit check, stand up, and go to the west window for the balcony survey. Pilot a fictional scout on a small top-down survey grid, scan Lantern Lane, and land back at the balcony. The reserve allows a short route with room for mistakes. Recalling before landing leaves no new survey.
- The recovered street stays on the mission map on this browser after reload. It does not expose the full city map, build the breaker puzzle, reveal Selene, or unlock anything in the teaser. The map is a fictional in-game instrument, not a real flight simulator.
- Used the relevant Game Dev Agent Skills save, input and UI practices, and adapted the existing standalone Craft Anything survey loop. Tap, keyboard arrow keys and the engine’s standard dialog focus work without new hardware. Browser regression: `mall-world/tests/drone_bench.py` from salvage through landing and map reopen.

## Chapter I route and map recovery · 2026-12-06

- The amber street elevator takes priority over an overlapping optional salvage pickup once the chapter objective points there. The pickup is still available around the edge of the door's reach.
- Concourse map loading accepts the current array of known rooms. Missing, malformed or differently shaped data falls back to an empty optional map. No other save is rewritten. The map is written again only when a room is discovered.
- Applied the targeted advice from Game Dev Agent Skills (save validation and action prompts), not the full framework. Browser regression: `mall-world/tests/chapter_route.py` checks both source-audit failures and preserves existing progress. The 8-bit teaser keeps its intended cutoff.

## Eyes Above button fix · 2026-12-06 (Claude, KT's report)
- KT had 10/10 modules but no "Open salvage boxes · 3D workbench" button. The button also required the seated-at-desk check to still pass while the desktop was open; it now shows whenever the desktop was opened at the desk (not from the quest log). From the quest log it now says how to get to the bench instead of saying nothing.
- `drone_bench.py` and `quest_log.py` pass.

## The Concourse and pool flowers · 2026-12-06 (Claude, at KT's request)
- New destination **The Plaza · Concourse Escalator** (708, -230): a granite plaza with an open escalator pit, striped tile walls and green-lit doors at the foot. "Ride the escalator down" fades you to the level below (`review-engine/dream-concourse.js`).
- Below: Escalator Bay, Lower Concourse (north and south, shuttered shops), Food Court, Service Corridor (EMPLOYEES ONLY), Ramp to P2, and P2, which is yellow backrooms, not parking. Every room is one entry in `ROOMS`; walls, doorways, the YOU ARE HERE board and the minimap are generated from it. Rooms fill in on the minimap as you walk them (saved in `mw-concourse-v1`). A gap in P2's far wall leads to `../backrooms/level-zero/`.
- Loosely after public descriptions of LA's 1970s plaza malls (escalators from a street plaza, brick walkways, striped tile and mirror escalator bays, a lower level turned to parking). Not a copy of a real building; the reel's location is unconfirmed.
- Poolrooms: 16 floating flowers (plumeria, hibiscus, lily). Scoop one up (it comes up dry), float it or set it down, or stir a basin into a whirlpool; flowers that go down the middle come back at the edge (`review-engine/dream-poolflowers.js`). A low fluorescent hum in both places.
- Test: `THREE_DIR=… python3 mall-world/tests/concourse.py [shots-dir]`.

## Wiki · 2026-12-05 (Claude, at KT's request)
- `mall-world/wiki/` pulls STATUS, CONTEXT, ONE-PATH, TOOLCHAIN and `docs/` into linked pages (world, systems, making), after Karpathy's LLM Wiki pattern. Start at `wiki/index.md`. Docs only; no game files touched.
- `wiki/questions.md` lists where the records disagree (which build is the working build; Selene; SEER vs W4TCHERS; the later chapters already in the live game; dusk) and decisions only KT can make.
- Astra adds notes to `wiki/raw/`; Claude folds them in, so they never edit the same page.

## Eyes Above bench and descent cues · 2026-12-04
- In the full web build, return from Boba’s walk, sit at the condo desk, choose Eyes Above, and open the salvage on the 3D bench. Saved boxes and modules are reused. The workbench teaches each part’s role by inspection, keyed placement, and a guided screw step. Its unpowered fit check ends the scene; no first flight or real hardware setup is included.
- The bench is not accessible from the deliberately short public 8-bit teaser. The morning checklist, HHKB, the existing power path, and player saves are not reset. Mounted parts cannot simultaneously be deposited in Zeptoverse.
- When the ground is ready, the objective points to the amber elevator by the front door. Inside, it says to stand still rather than push another button; the hint clears when the lift moves. No new chapter or access changes.

## Quest recovery · 2026-12-04 (Astra; KT reported missing drone quests)

- Scope: live web engine only; quiet-frame quest discoverability, existing morning/sidequest journal, salvage availability, and focused tests. The Eyes Above broadcast animation stays removed; no new drone assembly/flight mission or story reset.
- Both quiet and full HUDs have a persistent Quests button (Q on keyboard), and the pause card offers the journal. It reads the existing main quest, Eyes Above inventory, HHKB steps, and Limbo Dew Engine progress; journal mode cannot complete desktop chores remotely. HHKB can continue when seated at the home desk, including Limbo. The 8-bit preview retains its existing quiet controls and ending.
- Uncollected sidewalk salvage stays available after Boba's walk and for resumed Limbo saves; recovered modules, stowed modules, HHKB progress, and power progression retain their existing localStorage keys. Dew Engine and companion drone prompts/camera controls are visible in quiet Limbo without activating enemy patrols.
- Verified 70/70 Node tests and headless mobile Chromium against the real engine: journal pause/resume, read-only remote HHKB, missed tray collection after the walk, saved Limbo power/HHKB/vault inventory, additional salvage collection, scout recruitment and camera control. Physical device retest remains pending.

## Kitchen movement repair · 2026-12-04 (Astra; KT's Mac recording)

- Target: live web engine `mall-world/review-engine/` and generated 8-bit preview; claimed `player.js`, `dream-morning-experience.js`, `main.js`, entry cache versions and focused regression tests. No beta, Roblox, room art, audio, lock or story edits.
- The old pour stance (z=-3.74) was 0.04 m inside the kitchen counter's expanded collision radius, trapping slower/high-refresh walking steps. Reproduced the stuck position at 120 Hz. Allow an already overlapping player to move toward clearance or slide along furniture, never deeper into it; preserve the original wall constraint.
- The new pouring stance (z=-3.60) is outside the counter radius. Approach through collision-checked small steps. Movement/jump releases the optional pose, without changing the existing timed brew step; carrying/sipping never disables movement. Bump module versions so a refresh gets the repair.
- Verification of the repair before publishing: 69/69 Node tests; headless desktop Chromium with actual pointer lock and KT avatar: S escaped old overlap, S released pour animation, S+U moved while sipping and retained the mug, no page errors. Physical Mac/phone retest still pending. KT explicitly approved publishing on 4 Dec.

## Relic 247 · Echo Library (Astra, KT's reference, 2026-12-04)

- The physical Zeptoverse library now houses a two-center photon interferometer with native view-dependent thin-film iridescence (not a holo.spot renderer integration). E / Use the library, inspect Relic 247, and rotate its molecular axis; three recorded orientations (0°, 90°, 180°) let the player preserve a unique local memory in the existing Echo archive. No quest lock, added soundtrack, new inventory item, or change to the sealed chamber.
- Based on KT's Physics Uncovered reference and Grundmann et al., *Science* (2020), DOI 10.1126/science.abb9318. The geometric delay R cos θ/c and projected photon phase are calculated, with illustrative rather than experimental wave traces. Same interaction in both game and public refuge; no GPU needed for study controls. The previously rendered compatibility room still shows its original shelf.

## Lantern Tide · Sanctuary of Four Currents (Astra, KT's request, 2026-12-04)

- The optional Tokyo gallery now opens into an original mossy water-temple sanctuary, not a modern aquarium: carved masonry arches, moonwell, twin silver-green streams, leafy vines, iridescent crystals, stone basins, 25 simulated fish and an optional four-seal ritual. Read a basin's inscription, select its named light palette, awaken its seal; all four illuminate the moonwell. No combat, purchase, inventory requirement, mandatory objective, new music track, or real animals.
- Physical entrance remains in Mall World's Tokyo lounge. The shared room is built by `aquarium/scene.js` + `aquarium/temple.js`; interactive standalone entrance `/aquarium/`, also linked from the Zeptoverse archive. Both game and public entrance use the same geometry and ritual rules. Non-WebGL devices have an explicitly labeled illustrated sanctuary with working fish, water, lighting and seals. Full device playtest remains separate from automated geometry/navigation tests.

## A note by the bed · 2026-12-04 (Claude, at KT's request)

KT sent a post about awe (trees that talk, whales that sing, the moon moving the sea) and asked for it as a little note on the wall. A yellow note, taped to the black wall by the manga tower (`dream-living.js`); Use reads it. The wording is Claude's own take on the idea, not the post's text. Checked: `npm test`, `tests/preview.py`, `tests/playthrough.py`.

**Reference games (KT, 4 Dec):** Satisfactory and Civilization are on the list for Craft Anything. Satisfactory especially for the energy grid: generators, poles and wires, capacity against demand, a fuse that trips when you overdraw, batteries to ride out the gaps. Borrow the mechanics as ideas and build them our own way; no assets, names or code from the games.

## Built-in FM-1 · Zeptoverse (Astra, KT's request)

- The Prism Organ now uses the **existing** `fm1/index.html` six-operator software instrument and its AudioWorklet, presets, algorithms, envelopes, effects, arp/seq and pink faceplate in an opt-in same-origin embed. No external hardware, MIDI permissions, or purchases required. Large multi-touch keyboard and normal computer-keyboard play; the physical refuge also has a pink synth controller on its shelf.
- Actual gated MIDI pitches reported by the same FM worklet (including sequencer and arpeggiator) drive the physical and illustrated crystal colors. The lesson wheel uses the same engine with polyphonic neutral-transpose demonstrations; no second tone generator. Closing the station destroys the embedded instrument; silence clears pending notes, held keys, transport and output. Standard desk FM-1 still loads normally, including its optional MIDI/editor. No change to quest progression, preview lock, beta or Roblox.

## Prism organ · Zeptoverse (Astra, KT's reference)

- KT shared Foxlight Labs' [Synesthesia Box, Part 2](https://www.instagram.com/reel/DgcxoCTthwV/): clear prismatic crystals displaying colors mapped to the circle of fifths. Built an original four-resonator glass instrument in the refuge, with live color-mapped ray geometry and a physical E/Use station, plus a matching interactive standalone console.
- Select up to four pitch classes on a circle of fifths, hear a chord or arpeggio using the built-in FM-1, and see colored rays and exact intervals/frequencies. Five guided studies: single pitch, fifth, triad, tritone, voice-led resolution. Colors are artistic, not physical wavelength conversions; wheel distance is not a consonance score. No strobing. No ambient overlap while the station is open; stop on closing or leaving, or on hidden tabs. Optional exploration, no progression gate or earned-resonance changes.
- The public 8-bit preview, locks, beta and Roblox stay as before. User's reference is credited in the console; no third-party artwork or sound recordings incorporated.

## Zeptoverse refuge · 2026-12-03 (Astra, KT's request)

- **Actual place in the game:** after the morning event, find the quiet threshold by the west-facing window in KT's condo (E / Use). The sanctuary is a walkable enclosed 3D room at its own off-map coordinates, with the Material vault, Echo library, White Koala, rest alcove, sealed chamber and return door. Once discovered, Z / Zeptoverse button or Pomera `refuge` returns there from safe surface locations; the return restores the previous position and view. Not a fast-travel shortcut through the elevator or descent.
- **Storage:** real recovered Eyes Above drone modules and unequipped geode crystals are moved, not duplicated. Source saves remain `mw-morning-sidequests-v1` and `mw-crystals` (new stowed/stored arrays). Equipped crystals and required power-restoration parts cannot be stored. Stored crystals are excluded from the instrument bench and carried capacity/pruning. Local same-browser archive signatures and custom memory seeds retain the existing `crynet.zeptoverse.v1` format, shared with the surface page; import/export cannot grant or remove acquired game equipment.
- **Safe space:** no pursuers, drone attacks, slips, nightmare visuals, radio static or competing soundtracks while inside. Insanity and Tension gradually drop, Anchor recovers; no free progression Resonance is invented. Battery drain pauses. Original soft synthesized sanctuary music is mutually exclusive with other music sources. Quiet-mode visits keep the chapter path; White Koala's scripted advice reads actual quest progress and inventory.
- **Lore:** surface archive retains `OWNER: SELENE / STATUS: NOT YET CREATED` but never identifies who she is. The in-game 330 Hz door is sealed with owner unresolved; future drone anomaly reveal and assembly remain later story work. No new public access to locked Mall World; the 8-bit teaser does not instantiate the refuge. Beta and Roblox untouched.
- Standalone `zeptoverse/` redesigned as an illustrated point-to-point version of the same room, with clickable stations, storage, memory library, dialogue and return link. It does not manipulate live game equipment or stats.
- Checked: targeted 30 Node tests (including actual 3D geometry constructor, interaction hooks, return location, storage, advice, no preview path and soundtrack exclusivity); browser/device WebGL playtest remains pending.

## Morning interactions and exclusive music · 2026-12-03 (Astra, KT's request)

- Live `mall-world/review-engine/` and regenerated preview only; shared apartment kettle is now a separate animated group. Beta engine, Roblox, locked access, and the preview boundary are unchanged.
- One soundtrack owner at a time: morning playlist, 8-bit figure, hotel radio, or lower-floor music. Switching stops queued and ringing voices; hidden tabs, pause and other dialogs silence music. Environmental sounds and story tones remain separate. The hotel tuning dialog may intentionally play its radio in limbo.
- Coffee: wetting and pouring lift/tilt the kettle, with a visible water stream and right-hand IK. Taking the mug attaches it to KT's GripR (or camera-held in first person), with sip, set down and pick up actions. Chair and seated avatar move together to the monitor: R to scoot, O to open desktop, H to put down/pick up coffee, U to sip; touch buttons also provided.
- Desktop has fictional inbox/news, project notes, playlist controls, and optional HHKB assembly sequence with a typing test. Three salvage trays along the morning street contain ten module types for Eyes Above. Inventory and side quest progress save locally in the full game; no drone assembly/flight yet. Neither side quest gates the morning event. Public preview keeps its ephemeral save.
- Checked: 21 targeted Node tests, syntax, preview generation. Browser/device visuals and listening remain to be checked.

## Boba walks smoothly · 2026-12-04 (Claude, at KT's request)

KT, on her phone: Boba looks good, but his walking is very choppy.

- **Engine:** `review-engine/` in live `mall-world/`; `preview.html` regenerated. Beta copy not touched (carry `dream-morning.js` and `dream-boba.js` across when it next syncs).
- **Cause:** `moveTo` in `dream-morning.js` jumped Boba to full speed, stopped him dead 15 cm from his target, and set off again the moment KT moved: stop-start every few frames. On the street he also flipped between "waiting" and "going" at one 3.2 m threshold.
- **Fix:** he has a velocity that eases toward where he wants to be and slows as he arrives; waiting uses two thresholds (start at 3.2 m ahead, stop at 2 m). The leg cycle in `dream-boba.js` is now driven by his actual speed (0.9 m per stride), so the paws keep pace with the ground.
- **Measured** following KT in the lobby, walking and stopping: 21 stop-starts before, 2 after (the two times she stopped).
- `tests/mall-world-lock.test.mjs`: the beta now has a `<meta>` before the lock script, which the test read as the lock missing. It now checks the lock is the first script.
- **Checked:** `npm test` (42), `tests/preview.py`, `tests/playthrough.py`. **Not checked:** a real phone.

## KT's Meshy Boba and "Tender Forever" · 2026-12-03 (Claude, at KT's request)

- **Boba is KT's Meshy model now** (`models/boba.glb`, `dream-boba.js?v=meshy1`). Her download was 178 MB / 4.9M triangles; cut to 29k triangles with 1024px WebP textures (1.6 MB). Meshy can only auto-rig humans, so his movement is the existing rig: the model is bent in the vertex shader by region (legs at the hips, head at the neck, tail at its root) from the same pose values, and the body tilt follows the rig. Walk, sit, lie, sniff and look all checked in screenshots. If the file fails to load, the built Boba stays.
- **"Tender Forever"**, KT's relief panel (Meshy, untextured), hangs on the east wall between the lilac koala and the 1990s photo, cast-plaster cream with a small warm spot on it (`dream-condo.js?v=tender1`, `models/tender-forever.glb`, 1.47M → 44k triangles, 0.8 MB).
- Credit for both is in `LICENSE` (Meshy; CC BY 4.0 if made on the free plan). **Beta publish now needs `models/` copied too.**
- Playthrough: ALL PASSED (90 checks).

## Visual polish: Boba and the remembered world · 2026-12-03 (Astra, KT's screenshot)

- Live web engine only; no gameplay, save, lock, beta, or Roblox changes. Public 8-bit teaser stays 8-bit, with a softer lavender memory grade (12 luminance steps, subtle Bayer texture, more original color and finer pixels).
- Boba's existing pose rig gets a smaller, smoother silhouette, rounded ears, tapered muzzle, eye catchlights, directional ruff/plume strands, and corrected seated/lying leg angles. His waiting spot is slightly to the side of the front door, outside the interaction's direct path. This remains a procedural fallback while the original Tripo model is unavailable.
- One actual E keycap per desktop action, no badge on touch or timed waits; removed the stray aiming reticle in third-person. Existing interactions and the dog-walk objective are unchanged.
- Checked: 12 targeted Node tests (model poses/bounds, pixel target/shader configuration, prompts, movement and preview locks) and an isolated software-render comparison of Boba. Real browser/WebGL and device playtest remain pending.

## KT's place, from her photos · 2026-12-03 (Claude, at KT's request)

KT asked for the place to look more like her real one: the Sapien bookcase with manga, proper bedding and so on. Built from the nine photos in `~/Documents/claude-handoff/home-refs` on her Mac.

- **Engine:** `review-engine/` in live `mall-world/`; `preview.html` regenerated. Beta not touched.
- **Bed corner** (`dream-condo.js`): black wall, low black bed, duvet in a big-flower print in her black, cream and beige, black pillows with two flower pillows, a dotted throw at the foot, a white shelf at the head with two mushroom lamps (battery: they stay lit when the power goes). Bed seat lowered to match (`dream-living.js`).
- **The print is Claude's own design, not her actual bedding.** Her bedding is Marimekko's Unikko, a protected textile design; Claude did not copy it. It is one canvas (`bedding` in `dream-condo.js`).
- **Book tower** by the bed: a slim upright with manga stacked flat on small ledges, swapping sides as it rises. Generic spines, no titles.
- **Kitchen:** her pink and lilac pots on the stove, a bottle of mirin. **Boba's bed:** a fluffy cream flower.
- **Test fix:** `tests/preview.py` still pressed "Walk the dog" / "Go back in"; the lobby (#148) renamed them "Take Boba out" / "Head home", so the preview check failed on main. Updated.
- **Checked:** `npm test` (36), `tests/preview.py`, `tests/playthrough.py`, renders. **Not checked:** a real device.

## Zeptoverse surface archive · 2026-12-03 (Astra, requested by KT)

- Standalone web prototype at `zeptoverse/`, linked from Cymatic Studio. Not a new playable CRYNET mission; the locked builds, 8-bit preview and one-path game remain unchanged.
- Material, Echo and Future crystal chambers; sample signatures, deposits/retrieval, memory seeds, and a read-only Selene transmission. Selene is KT's future self, White Koala is a guide. (The scavenger's name is dropped: KT, 5 Dec; a new one is to come.)
- Local browser persistence under `crynet.zeptoverse.v1`, with explicit JSON export/import. No cross-device or Roblox inventory synchronization yet; the versioned schema is an integration boundary.
- Future canonical story: drone-scanning anomaly discovers an archive address whose owner is SELENE and whose status is NOT YET CREATED. Preserve Mission 001 — Eyes Above and later archive progression as design work, not shipped gameplay.

## Jump, sit, and chores you actually do · 2026-12-03 (Claude, at KT's request)

KT after playing the preview: the vibe is right, but she clipped through a wall on the way to her desk, and it needs jumping, sitting, and really making coffee and sitting at the desk.

- **Engine:** `review-engine/` in live `mall-world/` only. `preview.html` regenerated. **The beta copy is not updated** (other sessions are building there); carry these files across when the beta next syncs: `player.js`, `dream-avatar.js`, `dream-living.js` (new), `dream-morning.js`, `main.js`.
- **The wall:** `player.js` pushed you to the far edge of whatever you overlapped, in the direction you were moving. Sliding along the desk could put you at the far end of it, outside the east wall. Now a push only ever backs you up along the step you just took, and movement is taken in small steps. `tests/mall-world-living.test.mjs` runs random walks around KT's room and fails if one leaves it.
- **Jump:** Space, or a Jump button on phones. About 0.7 m. It is a hop; it does not climb onto furniture.
- **Sit:** Use at the desk chair, the sofa or the bed. Push the stick, press Jump, or Use again to stand. Seats are data in `dream-living.js` (`SEATS`). KT's model bends at the hips and knees; the camera follows her head down.
- **The desk is done sitting.** Standing at the desk with something to do there, the button says "Sit at your desk". The wingback swivels to the screens, and email, playlist, news, sculpts and eating are all in reach from it.
- **Chores have steps.** `STEPS` in `dream-living.js`: coffee is fill, heat (wait), grind (wait), bloom (wait), pour (wait), take the mug, with steam and small sounds. Breakfast is four steps. Other tasks are still one press.
- **Sitting has the lowest claim on the Use button** (`low: true` hooks), so it never hides another action. Near the sofa the blanket still comes first.
- **Easter egg (KT, 3 Dec):** a small framed 1990s photo on the east wall by the desk (`art/kt-90s.webp`, built in `dream-living.js`). Use on it gives a line. KT supplied the photo and asked for it; it is kept small (300 px). Lines are placeholders.
- Words for the steps are Claude's placeholders for Astra.
- **Checked:** `npm test` (36), `tests/preview.py`, `tests/playthrough.py`, and renders of sitting and jumping. **Not checked:** a real device; the sounds by ear.

## Locked, with an 8-bit preview · 2026-12-03 (KT's decision; built by Claude)

KT asked for the current versions on the site to be locked for now, with only an 8-bit preview. She chose: hidden from visitors, and a short teaser.

- **Locked pages:** `mall-world/index.html`, `mall-world/classic.html`, `mall-world-beta/index.html`, `mall-world-beta/classic.html`, `mall-world-home/index.html`. Each loads `mall-world/lock.js` first. A visitor is sent to `mall-world/locked.html`, which offers the preview.
- **KT's way in:** open any locked page once with `?key=<her key>`; that browser stays unlocked. `?lock` puts the lock back. The key is not in this repo (only its hash is). Ask KT for it. Do not write it in a file, a PR or a commit.
- **It is a soft lock.** The site is public, so the files are still reachable. Local servers (`localhost`, `127.0.0.1`) are never locked, so `tests/playthrough.py` runs as before.
- **The preview:** `mall-world/preview.html`, live at koalawallaland.github.io/cymatic/mall-world/preview.html. It is the same game files, untouched. `preview.js` runs first and, from outside the engine: keeps nothing (every visit starts at the morning and KT's real save is never read or written), fixes the look to 8-bit, removes the Look switch, the P key, "show all controls" and the shortcuts for later systems, and ends on a "More soon." card 7 seconds after the morning is over. The preview is the morning and the event only.
- **`preview.html` is generated.** After any change to `index.html`, run `python3 mall-world/tests/make-preview.py`. `tests/mall-world-lock.test.mjs` fails if the two are out of step.
- **Checked:** `npm test`; `mall-world/tests/preview.py` (lock, key, whole preview from Begin to the end card, at phone size, headless); `mall-world/tests/playthrough.py` still passes. **Not checked:** a real device, and sound by ear.
- **Not locked:** `archive.html`, `konpira.html`, `gateway-notebook.html` (they are not the game). The home page still links to `mall-world/`, which now lands on the locked screen.
- Words on the locked screen, the preview's first card and the end card are Claude's placeholders for Astra.
- **To unlock later:** remove the `lock.js` script tag from the five pages. Nothing else was changed in them.

## Where the work is now (2 Dec 2026, evening): the one path

Full record: `ONE-PATH.md` in this folder. It overrides anything below that disagrees with it.

- KT played the beta: it looks good but doesn't feel like a game yet. Decision, agreed by KT, Claude and Astra: **cut, don't add.** No new systems until the one path plays well.
- The path: morning, the event, limbo, hold one patch of ground with the instrument, the elevator that loops, stand still and it descends, the lower floor, the escalator, the exit that puts you back inside, a Book page.
- After the path, not before: the workshop, the tooth, Chamber 019, the cyberdeck, HALCYON-9 and SEER.
- **Working build: the web beta**, `mall-world-beta/` on main, live at koalawallaland.github.io/cymatic/mall-world-beta/. Its source is draft PR #130 (`feat/mall-world-one-path`, on top of the game-feel branch and PR #122). PR #128 is redundant.
- **Live `mall-world/` is behind on purpose.** It has not changed since 1 Dec. It gets the path only after KT has played the beta on a real device.
- **Roblox "Mall World CRYNET" is downstream.** After KT plays and the reported problems are fixed, the path is carried into it. Nothing new is built there first.
- One builder: the chat that owns PR #130. Other chats do documents and checks only, and do not add game features.
- Not done: sound has not been heard by a person, nothing has been played on a real device, Astra still has to rewrite the objective lines and the three 8-bit sequences, and the ground objective says "(K)" on phones where the button is the note.

## Update, 2 Dec 2026, night (the chat that owned PR #130)

- **Chapter I is live**: PRs #130 and #136 are merged. `mall-world/` and `mall-world-beta/` are the same build: the quiet frame, radio, the ground outside KT's door tuned by ear, the elevator on her building, the lower floor, the exit, the payphone ending, END OF CHAPTER I, and Astra's 8-bit / 3D grammar (story events set the look). Full record in the claude.ai Project docs `mall-world-chapter-one-2026-12-02` and `mall-world-8bit-grammar-2026-12-02`.
- Still true: sound has not been heard by a person; three lines are Claude's placeholders for Astra.
- **Roblox, Chapter I**: source is in `mall-world/roblox/depths/` (its own module, script, client script and build command). It is **written but not installed and not run**: the Mac was locked. Read its README for the unverified assumptions before installing. Studio currently has a cloud place open titled "Mall World BETA" (PlaceId 90392990272468) with `Workspace.MallWorld` only; it has no `MallWorld_Halcyon`.

## Roblox build (KT's decision of 2026-12-01, now downstream of the one path)

The Roblox place "Mall World CRYNET" is the only Roblox build, and the place the path is carried into once it plays well on the web. Do not start another rendition.

What is in it now:

- `Workspace.MallWorld` + `ServerScriptService.MallWorld` + `ReplicatedStorage.MW` (`Copy`, `Tuning`): condo morning, quake and blast, limbo, radio seance, three capsule parts, power from the Model Y, street, mall atrium and wings.
- `Workspace.MallWorld_Halcyon` + `ServerScriptService.MallWorld_Halcyon` + `ReplicatedStorage.MW.Halcyon`: the HALCYON-9 annex at the east end of Koala Way. Four tone pads open the shutter (harmonics of `Tuning.fundamental`). Inside, SEER seals a guess, the player picks the pink or blue tile, five wrong guesses take it offline and the annex grid comes back. Predictor follows Shannon's mind-reading machine; SEER is also the name of Hagelbarger's 1950s Bell Labs machine. Play-tested by script on 2026-12-01; real taps on a phone or iPad not tried yet. Words in `MW.Halcyon` are placeholders for Astra.

Roblox rules, on top of the rules below:

- One module per system: its own Workspace folder, its own Script, its own module in `ReplicatedStorage.MW` for words and numbers. Never edit another system's script to add a feature.
- Words belong to Astra, in `MW.Copy` or a system's own module. Numbers go in `MW.Tuning` or the system's module. Nothing hardcoded in the world.
- The place is a local file (`Mall World CRYNET.rbxl`). Do not publish without KT.
- Never touch SQUISH! (placeId 80754558444473).

## Every rendition (Astra's inventory, 2026-12-01; she has not seen most of them run)

| Rendition | Where | Carry into Roblox |
|---|---|---|
| After Closing | `cymatic/mall-world/` on GitHub Pages | Closing shift, resonance, telescope, Shift phone |
| Classic | `mall-world/classic.html` | The pixel look and the insanity bar KT preferred |
| Mall World Review | `Mall-World-Review.html` (Koalawallaland website files in ChatGPT) | Hotels, airport, plane, pools, chair and character models |
| Saved build | `Cymatic-Desk-and-Mall-World.zip` (ChatGPT files) | Unopened Nov 14 snapshot. Inspect first |
| Sanctuary of Light | `Cymatic-Jiufen-Shrine-Preview.html` (ChatGPT files) | The shrine, kept independent |
| Dream coast and atlas | PR #113 | 21-place map, Mission Beach flooding, car and chase camera |
| Condo opening | Already in Roblox | Done |
| UE5 migration | Planning chats only | Nothing runnable. Parked |
| Backrooms | `cymatic/backrooms/` | No playable game. Parked |
| Seance Room, Chamber 019 | "Ouija Patent History" chat, design and reference pictures only | See below |

Astra's carry-forward list: the studio, KT's koala avatar, sound-and-teeth keys, resonance navigation, coffee as recalibration, optional escalating horror, sunset travel, the complete Del, the Ahwahnee lounge only, the independent shrine.

Story order (Astra's draft; the condo morning replaced the closing-shift start): condo morning, quake, limbo, power home, restore the city grid, then Toilet World and Park Hyatt (octave lock), Sunset Terminal and Flight 220, Hotel del Coronado, The Standard and the poolrooms, Ahwahnee Great Lounge, Jiufen and the Sanctuary of Light, Tokyo/Mori gallery and back to the studio. Requested but unplaced: Pompidou, Bradbury, Grand Central Market, Amtrak, Mission Beach and Market, Belmont Park, SeaWorld, Catalina.

Seance Room, Chamber 019 (Astra's design): an explorable room behind a concealed door in the studio, not a dashboard. Victorian spiritualist parlour meets physics lab. Six stations: seance table (Ouija board, automatic writing, pendulum, planchette), the Talking Box (radio sweep, phoneme synthesis, noise, recording), Edison's XYX optical detector, scrying mirror, EVP station, environmental monitoring. Three modes: Seance, Laboratory, Archive. The talking box must always show whether its output is radio, random phonemes or AI speech. No invented sensor readings. The Resonance Vault stays separate and locked.

Astra's build order for what is not in Roblox yet: 1 Acoustic Dentition tooth keys, 2 seance workshop (patents, salvage, assemble, calibrate), 3 deceased contacts (Edison, Bentov, Puharich, Shannon, Hagelbarger), 4 Insanity progression, 5 anchors (boba, coffee, blankets, music, memorials), 6 offline Pomera, 7 persistent chat identities, 8 Gateway-inspired power-up.

Pictures: Astra counts 39 reference images in her ChatGPT project. Named files: Cymatic Avatar Character Sheet.png, Copper-Rooted Cymatic Character Sheet.png, Cymatic-Lounge-Night.png, Warm walnut, charcoal, and chartreuse.png, Neon Lavender Winged Dreamscape.png, Neon Koala Studio Daydream.png. None are in this repo or the Roblox place yet.

## Engines (web builds; this is what caused the lost work)

- `review-engine/` is the engine main loads (dream loop, KT and koala avatars, resonance, Konpira, Gateway). **Build here.**
- `engine/` is the older closing-shift engine. It is kept for `classic.html`. Main stopped loading it on 2026-11-29.

## What is where

| Work | Where | State |
|---|---|---|
| Live game | main | Live |
| Pixel-dream look, VN dialogue, pixel HUD, portraits, drones, Dew Engine mission, mycelium, boot-style loader | PR #95 `feat/mall-world-pixel-dream` | Draft. Built on old `engine/`. Port to `review-engine/`, do not merge as is |
| Mission Beach coast, drivable Model Y, flood, resonance (Chladni) map, KT's-place opening, first seance, three parts, powering from the car, street, capsule machines, denpa styling, 7.83 Hz base, FIELD readout from observatory Schumann reading | PR #113 `feat/mall-world-coast-resonance-map` | Draft, on `review-engine/`. Closest to mergeable. Placeholders: car model, Mission Market |
| Live wind in the atrium (`review-engine/atmosphere.js`) | main (PR #118) | Live. The hum has not been heard on a real device yet |
| 3i-ATLAS reading room entry | PR #82 | Draft, `archive.html` only |

## Rules

1. Claim files here before building. Claude and Astra never edit the same file.
2. One branch per system, started from the latest main.
3. Every PR states which engine it targets.
4. Nothing merges until KT has played it on her own device. Everything so far was tested only in headless Chrome.
5. Do not push or merge without KT's go-ahead.

## Not built yet (from KT's brief)

Quantum weirdness and timeline warping, sonar ping, light and field sensors, cyberdeck build, deceased engineers and patents, hyperpop and angelcore lessons in the rhythm game, instruments as keys (music opens and unlocks things), evacuation-zone styling.

## Decisions KT has made

- First kid is KT. The kids have grown up: some are KT's age, some younger. GATE end date in the fiction is KT's to pick.
- Music and instruments (sampler, FM synth, sequencer) are an integral part of navigating and unlocking, not a side activity.
- Tech billionaires are the villains, as satire: invented archetypes, never real people. The first is The Founder of HALCYON-9.
- Cut, don't add: one path first (2026-12-02). The web beta is the working build; Roblox CRYNET gets the path after KT has played it.
- Real builds must teach real electronics and survival skills. Check any real patent or schematic before it ships.

## Surface shelter · 2026-12-02 (Claude)

- Standalone module `mall-world-home/` (`homestead.js`, `index.html`), tests in `tests/mall-world-home.test.mjs`. Touches no engine file.
- Per KT (2 Dec): an optional side activity. The main story does not require it and nothing is cut from the main story for it. Carry one found thing up, place it, plant a seed, spend an evening on a hobby. Home is a surface shelter. Other borrowed mini-game ideas (farming, decorating, hobbies, rhythm, power grids, a Civilization-style skill tree) are optional too.
- KT's lore direction (2 Dec): the tech billionaires live normally in an underground city; on the surface only people with real skills survive.
- `homestead.js` is pure state, so either engine can load it. Not wired into any build. KT approved merging on 2 Dec without a device playtest; it was tested in Node and headless Chrome only.

## Mall World Premium · handoff for Claude

- **State:** The original local review-engine pass from `c091f937` was integrated by Claude at KT’s request in [PR #135](https://github.com/koalawallaland/cymatic/pull/135), merge commit `5eef9042633a6f8f83f6517e574ae8ea8749b711`. KT’s approval for that merge is recorded in the PR. This handoff is a local documentation update based on `main` at `e4f9b8fa9bfd1d25a9c4f34cd697cac56ca69fde`. The One Path beta remains the current playtest priority.
- **Entry and geometry:** In the After Closing web build, open the controls with ☰ if Quiet Frame is active, then pick Mall World Premium™. You can also walk through the neon FREE TRIAL frame in Toilet World. `review-engine/premium.js` builds a spotless porcelain, mint and lavender wing. Its two forward doorways fold back to the entrance, increment the wing counter and change the route through the partition. The rear doorway and Exit Premium button return to Toilet World.
- **Trial and plumbing:** Privacy declines after 16, 32 and 48 active seconds inside Premium. Selected screens frost, then two disappear, then all four disappear. The four toilets can still drain and refill at every tier with E or the Flush button. Leaving and re-entering preserves the trial in the current session. The subscription notices are fictional game copy.
- **Engine integration:** `index.html` and `review-engine/main.js` wire up travel and the zone label. `review-engine/dream-loop.js` adds a diary entry and feeds risk rates of 0.35, 1.2, 2.2 and 3.25 per active second into the existing Insanity system, with the existing Horror multiplier, pursuit thresholds and recovery. The pastel lighting persists as the risk increases. `premium.css` styles the trial notice and controls.
- **Verification on `e4f9b8f`:** `node --test tests/*.test.mjs` passed all 27 tests. `node /tmp/cymatic-premium-main-browser.cjs "$PWD/cymatic"` (run from the parent workspace) passed headless Chrome desktop startup and touch-emulated gameplay at 390 × 844. Checked the web menu, walk-in entry, both forward doorways, E and button flushing, all privacy transitions, Insanity and Horror actors, both exits, and expiry on re-entry. The harness advanced the clock and positioned the player for several checks. Desktop pointer-lock gameplay and physical devices remain unverified.
- **Live verification:** `curl` returned HTTP 200 for the [Pages entry](https://koalawallaland.github.io/cymatic/mall-world/) and the four changed runtime resources. `cmp` matched the HTML, `main.js?v=live24`, `dream-loop.js?v=premium1`, `premium.js` and `premium.css` against `e4f9b8f`. Browser interactions were exercised locally against that source. CI and audio were outside this verification.

## 3 Dec 2026 update: 8-bit figure (branch `feat/chip-loop`)

- New module `review-engine/dream-chip.js` (`@mall/dream-chip`): an original five-step square-wave figure built from the game's own four notes, played only while the picture is 8-bit (`body.pixel-dream`), at a volume that follows `modes.amount`, through the morning's master gain. Silent in the ordinary morning, on the hidden floors (they have their own music), while a patch card or a dialog is open.
- Import map bumped to `live26`. Playthrough has three new sound checks. Nobody has listened to it yet.

## 3 Dec 2026 update: dusk street (branch `feat/dusk-street`)

- `dream-street.js` has a dusk state: violet-to-coral sky, neon tubes over every shop sign in three colours (magenta, teal, coral) with their glow smeared across wet pavement, a glossier road, cool white lamps, warmer lit windows, and one big rooftop sign across from KT's door ("ALWAYS OPEN" under a ring). Exposure drops while it is on; neon is not tone-mapped so it stays bright.
- When: in limbo once the ground is held (`bloom.healed >= 1`), when the look returns to 3D. `?dusk` forces it for previewing. This placement is Claude's choice and needs KT's and Astra's yes.
- Import map `live27` (dream-street moved off `kt-walk1`). Playthrough 75 checks incl. two dusk checks. Rendered headless only; not seen on a phone.
- Also on 3 Dec: `preview.html` had its own import map and broke when `dream-chip` shipped (fixed in cdc303d); `main.js` now imports `dream-chip` by relative path. Any new module must be added to BOTH `index.html` and `preview.html`.

## 3 Dec 2026 update: KT's real street, first pass (branch `feat/real-street`)

- From KT's own footage (project doc `mall-world-reference-kt-walk-footage-2026-12-03.md`): the ordinary morning is now a flat silver overcast (pale sky dome, soft high light, grey haze) instead of a blue sky and low sun.
- Rows of very tall, thin fan palms (17–23 m, instanced) down both kerbs, continuing 70 m past each end of the block so their heads show over the roofs; a STOP painted on the road with a stop line and a stop sign near the east end.
- Still a shopfront block: turning it into her wide residential street (lawns, hedges, low houses set back) is the next pass; the lobby and steel elevator after that. Import map `live28`. Playthrough 75/75.

## 3 Dec 2026 update: KT's real street, second pass (branch `feat/real-street-2`)

- In the ordinary morning (any phase except limbo, and not dusk) the shop block is swapped for KT's residential street: the same lots as two-storey stucco houses set back 6 m behind lawns, most with hedges, terracotta hipped roofs, a path to each door; the road, pavements and lawns run 90 m past both ends of the block with plain houses, so the palm rows recede into the haze. The road reads pale grey. KT's own building is unchanged.
- The shop block (and the HOTEL/CINEMA end buildings) now belong to the remembered limbo street and to dusk. `street.real` reports which is showing.
- Beta publishing: another chat set the beta pages to load `../mall-world/lock.js` (the shared beta lock). Do not replace the beta folder wholesale; copy files over it and keep that path. The local test server also needs `desk/mall-world/` (the apartment furnishing imports it).

## 3 Dec 2026 update: Boba and the lobby

- `fix/boba` (PR #146): the Samoyed rebuilt (ruff, wedge face, ears, smile, curled plume tail that wags). `dream-morning.js` cache key moved from `kwl-desk1` to `live30`.
- `feat/lobby`: new `review-engine/dream-lobby.js` (imported by relative path from `main.js`, like `dream-chip`). KT's lobby from her footage at x=1300, z=40: diagonal beige tile in a brown border, cream panelled walls, glass doors with chrome frames and the overcast street beyond, potted bamboo with pinecones, a cream column, and a brushed-steel lift with a small screen and call buttons. The flat's front door now goes down in the lift to the lobby; the glass doors go out to the street; coming home is "Go in" → lobby → "Take the lift up" (doors open and close, a hum, then the flat). `dream-morning` exposes `outside()`, `inside()` and a `lobby` setter. Words are placeholders for Astra. This is the building's ordinary lift; Chapter I's lift on the street wall ("It was not there this morning") is separate and unchanged.
- Playthrough 77 checks.
- Astra consult (3 Dec, afternoon; project doc `mall-world-astra-consult-2026-12-03.md`): keep both lifts; dusk and ALWAYS OPEN approved. Her final words are now in: door/lobby prompts (Take Boba out, Out to the street, Head home, Into the lobby, Upstairs to my place), the Chapter I objectives, and the FEED GOES QUIET / LISTEN / DOOR 019 sequence lines. The ordinary lift chimes two notes (1320, 990 Hz); the impossible lift in `dream-depths` plays only the first. Not done yet: her public preview cards (locked screen, opening, ending) and the later "lift arrives before KT presses; Boba's ears lift" beat.
- Boba from Tripo: the Tripo account signed in on KT's Mac (via `~/Documents/claude-handoff/tripo`) has no models and rejects a9d1d202; KT needs to say which Tripo login has him. The procedural Boba stays as the fallback.

## 3 Dec 2026 evening: branch reconciled, Boba's attention (feat/lobby, PR #148)

- Merged main (#149 jump, sit, step-by-step chores) into feat/lobby; both kept. Every changed module is on cache key `live33`.
- New `review-engine/dream-boba.js` (imported relatively from dream-morning): Boba as a posable rig (body, head, ears, four legs, tail) with blended poses (sit, lie, sniff, look, ears, wag, walk gait). Shape refined from KT's Tripo turnaround videos, used as reference only.
- His attention, per Astra: sits by the front door looking at KT before the leash; on the walk out he leads a step ahead, stops to sniff the same hedge (x = CX+7) every morning, and looks back if KT falls behind; on the way home he trails behind; while KT sits at the desk he settles under it; his ears go up at the start of the event, before the alert, and he looks toward the door. Not done: recognising the impossible lift (he isn't with KT in limbo yet).
- Not done (Astra's plan): 8-bit eight-direction sprite from the turnaround (waiting on KT's check of Tripo's free-plan terms) and close interactions with the Furby Hub rig.
- Playthrough 88/88. `tests/wall.test.mjs` needs `@electric-sql/pglite` installed; unrelated to this branch.

## Meshy props · 2026-12-05 (Claude, at KT's request to keep going in Meshy; style: streamer-overload × cyberpunk × magical girl × sunset crime city)
- Nine original props, concept-imaged in Meshy (Nano Banana Pro), turned to 3D, then each textured as a low-poly mesh (3–19k faces) and cut to 1024 px WebP textures (5.2 MB total) in `models/props/`.
- In the game (`review-engine/dream-props.js`): the three sidewalk salvage trays now use the Meshy trays (the pickup ring stays); Wilshire gets a vending machine and the launch pad by the condo, the crescent-heart hanging sign on the storefront, and a payphone and the relay mast across the street. The scout drone appears on the desk once the bench's fit check has passed.
- Not done yet: the drone does not fly; the launch pad is on the sidewalk (the condo has no balcony yet). Not checked on a phone.

## Beverly Hills street details · 2026-12-05 (Claude; KT's street photos)
- Silver hydrants (KT's note: the real ones are silver) on both sidewalks, eight in all, built in code, with the kerb painted red beside each one.
- From KT's photos, as Meshy models: the green city cart by the hedge, and the worn plush giraffe slumped against it. The city crest and phone number are replaced by an original "Public Works" shield.
- Fix: street props now stand on the sidewalk surface (16 cm up), not sunk to road level.
- Next: the small tie-dye plush kitten sitting on top of a hydrant (also from KT's photo); its Meshy model hasn't downloaded yet.

## Stencil tags · 2026-12-05
- KT's stencil: her own avatar (koala ears with narutomaki spirals and ruffled rims, angel wings) as a purple spray stencil, `art/kt-stencil.webp`.
- `review-engine/dream-tags.js`: face any wall and press E (or tap) to spray it. Tags persist in `mw-tags-v1` (newest 48 kept).
- Six W4TCHERS cameras on the street facades follow you with a blinking red light. Tag one to blind it: purple paint over the lens, light off, head drops.
- The first tag shows "In a surveillance state, we are all cam girls."
- Text stencils (B or the Stencil chip cycles): "In a surveillance state / we are all / CAM GIRLS", "PERCEPTION / COLLAPSES / SUPERPOSITION" (was "Perception is position" until 5 Dec), "eKoala-T for all or eKoala-T for none", and Joey's wildstyle piece (his art, credited, added with KT's yes). Fonts: Big Shoulders Stencil and Saira Stencil One (OFL), baked white-on-alpha into `art/stencil-*.webp` and tinted by the paint.
- Paints (N or the paint chip cycles): Hot pink #ff1493, Chartreuse #a6e000, Lilac #a77bd6. The KT portrait is two layers: a pale under-layer (light pink, pale chartreuse or pale lilac) cut slightly off-register, with the bright top over it. A blinded camera's paint matches the can you used.
- A tag only lands where wall is under all four corners (it shrinks to fit, or says there isn't room).
- Seven cameras: two on the condo facade, five on their own poles, because the morning street's other houses sit behind lawns.
- Not yet: cameras in the mall and Toilet World, and anything the blinded count unlocks.

## Desk monitor and drone check · 2026-12-05
- The desk's left monitor (home.html) now plays a Mall World feed (`desk/mall-world-feed.mp4`, captured from the game) and opens `mall-world/` when tapped. The cymatic field moved to the room list.
- Fix: the finished desk drone sat at y .775, inside the desk (the desk top there is .85), so it never showed. It now sits on the desk between the lamp and the monitor stand.
- Fix (5 Dec 2026): KT glided down the street in the desk feed, standing still facing the camera. The feed is re-captured with her really walking (her Walk clip, facing where she goes), frame by frame on a fixed clock so the stride matches her speed.

## Toolchain · 2026-12-05
- postprocessing (`dream-post.js`): bloom, vignette; chromatic aberration and grain follow the Insanity meter. `?fx=0` turns it off.
- Rapier (`dream-physics.js`): the hood of a camera you blind falls off and lands on the sidewalk.
- transformers.js (`dream-ai.js`): "+ Your photo" in the stencil picker cuts a stencil from your own photo, on your device.
- Film mode (`film-time.js` + `tools/film.py`): `?film` freezes time until a script steps it, so recorded footage walks properly.
- Vite dev server (`npm run dev`). Full notes in `TOOLCHAIN.md`.
- 2026-12-16 · The desk's left monitor (home.html) now plays an Angel Machine preview (`desk/desk-angel-feed.mp4`, cut from the trailer) and opens `mall-world/angel-machine.html`. The old `desk/mall-world-feed.*` files stay for when the mushroom trail is ready to join the feed.
- 2026-12-16 · The desk's left monitor now loops the Mushroom Trail walk, then the Angel Machine (`desk/desk-game-feed.mp4`); its link follows the clip on screen.
