# The team

Subagents for this repo. The main session (Opus) plans, decides with KT, commits and opens PRs; these do scoped work and report back. They run only when a session calls them; nothing here runs on its own.

| Agent | Role | Writes to |
|---|---|---|
| `producer` | Sorts ideas, bugs and PRs into the Chapter I list, the parking lot or a question for KT | planning docs only |
| `playtester` | Plays Chapter I headless at phone and desktop sizes, screenshots each beat, ranks problems | screenshots and reports, never the game |
| `art-reviewer` | Judges screenshots against the art direction, cheapest fixes first | nothing (read-only) |
| `ux-reviewer` | Phone, iPad and accessibility review of screens and HUD | nothing (read-only) |
| `builder` | Makes one scoped change and proves it with tests | game files, no commits |

The loop for every Chapter I change: producer picks the next item → builder makes it → playtester runs → art or UX reviewer if the change is visible → main session reviews the diff and opens the PR → KT says merge.

What none of them can do: hear the sound, play on a real phone, or decide how it should feel. That's KT (creative director) and Astra (words).

Role split after [Claude Code Game Studios](https://github.com/donchitos/claude-code-game-studios) (Donchitos, MIT). The prompts here are written for this repo; none of that project's text or code is copied.
