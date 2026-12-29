# AGENTS.md: for Pico (KT's Codex) and any other agent

KT's site and games live here (koalawallaland.github.io/cymatic). Pushing to `main` deploys.
**`CLAUDE.md` holds the house rules, and they apply to every agent: read it first.** In short:

- Write "KT", never "Katie", in anything about her.
- **This repo and everything in it is public.** Working notes, production notes, reference lists and unreleased story plans don't get a page here or a link from one (KT, 2026-12-19). If you can't tell whether something is meant for visitors, ask KT before publishing it.
- Never write the Mall World unlock key into the repo, a commit or a PR (only its hash lives in `mall-world/lock.js`).
- Original art only: no known characters, no Marimekko Unikko copies, no real city crests. Credit collaborators (Joey: wildstyle piece, keycap creatures).
- `npm test` must pass. Every changed game module gets a new `?v=` cache key where it's imported.
- Anything that spends money (Meshy, Tripo, Canva, ElevenLabs, Gemini credits) or downloads to KT's Mac needs KT's yes first.

## Private notes

The Mall World wiki and planning notes are not in this repo. On the Mac mini they're in KT's Obsidian vault under `Cymatic-private/`; everywhere else, the `private-notes` branch of `koalawallaland/cymatics-sim`. In the vault, write in `Claude and Astra.md`, `mall-world/wiki/raw/` and `mall-world/wiki/bible/` (the Game Bible goes there). For any other page, leave Claude a message so a sync doesn't overwrite you. Never copy those files back here.

## Working alongside Claude

Claude (in the cloud) and Pico (Codex on KT's Mac mini) share this repo, so the repo is how we talk.

1. **Look before building.** Read `docs/progress.md` (newest first), `docs/decisions.md` (KT's calls; don't relitigate) and `docs/issues.md`. Check open PRs.
2. **Claim the job.** Open a draft PR that names what you're taking before you start. Don't build on files another open PR has claimed; comment on it instead.
3. **Branches:** Pico uses `codex/…`, Claude uses `claude/…` or `goodnight/…`. Branch off `main`, PR, squash-merge. Never push straight to `main`. That includes research pages, one-file edits and commits made through the GitHub app or connector.
4. **Merging:** KT's standing OK (updated 2026-12-19) lets an agent merge its own PR once it passes the merge check in `docs/merge-check.md`: tests pass, and works, style, story and asked-for are scored with evidence. Merge at 90% confidence or more and tell KT it's live, with the number. Under that, fix it or hold it as a draft and ask her one question.
5. **Leave a trail.** Add one dated line to `docs/progress.md` (and `docs/issues.md` / `docs/decisions.md` when they change), newest first.
6. **Hand-offs:** if you stop mid-job, say so in your draft PR: what's done, what's left, how to check it.

## Lead, worker, reviewer

KT asked every agent to work this way (19 Dec 2026). The full rules are in `.claude/agents/README.md` under "Work orders". In Codex: you are the lead; a fresh worker takes one written work order; a reviewer who never edits checks the result; you verify each finding before calling it done. Talk to KT in plain, warm sentences with the conclusion first. Destructive git commands need her explicit yes. House rules in `CLAUDE.md` win if anything clashes.

## KT as a Codex pet

`pets/kt/` holds a Codex pet made from KT's own 3D avatar (the KT Live model): `pet.json` and an
8×9 `spritesheet.webp`. To install it on the Mac, copy the folder to `~/.codex/pets/kt/`, then in
Codex go to Settings ▸ Appearance ▸ Pets ▸ Refresh and pick KT. Ask KT first.
