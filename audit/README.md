# CYMATIC · Heretic-inspired integrity audit

**2026-12-04 · baseline fffa17e0b7e6464b517fd1246cc916cf09c7e314.** This is a repository-wide first pass plus live spot checks, not a claim of exhaustive device, security, scientific or accessibility certification. No Mall World engine, locks, save formats, Roblox place or other builders' in-flight work changed.

## Method and measured findings

- Read-only static scan: 590 tracked files, 89/89 HTML pages parsed, 776 static local references checked, zero missing target files and duplicate IDs. 24 fragment candidates; many are intentional JS-driven routes (e.g. Amy records and Squish stations). Triage the others rather than auto-rewriting anchors. Dynamic links, remote sources, inline scripts, CSS and TypeScript semantic checks are outside this scan.
- 239/239 tracked JS/MJS syntax checks pass **after** fixing the confirmed desk-news parse error. Before fix, the script failed to parse at a literal escaped newline. Live desktop showed “Checking for recent headlines…” without completing. The corrected fallback explicitly labels the dated archive, handles unavailable sources, excludes future and stale feed items, and adds two offline/mock-feed regressions.
- 59/59 Node tests passed after installing the already-declared dev dependency and adding those two tests. Before fix: 57/57 existing tests passed, demonstrating a coverage gap. Includes SQL tests via PGlite, not a production Supabase authorization review.
- Mall World review engines: 46 common files, 31 byte-identical, 15 divergent; four live-only modules (dream-aquarium, dream-morning-experience, dream-music, dream-zeptoverse). Beta has no exclusive review-engine files in this snapshot. This is intentional evolution, not 19 proven bugs. See [status](../mall-world/STATUS.md) for ownership and [one path](../mall-world/ONE-PATH.md) for progression. Do not automatically copy between renditions.
- Live public desk and synthesized Field Note 018 were reachable; the Mod Lab embedded view displayed a WebGL fallback in the audit browser. The public Mall World 8-bit preview reached its intro but could not create a WebGL context in the same browser. Both repo headless game tests were attempted but could not launch the environment's missing Chromium executable. No new end-to-end playthrough pass is claimed. Existing Node checks cover preview lock/save, collisions, mobile UI contracts, sanctuary and FM-1 audio; a true phone walk, touch, sound, animation and WebGL test are still required.
- External third-party URLs, embedded video/audio, APIs, sensors and live feeds are not universally verified by the local-link pass. Source availability, API terms, provenance, freshness, data privacy and mobile performance require feature-specific checks.

## System-wide application matrix

| Surface | Current implementation / boundary | Next verification |
| --- | --- | --- |
| Desk / lab / workbench / drawers | Interactive DOM and WebGL; not model inference | Keyboard/touch traversal, object hit areas, reduced motion, performance and fallback; no giant replacement UI |
| Observatory / weather / maps / cameras / news | Provider feeds and simulations, several acquisition paths | Distinguish measured/derived/modelled/cached/unavailable, units/timestamp/source per instrument; test missing feeds and disagreement; never manufacture live readings |
| Field Notes, Beatrizz, Amy, Vita, Lilac Koala, Starfield and other notebooks | Static records and sources | Trace original sources, preserve uncertainty, distinguish data from interpretation, fictional lore from real allegations; no unsupported conclusions |
| Cell 3D and Morphospace / perception tools | Educational or computational models | Model parameters, limitations, physical units, repeatability, orientation/touch and reduced motion; no medical diagnostic claims |
| FM-1 / KOE / Optical MIDI / audio stations | Actual synthesis, sample playback and UI, not LLM | Render/voice latency, panic/stop/visibility, phone gestures without external hardware, source/licensing |
| Furby daycare / Boba | Finite local response library with keyword routing, not a model; child-facing | Keep deterministic, private, truthful about fictional identity; retain safety and trusted-adult routes; animal reality versus game state |
| Zeptoverse and White Koala | Scripted guide and stateful local archive | Guide reads actual quest/inventory, no hallucinated objectives, avoid memory/inventory duplication, no secret reveal; fiction stays fiction |
| Mall World live / beta / preview / Roblox | Different versions, scripted NPCs and quest rules | Reconcile through owning builder; one path first, device playthrough; do not publish locked versions or replace the canonical Roblox place |
| Avatar studio / VTuber / AR | Camera input and animation/retargeting, not necessarily language model | Explicit permission, no covert capture/upload, tracking confidence, avatar visibly responds, camera/mic off on close |
| SQUISH, aquarium, wall, community capsule tray, shop, controller and art | Simulations and user-facing/community tools | Save/restore, accessibility, real vs simulated purchases, moderation/authorization, source attribution and input validation |
| Divination, resonance, spiritoscope, SEER | Artistic, randomized or scripted interpretation, game fiction | Make simulated status clear; no mind-reading/paranormal proof claims, no claiming access to third-party private thoughts or messages |

## Priority queue

1. **Fixed in this patch:** desk news syntax and explicit archive/offline labeling. Add test gate to prevent regression.
2. **P0 release boundary:** preserve the public 8-bit preview and private-intent lock. GitHub Pages is a public static host; existing client-side lock is a teaser/access convenience, not genuine server-side confidentiality. Keep any real private media/credentials/unfinished sensitive content outside public assets, and use authenticated hosting if actual restricted access is needed.
3. **P1 validation:** real phone playtest of the one path: take Boba out → make coffee / drink while moving → desk scoot and use → breakfast → event → tune → elevator loop → lower floor. Check collision, audio ownership, expected touch controls, persistence, and reduced effects. Do not mark the full game shipped from scripted tests.
4. **P1 model boundary:** if an open-weight LLM is introduced, keep it behind an isolated, read-only, opt-in evaluation interface. Do not give it keys, device or shell access, publishing rights or the ability to rewrite progression. The game owns state; the model can narrate a validated read-only snapshot.
5. **P1 source health:** evaluate all instrument source statuses with known fresh, stale, offline and malformed inputs. Add comparable date/unit/data provenance to every readout; never treat a missing measurement as an anomaly.
6. **P2 discoverability:** resolve 24 hash candidate references via runtime navigation tests, especially the desk/cloud and séance links. Review home object overlap and big embedded surfaces on the actual iPhone. Add an explicit low-graphics option that works on devices without WebGL, not another retry loop.
7. **P2 supply chain and privacy:** inventory external scripts, assets and media with versions/licenses, review Supabase policies against real staging credentials, untrack generated Python bytecode and document build/dependency reproducibility. No production penetration test was attempted.

## Re-run

From repo root:

    npm install --ignore-scripts --no-audit --no-fund
    npm test
    python3 audit/site-audit.py --syntax --strict
    python3 audit/site-audit.py --syntax --json

The strict gate is limited to local file targets, IDs, available checkout and JS syntax; missing fragment candidates stay advisory because routing can be dynamic. The model evaluation protocol and case set are in [HERETIC.md](HERETIC.md) and [response-evals.json](response-evals.json). Keep this document updated per release; do not treat a checkmark as evidence of a test that did not happen.
