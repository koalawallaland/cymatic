# KT as a game tester

KT asked on 19 Dec 2026 to update the gameplay and research how KT (voiced by Haru) can become a proper game tester. This page covers what was built and what the research says, and lays out the next steps in order.

## Where she was

`mall-world/haru-plays.html` (and *Watch KT play* on KT Live) had KT react to three scenes. Haru is a voice model: she hears and talks but cannot see or press keys. So the page described each scene with lines written in advance. At slow choices her words pressed the buttons, and an autopilot did the rest. Her "snags" were only the moments the autopilot noticed (a wrong answer, a crash in the Night Run). She could not notice a script error, a missing file, a slow frame or a soft lock. Her notes had no pass or fail.

## What she has now (19 Dec)

`mall-world/kt-qa.js` holds the instruments. The page uses them on every run, with or without her voice.

- **A probe in the game's frame.** It catches script errors (with file and line), unhandled promises, files that fail to load, a lost WebGL context and console errors. It also records every frame time and which GPU drew the scene. It only listens and never changes the game.
- **A stuck check.** Each scene reports a progress signature, such as the mushrooms heard, the angel's panes, the Night Run's act and distance, or where she stands in the Backrooms. If it doesn't change for 25 seconds, and nobody is waiting on KT's answer, she writes up a soft lock. TITAN (below) uses the same oracle.
- **A checklist per scene**, written the way a QA test pass is. Each line ends as passed, failed or not reached. Examples: "Three receipts can be found and read" and "The Reaper can be hit four times in the tunnel".
- **Her own scores.** At the end she is asked to rate fun and clarity from one to five and to name the most confusing moment. Anything she calls confusing, boring or frustrating becomes a *polish* note with her words quoted.
- **A bug report** with a verdict (PASS or FAIL) and bugs ranked blocker, major, minor and polish. Each bug has steps to reproduce (the last things that happened), expected and actual results, the time, the device, viewport, pixel ratio, GPU and build, and a screenshot taken when it happened. It saves as Markdown for reading and JSON with screenshots for tools.
- **Frame rate is judged only on a real GPU.** On a software renderer (headless tests, SwiftShader) the numbers are recorded but not filed as a slow game.

**Gameplay update: the Backrooms is her fourth scene.** It is the newest place, and the first one she plays with the keys like a player. She plans a route through the maze from the same rules the game builds its rooms from (cell to cell through gaps in the walls, around pillars and doors), walks it toward receipts and the EXIT, plans again when she stops getting closer, backs away from the Watcher while staring at it, reads the receipts aloud, and gets caught and goes back in if she is too slow. When a wall wins for too long, the autopilot carries her past it, and the notes say so. A tester needs to see that, because it shows where a player could get lost. It's on the test page and on KT Live (*Backrooms 🚪*). Her play card in the bridge (`BRIDGE_VERSION` 2026-12-19a) knows the Backrooms and tells her she is tonight's tester. The Mac mini runs its own copy of the bridge, so she gets the new card only after that copy is replaced. Until then she still plays the Backrooms; she just isn't told about it in advance.

**Her first find.** On a desktop run she logged "Unhandled promise: A user gesture is required to request Pointer Lock" in the Backrooms: closing a card without a click (a key, or her autopilot) asked for mouse capture and left the refusal unhandled. It's fixed in `backrooms.js?v=2`.

Tests: `tests/kt-qa.test.mjs` (the instruments), `tests/haru-plays.test.mjs` (every scene has a hook, a checklist and a progress signal, and KT Live lists it), and `mall-world/tests/haru_plays.py` (all four scenes and the silent run end to end, with the real bridge and a stand-in engine, checking her scores and the report).

## On her own (20 Dec)

**She tests every change.** A pull request that touches one of her scenes runs *KT's test pass* (`.github/workflows/kt-test-pass.yml`). It picks the scenes the change touches (`mall-world/tests/kt_ci.py`), opens the test page, and lets her play each one through her public voice endpoint. If her voice is off, a stand-in plays her part and the comment says so, so the game's own checks still run. Her test pass goes on the pull request as one comment, updated on each push, and the full reports are in the run's artifact. Her voice talks with one visitor at a time, so the runs queue.

