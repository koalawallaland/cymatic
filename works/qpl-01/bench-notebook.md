# QPL–01 / Cymatic Studio
## Quartz • Plasma • Electricity — bench notebook and implementation handoff
**Revision A • 4 December 2026**  
Research status: design and software prototype. No hardware readings have been collected or claimed.

### 01 — Instrument intent
Measure and compare electrical charge, motion, frequency, temperature, humidity and optical emission in controlled trials. Use a white Discovery coil-style plasma globe as an independent, enclosed optical source. The requested mirror-chrome rings are a **digital material design**, not an instruction to add conductive trim to a functioning lamp. Keep the real globe in its original enclosure, unmodified, on a hard non-metal surface, with its provided adapter and manufacturer-required clearances. Unplug when not in use. Keep children and pets away. No exposed high-voltage circuitry, metal against the globe, conductive paint, foil, external electrodes, improvised power supplies, or solvent/heat modifications. Use remote viewing if sensitive to pulsing light. Do not use the globe as a source of experimental current for other equipment.

### 02 — Hardware architecture (first pass)
| Channel | Initial equipment | Result | Limitation |
|---|---|---|---|
| Optical | Sealed commercial Discovery plasma globe, freestanding transmission grating/spectroscope, phone camera kept at safe distance | RGB-derived relative spectrum | Requires wavelength reference, dark/background control and nonsaturated exposure; no chemical ID without comparison |
| Acoustic | Existing phone/computer microphone | Dominant FFT bin and relative level | Not a vibration accelerometer, EMF meter or calibrated SPL meter |
| Charge | Purchased electroded quartz force sensor, compatible high-impedance charge amplifier/electrometer, rated fixture | pC or calibrated output mV | Typical quartz coefficient is only a few pC/N; raw crystal orientation, contact charge and wiring noise matter |
| Reference | Glass specimen; commercially rated piezo disc sensor | Negative and positive controls | Not all piezo devices are quartz; use rated measurement interfaces and input protection |
| Frequency | Low-voltage quartz oscillator module, counter with independent stable timebase | Hz and drift in ppm | Accuracy and gate time set effective resolution; never treat rounding as precision |
| Environment | Temperature and humidity sensor, independent of globe; manual readout or USB serial | °C and %RH | Record sensor model and calibration |
| QCM (later) | Validated low-voltage 5 MHz AT-cut quartz microbalance hardware, separate reference crystal, readout and fixture | Frequency shift and model-based areal mass | Requires rigid thin film approximation and calibrated effective area |

Start with what you already own (phone, laptop, lamp). The charge and QCM channels require real external instrumentation, not phone-only substitutions. Hardware has not been procured or electrically integrated.

### 03 — Minimal workflow
1. Keep the lamp unmodified and independent of the sensing hardware. With the globe off, collect environmental and acoustic baselines; then repeat optical observations with globe on without moving the phone closer than permitted by the instructions.
2. Open **QPL-01.html**. It is self-contained: no account, network library, third-party JavaScript or server required for manual logs, calculations and image upload. Browser microphone/serial permissions may need a secure context.
3. To use desktop live features: put the HTML file in a dedicated folder, open Terminal in that folder and run `python3 -m http.server 8765 --bind 127.0.0.1`. In a modern desktop browser visit `http://localhost:8765/QPL-01.html`. Stop the server with Ctrl+C. On iPhone, the HTML can be used in a compatible browser; microphone access may require HTTPS. Web Serial is generally a desktop Chromium feature; do not expect it on iOS.
4. Enter a descriptive trial label; select the physical channel and enter a reading from your actual instrument. Export CSV frequently. Local storage behavior varies by browser, especially direct file opening; the rolling log caps at 5,000 entries.
5. Optionally connect a separate, rated low-voltage instrument's serial interface through desktop Chromium, sending documented JSON records at roughly 1–5 readings/s. No controls or commands are sent to hardware.

### 04 — Protocol P1: stress-to-charge
**Hypothesis:** Under reproducible loading, appropriately oriented crystalline quartz produces a force-correlated electrical response differing from glass.
- Pre-register load conditions, safe mechanical rating, acquisition time and comparison criterion. Use a rated sensor/fixture; do not strike or fracture rocks.
- Collect a no-load stationary baseline for the quartz sensor, piezo reference and glass control with matched wiring/geometry. Record ambient temperature and humidity.
- Apply gentle, known force using a rated setup; record load and release peaks. Ten or more randomized repeat trials per condition is a useful initial feasibility sample; increase after estimating variance. Record force separately if measured.
- A repeated sign reversal between load and release is consistent with piezoelectric response, but cable movement, contact electrification and amplifier saturation also need exclusion. Do not make a material identification from a single impulse.
- Compare median, variability and baseline noise. Report non-detections and measurement resolution. Repeat on another day.

### 05 — Protocol P2: optical emission
**Hypothesis:** Under the same optical geometry, a powered plasma globe produces a different relative spectrum compared with a chosen reference light source.
- Use an intact commercial lamp and a standalone optical grating/spectroscope. Follow its manual and keep equipment clear. No external electrical coupling.
- Acquire a dark frame, a reference source photo and three or more lamp frames with fixed camera geometry, exposure, focus and white balance. Avoid saturation and direct viewing discomfort.
- Upload a dispersed-spectrum photo to the dashboard. Move the strip until it crosses the spectral features. The image is rescaled to a maximum dimension of 1200 px; reference pixels must use that displayed analysis image coordinate system.
- First export an uncalibrated pixel profile. For provisional wavelength conversion, identify two known emission-reference lines from a calibration source at the same optical settings. Verify against a third line. Pixel-to-wavelength interpolation is approximate and can be nonlinear.
- Inspect clipped-pixel fraction, subtract a separately collected dark baseline in your downstream analysis if appropriate, and compare replicate profiles. This tool averages the camera RGB channel values (not linear radiometry). Use a scientific spectrometer for absolute intensities or validated plasma diagnostics.
- No inference about the gas mixture from color alone. The manufacturer may not disclose the exact gas composition.

