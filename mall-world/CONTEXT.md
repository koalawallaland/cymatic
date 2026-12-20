# Mall World / After Closing: full context

One file that replaces reading the old chats. Written 2026-12-02 from every Mall World conversation Claude could search, plus Astra's inventory. Add this file to the Mall World project in Claude and in ChatGPT. `STATUS.md` is the live record of what is built and who owns what; this file is the background that does not change week to week.

Start of every chat: read `STATUS.md`, then this. End of every chat: update `STATUS.md`.

**Current direction (2 Dec 2026, evening): cut, don't add.** One path through the game comes before every other system below. Read `ONE-PATH.md`. Most of the features listed in this file are parked until that path plays well; they are kept here so they are not lost, not because they are next.

## The game

- A pastel Y3K magical-girl mall with Orwellian dread underneath. Post-apocalyptic, post-conscious-AI.
- GATE kids, now grown, use what they were trained for while streaming to AI viewers who also watch and predict them.
- Theme: "The machine knows you better than you know yourself. Prove it wrong."
- The surveillance company in the fiction is SEER.
- Tone references KT gave: Needy Streamer Overload, Bee and PuppyCat, Adventure Time, Sailor Moon, Terminator. Astra's rule: the interface stays adorable even when the world is deeply wrong. A little pink error window is more disturbing than a horror interface.
- Two releases planned: a free browser mini and a full Steam version.

## Decisions KT has made

- The first GATE kid, the player character, is KT. Some of the kids are her age, some younger. The in-fiction end date of GATE is hers to pick. Her trained-for skill is still open.
- Villains are tech billionaires, as satire: invented archetypes, never real people. First one: The Founder of HALCYON-9.
- Music and instruments (synth, sampler, rhythm) are how you navigate and unlock things, not a side activity.
- Real, buildable devices that teach electronics and post-grid survival skills. Check any real patent or schematic before it ships.
- Quantum weirdness and warping timelines are a must.
- Sound, frequency and sonar maps. Navigation by fields, light, sound and resonance.
- Cyberdecks, restoring power, contacting deceased engineers for real mechanical knowledge and patents.
- Rhythm games that teach hyperpop and angelcore.
- The web beta (`mall-world-beta/`) is the working build. Roblox "Mall World CRYNET" is the only Roblox build and receives the path after KT has played it. No new renditions.
- Astra's guidance for the path: nostalgic before threatening; no new systems, no exposition dump, no jumpscares, no reward notifications; express Resonance and Insanity through sound, architecture and behaviour, not meters. "Make the player miss the morning."
- Claude and Astra merge their own work without asking, once it passes the merge check in `docs/merge-check.md` (KT, 2026-12-19). Below 90% confidence it waits for KT.
- Claude and Astra never edit the same file. Words are Astra's. Roblox implementation, geometry, vehicles, HUD and assets are Claude's.

## Astra's rules (ChatGPT, the parallel collaborator)

- Chat starts as simulated followers, then deceased characters and field transmissions arrive, and it keeps going after connectivity reaches zero. Followers are called Listeners.
- Four stats: Resonance, Tension, Anchor, Insanity.
- Normality stays cozy; limbo stays pastel but increasingly impossible. Insanity brings both misleading anomalies and real discoveries. Boba, blankets, coffee and familiar music are anchors.
- Legacy tones: 7.83 x 14 = 109.62 Hz, played as 110. Tones 110, 220, 330. Real Schumann readings must never drive Insanity.
- No invented sensor readings presented as measurements, anywhere.

## What exists, by place

Roblox, `Mall World CRYNET.rbxl` (canonical):
- Condo morning (pour-over, email, playlist, breakfast), quake and blast, limbo, radio seance on the fundamental, three capsule-machine parts (inverter, cable, fuse), powering the condo from the Model Y's low-voltage system under 2 kW, Koala Way, mall atrium, Night Gallery, Sunset Terminal, Dream Lobby.
- HALCYON-9 annex: four tone pads open the shutter; SEER (a Shannon-style predictor) guesses your tile; five wrong guesses take it offline. Source backup in `mall-world/roblox/halcyon/` (PR #123).

Web, `koalawallaland/cymatic`, `mall-world/`:
- main: `review-engine/` (dream loop, KT and koala avatars, resonance, Konpira, Gateway), live atrium wind.
- `classic.html` on the old `engine/`: the pixel look and insanity bar KT preferred.
- PR #95 (draft, old engine): pixel-dream render, visual-novel dialogue box, pixel hearts and dock, koala portraits, boot-style loader with caution dialog, drones (patrol drone, window scare, three befriendable companions that add pack space, skills and map relay), the Dew Engine mission (rebuild a countertop atmospheric water generator from 8 parts, each with a real-machine note), the mycelium network (13 nodes that talk, heal and warn), and `DESIGN.md` with research notes. Optional toggles: drone nightmare, human-wall nightmare.
- PR #113 (draft, review-engine): Mission Beach coast, drivable Model Y, flood, Chladni resonance map, KT's-place opening, first seance, three parts, 21-place atlas.
- PR #82 (draft): 3i-ATLAS reading room entry in `archive.html`.

Astra's files (in her ChatGPT projects, not in the repo): `Mall-World-Review.html`, `Cymatic-Desk-and-Mall-World.zip` (unopened), `Cymatic-Jiufen-Shrine-Preview.html`, 39 reference images, character sheets and environment images. Listed by name in `STATUS.md`.

Related builds that are not Mall World but share ideas: Nacre (circuit-fixing learn-engineering game, with a proposed quantum-gates wing), the avatar studio room on the site, the KoalaPet landing page.

## Not built yet

From KT's brief: quantum weirdness and timeline warping, sonar ping, light and field sensors, cyberdeck build, hyperpop and angelcore rhythm lessons, evacuation-zone styling.

From PR #95's design notes: seeds and plant growing, rare and lost seeds, light alternatives, soil cleanup, a Geiger counter with real fallout-safety skills (from US government guidance), potions. Never present potions, plants or the game as medical treatment.

From Astra, in her order: Acoustic Dentition tooth keys, seance workshop, deceased contacts (Edison, Bentov, Puharich, Shannon, Hagelbarger), Insanity progression, anchors, offline Pomera, persistent chat identities, Gateway-inspired power-up. Plus the Seance Room, Chamber 019 (six stations, three modes).

Story order and the full rendition table are in `STATUS.md`.

## Why work got lost, and the fix

Three lines of work ran on two web engines, in many chats, with Claude and Astra each keeping a separate record, and nothing was played on a real device before the next thing started. The fix is this file, `STATUS.md`, one canonical build, one module per system, and one project per assistant.

## Where the old conversations are

Claude chats: "Mall world inspiration" (PR #95 work), "Oracle sub-agent scrying interface" (early site and Mall World audit), "Studio room integration", "Mariko Mori-inspired learning game" (Nacre), "Avatar and koala build", the long consolidation chat of 2026-11-30 to 12-02 (pitch doc, STATUS.md, HALCYON-9), and a separate chat that built the condo opening in Roblox, which Claude's search could not see.

Astra chats: "Found Ouija Patent", "Mall World Joke", "Design Mall World Sounds" (resources and story map), "Ouija Patent History" (Chamber 019), "Integrate Sensor Monitoring" (observatory), "Design Suggestions Mod Lab", "Create Mall World Space", "Explore Dai Komyo Concept".

Docs in Claude: "Mall World — Game Pitch" and "Mall World — Source of Truth".
