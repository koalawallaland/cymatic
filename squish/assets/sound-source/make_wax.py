# Original wax-cracking sounds for SQUISH, synthesized from noise and damped tones (no recordings, no samples).
# Made by Claude for KT, 4 Dec 2026; dedicated to the public domain (CC0 1.0).
import numpy as np, wave
SR = 48000
def bandpass(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)   # soft 4th-order shoulders
    return np.fft.irfft(X * g, len(x))
def click(rng, big=False):
    n = int(SR * rng.uniform(.004, .03 if big else .018)); t = np.arange(n) / SR
    tau = rng.uniform(.0004, .003 if big else .0018)
    noise = bandpass(rng.standard_normal(n), rng.uniform(900, 2200), rng.uniform(6000, 11000)) * np.exp(-t / tau)
    s = noise / (abs(noise).max() + 1e-9)
    if rng.random() < .55:                                    # a glassy "tink" from a shard of hard wax
        fr = rng.uniform(1800, 6000); s += rng.uniform(.25, .7) * np.sin(2 * np.pi * fr * t) * np.exp(-t / rng.uniform(.002, .012))
    return s
def crackle(seed, dur, clusters, per=(6, 18), spread=(.008, .03), snap=1.0, body=0.0):
    # Wax gives way in bursts: a few moments of breaking, each a fizz of many tiny cracks, getting quieter.
    rng = np.random.default_rng(seed); out = np.zeros(int(SR * dur)); last = dur - .07
    centers = np.sort(np.concatenate([[.015], rng.beta(1.3, 2.6, clusters - 1) * last]))
    for ci, c0 in enumerate(centers):
        loud = (snap if ci == 0 else rng.lognormal(-.35, .45)) * (1 - .6 * c0 / dur)
        for _ in range(rng.integers(*per)):
            at = c0 + abs(rng.normal(0, rng.uniform(*spread)))
            if at > last: continue
            cl = click(rng, big=body > 0 and ci == 0); k = int(at * SR); m = min(len(cl), len(out) - k)
            out[k:k + m] += loud * rng.lognormal(-.5, .5) * cl[:m]
    if body:                                                   # the slab itself giving way: a short low knock
        n = int(SR * .09); t = np.arange(n) / SR
        thump = bandpass(rng.standard_normal(n), 140, 900) * np.exp(-t / .018); thump /= abs(thump).max()
        out[int(.015 * SR):int(.015 * SR) + n] += body * thump
    fade = np.ones_like(out); f = int(SR * .05); fade[-f:] = np.linspace(1, 0, f)
    return out * fade
def save(name, x, rms_db):
    x = x / np.sqrt((x ** 2).mean()) * 10 ** (rms_db / 20)        # match the loudness of the sound it replaces
    x = np.tanh(x / .89) * .89                                       # soft limit, peaks stay under -1 dB
    with wave.open(name, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
save('wax-crack-1.wav', crackle(11, .68, 6), -31.4)
save('wax-crack-2.wav', crackle(22, 1.35, 9), -29.5)
save('wax-crack-3.wav', crackle(33, .80, 4, per=(8, 22)), -27.3)
save('wax-crack-big.wav', crackle(44, 1.08, 7, per=(90, 160), spread=(.03, .07), body=.8), -16.0)