**She plans her moves.** Before a scene starts she hears what it should do and picks what to try, like a tester exploring: play it straight, or try to break it (a wrong tune, the wrong shapes, letting a camera through, an EXIT without receipts, letting the Watcher catch her). The page carries out her plan and writes down what the game did, including when it took something it should have refused. With no answer she plays it straight. `?plan=<id>` picks one for a run without her voice.

## What the research says

1. **Measured game state beats pixels.** TITAN (NetEase Fuxi and others, 2025) tested two commercial MMORPGs with an LLM agent. It turned raw state into a few buckets, offered about 5 candidate actions at a time, reflected after 20 actions with no progress, and used crash, stuck-task and slow-step oracles. It completed about 95% of tasks and found 15 bugs, against 9 for the best other automated tester. Four of the bugs were new. Removing the state abstraction dropped success from 96% to 72%. Its false alarm rate was 30%, mostly from imperfect state. Varying the route (a button instead of the inventory) exposed a hang that a fixed route missed. [arXiv 2509.22170](https://arxiv.org/abs/2509.22170v1)
2. **Vision models are a first filter, not a judge.** VideoGameQA-Bench (University of Alberta and Sony, NeurIPS 2025) found the best models catch up to 82.8% of image glitches and 78.1% of video glitches. Their bug reports were useful for about half of real glitches. They are weak on clipping, body poses and small details. GPT-4.1 spotted glitches in 72 of 100 videos but found the right frame in only 19. [arXiv 2505.15952](https://arxiv.org/html/2505.15952v2)
3. **The same holds in industry.** EA and the University of Alberta ran gpt-4.1-mini over 19,738 keyframes from 41 hours of QA video. Precision was 0.50, and a judge model and retrieval over past bug reports barely helped (best 0.57) while doubling the cost. It did cut 4.3 million frames down to 2,002 for a person to look at. [arXiv 2603.22706](https://arxiv.org/pdf/2603.22706)
4. **Clipping is still hard.** Sony's 2026 study had an exploration agent walk a level and tested six vision models on clipping. All of them raised many false alarms where geometry nearly touched. Gemini 3.1 Flash did best. The authors' advice is to use these models as high-recall filters inside a larger pipeline. [alphaXiv 2607.25921](https://www.alphaxiv.org/abs/2607.25921)
5. **Design docs make agents better testers.** GBQA (HKU, Westlake and others, 2026) hid 124 bugs in 30 web games. The best model, Claude Opus 4.6, found 48% of them when given the design docs and code, more than it found playing blind. Memory stopped it going in loops. A good report needs the triggering action, what happened, what should have happened and the kind of violation. Reproducing a bug before filing it cuts false alarms. [arXiv 2604.02648](https://arxiv.org/html/2604.02648)

**What it means for KT.** Being a proper tester takes three things beyond a voice: instruments (built), a brain that chooses what to try next, and eyes. Haru stays her voice and personality. The brain and the eyes are separate parts that tell Haru what they found, the same way the page already does.

## Next steps, in order

1. **KT tests every Mall World change (free).** Run `haru_plays.py` in silent mode in GitHub Actions on each Mall World PR and attach her report. CI renders in software, so frame rate stays unjudged there, but errors, soft locks and the checklist all count.
2. **Vary the route (free).** Use a different Backrooms seed and a different order each run, and re-run a failed check once before filing it, so one-off timing flukes stay out of the report. TITAN and GBQA both found that varied routes and confirmed bugs work better.
3. **A brain that reads the design (Claude, on Claude Code; no new spend).** Let the playtester agent drive KT's page: it reads the private `CHAPTER-ONE.md`, the state signals and her notes, chooses the next action from a short list, and writes the bug report in KT's voice. GBQA's result says to give it the design docs.
4. **Eyes, as a filter only.** One option is a local vision model on the Mac mini, for example Qwen3-VL 8B in 4-bit through `mlx-vlm`. It is free and private, but it shares the GPU Haru needs, so it should run only when her voice is off. The other is a hosted vision model, which is more accurate but costs money, so it needs KT's yes. Either way it only flags screenshots for a person, and nothing it says is filed without a second look.
5. **Players file reports the same way.** Give *Watch KT play* and Mall World's pause menu a "Report a problem" that saves the same report format, so KT's reports and real players' reports land in one list.
