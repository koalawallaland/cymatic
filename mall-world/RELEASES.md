# Mall World: builds, releases and rollback

## Two builds

| Build | Address | What goes there |
|---|---|---|
| **Live** (the public game) | `/cymatic/mall-world/` | Only changes that pass the gate below. |
| **Dev** (experiments) | `/cymatic/mall-world-beta/` (hidden from search) | Anything new or unproven. A full copy of the game, so an experiment can't break the live one. |

A new system or a big visual change goes to dev first. KT plays it there; it moves to live when she says so.

## The gate for live

A Mall World PR merges to live only when all of these pass and the PR says so:

1. `npm test` (includes the feature guard)
2. `tests/features.py`: every registered feature mounted, phone and desktop
3. `tests/playthrough.py`: Chapter I start to finish
4. The tests for whatever the PR touches (`drone_bench.py`, `quest_log.py`, `listen_card.py`, …)
5. KT says "merge"

## Releases

Chapter I ships when every box in the [Chapter I release gate](CHAPTER-ONE.md#chapter-i-release-gate) is ticked. Each time KT has played the live build and is happy with it, it gets a version tag on `main`: `mall-world-v0.1`, `mall-world-v0.2`, … with a GitHub release note listing what changed and the state of `FEATURES.md`.

`mall-world-v0.0` is to mark the live build of 6 Dec 2026 (`main` at `090c5f9`), before this process: the baseline to roll back to. Claude's environment can't push tags, so it's made on GitHub: Releases → Draft a new release → tag `mall-world-v0.0`, target that commit.

## Rollback

If a release breaks something, open a PR that puts `mall-world/` back as it was at the last good tag:

```
git checkout -b rollback/mall-world-vX main
git checkout mall-world-vX -- mall-world
git commit -m "Roll Mall World back to vX"
```

Then KT merges it. Nothing else on the site moves. The broken work stays in git history and is fixed on a branch.

## No rebuilds from scratch

New work extends the engine in `review-engine/`. Replacing a module wholesale, or deleting a feature, needs KT's yes and its `features.json` entry changed in the same PR.
