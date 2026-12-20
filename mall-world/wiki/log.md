# Log

- 2026-12-18 · Site maintenance: Cymatic Field and the base Avatar Studio rehearsal UI updated; no Mall World gameplay or avatar assets changed by this site patch.
Append-only. Newest at the bottom. `grep "^## \[" log.md | tail -5` shows the latest.

## [2026-12-05] setup | wiki created
KT asked for a Karpathy-style LLM wiki to pull the scattered Mall World records together. Wrote the schema (CLAUDE.md), AGENTS.md for Astra, index, overview, questions, ideas and the raw folder guide.

## [2026-12-05] ingest | CONTEXT.md, ONE-PATH.md, STATUS.md, TOOLCHAIN.md, docs/, repo CLAUDE.md
First ingest of every living Mall World doc. Created 8 world pages, 5 system pages, 3 making pages and 5 source summaries. Searched KT's past Claude chats outside Projects: nothing newer than CONTEXT.md (2 Dec) turned up; the 3–5 Dec work lives in the Mall World Project, which this wiki can't read.

## [2026-12-05] lint | first pass
Found 5 clashes between sources and 6 decisions only KT can make; filed in questions.md with 3 gaps. Flagged Labubu (a real toy brand) against the original-names rule. Link and front-matter check: tools/lint.py.

## [2026-12-05] decision | Labubu dropped
KT: scratch Labubu, find something else. Updated allies-and-voices, questions (item 9 is now the new name), index; STATUS and docs/decisions.md. The name was only in the docs, not the game.

## [2026-12-06] ingest | the Concourse and pool flowers
STATUS and docs/ changed: new plaza and underground level, P2, Poolrooms flowers. Updated places, sources/status, index. No new clashes.

## [2026-12-06] ingest | Chapter I finish list and the freeze
KT said yes to freezing new Mall World features until Chapter I is done, with one finish list Claude owns (`../CHAPTER-ONE.md`, read in place like STATUS). Updated index; STATUS and docs/decisions.md. No new clashes; the boss question joins item 14's real-device gap as the list's open items.

## [2026-12-06] ingest | docs/progress.md, docs/decisions.md
Two shrines added as side pages (Moon Block Relay, Angel Machine). Filed in ideas.md with Claude's placeholder placement; KT's yes recorded in decisions.

## [2026-12-06] ingest | docs/progress.md, docs/decisions.md, docs/issues.md
Shrines rebuilt in 3D (three.js, Rapier, bloom); Moon Block Relay gets a real-AirPod iOS companion. Updated ideas.md; KT's AirPod decision and the untested-app issue recorded.

## [2026-12-06] ingest | KT's production note, feature registry
New living docs FEATURES.md and RELEASES.md (read in place); STATUS and docs/ changed. Clash added to questions: the five-act slice vs the ONE-PATH chapter.

## [2026-12-06] ingest | Chapter I stays ONE-PATH
KT and Astra: the five acts are the roadmap; Chapter I has its own release gate in CHAPTER-ONE.md. Question answered and removed.

## [2026-12-06] ingest | playtest 1
STATUS, CHAPTER-ONE and docs/ changed: playtest findings and the LISTEN fix. No new clashes.
## [2026-12-06] ingest | visual references
KT sent screenshots of social posts. Traced each to its original source in raw/; summary in sources/; parked in ideas; two new questions (itch.io release, the Baba Balak Nath images). Index updated.

## [2026-12-06] ingest | KT's answers on the 6 Dec references
Plasma globe: KT's avatar instead of the GIF. Devotional images: aesthetic only, Jiufen-like. Updated sources summary, ideas, questions (item 13 answered), index; docs/decisions.md.

## [2026-12-06] ingest | docs/progress.md, docs/decisions.md, docs/issues.md
Feynman Studio added as a standalone desk notebook outside the frozen Chapter I path. KT clarified that Taiwanese/Chinese dreamcore is foundational for Mall World itself; the studio borrows that visual language rather than defining its scope.

## [2026-12-07] ingest | beta check
docs/ changed: the 5 Dec build decision recorded, beta checked. Answered questions.md #1; updated making/builds. No new clashes.

## [2026-12-07] ingest | drones-first proposal
CHAPTER-ONE and docs/progress changed: Astra's proposal recorded, not adopted. Added questions 7–9 and the Hauler/Jammer idea. Clash with the 6 Dec one-path decision noted as question 7.

