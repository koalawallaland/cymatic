---
title: Seen
type: system
updated: 2026-12-19
sources: [docs/progress.md, docs/decisions.md]
---

# Seen (the shared wanted level)

One meter, 0 to 100, shared by every connected page and saved in `mw-world` (`mall-world/mw-state.js`). It works like a wanted level: the W4TCHERS' model of KT.

| Tier | From | Toast when you reach it |
|---|---|---|
| Unseen | 0 | (shown when you drop back to it) |
| Noticed | 25 | A LOCK camera turned your way. |
| Watched | 50 | The W4TCHERS have your outline. |
| Tracked | 75 | They are predicting where you go next. |
| Found | 100 | Something tall is on its way. |

**Raises Seen:** noclipping (+8), being caught by the Watcher (+25), getting hit in the Night Run (+4), speeding over 25 m/s in a real place, and picking up a receipt (+1).
**Lowers Seen:** blinding a LOCK camera (−3), perceiving an impression (−5), reading a public artwork (−3), reading the directory (−8), finding an EXIT (−10), and clearing the Night Run (−15).
**Cools** by 1 per real minute while you're away.
**Consequences so far:** the Backrooms' Watcher arrives sooner the higher Seen is, down to a fifth of the usual time at Found.

The idea (from the MIT/PNAS reading): the model fails on people who don't fit it, so listening, perceiving and doing what is really there gets you out of it.

**Shared save:** inventory and flags (e.g. `reaperAlly`) live there too. Every other page keeps its own save; `mw-state.js` reads them without changing them, and lists every save key in `SAVES` (a test fails if a new one is missing; the lock key is never read).
