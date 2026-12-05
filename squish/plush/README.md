# SQUISH! Plush Shop

The landing page of `squish/`. Hug a plush to earn hearts, swipe to spin it round,
and adopt every friend into your plush pile. Built for tapping on an iPad.

- `plush-data.js`: the plush on the shelves (name, price in hearts, what they say).
- `plush.js`, `plush.css`: the shop. Saves to `localStorage` under `squish-plush-v1`.
- `art/<id>-0..3.webp`: front, three-quarter, side and back views of each plush.
- `tools/cut.py`: turns a turnaround sheet into those four views:
  `python3 tools/cut.py sheet.png koala` (needs numpy, scipy and Pillow).

## Art credits

The plush art was made with Canva’s AI image tool from KT’s own characters (her avatar,
the koalawallaland koala, Boba her Samoyed, and Sunny from the SQUISH! store).
Sounds are synthesized with ZzFX and the confetti is canvas-confetti; see
`../vendor/THIRD-PARTY-LICENSES.txt`.

## Adding a plush

1. Make a turnaround sheet: four views in a row on a plain light background.
2. `python3 tools/cut.py sheet.png <id>`
3. Add an entry to `PLUSH` in `plush-data.js`, then bump the `?v=` keys in `../index.html`.

## Plush Delivery (`../delivery/`)

A holiday driving game: a holo hot pink mini open truck (Cybertruck-style roll bars,
a red Christmas bow on the tailgate) loads plush at the shop's pink pad and drives
them to six snowy houses. Each delivery adds 2 hearts to the same save as the shop,
plus 5 for finishing a round. Drag to steer, tap a spot or a house to drive there,
honk with the horn button. Built with three.js; no model or texture files.
