# GENESIS / 0.2
A public computational genetics research workbench within Cymatic Microlab.

- `index.html` / `app.js` / `style.css`: visual research portal with actual pilot aggregates, gene explorer, literature-based comparative panel and local model-score calculator.
- `pilot.json`: real aggregate results with source checksums. No personal or per-cell data.
- `analyze.py`: reproducible public GEO secondary analysis; Python 3.11+, NumPy.
- `validation-preflight.json` / `validation_preflight.py`: independent-cohort metadata profiling (58,823 cells).
- `validation.json`, `validation_analysis.py`, `validation.js`: independent-cohort expression analysis and interactive timecourse, 12 public 10x archives and 27,908 annotated keratinocytes. Reproduce with `python validation_analysis.py --download` (Python 3.11+, NumPy, SciPy; ~740 MiB archives).
- `protocol.md`: study design, methodological limits, sources, replication acceptance gates.
- `private-genome.html`: separate offline, streaming file inspector; no website uploads, no identifiers committed, no clinical annotation.
- `test-unit.cjs`: Node 20+ logic tests with mocked DOM, synthetic genome-format fixtures.
- `test-browser.cjs`: optional real-browser test (requires Playwright and installed Chromium; optionally set CHROME_PATH). The present environment lacked an executable browser, so rendering/device verification remains pending.

Run `python analyze.py --download --out pilot.json` and `node test-unit.cjs`. Serve locally with `python -m http.server 8765`. In a separate offline browser, open the downloaded genome inspector as a local file. CellGemma inference, statistically powered replication, independently verified cell-type calls, orthology analysis, and molecular annotation are research milestones—not features purported to be complete.
