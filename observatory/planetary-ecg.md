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


## Case 900 · Quarter-hour spectrogram pattern (reviewed 2026-12-03)

**Status:** Unresolved chart-level anomaly; no demonstrated global field anomaly, forecast, or evidence of spiritual/biological causation.

### Observation ledger (UTC)

- Nov 23–24: [public monitoring report, Nov 23](https://www.patreon.com/AscensionDiaries/posts/tomsk-schumann-176153747) and [Nov 24](https://www.patreon.com/AscensionDiaries/posts/tomsk-schumann-176263092) describe prominent bursts, with no corresponding Cumiana spike reported.
- Nov 27: [public report](https://www.patreon.com/AscensionDiaries/posts/tomsk-elf-pulse-176537717) describes an 08:03–08:18 UTC burst; no match reported at Cumiana.
- Nov 27 23:00 through Nov 30 05:00: exploratory image-brightness timing analysis from a [Tomsk archive image](https://schumannresonance.today/schumann-images/schumann-2026-11-30-0600-1796018704600.png) and [15 Cumiana archived panels](https://schumann-resonance.org/category/cumiana/). The strongest column repeatedly occurred at one 3-minute phase within a 15-minute cycle at Tomsk, not at Cumiana.
- Nov 30: earlier quarter-hour phase locking weakened. A [separate prolonged burst](https://www.patreon.com/AscensionDiaries/posts/tomsk-elf-monday-176823140) beginning 09:50 UTC was reported at both stations by one publisher; this is distinct from the earlier phase-locked pattern.
- Dec 1: abrupt reduction in Tomsk chart brightness near 06:00–06:15 UTC. A [public report](https://www.patreon.com/AscensionDiaries/posts/tomsk-quieting-176995916) notes the chart still updated; gain/sensor change remains a possible explanation. [ResonanceOne](https://resonanceone.app/schumann-resonance-today) separately reported no new usable numerical reading after 07:00 UTC. Chart refresh and numerical collector availability are not interchangeable.
- Dec 2: [public report](https://www.patreon.com/AscensionDiaries/posts/tomsk-elf-dec-2-177025894) describes a fresh 10:40 UTC burst with a peak around 11:00. The available Cumiana comparison ended at 10:50, so it does **not** rule out a later match. No sustained return of the earlier quarter-hour pattern was demonstrated.

### Exploratory reproducible method

| Window / station | Brightest 3-min phase count | Fraction |
| --- | ---: | ---: |
| Tomsk, Nov 27 23:00–Nov 30 05:00 UTC (54 h) | 185/216 | 85.6% |
| Tomsk, Nov 24–25 baseline | 46/192 | 24.0% |
| Cumiana, matched 54 h | 48/216 | 22.2% |

Nominal fraction for five equally represented phases: 20%; this is a descriptive benchmark, not a significance test. For Tomsk's 1540×460 RGB image, chart x=60:1500, y=40:420 (1–39 Hz), 20 pixels/hour; use BT.709 luminance, subtract a 21-pixel horizontal per-row median filter, clip residuals to −30…45, average over frequency rows, group columns into five 3-minute bins, and take each cycle's brightest phase. For Italy use the last 4 hours of each 8-hour panel, broad 3–40 Hz crop, 95-pixel horizontal median background, mask printed vertical grid lines, resample to 3-minute bins, and compare on UTC. Representative [Cumiana panel](https://schumann-resonance.org/wp-content/uploads/2026/11/last-geomar2026-11-29_09-02.jpg). Phase selection and preprocessing are exploratory, with differing sensors, palettes and local noise; chart brightness is not physical amplitude, field coherence, or a probability of causation. Reposts of the same Tomsk image count as one source, not independent detections.

**Candidate to check:** The [Tomsk measurement method](https://sos70.ru/?page_id=43) aggregates spectra over 3 minutes. The [TOMION ionogram documentation](https://sos70.ru/?page_id=51) describes 15-minute ionograms and pulsed radio sounding; scheduled station equipment, processing cadence, local interference and gain changes merit review. No operating log or coupling measurement was obtained, so the timing match does not establish a cause. The [station chart guide](https://sos70.ru/) identifies black vertical bars as missing records, not disappearance of Earth's resonances. Need raw calibrated ELF time series, aligned independent station records, and equipment logs to test a physical explanation.

### Woo Woo Chatter · thematic public-content sample

The collapsible popup on Earth Pulse is an editorial snapshot, not live chat. Nine selected items reviewed Dec 3; tags overlap; counts are item counts, not unique people or the prevalence of belief. No personal monitoring, private feeds, or invented messages.

| Theme | Selected items | Window | Why it may recur (interpretive hypothesis) |
| --- | ---: | --- | --- |
| Awakening/veil language | 3 | Nov 2–24 + undated screenshot | Shared metaphors, social reinforcement, reposting |
| Pattern watching | 3 | Nov 27–Dec 2 | Distinctive visual repetition; one publisher across these three items |
| Missing data/blackouts | 2 | Early Nov–Dec 2 | Uncertain station availability invites technical questions and speculation |
| Physical sensations | 2 | Nov 2–26/27 | Anecdotes and temporal associations; no established causal connection |

Source ledger: [Reddit r/starseeds, Nov 2–4](https://www.reddit.com/r/starseeds/comments/1xmam9e/anyone_feeling_this/); [Reddit r/conspiracy early Nov](https://www.reddit.com/r/conspiracy/comments/1xrq5lq/schumann_resonance_is_off_since_november_2nd/) (exact date uncertain); [Sunny's Journal, Nov 24](https://sunnysjournal.com/2026/11/24/happy-beaver-supermoon-drue86/); [Reddit r/Experiencers, Nov 26/27 digest](https://news.sim4ai.com/news/reddit-2026-11-27/) (original access limited); Ascension Diaries [Nov 27](https://www.patreon.com/AscensionDiaries/posts/tomsk-elf-pulse-176537717), [Nov 30](https://www.patreon.com/AscensionDiaries/posts/tomsk-elf-monday-176823140), [Dec 2 quieting](https://www.patreon.com/AscensionDiaries/posts/tomsk-quieting-176995916), [Dec 2 burst](https://www.patreon.com/AscensionDiaries/posts/tomsk-elf-dec-2-177025894); [Threads shared post](https://www.threads.com/share/BAYvWUxb58) (supplied screenshot with Instagram watermark; underlying reel, comments and exact post date unverified). TikTok access blocked; no verified posts or private accounts included. Paraphrases are attributed to their sources, not asserted as observations.

### Visual heartbeat

The primary resonance tile maps the latest independently timestamped F1 measurement to a gentle visual heartbeat, with one visual beat per ten resonance cycles (period = 10/F1 seconds). The cadence recalculates when the source supplies a new valid F1 record. The trace shape is stylized, not a captured waveform, actual planetary BPM, amplitude, or instantaneous phase. A heartbeat is permitted only when the collector has confirmed a current provider response, the observation is less than 75 minutes old, and the provider check is less than 45 minutes old. The actual collector verification timestamp is persisted independently from observation time; a browser cache read cannot renew it. Stored or stale estimates cannot animate the heartbeat. The map dock follows the same rule. The provider widget displays its own latest readings (including a separately labeled alternate station if applicable) but its cross-origin snapshot API cannot be read directly by the static page. GitHub scheduled workflows are best-effort; although configured every 15 minutes, actual runs were about daily when checked Dec 4. Accordingly the numeric F1 and visual heartbeat may be held even while the provider widget has newer measurements. A reliable server-side relay would be needed for uninterrupted numerical updates. No raw waveform is claimed.


### Live instrument connections · December 4, 2026

Six tiles with separate observation times, age and data availability. Browser checks every 60 seconds and updates age every 15 seconds; this is not the same as measurement cadence. NOAA's [minute-updated estimated Kp](https://services.swpc.noaa.gov/json/planetary_k_index_1m.json), [GOES X-rays](https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json), [solar wind proton speed](https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json), and [interplanetary Bz/Bt](https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json) are distinct direct JSON feeds; the [USGS all-day catalog](https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson) provides the latest catalog generation time and individual event times. Kp and GOES are stale after 10 minutes, wind and IMF after 15, catalog after 10. All feeds can retain their last observation when disconnected but are explicitly non-current. Kp chart now shows the last six hours of preliminary minute-updated estimates. Tomsk amplitude, quality factor, frequency plots and spectrogram load directly from SOS70 when expanded, with their own printed timestamps; the page does not infer calibrated numbers from chart color. Social commentary remains a separately dated public-content sample, not instrument data.