## [2026-12-07] ingest | drones first adopted
docs/decisions and CHAPTER-ONE changed: KT adopted drones-first, the drone-led descent and the broadcast's return. Questions 7–9 answered.

## [2026-12-06] ingest | docs/progress.md
Added tools/vibevoice for free local voice lines (VibeVoice-Realtime-0.5B); speech only.

Three.js Game Skills and sprite-stacking added to .claude/skills; shrines got a graphics/QA pass with measured before/after metrics.

## [2026-12-07] ingest | docs/decisions.md, docs/progress.md, docs/issues.md (preview in 3D)
KT: the preview must not go 2D. Astra agreed on the split (Claude: preview in 3D; Astra: in-world balcony flight on #232). Updated overview and making/builds for the 3D preview.

## [2026-12-08] ingest | docs/decisions.md, docs/progress.md (stale PRs closed)
#194 and #147 closed as already on main; work split with Astra recorded. No wiki page named either PR, so no page changes.

## [2026-12-09] ingest | docs/decisions.md, docs/progress.md, docs/issues.md (scout follows KT)
The built scout follows KT on Wilshire and launches from where it hovers; flight footage findings logged for Astra. Updated making/builds is not needed; ideas.md unchanged.

## [2026-12-09] ingest | docs/progress.md, docs/issues.md (resume after reload)
Chapter I release gate item 1 done headless: reload puts KT back where she stood with phase, objective and inventory intact. No wiki page covered saving, so no page changes.
## [2026-12-09] ingest | docs/decisions.md, docs/progress.md (mushroom note colours)
Mycelium nodes take their note's colour, grouped by fifths. Updated systems/drones-and-salvage. Playable mushroom sound is an open ask from KT, not built.

## [2026-12-10] ingest | docs/decisions.md, docs/progress.md
Freeze now runs in parallel with a driving-and-buildings build-out (KT, 10 Dec).

## [2026-12-10] ingest | docs/decisions.md, docs/progress.md (wiki in Obsidian)
KT reads the wiki in the free Obsidian app, synced through GitHub. Graph colors shared in `.obsidian/graph.json`. Updated making/toolchain and the schema note on Obsidian.

## [2026-12-11] decision | question 13 answered
KT: hack a neighbour's car to drive, so her own Model Y keeps powering her place. Recorded in docs/decisions.md.

## [2026-12-11] lint | questions.md, log.md
KT asked for the build-out plan doc, the car question and her direct quotes in decisions to come out of the repo. Removed; the decisions themselves stand.

## [2026-12-12] ingest | mall-world/STATUS.md, ONE-PATH.md
Reworded passages that quoted KT directly (her request); the facts are unchanged. story.md updated to match.

## [2026-12-12] ingest | docs/decisions.md, docs/progress.md
KT took the lock off: the full game is public again. The lock is switched off, not removed.

## [2026-12-12] ingest | docs/progress.md, docs/issues.md, CHAPTER-ONE.md
Release gate item 2 is done (headless). When the payphone rings after the third exit, the handset now rattles, an amber ringer lamp lights and the caption *A telephone is ringing nearby.* shows, also with no sound. The objective reads *Answer the telephone.* Logged new phone-layout issues from the playtest. Gate: 2/9.

## [2026-12-12] decision | Craft Anything reference games
KT added Zenless Zone Zero and GTA 6 to Craft Anything's reference games, alongside Satisfactory and Civilization. They lend mechanics only, and the candidate mechanics are listed in ideas.md for her to pick. Nothing is built until she chooses (feature freeze).

## [2026-12-12] decision | Zenless Zone Zero: movement and combat
From Zenless Zone Zero, KT picked its movement and combat style over the other candidates. Updated ideas.md with the mechanics to borrow, what stays out, and the open questions (who you fight, ally swaps, how it fits Chapter I having no fight).

## [2026-12-12] decision | Who Mall World is for; combat in Chapter II
KT is making Mall World a game her husband can get lost in. His games: Zenless Zone Zero, GTA, Satisfactory-style builders, Elden Ring, Dark Souls and Monster Hunter (KT's favourite). Combat in the Zenless Zone Zero style comes in Chapter II. Ideas page updated.

## [2026-12-12] decision | Four pillars for after Chapter I
KT described what her husband loves in GTA (polish and interactivity), Zenless Zone Zero (exhilarating combat, fluid movement) and Monster Hunter (creatures that vary and spawn differently each time), plus turning parts into gear. Added them as pillars at the top of the Craft Anything section in ideas.md.

## [2026-12-14] ingest | docs/progress.md, docs/issues.md, CHAPTER-ONE.md
Drone build walkthrough: a Next line on the bench, a glowing control, an open assembly card, a desk Inbox nudge and lime rings at the desk and the west window. KT asked for it after she couldn't tell what to do. Playtest leftovers went into issues.

## [2026-12-14] ingest | docs/progress.md
The two shrines (Moon Block Relay, Angel Machine) got one shared Y3K look after KT said they looked unfinished. Gameplay unchanged; nothing in the world pages changes.

## [2026-12-15] ingest | docs/progress.md
Both shrines became games: Angel Machine has eight relics with a W4TCHERS attention limit and stars; Moon Block Relay has séances to reach five contacts, each sending a real invention fact and a cyberdeck part. Contacting dead engineers for their patents is in CONTEXT's core ideas; this is its first playable form.

## [2026-12-15] ingest | docs/decisions.md, docs/progress.md
KT made the Angel Machine the first boss: Seal 444, three phases, eight locks, a milestone that unlocks Chapter II. It stays a standalone page under the Chapter I freeze; the unlock is saved for the main game. Added the Chapter II title question to questions.md.

## [2026-12-15] ingest | docs/decisions.md, docs/progress.md, docs/issues.md
Field Note 021 gains depth-aware movement on KT’s original Jiufen photos; repo-docs source summary updated. Site-only work, no change to Chapter I or world pages.

## [2026-12-16] ingest | CHAPTER-ONE.md, STATUS.md, docs/progress.md, docs/issues.md
Release gate items 3, 4 and 5 done (gate 5/9). Added Liz Howard's learning games to ideas.md as a parked reference.

## [2026-12-16] ingest | shrines hardened (Liz the Developer's guides)
Ingested docs/progress.md and docs/issues.md: Angel Machine and Moon Relay self-host fonts in `mall-world/fonts/` and pin CDN modules with import-map integrity. No change to canon or open questions.

## [2026-12-16] ingest | desk monitor and KT Live promote the Angel Machine
Ingested docs/progress.md and STATUS.md: the desk's left monitor previews the Angel Machine and links to it; KT Live shows a pop-up and a panel with the trailer. Mushroom trail to join the feed later (KT: it needs more work).

## [2026-12-16] ingest | Mushroom Trail look pass
Ingested docs/progress.md: the Unreal Mushroom Trail browser walk got real mushroom shapes, mycelium, lanterns, spores and bloom. Layout and sound unchanged.

## [2026-12-16] ingest | CHAPTER-ONE.md, STATUS.md, docs/progress.md, docs/issues.md
Release gate item 6 (polish) done (gate 6/9). Updated the condo's bedding in world/places.md.
## [2026-12-16] ingest | desk monitor shows the Mushroom Trail and the Angel Machine
Ingested docs/progress.md and STATUS.md: the left monitor loop now walks the trail, then shows the first boss; the link follows the clip.
## [2026-12-16] ingest | KT 3D face shapes
Ingested docs/progress.md and issues.md: KT Live's 3D KT now has ARKit face shapes and talks with her mouth. Not Mall World; no wiki pages changed.

## [2026-12-16] ingest | Mushroom Trail arrival card
Ingested docs/progress.md: the trail now ends with a lounge card pointing on to the Angel Machine. The card's line about a sealed machine behind the Wing B fountain reuses the trailer's caption; KT to confirm.

## [2026-12-16] ingest | KT 3D face second pass
Ingested docs/progress.md: cel shading, outline and stronger expressions for KT Live's 3D KT. Not Mall World; no wiki pages changed.

## [2026-12-17] ingest | Reaper boss, Angel Machine as shrine, quest log polish
Ingested docs/decisions.md, docs/progress.md, docs/issues.md, STATUS and CHAPTER-ONE: KT moved the boss to the car drive (a Reaper) and kept the Angel Machine as a shrine after the Mushroom Trail, with Zener-style note symbols. Updated ideas.md. questions.md item on Chapter II's title still stands (the Angel Machine still unlocks it).

## [2026-12-17] ingest | Full Reaper chase with LOCK cameras
Ingested docs/decisions.md, docs/progress.md, docs/issues.md, STATUS and CHAPTER-ONE: KT kept the Reaper drive as the mini and asked for a full chase where LOCK cameras must be destroyed before the Reaper shows up. Updated ideas.md.

## [2026-12-17] ingest | the mushroom network
Ingested docs/decisions.md, docs/progress.md, docs/issues.md and STATUS: the Mushroom Trail's notes wake a network joining every scene, with a live map and porting. Updated systems/drones-and-salvage.md and questions.md.

## [2026-12-17] ingest | Haru plays
Ingested docs/decisions.md, docs/progress.md, docs/issues.md and STATUS: Haru play-tests scenes on an unlisted page and reacts as KT. No change to canon.

## [2026-12-17] ingest | Watch KT play live
Ingested docs/decisions.md, docs/progress.md, docs/issues.md and STATUS: KT Live can show KT playing a scene beside her 3D model. No change to canon.

## [2026-12-17] ingest | KT at her desk on KT Live
Ingested docs/progress.md, decisions.md and issues.md: KT Live's 3D KT sits at her desk with her controller and a headset mic. Not Mall World; no wiki pages changed.

## [2026-12-17] ingest | KT Live phone fixes
Ingested docs/progress.md and docs/issues.md: Watch KT play ran on KT's iPhone with the real Haru; captions, sharpness and scene size fixed. No change to canon.

## [2026-12-18] ingest | Haru's play card
Ingested docs/progress.md and docs/issues.md: Haru now knows when she is playing a Mall World scene and what it is about. No change to canon.

## [2026-12-17] ingest | Koala drones on the lab TV
Ingested docs/progress.md: a new lab TV channel with credits. Not Mall World; no wiki pages changed.

## [2026-12-17] ingest | KT Live visit counter
Ingested docs/progress.md and decisions.md: private daily visit totals for KT Live. Not Mall World; no wiki pages changed.

## [2026-12-17] ingest | the Pendulum Room
Ingested docs/decisions.md, docs/progress.md, docs/issues.md and STATUS: KT's Bentov Resonance Laboratory has a Mall World room with its own page. Updated ideas.md, world/places.md and questions.md.

- 2026-12-17 · Ingested STATUS and docs (Atrium fountain): `world/places.md`, `questions.md`.
## [2026-12-17] ingest | Watch KT play: KT hears the game again
Ingested docs/progress.md and docs/issues.md: the page took Haru's silence for talking and held back the scene descriptions; fixed. No change to canon.

## [2026-12-18] ingest | Watch KT play, lighter and never hung
Ingested docs/progress.md and docs/issues.md: the quiet fallback and lighter drawing. No change to canon.

## [2026-12-17] ingest | the Pendulum Room as a game
Ingested docs/progress.md, decisions.md, issues.md and STATUS: KT asked for clearer feedback and a more refined game. Updated world/places.md.

## [2026-12-18] ingest | Mushroom Trail finished as a game
Ingested docs/progress.md, decisions.md and issues.md: touchable talking mushrooms, three spores, the Tokyo skyline. Wording and the singers' size wait for KT.

## [2026-12-18] ingest | Chapter I demo route
KT approved merging it (decisions, 18 Dec). Noted the drive, trail, shrine and atrium handoffs in the story page.

## [2026-12-18] ingest | the Reaper recruited, found teeth
Ingested docs/decisions.md, progress.md, issues.md and STATUS: the Reaper is a reprogrammed angel drone KT recruits; found teeth are the currency. Updated world/watchers.md and questions.md.

## [2026-12-18] ingest | teeth buy upgrades, the Summoners
Ingested docs/decisions.md, progress.md and STATUS: Night Repair and one-tooth capsules; the Summoners are Chapter II's villains. Updated ideas.md and questions.md.

## [2026-12-18] ingest | the real sky leaks into the mall
Ingested docs/decisions.md: KT said yes to keeping the real-weather idea for after Chapter I. Updated ideas.md.

## [2026-12-18] ingest | The Balcony
Ingested docs/decisions.md, progress.md, issues.md and STATUS: KT's off-grid condo system is a playable garden. New page systems/balcony.md; updated index.md and questions.md.

## [2026-12-18] ingest | The Balcony, built out
Ingested docs/decisions.md, progress.md and issues.md: buzzing, the box with no label, later asks, the planner. Updated systems/balcony.md.
## [2026-12-18] ingest | Chapter I has one ending
Ingested docs/progress.md and issues.md: the route ends at the payphone; atrium objective names its elevator; open gaps (drones hidden in the quiet view). Updated world/story.md.

## [2026-12-18] ingest | The Council Room
Ingested docs/decisions.md, progress.md and issues.md: the Edelweiss circle's rainbow room, three sittings, the plates, the 32nd map place. New systems/council-room.md; updated world/places.md and index.md.
## [2026-12-19] ingest | drones first on the main path
Ingested docs/progress.md, issues.md and decisions.md: the scout leads Chapter I; the drive waits for the relay flight. Updated world/story.md.

## [2026-12-19] ingest | Council Room: remote viewing
Ingested docs/decisions.md, progress.md and issues.md: the fourth sitting, KT's photos as targets, scoring against chance, the research log. Updated systems/council-room.md.

## [2026-12-18] ingest | the roof and the egg ship
Ingested STATUS.md, docs/decisions.md, progress.md and issues.md. New page systems/roof.md; updated index.md and questions.md.

## [2026-12-18] ingest | The Head in the Bentov lab
Ingested docs/decisions.md, progress.md and issues.md: a seventh instrument outside the game. Updated world/places.md.

## [2026-12-19] ingest | Council Room in 3D
Ingested docs/decisions.md, progress.md and issues.md: the original 3D pavilion, the ribbed dome, why KT's generated model isn't used. Updated systems/council-room.md.
## [2026-12-18] ingest | docs/ (Phonon Lattice)
The Bentov lab has an eighth instrument, The Phonon Lattice, on the site only. Nothing in Mall World changes: the Pendulum Room still walks to the first six (the Head and the lattice are not in it). Kept for later: KT wants photoacoustics and sonoluminescence in the lab too.

## [2026-12-19] ingest | Council Room mandalas
Ingested docs/progress.md: floor mandala, rosette windows, table mandala, solids. Updated systems/council-room.md.

## [2026-12-18] ingest | the lower floor's wings
Ingested STATUS and docs: `world/places.md`, `questions.md`.

## [2026-12-19] ingest | The Receiving Level
Ingested docs/progress.md, decisions.md and issues.md: the CIA STARGATE Hillsdale target built as a level (OSM exterior, the drive, the mall). New page systems/receiving-level.md; places.md updated.

## [2026-12-19] ingest | Receiving Level: club, sushi bar, vision
Ingested docs: OCULUS, YOZAKURA and the vision. Updated systems/receiving-level.md.

## [2026-12-19] ingest | the Chapter I keepsake
Added systems/keepsake.md from docs/progress.md and docs/decisions.md, and listed it in the index.

## [2026-12-19] build | Receiving Level refined; real places
Scanned Poly Haven surfaces and props and the USGS aerial in the Receiving Level; 23 OpenStreetMap districts playable at district.html with their public art; all of them in the main game's destination picker. See [real places](systems/real-places.md).

## [2026-12-19] ingest | docs/progress.md, docs/issues.md
KT Live only (not Mall World): the talk page caps its drawing so Haru stops stuttering. No wiki pages touched.

## [2026-12-19] build | The Backrooms
Noclip from any real place into endless procedural rooms (three levels, receipts, the Watcher, exits to real places). See [backrooms](systems/backrooms.md).

## [2026-12-19] ingest | decisions.md
Merging changed: no go-ahead needed, but every change is scored first. Updated making/how-we-work.md and the wiki rules.

## [2026-12-19] ingest | KT the game tester
Ingested docs/progress.md and docs/decisions.md: KT's play-tests now end in a bug report (checklist, errors, frame rate, soft locks, her scores), and the Backrooms is a fourth scene she plays. No change to canon.

## [2026-12-19] build | Shared state and the Seen meter
`mw-state.js` and `mw-hud.js` connect the Night Run, the Receiving Level, the real places and the Backrooms through one wanted level, Seen. See [seen](systems/seen.md).

## [2026-12-20] ingest | docs/progress.md, docs/issues.md, STATUS.md
#259 and #272 merged after the merge check; #82 held because archive.html shows only the séance and the story's source is unknown. Updated making/builds.
