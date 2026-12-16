# koalawallaland / cymatic — read this first

KT's site and games (koalawallaland.github.io/cymatic). Pushing to `main` deploys. Write "KT" (never "Katie") in anything about her.

## How work flows (Opus plans, Haiku builds)
- The main session plans, reviews, commits and opens PRs. Scoped build steps go to the `builder` subagent (`.claude/agents/builder.md`, model: haiku) with exact files, the change, and how to check it.
- The rest of the team is in `.claude/agents/` (see its README): `producer` keeps `mall-world/CHAPTER-ONE.md`, `playtester` plays Chapter I headless and screenshots every beat, `art-reviewer` and `ux-reviewer` judge the screenshots. Run the playtester after every Chapter I change.
- Before starting, read `docs/progress.md` (where things stand), `docs/decisions.md` (what KT has decided — don't relitigate) and `docs/issues.md` (known problems). Update them when you finish: one dated line each, newest first.
- **Check and claim before building** (several chats work on this repo at once). Right before you start, list the open PRs (`gh api 'repos/koalawallaland/cymatic/pulls?state=open&per_page=100'`) and recent branches. If one already covers the job, build on it or tell KT; don't make a second. Otherwise push your branch with a first commit and open a draft PR naming the job, then build. Check again before you mark it ready.
- **Merging** (KT, 16 Dec): when KT is working with you, you may merge small fixes for something broken without asking, once the tests pass on top of current `main`. Features, look, story, removals and anything major still wait for KT's yes. Runs told to be read-only stay read-only.
- Branch off `main`, PR, squash-merge. Commit trailer and PR footer as the session asks. Never push straight to `main`.

## Rules that bite
- **Never** write the Mall World unlock key into the repo, a commit or a PR. Only its hash lives in `mall-world/lock.js`.
- Every changed game module gets a new `?v=` cache key where it's imported; after any `mall-world/index.html` change run `python3 mall-world/tests/make-preview.py`.
- `npm test` must pass (81+). Don't put the substring `lock.js` in any file name the preview loads (the lock test greps for it).
- Original art only: no known characters (e.g. Sailor Moon), no Marimekko Unikko copies, no real city crests. Credit collaborators on their work (Joey: wildstyle piece, keycap creatures).
- Three.js work (Mall World pages, the engine): use the skills in `.claude/skills/` — start at `threejs-game-director`, score with `threejs-aaa-graphics-builder`'s scorecard, verify with `threejs-qa-release`'s canvas inspector. `sprite-stacking` makes spinning pixel props. Their Tripo, ElevenLabs and Gemini asset skills cost money: KT's yes first.
- Spending credits on Meshy/Tripo/Canva needs KT's yes. Downloads to her Mac need her yes.

## Mall World (After Closing)
- Engine: `mall-world/review-engine/` (three.js r0.165 via import map). Toolchain, filming and offline testing: `mall-world/TOOLCHAIN.md`.
- Wiki: `mall-world/wiki/` (start at its `index.md`; open questions for KT in `questions.md`). After changing STATUS, CONTEXT, ONE-PATH, TOOLCHAIN or `docs/`, ingest the change into the wiki as its `CLAUDE.md` describes.
- Status log: `mall-world/STATUS.md`. Canon: Project docs `after-closing-watchers.md` (W4TCHERS = enemy surveillance; the Irin/Wakeful = ancient allies) and `after-closing-sources.md` (citations).
- Headless playtests: `python3 -m http.server 8769` at the repo root, then the scripts in `mall-world/tests/` with `THREE_DIR` set.
