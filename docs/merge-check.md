# The merge check

KT's rule (2026-12-19): Claude and Astra merge their own work without asking her, but only after scoring it here first. The question is whether the change works, and whether it looks and reads like it belongs.

## 1. Must be true

If any of these is no, don't merge.

- `npm test` and the `integrity` check pass on the exact commit being merged.
- Nothing in it needs KT's own yes: spending credits, downloads to her Mac, real money, deleting saves or published work, or anything private.
- It follows "Rules that bite" in `CLAUDE.md`.
- No other open PR has claimed the same files.

## 2. Score four areas, 0 to 5

Each score needs one line of evidence: a test, a screenshot you looked at, or the record you compared it with. An area you didn't check can't score above 2.

| Area | What a 5 means | Compare with |
|---|---|---|
| **Works** | Opened and used at phone and desktop size. Saves survive, links work, no page errors. | a real browser run |
| **Style** | Colors, type, spacing, motion and voice match the pages or rooms next to it. Nothing looks like a placeholder or a different site. | screenshots beside its neighbors; the latest style calls in `docs/decisions.md` |
| **Story** | Agrees with canon, names, timeline and what the player knows by that point. Adds no new fact that KT or Astra hasn't decided. No spoilers outside the game. | the private notes: the Mall World wiki (`premise`, `story`, `watchers`, `villains`, `places`) and `ONE-PATH.md`; then `docs/decisions.md` |
| **Asked for** | It's what KT asked for, with nothing extra and nothing she likes removed. | her request and `docs/decisions.md` |

Story doesn't apply to some changes, such as a keycap page or a data fix. Write "n/a" and say why.

**Who scores:** if visitors will see, hear or read the change, someone other than its maker scores Style and Story. Claude uses the `art-reviewer` and `reviewer` agents; Astra uses a fresh reviewer. Give them the change and its purpose, not your own score. A fix nobody can see can be scored by its maker.

## 3. Then give a confidence number

How sure are you, 0 to 100%, that KT would open this and not want it changed back? Use these anchors:

- **90% or more:** every area is 4 or 5, each backed by something you saw.
- **70 to 89%:** it works, but something about the look, the story or the request is a guess.
- **Below 70%:** something clashes, or wasn't checked.

The number can't be higher than the weakest area allows: any 3 caps it at 89%, and any 0 to 2 caps it at 69%.

## 4. Merge or hold

- **Merge** at 90% or more with no area below 4. Tell KT it's live and give her the number.
- **Otherwise fix it and score it again,** at most twice, and only after changing something. Never re-score just to get a better number.
- **Still under 90%:** leave it as a draft PR and ask KT one plain question about the part that's uncertain. Keep working on something else meanwhile.
- **Story clashes go to their owner.** Canon is KT's. In-game words are Astra's, so Claude asks her instead of inventing them.
- **Nobody here can hear the sound or feel it on a real phone.** Say so in the PR. A change that replaces a sound or feel KT already approved gets held for her.

If KT wants a merged change undone, revert it first, then log the miss in `docs/decisions.md` so the next score learns from it.

## Paste this into the PR

```
Merge check
- Works: 5/5, evidence
- Style: 4/5, evidence
- Story: n/a, why
- Asked for: 5/5, evidence
- Scored by: who
- Not checked: what
Confidence: 92%. Merge / Hold
```
