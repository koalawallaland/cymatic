---
title: Builds, engines and the lock
type: process
updated: 2026-12-20
sources: [STATUS.md, CONTEXT.md, ONE-PATH.md, progress.md]
---

# Builds, engines and the lock

Every version of Mall World that exists, which engine it runs on, and who can see it.

## Web builds (in the `cymatic` repo)

| Build | Folder | Engine | State |
|---|---|---|---|
| Live game | `mall-world/` | `review-engine/` | Locked to visitors. Where the 3–5 Dec work went (STATUS) |
| Beta | `mall-world-beta/` | its own copy of `review-engine/` | Locked. Superseded 5 Dec: KT chose live `mall-world/` as the real build. Checked 7 Dec: nothing only the beta has, apart from an unused `roblox-assets/` folder of 21 PNGs. Retiring it is KT's call (decisions, 5 Dec; Loose ends sheet, 7 Dec) |
| Classic | `mall-world/classic.html` | old `engine/` | Locked. The pixel look and Insanity bar KT preferred (CONTEXT) |
| Preview | `mall-world/preview.html` | same files as live | **Public.** The morning and the event only, in the full game's 3D look (8-bit until 7 Dec), no saves, ends on a "More soon." card (STATUS, 3 Dec; decisions, 7 Dec) |
| Surface shelter | `mall-world-home/` | standalone | Locked; not wired into any build (STATUS, 2 Dec) |

- **Build in `review-engine/`.** The old `engine/` is kept only for `classic.html`; main stopped loading it on 29 Nov. Two engines at once is what lost work before (STATUS).
- Draft PRs still open: #95 pixel dream, drones, Dew Engine, mycelium (old engine; port, don't merge), #113 coast, car, flood and atlas (closest to mergeable), #82 3i-ATLAS reading room (CONTEXT; STATUS). #82 is held: `archive.html` now shows only the séance, so the entry needs a page visitors can see, and its source is unknown (issues, 20 Dec).
- Which build is the working build right now is unclear: see [questions](../questions.md).

## The lock (KT decided, 3 Dec)

- The Mall World pages load a soft lock first and send visitors to `locked.html`, which offers the preview. KT unlocks a browser once with her key; `?lock` locks it again. Only a hash of the key is in the repo. **Never write the key anywhere** (STATUS; repo CLAUDE.md).
- It is a curtain, not a safe: the files are public. Local test servers are never locked (STATUS).
- `preview.html` is generated: after any change to `index.html`, run `python3 mall-world/tests/make-preview.py` (STATUS).
- The desk's left monitor on the home page plays a Mall World feed and links to `mall-world/`, which lands visitors on the locked screen (STATUS, 5 Dec).

## Roblox: Mall World CRYNET

- The only Roblox build. Downstream: it gets the path after KT has played it on the web. Nothing new is built there first (STATUS, **KT decided** 1–2 Dec).
- In it now: condo morning, quake and blast, limbo, radio séance, three capsule parts, power from the Model Y, street, mall atrium and wings, and the HALCYON-9 annex (STATUS).
- A local file; don't publish without KT. Never touch SQUISH! (STATUS).

## Other renditions (Astra's inventory, 1 Dec)

Mall World Review (hotels, airport, plane, pools), a saved Nov 14 zip (unopened), Sanctuary of Light (the Jiufen shrine, kept independent), the dream coast and atlas (PR #113), Backrooms (parked) and a UE5 plan (parked). Astra's files live in her ChatGPT projects, not the repo (STATUS; CONTEXT). See [how we work](how-we-work.md).
