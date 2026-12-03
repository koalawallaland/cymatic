# Mall World — the one path (2 Dec 2026, evening)

## Why
KT played the beta: "It looks cool but it doesn't really feel like a game." Claude's read, which KT and Astra both agreed with: too many systems, each thin; a crowded screen; almost no sound; mostly placeholder words. Decision: **cut, don't add.** Astra: "We've been building an encyclopedia of mechanics rather than an experience. Let the player inhabit the world before asking them to understand it."

## The path
Morning → the event → limbo → hold one patch of ground with the instrument → the elevator that loops → stand still and it descends → the lower floor → the escalator → the exit that puts you back inside → a Book page. The workshop, the tooth, Chamber 019 and the cyberdeck come **after** this path.

## What was built
- **Quiet frame** (`review-engine/dream-quiet.js`, on by default). The screen is the world, one line of what is next, the use prompt, and the place name. Parked, not deleted: top bar, Insanity and field meters, signal panel, chat, drone mission, capsule dex, crystals and geodes, hailstones, Book toast. ☰ (top left) brings every control back and remembers the choice. On the path there are three faint buttons: ☰, pause (touch only), ♪ instrument, plus ▤ Book once the lower floor has been found.
- Resonance and Insanity still run underneath (Astra: express them through sound, architecture and behaviour, not meters).
- **Objective line**: "Restore the ground…" → "There is an elevator in the atrium. It was not there this morning." `[ph]` → nothing at all while in the elevator, lower floor or exit.
- **Astra's words** (final, in `DEPTHS_COPY`), first person:
  - Elevator presses: "I don't think we went anywhere." / "The number changed. The carpet didn't." / "Maybe it isn't waiting for a number."
  - Descent: "It was waiting for me to stop asking."
  - Lower floor: "Everything is the color of old honey. The stores are closed, but nothing has been put away. It smells like elementary school."
  - Escalator: "I've been going up for longer than the building is tall." Top: "Oh. An exit."
  - Exit: "I'm inside again." / "Maybe this is what outside looks like now." / "The door works. The world doesn't."
  - Payphone: "Someone takes a breath on the other end. I wait for my name." then "There isn't a cord."
  - Book pages: "A Floor Between Floors", "The Other Side of Inside".
- **Sound** (Astra's layers, synthesised with oscillators and filtered noise):
  | Layer | Synthesis | Behaviour |
  |---|---|---|
  | Electrical hum | 60 + 120 Hz sine | barely audible, constant |
  | Elevator motor | 110 Hz triangle sliding to 55 Hz | falls as the cabin moves |
  | Forgotten mall music | 220, 277, 330, 415 Hz soft sines | sparse, long decay |
  | Ventilation | filtered noise 180–650 Hz | slow irregular swells |
  | Escalator | 85 Hz hum + noise pulses | two rhythms that drift apart |
  | Payphone | 350 + 440 Hz, then noise 400–1800 Hz | dial tone into a breath |
  - Silence is an event: everything stops about 2 s into standing still, the cabin moves at 4.5 s, arrival 6 s later; layers return over about 10 s.
  - At the exit the music is cut mid-note and resumes at the same point about 2 s after you are back inside.
- Astra's guidance to keep: nostalgic before threatening ("somewhere you remember visiting as a child, but couldn't possibly locate again"); no new systems, no exposition dump, no jumpscares, no reward notifications; "Make the player miss the morning."

## Where it is
- Beta (deployed, commit 842ff00 on main): koalawallaland.github.io/cymatic/mall-world-beta/ — this also carries the game-feel work (walking, 8-bit/3D cycling, sequences, cyberdeck), so PR #128 is now redundant.
- Branch `feat/mall-world-one-path` (commit 76f95e5), draft PR #130, on top of `feat/mall-world-game-feel` and PR #122. **Nothing merged; KT plays first.**

## Tested / not tested
- Headless playthrough extended to the quiet frame; all checks pass, no script errors. Looked at on desktop and phone sizes.
- **Sound was checked by its state only, not heard.** Levels need KT's ears.
- Not played on a real device.

## Open
- Astra still to rewrite: the objective lines and the three 8-bit sequences.
- The ground objective says "(K)" on phones, where the button is ♪.
- Reference parked (KT, 2 Dec): Tetragonula stingless-bee comb grows in spirals by the same rules as crystal and nacre growth (Cardoso et al., J. R. Soc. Interface, 2020; REAL). Candidate use with no new system: the shape healed ground grows in.
- After KT plays: fix what she reports, then carry the path into Roblox CRYNET.