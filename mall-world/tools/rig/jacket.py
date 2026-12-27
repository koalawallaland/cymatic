"""Give KT's jacket real sleeves.

She was sculpted with her arms resting on her jacket, so the sleeve and the jacket's side were one sheet, joined down two
creases: lift an arm and the sheet stretches to the hem. This cuts along the creases up to the armpit, throws away the torn
strips, and lays the two missing walls: the inside of the sleeve and the side of the jacket.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d
from mesh import normals, rim_loops

ARMPIT = 1.36
# Height, then the crease in front (x, z) and behind (x, z), measured on her left; each side is fitted to its own creases.
CREASE = np.array([[1.38, .212, .012, .163, -.088], [1.36, .210, .012, .165, -.086], [1.32, .207, .011, .173, -.070], [1.28, .212, .010, .183, -.065], [1.24, .210, .024, .190, -.060],
                   [1.20, .222, .027, .203, -.055], [1.16, .234, .036, .215, -.060], [1.12, .241, .038, .229, -.053], [1.09, .244, .024, .240, -.046], [1.065, .258, .020, .258, -.040], [1.0, .28, .02, .28, -.04]])
# Where the torn lower edge of the sleeve is trimmed: height, x.
TRIM = np.array([[1.0, .285], [1.062, .2985], [1.075, .300], [1.09, .297], [1.12, .280], [1.145, .246], [1.155, .12], [1.4, .12]])


def fit_crease(P, F, side):
    """Slide the measured crease onto this side's deepest points."""
    A = P[F] * [side, 1, 1]; out = CREASE.copy()
    for i, (y, xf, zf, xb, zb) in enumerate(CREASE):
        if not 1.085 < y < 1.37: continue
        lo, hi = A[:, :, 1].min(1), A[:, :, 1].max(1); pts = []
        for t in A[(lo < y) & (hi > y) & (A[:, :, 0].min(1) > .12) & (A[:, :, 0].max(1) < .32)]:
            for a, b in ((0, 1), (1, 2), (2, 0)):
                if (t[a, 1] - y) * (t[b, 1] - y) < 0: k = (y - t[a, 1]) / (t[b, 1] - t[a, 1]); pts.append(t[a] + (t[b] - t[a]) * k)
        q = np.array(pts)[:, [0, 2]]
        for c, (x, z), way in ((1, (xf, zf), 1), (3, (xb, zb), -1)):
            n = q[np.hypot(q[:, 0] - x, q[:, 1] - z) < .014]
            if len(n): b = n[(n[:, 1] * way).argmin()]; out[i, c:c + 2] = b
    return out


def wall(P, side, C):
    """x of the cut at each point's height and depth (mirrored so both sides read as her left)."""
    y = P[:, 1]; g = [np.interp(y, C[::-1, 0], C[::-1, k]) for k in range(1, 5)]
    t = np.clip((P[:, 2] - g[3]) / (g[1] - g[3]), 0, 1)
    out = np.interp(y, [1.2, 1.27], [.6, .2]) * np.maximum(P[:, 2] - g[1], 0) + .35 * np.maximum(g[3] - P[:, 2], 0)      # past a crease the line runs between the pocket and the sleeve
    return P[:, 0] * side - (g[2] + (g[0] - g[2]) * t + out)


def resample(p, t):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; d /= d[-1]; i = np.clip(np.searchsorted(d, t, 'right') - 1, 0, len(p) - 2); k = (t - d[i]) / np.maximum(d[i + 1] - d[i], 1e-12); return i, np.clip(k, 0, 1), d


def patch(m, loop, bulge, cols, roof):
    """A smooth wall across an open edge. loop: vertex ids from the armpit at the back, down, round and up to the front.
    Also returns which edge points each row hangs between, so its weights can be sewn to them later."""
    p = m.P[loop]; low = int(p[:, 1].argmin()); back, front = loop[:low + 1], loop[low:][::-1]
    db, df = (resample(m.P[q], np.zeros(1))[2] for q in (back, front)); t = np.unique(np.round(np.r_[db, df, np.linspace(0, 1, 40)], 4)); t = t[np.r_[True, np.diff(t) > .004]]; t[-1] = 1
    def along(ids, name):
        i, k, _ = resample(m.P[ids], t); v = getattr(m, name)[ids]; return v[i] * (1 - k[:, None]) + v[i + 1] * k[:, None]
    B, A = {n: along(back, n) for n in 'PNW'}, {n: along(front, n) for n in 'PNW'}; sew = [resample(m.P[q], t)[:2] for q in (back, front)]; sew = [(q[i], q[i + 1], k) for q, (i, k) in zip((back, front), sew)]; s = np.linspace(0, 1, cols + 1); V, W, N = [], [], []
    span = np.linalg.norm(A['P'] - B['P'], axis=1)
    for r in range(len(t)):
        q = s[:, None]; arch = np.sin(np.pi * s)[:, None] ** .8; b = bulge(t[r]); v = B['P'][r] * (1 - q) + A['P'][r] * q + arch * (np.asarray(b) * span[r] + np.array(roof) * max(0, 1 - t[r] / .16) ** 2)
        V.append(v); W.append(B['W'][r] * (1 - q) + A['W'][r] * q); N.append(B['N'][r] * (1 - q) + A['N'][r] * q)
    V, W, N = np.vstack(V), np.vstack(W), np.vstack(N); R, K = len(t), cols + 1; i = np.arange((R - 1) * K).reshape(R - 1, K)[:, :-1].ravel()
    F = np.vstack([np.c_[i, i + K, i + 1], np.c_[i + 1, i + K, i + K + 1]])
    return V, W, N, F, np.c_[np.repeat(t, K), np.tile(s, R)], sew
