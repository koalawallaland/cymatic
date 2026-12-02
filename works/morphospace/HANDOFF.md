# MORPHOSPACE / 001 handoff

Entry point on GitHub Pages after deployment: desk microscope → Cell 3D → MORPHOSPACE / 001. The directory is served as static files and has no runtime dependencies. Cell 3D keeps its existing controls and assets.

- `index.html` contains the notebook, model assumptions, evidence ledger and research roadmap. Check the linked primary source, study population, intervention and endpoint when editing claims. Vendor material documents the vendor's description.
- `model.js` owns deterministic state transitions and versioned export metadata. Increment the model version when changing equations, defaults, geometry, event semantics or export interpretation.
- `notebook.js` owns playback, readouts, plots and exports. Sliders begin a fresh run with the displayed settings. Reset clears progress and events while retaining settings. The playback rate only changes wall-clock pacing.
- The JSON grid is row-major, starting at the top-left site. Replay from the initial uniform state with the exported parameters and apply each injury before advancing its recorded step. An injury at the final exported step changes the pending injury amplitude and has yet to affect voltage.
- Run `npm install --ignore-scripts --no-package-lock` and `npm test` from the repo root. To test in a browser, run `python3 -m http.server 8000` at the repo root, then open `/home.html`. Follow the microscope link, step and play/pause the model, change a parameter, and download both exports. Check mobile layout and keyboard navigation.
- GitHub Pages serves the published branch according to repository settings. Confirm a successful Pages deployment and open `/cymatic/works/morphospace/` on the published site after merging.

The reduced lattice has no calibration to living tissue. Keep BETSE comparisons, optical pipeline verification and clinical evidence explicitly scoped to their own endpoints.
