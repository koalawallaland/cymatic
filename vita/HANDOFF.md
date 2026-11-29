# VITA / Chamber 019 — living handoff
Updated 2026-11-29

## Current state
VITA folio at vita/index.html, commit 4f1774181f4a149a563590882ede2c4c6f98ef5d. Synthetic waveform and CSV export implemented; browser and Pages deployment not verified. No physical sensor connected. Existing desk untouched. Original talking box location not verified.

## Scope
Keep biomedical research separate from historical séance instruments. Shared recording infrastructure only. Preserve existing desk, shrine and locked vault. No private user information in public repository.

## Sources
- https://patents.google.com/patent/US20170330438A1/en
- https://patents.google.com/patent/US11119072B2/en
- https://technology.nasa.gov/patent/LAR-TOPS-315
- https://www.dongascience.com/en/news/7023
- https://patents.google.com/patent/US446054A/en
Verify inventor names, dates, legal status and performance claims directly against records before expanding.

## Implementation sequence
1. Inspect repository tree and locate original talking box, EVP, oracle and vault assets. Reuse rather than duplicate. Verify live VITA route and test mobile controls and CSV.
2. Build shared sensor adapter with explicit permission and unavailable states. Browser microphone via getUserMedia, motion via DeviceMotionEvent where supported; external EMF, Geiger and optical devices require documented hardware bridge. Never substitute simulated values silently.
3. Record UTC and monotonic time, source ID, units, sample rate, calibration, quality flags and provenance (measured/synthetic/generated). Missing samples remain null. Export local session JSON/CSV; no automatic upload of audio or physiology.
4. Chamber 019: Victorian black lacquer, lilac velvet, iridescent glass, chartreuse instrumentation. Physical objects open controls. Talking box modes: licensed radio stream if available, random phonemes, generated speech; label each. EVP recording and spectrogram, optical teaching model, touch planchette, historical archive. No claims of spirit detection.
5. Test keyboard, touch, reduced motion, permission denial, stop/release microphone, offline behavior, export and no regressions. Add desk entry only after locating actual layout and confirming safe integration.

## Acceptance criteria
No fake live data; no autoplay microphone; no medical diagnostic claims; no unsupported provenance; no regression to existing rooms. Log commit, tests actually run, known limitations and next action here after every implementation slice.
