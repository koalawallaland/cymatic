# Cymatic Research Room
A local-first research environment linking LUX, Oracle SK–01, Cymatic field, Eikonal, and the Bentov Resonance Laboratory. The related QPL, Generative Geometry, Relational Field, Optical 4RT, Perception Rooms, and Field Notes are linked for navigation.

## Reproduce an experiment
1. Create or select a session, predefine a hypothesis and a matched control.
2. Set a reference (55–1700 Hz, 1–8 partials), or explicitly share an eligible LUX median-F0 estimate. A reference is a numerical tuning context, not a transfer of the original recording.
3. Apply the reference from an instrument's dock. Oracle accepts 110–880 Hz and rounds to nearest integer; Cymatic field accepts 80–1400 Hz in slider mode. LUX generates a synthetic harmonic sample; Eikonal maps frequency to integer modes with the formula in research-session.js. This latter mapping is a design convention, not physical conversion.
4. Capture each instrument explicitly. Records distinguish measured estimates, synthesized signals, model computations, settings, mixed/observational snapshots. Oracle peak is an FFT peak, not F0. Cymatic field frequency is a displayed, potentially held/smoothed value. Eikonal includes a replay recipe.
5. Compare records only with matching metric names, units and method identifiers. Inspect assumptions, conditions and evidence class. The ledger is descriptive and not a statistical significance test.
6. Export JSON. Import creates copies rather than replacing existing sessions. The archive resides in same-origin browser localStorage (20 sessions, 240 captures/session, 3.6 MB). There is no server or account sync. Original audio and transcriptions remain in their original instrument, not the ledger. No mic access or sound begins automatically.

## Bench
The waveform uses a harmonic sum with 1/n partial weights. Phase geometry and 2D scalar FFT reuse Eikonal's math functions, with a circular aperture, 128 × 128 samples, log intensity, and no calibration. The optical archive images are existing Cymatic Studio works. The visuals are illustrations of the computed settings, not empirical proof of light language, semantic equivalences, or a universal lexicon.

## Tests
`node --test tests/research-session.test.mjs`
