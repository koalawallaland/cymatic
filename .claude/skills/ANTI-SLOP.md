# Anti-slop skills

Added 2026-12-17 from the "10 repos that killed AI slop" list KT found. Each folder is a copy of the upstream skill as of that date, with its license saved as `LICENSE.upstream`. Update by re-copying from upstream; don't edit them in place.

| Skill folder(s) | For | Upstream | License |
|---|---|---|---|
| `taste-skill` (name: design-taste-frontend) | UI art direction, reference images, browser check | github.com/Leonxlnx/taste-skill | MIT |
| `impeccable` | design, critique, audit, polish, animate a frontend | github.com/pbakaus/impeccable | Apache-2.0 |
| `humanizer` | strip AI tells from writing | github.com/blader/humanizer | MIT |
| `hallmark` | new pages that look designed, not generated | github.com/Nutlope/hallmark | MIT |
| `stop-slop` | remove AI patterns from prose | github.com/hardikpandya/stop-slop | MIT |
| `no-ai-slop` | sharper writing that keeps the writer's voice | github.com/petergyang/no-ai-slop | MIT |
| `antislop`, `antislop-ui`, `antislop-code`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, `antislop-pixel` | rules against generic UI, copy and code | github.com/miqdadbadjuber/anti-slop | MIT |
| `avoid-ai-writing`, `avoid-ai-writing-router`, `ai-writing-detector`, `false-positive-reviewer`, `file-edit-in-place`, `preservation-verifier`, `voice-preserving-rewriter` | audit and rewrite AI-isms | github.com/conorbronsdon/avoid-ai-writing | MIT |

Not copied:
- **Frontend Design by Anthropic**: already installed as the `frontend-design` plugin.
- **Antislop Sampler** (github.com/sam-paech/antislop-sampler): a Python sampler for running local models, not a Claude skill, so it can't plug into Claude.

Notes: `impeccable`'s engine binary isn't in the repo; its launcher fetches it from pbakaus/impeccable GitHub releases the first time a session runs it. `antislop-pixel` needs Python packages from its `requirements.txt` when used. Mall World work still follows `threejs-game-director` first; these are for pages, copy and UI.
