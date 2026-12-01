# Mall World: status and ownership

Updated 2026-11-30. Read this before touching `mall-world/`. Update it in every PR.
Full write-up for KT: "Mall World — Source of Truth" (Claude Docs). Creative vision: "Mall World — Game Pitch".

## Engines (this is what caused the lost work)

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
- Real builds must teach real electronics and survival skills. Check any real patent or schematic before it ships.
