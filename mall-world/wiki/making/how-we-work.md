---
title: How KT, Astra and Claude work
type: process
updated: 2026-12-19
sources: [CONTEXT.md, STATUS.md, repo CLAUDE.md, decisions.md]
---

# How KT, Astra and Claude work

Who owns what, and the rules that stop work getting lost again.

## Who owns what

- **KT** decides. Claude and Astra merge their own work without asking once it passes the merge check in `docs/merge-check.md`: works, style, story and asked-for, at 90% confidence or more (decisions, 19 Dec; replaces the older go-ahead rule in CONTEXT and STATUS).
- **Astra** (ChatGPT) owns the words in the game, and keeps KT's ideas and reference pictures across her ChatGPT chats (CONTEXT). Her rules are recorded across this wiki as **Astra's rule**.
- **Claude** owns implementation, geometry, vehicles, HUD and assets, and these docs (CONTEXT). Claude's game words are placeholders until Astra rewrites them.
- Claude and Astra never edit the same file. Claim files in STATUS before building (STATUS rules). For this wiki, Astra leaves notes in `raw/` and Claude folds them in ([schema](../CLAUDE.md)).

## Rules

1. One branch per system, from the latest main. Every PR says which engine it targets (STATUS).
2. Never push to `main` directly; branch, PR, squash-merge (repo CLAUDE.md).
3. Every changed game module gets a new `?v=` cache key; `npm test` must pass (repo CLAUDE.md).
4. Spending Meshy, Tripo or Canva credits, or downloading to KT's Mac, needs her yes (repo CLAUDE.md).
5. Original art only. Credit collaborators on their work: Joey for the wildstyle piece and the keycap creatures (repo CLAUDE.md; decisions, 5 Dec).
6. Update STATUS (and `docs/progress.md`, `decisions.md`, `issues.md`) at the end of every piece of work (STATUS; repo CLAUDE.md).

## Why work got lost, and the fix

Three lines of work ran on two web engines, in many chats, with Claude and Astra each keeping a separate record, and nothing was played on a real device before the next thing started (CONTEXT). The fix: CONTEXT, STATUS, one canonical build, one module per system, one project per assistant (CONTEXT), and now this wiki as the place the records meet.

## Where the old conversations are

Listed in CONTEXT: the Claude chats ("Mall world inspiration", "Oracle sub-agent scrying interface", "Studio room integration", "Mariko Mori-inspired learning game", "Avatar and koala build", the 30 Nov–2 Dec consolidation chat), Astra's chats ("Found Ouija Patent", "Design Mall World Sounds", "Ouija Patent History" and others), and the Claude docs "Mall World — Game Pitch" and "Mall World — Source of Truth". Work since 3 Dec happened in the Mall World Project, whose docs are not in this wiki yet: see [questions](../questions.md).
