# CRYNET / World Observatory — Planetary ECG
Added 2026-11-30 to the existing World Observatory map (not a separate deployment).

- **Schumann resonance:** Schumann Monitor public widget snapshot, sourced from digitized Tomsk SOS70 observatory readings. The collector stores numerical facts with source timestamps and preserves the latest valid observation on interruption. The public widget independently refreshes every minute; it may switch to Cumiana's second-mode reading, which is not F1.
- **Scheduled collection:** `.github/workflows/planetary-ecg.yml` checks at :17 and :47 UTC; each unique observation timestamp is retained, up to 168 records. The browser tries the public endpoint, current raw repository cache, and Pages cache; it checks every 5 minutes.
- **Data context:** NOAA SWPC Kp and GOES X-ray flux; NOAA solar wind and IMF Bz summaries; USGS previous-day earthquake report counts. Existing map overlays remain unchanged.
- **Source links:** SOS70 frequency, amplitude, Q charts; Cumiana ELF/VLF station; HeartMath GCMS magnetometer power. These are linked, not rehosted.
- No simulated current numbers, no inference of a causal relationship between data streams, no earthquake predictions. Source availability and observation timestamp are distinct from the time of page refresh. Frequency trend is not a raw EM waveform. Historical gaps remain unfilled.
- UI entry: `observatory/map.html` → Planetary ECG dock (or open `observatory/planetary-ecg.html` directly). The dock is usable from the desk’s embedded world map.

## Glance view / exploratory anomaly review (2026-11-30)
The redesigned Earth Pulse interface prioritizes the strongest 24h USGS event, source age, current geomagnetic and solar thresholds, and F1 change from the previous sample. Color and emoji labels always include plain text. A provisional F1 screen learns a station/time-matched median and median absolute deviation from at least 14 observations across five days, with two consecutive same-direction departures required. This is an exploratory review cue only, not proof of a global anomaly. Numeric amplitude is not available; direct source plots and independent stations remain linked. No automatic causation or predictions.
