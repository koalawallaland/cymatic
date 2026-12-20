# Mushroom Trail: Voices review

Core loop: approach a singing cap, connect its sound with the shape it draws, step away and approach again. The room is not a puzzle gate: all notes are optional and collection is unique per cap. Mint makes a double wave, Lilac nested diamonds, and Amber three arcs. Muting does not suppress the glyph; reduced motion uses a stationary glyph. No samples or game assets were added.

- Playtesting method: [Liz Howard, game-playtesting](https://github.com/lizTheDeveloper/privacy-the-game/blob/main/.claude/skills/game-playtesting/SKILL.md), adapted to this project's actual public browser entry and isolated candidate.
- Art reference: Terence McKenna discussing visible language in [The Birth of a New Humanity](https://www.organism.earth/library/document/birth-of-a-new-humanity). Shapes are original and no speech is sampled.
- Release gate: normal auto-walk still collects all three notes and reaches the lounge; holding still does not retrigger; re-approach replays a note without adding to the count; Restart clears the lounge card and counters; Synth and Pops remain selectable. Compare glyphs with audio muted; confirm phone audio, legibility, camera movement and controls on physical iOS before release.
- Browser regression: serve the repo root, then run `node mall-world/tools/test-mushroom-voices.mjs`. Set `TRAIL_PHONE=1` for the touch/reduced-motion/Pops case; set `TRAIL_SCREENSHOT` for an optional capture. No production Site or Unreal changes are included.
