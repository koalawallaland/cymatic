# EIKONAL / Optical 4RT Vol. II

A local-first companion to `../optical-midi/` (KT's original SERAPH instrument and sticker archive). No external assets are required beyond the existing archive and shared stylesheet. There is no server, account, audio, analytics, or fabricated measurement. Motion is deliberately disabled initially, and a visibility change stops motion.

## The seven plates
- Cloak: ideal radial coordinate mapping; paths in virtual space are mapped into an annulus. It is not an electromagnetic field solver.
- Index sketch: isotropic eikonal equation, approximate first-order upwind fast sweeping on an 81×57 grid, S=0 at the left plane; contours and backward gradient traces. Paint Gaussian additions to dimensionless index. Finite discretization, no full-wave amplitude/diffraction.
- Moiré and op-art: original geometric art, not optical measurements.
- Hidden depth: deterministic texture with variable horizontal repetition; parallel-view heart disparity, optional depth reveal.
- Cymatic hologram: phase-only circular aperture, 128×128 FFT; shifted log-intensity central far-field view, adjustable zoom. Grayscale export encodes phase −π…π in 0…255; it is not a calibrated device-specific hologram.
- Caustic: thin-phase paraxial ray approximation, normalized screen-ray histogram, no physical units.

PNG captures the displayed computational plate; SVG captures the ideal cloak lines; JSON carries the selected mode and local settings. Import validates mode/version and clamps parameter ranges. A local collection retains up to 12 snapshots, each with its recipe.

Original source: `index.html`, `style.css`, `lab.js`, `math.js`. No build step. Run `node --test tests/eikonal.test.mjs` from the repo root; `npm test` covers the complete suite. Serve the repo with a simple HTTP server for browser module testing.

The original Optical 4RT and QPL–01 remain independently usable. KT's SERAPH plates and Joey's Wildstyle are credited as existing work.
