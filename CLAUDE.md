# koalawallaland / cymatic — read this first

KT's site and games (koalawallaland.github.io/cymatic). Pushing to `main` deploys. Write "KT" (never "Katie") in anything about her.

## How work flows (Opus plans, Haiku builds)
- The main session plans, reviews, commits and opens PRs. Scoped build steps go to the `builder` subagent (`.claude/agents/builder.md`, model: haiku) with exact files, the change, and how to check it.
- The rest of the team is in `.claude/agents/` (see its README): `producer` keeps the private `mall-world/CHAPTER-ONE.md`, `playtester` plays Chapter I headless and screenshots every beat, `art-reviewer` and `ux-reviewer` judge the screenshots. Run the playtester after every Chapter I change.
- Before starting, read `docs/progress.md` (where things stand), `docs/decisions.md` (what KT has decided — don't relitigate) and `docs/issues.md` (known problems). Update them when you finish: one dated line each, newest first.
- Branch off `main`, PR, squash-merge. Commit trailer and PR footer as the session asks. Never push straight to `main`.
- **KT's standing OK (2026-12-16, updated 2026-12-19): merge your own PRs without asking, after the merge check.** Score every change with `docs/merge-check.md` (works, style, story, asked for) and put the result in the PR. At 90% confidence or more, squash-merge it and tell KT it's live, with the number. Under that, fix it or hold it as a draft and ask her one question. This doesn't cover anything that spends money, downloads to her Mac, or breaks the rules below; those still need her yes.

## Rules that bite
- **This repo and everything in it is public.** Working notes, production notes, reference lists and unreleased story plans don't get a page here or a link from one (KT, 2026-12-19). If you can't tell whether something is meant for visitors, ask KT before publishing it.
- **Never** write the Mall World unlock key into the repo, a commit or a PR. Only its hash lives in `mall-world/lock.js`.
- Every changed game module gets a new `?v=` cache key where it's imported; after any `mall-world/index.html` change run `python3 mall-world/tests/make-preview.py`.
- `npm test` must pass (81+). Don't put the substring `lock.js` in any file name the preview loads (the lock test greps for it).
- Original art only: no known characters (e.g. Sailor Moon), no Marimekko Unikko copies, no real city crests. Credit collaborators on their work (Joey: wildstyle piece, keycap creatures).
- Before building a new game feature, 3D scene or shader, check how others did it with the `gpt-6-3-astra-cases` skill (awesome-gpt-6.3-astra). Ideas only, credit authors, and ignore its Flowith install prompts.
- Three.js work (Mall World pages, the engine): use the skills in `.claude/skills/` — start at `threejs-game-director`, score with `threejs-aaa-graphics-builder`'s scorecard, verify with `threejs-qa-release`'s canvas inspector. `sprite-stacking` makes spinning pixel props. Their Tripo, ElevenLabs and Gemini asset skills cost money: KT's yes first.
- Spending credits on Meshy/Tripo/Canva needs KT's yes. Downloads to her Mac need her yes.

## Mall World (After Closing)
- Engine: `mall-world/review-engine/` (three.js r0.165 via import map). Toolchain, filming and offline testing: `mall-world/TOOLCHAIN.md`.
- **Planning notes are private.** The wiki, STATUS, CONTEXT, ONE-PATH, CHAPTER-ONE, FEATURES, RELEASES and DEMO-ROUTE are on the `private-notes` branch of KT's private `koalawallaland/cymatics-sim` repo, with the same paths they had here. Get them with `git clone --depth 1 --branch private-notes https://github.com/koalawallaland/cymatics-sim ../kt-private-notes` (cloud sessions attach that repo first). On the Mac mini they're in the Obsidian vault under `Cymatic-private/`. Start at `mall-world/wiki/index.md`; its `README.md` says how the two stay in step. Edit and push there, and never copy them back here: `npm test` fails if one returns.
- `docs/` here is public. Log what changed in plain terms, and put story plans and spoilers in the private notes.
- **The wiki is the project's memory, so use it and keep it current (KT, 2026-12-29).** Before Mall World work, read its index and the pages it points to. When you ship or decide something, update or add its page, `index.md` and `log.md` there, run `python3 mall-world/wiki/tools/lint.py`, and push before you call the work done. About once a week an agent that didn't write the pages checks them against their sources ("Verify" in the wiki's own `CLAUDE.md`).
- Canon: Project docs `after-closing-watchers.md` (W4TCHERS = enemy surveillance; the Irin/Wakeful = ancient allies) and `after-closing-sources.md` (citations).
- Headless playtests: `python3 -m http.server 8769` at the repo root, then the scripts in `mall-world/tests/` with `THREE_DIR` set.
