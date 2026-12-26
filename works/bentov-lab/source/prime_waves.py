"""Waves added up from the primes, against fakes. Reproduces REAL, FAKE and the hit counts in ../engines-math.js.
Each prime power n = p^k below 200,000 adds a wave of pace log(n) and size log(p) / sqrt(n), faded out toward the end; the smooth part
that the density of primes alone would give is taken away. Then the eight tallest peaks are compared with the first eight zeta zeros."""
import numpy as np

M = 200000; s = np.ones(M + 1, bool); s[:2] = False
for i in range(2, 448):
    if s[i]: s[i * i::i] = False
primes = np.nonzero(s)[0]; t = np.arange(10, 45, .1); x = np.linspace(0, np.log(M), 20001)
fade = lambda L: np.cos(np.pi / 2 * L / np.log(M)) ** 2
smooth = np.array([np.trapezoid(np.exp(x / 2) * fade(x) * np.cos(y * x), x) for y in t])
ZEROS = np.array([14.134725, 21.022040, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073])

def waves(p):
    n, w = [], []
    for k in range(1, 18): q = p.astype(float) ** k; keep = q <= M; n.append(q[keep]); w.append(np.log(p[keep]))
    n, w = np.concatenate(n), np.concatenate(w); L = np.log(n); a = w / np.sqrt(n) * fade(L); out = np.zeros(len(t))
    for i in range(0, len(L), 4000): out -= np.cos(np.outer(t, L[i:i + 4000])) @ a[i:i + 4000]
    return out + smooth

def hits(v):
    peaks = [i for i in range(1, len(t) - 1) if v[i] > v[i - 1] and v[i] > v[i + 1]]
    top = t[sorted(peaks, key=lambda i: -v[i])[:8]]
    return sum(abs(top - z).min() <= .15 for z in ZEROS)

if __name__ == '__main__':
    real = waves(primes); print('real primes hit', hits(real), 'of 8'); r = np.random.default_rng(1)
    wheel = np.arange(7, M); wheel = wheel[(wheel % 2 > 0) & (wheel % 3 > 0) & (wheel % 5 > 0)]; anything = np.arange(3, M)
    for name, fake in (('fakes that keep 2, 3 and 5', lambda: np.r_[2, 3, 5, wheel[r.random(len(wheel)) < np.minimum(1, 3.75 / np.log(wheel))]]),
                       ('fully random fakes', lambda: np.r_[2, anything[r.random(len(anything)) < 1 / np.log(anything)]])):
        sets = [waves(fake()) for _ in range(40)]; h = [hits(v) for v in sets]; print(name, 'hit', np.mean(h), 'on average, at most', max(h))
        if name.startswith('fakes'): print('REAL first ten', real[:10].round(2).tolist(), 'FAKE first ten', sets[0][:10].round(2).tolist())
