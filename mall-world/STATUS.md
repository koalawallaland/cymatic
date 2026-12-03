# Mall World: status and ownership

Updated 2026-12-02 (evening). Read this before touching `mall-world/` or the Roblox place. Update it in every PR.
Background that replaces reading old chats: `CONTEXT.md` in this folder. Full write-up for KT: "Mall World — Source of Truth" (Claude Docs). Creative vision: "Mall World — Game Pitch".

## Where the work is now (2 Dec 2026, evening): the one path

Full record: `ONE-PATH.md` in this folder. It overrides anything below that disagrees with it.

- KT played the beta: "It looks cool but it doesn't really feel like a game." Decision, agreed by KT, Claude and Astra: **cut, don't add.** No new systems until the one path plays well.
- The path: morning, the event, limbo, hold one patch of ground with the instrument, the elevator that loops, stand still and it descends, the lower floor, the escalator, the exit that puts you back inside, a Book page.
- After the path, not before: the workshop, the tooth, Chamber 019, the cyberdeck, HALCYON-9 and SEER.
- **Working build: the web beta**, `mall-world-beta/` on main, live at koalawallaland.github.io/cymatic/mall-world-beta/. Its source is draft PR #130 (`feat/mall-world-one-path`, on top of the game-feel branch and PR #122). PR #128 is redundant.
- **Live `mall-world/` is behind on purpose.** It has not changed since 1 Dec. It gets the path only after KT has played the beta on a real device.
- **Roblox "Mall World CRYNET" is downstream.** After KT plays and the reported problems are fixed, the path is carried into it. Nothing new is built there first.
- One builder: the chat that owns PR #130. Other chats do documents and checks only, and do not add game features.
- Not done: sound has not been heard by a person, nothing has been played on a real device, Astra still has to rewrite the objective lines and the three 8-bit sequences, and the ground objective says "(K)" on phones where the button is the note.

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