### 06 — Protocol P3: frequency drift
**Hypothesis:** Quartz oscillator frequency varies reproducibly with ambient temperature under constant load and supply.
- Stabilize the oscillator, counter and independent reference. Record their ratings and baseline.
- Record f0 and measured frequency f, temperature, humidity, time, supply voltage and mounting notes. Avoid condensation and stay within manufacturer operating conditions.
- Change ambient conditions gently without changing the electrical load or warming the plasma globe.
- Calculate Δf = f − f0 and ppm = Δf/f0 × 10^6. Compare to counter uncertainty; a 0.05 Hz drift at 32,768 Hz is about −1.526 ppm.
- Report drift against temperature, confidence or uncertainty and hysteresis between warm/cool passes. No claim of an anomalous external field without controls.

### 07 — Protocol P4: quartz microbalance
**Hypothesis:** A calibrated AT-cut crystal will yield a repeatable negative frequency change when a suitable thin rigid film adds mass.
- Read the open-source QCM architecture below and choose a validated low-voltage module. Begin with clean/reference crystals and manufacturer-approved calibration standards, not loose nanopowders or improvised aerosol generation.
- Check environmental stability and establish baseline noise. Measure an unloaded reference concurrently or under matched conditions.
- Use Δm/A ≈ −Δf/[56.6(f0/5 MHz)^2] in µg/cm² only for appropriate AT-cut rigid thin films. At 5 MHz, a −56.6 Hz shift corresponds to approximately +1 µg/cm² under those assumptions.
- Liquids, thick/soft films, viscous losses or poor coupling may violate the Sauerbrey model. Document calibration constant, mode, mounting, temperature and uncertainty.
- QCM indicates deposited mass under specified conditions, not chemical identity, universal particle detection or the presence of an unknown field.

### 08 — Data contract
UTC timestamps are generated when the dashboard receives/records a sample. CSV fields:
```
timestamp,trial,channel,value,unit,source,notes
```
Serial records are newline-delimited UTF-8 JSON. Example below is documentation, **not observed data**:
```json
{"channel":"temperature","value":22.4,"unit":"°C","notes":"Calibrated sensor; sample example"}
```
Accepted channel/unit pairs: charge/pC, voltage/mV, frequency/Hz, temperature/°C, humidity/%RH, force/N, acoustic_peak/Hz, light_intensity/counts. The dashboard rejects malformed lines, unknown pairs or non-finite values. It labels records manual, serial or microphone. No remote upload; optical records are separately exported as CSV. A serial connection indicates transport only, not calibration.

### 09 — Observatory integration handoff
- Site source lives at works/qpl-01/. The desk, experiments index, and observatory link to this lab. Reuse the dashboard's measurement schema when adding future integrations, preserving source provenance and disconnected states.
- Route each channel to existing observatory time-series infrastructure; do not substitute animations, sample values or interpolations for physical readings.
- Record instrument IDs, calibration history, hardware timestamp when available, received timestamp, uncertainty and raw-file checksums in a production logger. Keep user audio/images local unless they knowingly choose to publish.
- Keep the globe visualization explicitly marked as a conceptual render, not a live camera view. Mirror chrome is only a virtual finish; actual lamp remains manufacturer-original.
- Acceptance test before deployment: validate permission and disconnect paths on Mac/iPhone; calibrate with known source(s); verify CSV export, invalid serial data rejection, mobile view and no fake readings on cold start. Do not merge or claim hardware validation until real hardware is connected and tested.

### 10 — Research foundation
- Iwakiri, Miyata & Mori, *Physical Review Research* (2026): thermally generated stress and orientation-dependent electrical response in quartz. https://doi.org/10.1103/2n32-34z8
- Stanford SUPER Lab (2024): piezoelectric resonant converter for dielectric barrier plasma. https://superlab.stanford.edu/publication/2024-05-17-ECCE_Asia-Piezo-Plasma/
- *Plasma Science and Technology* (2026): plasma-jet spreading on quartz dielectrics, surface charge and local fields. https://doi.org/10.1088/2058-6272/ae4c37
- Open-source impedance-based QCM for electrochemical research (2022): validated hardware starting point. https://pmc.ncbi.nlm.nih.gov/articles/PMC9672453/
- *Nature Physics* (2026): high-coherence GHz-frequency mechanical oscillators in quartz. https://www.nature.com/articles/s41567-026-03314-3
- *Physical Review Letters* (2026): ultracold acoustic resonators constrain new physics, not detection claims. https://doi.org/10.1103/1bk5-zgvj
- Discovery MINDBLOWN 1014751 instructions (example model; confirm instructions supplied with the actual white coil-style lamp): https://manuals.plus/wp-content/uploads/2024/09/Discovery-MINDBLOWN-1014751-Plasma-Globe-Lamp-INSTRUCTIONS-Manual.pdf

**Evidence boundary:** crystalline quartz is piezoelectric. Fused quartz glass is an insulating dielectric but not the same crystal transducer. Engineered piezoelectric plasma sources often use ceramics, not ordinary quartz. Plasma emission, quartz resonance and charge measurements are separate physical signals.
