---
title: Toolchain, filming and tests
type: process
updated: 2026-12-16
sources: [TOOLCHAIN.md, repos.md, decisions.md, issues.md, STATUS.md]
---

# Toolchain, filming and tests

The libraries the game is built with, how footage is made, and how it is tested.

## Libraries (KT decided, 5 Dec)

All seven from thedudecommits' list are part of the toolchain (decisions, 5 Dec). Full table in `../TOOLCHAIN.md`.

- **three.js 0.165**: the 3D world.
- **postprocessing**: bloom on paint, neon and W4TCHER lights; chromatic aberration and grain that grow with Insanity. `?fx=0` turns it off; it turns itself off after about 3 s of slow frames. Untested on a real phone (issues, 5 Dec).
- **Rapier**: real physics, loaded only when needed. First use: a blinded camera's hood falls ([stencils and cameras](../systems/stencils-and-cameras.md)).
- **transformers.js**: AI in the player's browser, nothing uploaded. First use: a stencil from your own photo.
- **meshoptimizer**: shrinking Meshy and Tripo models before they go in `models/props/`.
- **Vite**: a dev server only; the site keeps no build step.
- **Playwright**: headless playtests and filming.

## References and Unreal

- **awesome-gpt-6.3-astra**: KT decided on 16 Dec to use it from now on. It is checked for comparable work before a new feature, scene or shader is built, through the `gpt-6-3-astra-cases` skill. Ideas only (decisions, 16 Dec).
- **Epic's Unreal MCP**: lets Claude drive the Unreal editor on the same computer. Needs Unreal 5.8 or newer; not set up yet (repos).

## Filming

`?film` stops game time until a script steps it one frame at a time, so footage walks properly however slow the capture is: walk cycles animate, nothing glides (TOOLCHAIN). The desk monitor's feed was re-filmed frame by frame on 5 Dec, because the first capture showed KT sliding without walking (PR #190, waiting for KT to merge).

## Tests

- `npm test` (Node, 81+ tests) must pass (repo CLAUDE.md).
- Headless playthroughs in `mall-world/tests/`: serve the repo root on port 8769 and run the scripts with `THREE_DIR` set (repo CLAUDE.md). `playthrough.py` plays the morning, the event, limbo and the powered chapter through Chamber 019 (tests README).
- `preview.py` currently fails on main (issues, 5 Dec).
- The biggest gap everywhere: real devices and real ears ([questions](../questions.md)).

## Reading the wiki

KT reads this wiki in the free Obsidian app on her laptop, with GitHub doing the syncing (decisions, 10 Dec). The graph colors are shared in `.obsidian/graph.json`: World pink, Systems cyan, Making it lilac, Sources amber. Her other Obsidian settings stay on her laptop and out of the repo (progress, 10 Dec).
