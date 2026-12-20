# The team

Subagents for this repo. The main session (Opus) plans, decides with KT, commits and opens PRs; these do scoped work and report back. They run only when a session calls them; nothing here runs on its own.

| Agent | Role | Writes to |
|---|---|---|
| `producer` | Sorts ideas, bugs and PRs into the Chapter I list, the parking lot or a question for KT | planning docs only |
| `playtester` | Plays Chapter I headless at phone and desktop sizes, screenshots each beat, ranks problems | screenshots and reports, never the game |
| `art-reviewer` | Judges screenshots against the art direction, cheapest fixes first | nothing (read-only) |
| `ux-reviewer` | Phone, iPad and accessibility review of screens and HUD | nothing (read-only) |
| `reviewer` | Checks every change independently, with evidence, before it's called done | nothing (read-only) |
| `builder` | Makes one scoped change and proves it with tests | game files, no commits |

## Work orders

KT asked for this on 19 Dec 2026, from a post crediting Peter Steinberger's AGENTS.md, codex-first and autoreview skills (github.com/steipete/agent-scripts and openclaw/agent-skills, both MIT per the post). The rules here are our own wording, adapted for this repo.

- **The lead keeps** design, naming, UX judgment, anything where writing the spec is the work, and edits under about 20 lines.
- **A worker gets** building from a settled spec, known bugs, refactors and tests. Use a fresh worker for every order; it knows nothing you don't write down.
- **Every order says:** the goal, exact files, limits, what not to do, the exact command that proves it, and what to report back. Each hard limit comes with its way out: "if this fails after honest attempts, stop and report the numbers."
- **Review:** give the `reviewer` the target, context and severity scale, not your conclusions. The lead checks each finding against the code, fixes likely bugs and rare dangerous ones (lost data, security, money), and declines the rest with a one-line reason. Nothing is done until that's finished. Don't re-run a review just to get a nicer answer.
- **Models and cost:** no paid fast modes or direct-API providers unless KT asks.

The loop for every Chapter I change: producer picks the next item → builder makes it → playtester runs → reviewer → art or UX reviewer if the change is visible → main session reviews the diff and opens the PR → score it with `docs/merge-check.md` → merge at 90% or more under KT's standing OK, or hold it and ask her.

What none of them can do: hear the sound, play on a real phone, or decide how it should feel. That's KT (creative director) and Astra (words).

Role split after [Claude Code Game Studios](https://github.com/donchitos/claude-code-game-studios) (Donchitos, MIT). The prompts here are written for this repo; none of that project's text or code is copied.
