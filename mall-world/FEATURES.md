# Mall World: what the game has, and how we keep it

The list of record is `features.json`: 35 features, each with the files it needs and a check that it's mounted. Two guards run on it:

- `npm test` (`tests/features.test.mjs`): every file a feature needs still exists and something in the game still loads it. Fast; runs on every PR.
- `tests/features.py`: boots the game at phone and desktop sizes and checks every feature is actually there. Run it with the playthrough before any Mall World PR.

If a change makes a feature vanish, one of these fails. A feature leaves the list only when KT says so, in the same PR that removes it.

## The five acts (roadmap)

From KT's 6 Dec production note. Chapter I stays ONE-PATH (KT, 6 Dec); the five acts are the roadmap around it. State as of 6 Dec, from the guards and the headless tests. "Headless" means tested in a scripted browser, not yet on a real phone.

| Act | Feature | State | Test |
|---|---|---|---|
| I · Before the silence | Morning in the condo: coffee, chores, jump, sit | Works headless | playthrough, coffee_movement |
| | Walking Boba | Works headless; walk looks stiff (#147) | drone_bench |
| | Desk computer: quest log, inbox, in-game news, projects, music, HHKB build, Eyes Above | Works headless | quest_log |
| | KT's street and neighbourhood | Works headless | quest_log |
| II · The Pink Event | Quake, explosion, emergency alert, into limbo | Works headless | playthrough |
| | City grid failure | Shown through the event and the dark street; there's no grid system | — |
| III · Eyes Above | Sidewalk salvage, drone assembly at the desk, first survey flight, saved map | Works headless | drone_bench |
| | Restore power at home (inverter, cable, fuse from the car) | Works headless | playthrough (seeded), quest_log |
| | Dew Engine mission and companion drones | Works headless | quest_log |
| IV · A Familiar Frequency | Radio: tune the three tones | Works headless | playthrough |
| | Cyberdeck: scan, verify, anchor, log | Mounted; no test of its own | — |
| | **RF pet** | **Not built** | — |
| | **Cherry Blossom archive** | **Not built** | — |
| V · After Closing | The glowing patch, tuned by ear | Works headless; never heard by a person | playthrough, listen_card |
| | Elevator, descent, lower floor, escalator, the exit that returns you, payphone, chapter card | Works headless | playthrough, chapter_route |
| | **The Irin** | Appear as visions (the shadow, the wheel of eyes); **no encounter is written** | — |

Everything else in `features.json` (tooth keys, séance workshop, crystals, the coast and car, Zeptoverse, aquarium, Concourse and more) is kept and checked, but it belongs to later chapters.

## Product roadmap: verification status

KT's ten milestones for the whole game, not the Chapter I gate (Astra, 6 Dec). Shipping Chapter I goes by the [Chapter I release gate](CHAPTER-ONE.md#chapter-i-release-gate).

| Milestone | State | Evidence |
|---|---|---|
| Existing features audited and preserved | **Done** | 35 registered; 33 mounted at phone and desktop, 2 not built; both guards pass |
| Opening sequence playable without interruption | Headless only | playthrough 90/90; never played start to finish on a real device |
| Power-grid mechanics functional | Partial | Power at home works; there's no city grid to restore |
| Drone assembly and flight functional | Headless only | drone_bench passes |
| RF pet assembly technically accurate | Not started | Needs a design: which real radio parts, which behaviour |
| Cherry Blossom archive integrated | Not started | Needs a source: what the archive holds |
| Irin encounter and mall transition functional | Half | The descent works; no Irin encounter |
| Controller and keyboard tested | Partly | gamepad.py passes headless; not on a real controller |
| Save and reload tested | Partly | Saves hold (quest_log); reloading mid-chapter drops you in the atrium (playtest 1) |
| Public build verified | No | Needs KT on her phone and Mac |

1 of 10 fully verified.
