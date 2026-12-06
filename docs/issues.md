# Known issues (newest first)

- 2026-12-05 · `tests/wall.test.mjs` fails in a fresh sandbox clone (`@electric-sql/pglite` not installed); unrelated to the desk.
- 2026-12-05 · transformers.js photo stencil: the AI path (background removal) can't be tested in the sandbox (Hugging Face Hub blocked); only the plain-threshold fallback is tested.
- 2026-12-05 · postprocessing on phones is untested on a real device; it turns itself off after ~3 s of slow frames. `?fx=0` forces it off.
- 2026-12-05 · Companion drones are small in footage; they read mostly through their dialogue boxes.
- 2026-12-05 · `mall-world/tests/preview.py` waits for `#enter` and fails on main (pre-existing).
- Instagram links can't be opened by the web reader; ask KT for a screenshot or the caption.
