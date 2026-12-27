"""KT's clips on the new skeleton. The old channels are kept as they are; the hair and skirt chains get channels of their own, so
a page that knows nothing about springs still shows them following her head, chest and legs the way they did before."""
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp


def tracks(g, anim):
    N = g.j['nodes']; out = {}
    for c in anim['channels']:
        s = anim['samplers'][c['sampler']]; v = g.acc(s['output']).astype(float); a = g.j['accessors'][s['output']]
        if a.get('normalized'): v = np.maximum(v / np.iinfo(g.acc(s['output']).dtype).max, -1)
        out[N[c['target']['node']]['name'], c['target']['path']] = (g.acc(s['input'])[:, 0].astype(float), v)
    return out


def sample(tr, t):
    """name -> (translation or None, rotation or None) at time t."""
    out = {}
    for (n, p), (ts, v) in tr.items():
        i = int(np.clip(np.searchsorted(ts, t, 'right') - 1, 0, max(len(ts) - 2, 0)))
        if len(ts) == 1 or t <= ts[0]: x = v[0]
        elif t >= ts[-1]: x = v[-1]
        else:
            k = (t - ts[i]) / (ts[i + 1] - ts[i]); x = v[i] * (1 - k) + v[i + 1] * k if p != 'rotation' else Slerp([0, 1], R.from_quat(v[i:i + 2]))(k).as_quat()
        out.setdefault(n, {})[p] = x
    return out


def world(local, order, parent, rest, up):
    """4x4 place of every joint. rest: name -> local translation; up: the armature's own offset."""
    M = {}
    for n in order:
        x = local.get(n, {}); m = np.eye(4); m[:3, 3] = x.get('translation', rest[n])
        if 'rotation' in x: m[:3, :3] = R.from_quat(x['rotation']).as_matrix()
        if 'scale' in x: m[:3, :3] = m[:3, :3] * x['scale']
        M[n] = (M[parent[n]] if parent.get(n) else up) @ m
    return M


STRETCH = 1.45
# Where the seated skirt turns, in metres along the thigh and off its front. over: past the knee. beside: along the outside. under: at the seat. drop: the part that falls in front hangs this much longer, as cloth pulled off a lap does. The page reads these too.
SEAT = {'over': (.105, .145), 'beside': (-.12, .02), 'under': (.04, .09), 'drop': 1.35}


def aside(out):
    """How far to the side of the leg a skirt chain lies when she sits."""
    return 0 if abs(out[0]) < .3 else .07 if out[2] > .3 else .14 if out[2] > -.3 else .09


def seated(chain, k, M, x0, x):
    """The same blend as layCloth in kt-springs.js: with both thighs up, front chains run over the knee and fall, side chains hang
    beside the thigh, back chains go down to the seat and out under her."""
    A = M[chain['root']][:3, :3]; out = chain['out']; down = np.array([0, -1., 0]); sit = 1; laid = np.zeros(3); far = sum(np.linalg.norm(chain['pts'][i + 1] - chain['pts'][i]) * (SEAT['drop'] if i == 2 and out[2] > .3 else 1) for i in range(k))
    for s, g in (('L', 1), ('R', -1)):
        H, K, F = (M[n + s][:3, 3] for n in ('Hip', 'Knee', 'Ankle')); t = (K - H) / np.linalg.norm(K - H); v = (F - K) / np.linalg.norm(F - K); n = np.cross(t, A[:, 0]); q = np.clip((np.degrees(np.arctan2(t @ A[:, 2], -t @ A[:, 1])) - 32) / 26, 0, 1); sit = min(sit, q * q * (3 - 2 * q))
        if abs(out[0]) >= .3 and g * out[0] < 0: continue
        fall = down + A[:, 2] * max(0, v @ A[:, 2]) / max(.2, v @ down); fall /= np.linalg.norm(fall); where = 'under' if out[2] < -.3 else 'over' if out[2] > .3 else 'beside'; a, b = SEAT[where]
        c = (H + t * a - n * b if where == 'under' else K + t * a + n * b) + A[:, 0] * g * aside(out); d = np.linalg.norm(c - x0); laid += (.5 if abs(out[0]) < .3 else 1) * (x0 + (c - x0) * min(1, far / d) + (t if where == 'under' else fall) * max(0, far - d))
    return x + (laid - x) * sit


def swing(a, b):
    """The smallest turn from direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); c = np.cross(a, b); d = a @ b
    if d < -.99999: return np.eye(3)
    K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / (1 + d)


def lead(chain, k, M, at, old):
    """Where one point of a chain hangs: the joints it followed before, but never between her legs."""
    p, g = chain['pts'][k], chain['was'][k]; side = [0, 0, 0]; pos = [np.zeros(3), np.zeros(3), np.zeros(3)]      # neither leg, left leg, right leg
    g = np.where(g > .02, g, 0) / g[g > .02].sum()
    for i, n in enumerate(old):
        if g[i]: q = (0 if n[:-1] not in ('Hip', 'Knee', 'Ankle') else 1 if n[-1] == 'L' else 2); side[q] += g[i]; pos[q] = pos[q] + g[i] * (M[n][:3, :3] @ (p - at[n]) + M[n][:3, 3])
    if side[1] > .02 and side[2] > .02:
        # Shared between her legs: it goes with whichever leg pushes it further out, as cloth does.
        L, R_ = pos[1] / side[1], pos[2] / side[2]; t = side[2] / (side[1] + side[2]); s = (R_ - L) @ (M[chain['root']][:3, :3] @ chain['out']) / .05; t += min(t, 1 - t) * s / np.sqrt(1 + s * s) * (0, .75, .92, 1)[k]; x = pos[0] + (side[1] + side[2]) * (L * (1 - t) + R_ * t)
    else: x = pos[0] + pos[1] + pos[2]
    return x


def clear(p, x, M, at, solids, along=None):
    """Push a point out of her. p: where it is when she stands, which is always allowed.
    along: the way round the skirt; cloth is lifted off a leg, never slid round to the other side of it."""
    for j, a, b, r in solids:
        r = min(r, apart(p, a, b)[0] - .004)
        if r > 0:
            A, B = (M[j][:3, :3] @ (v - at[j]) + M[j][:3, 3] for v in (np.array(a), np.array(b))); d, n = apart(x, A, B)
            if along is not None: n = n - along * (along @ n)
            if d < r: x = x + n * (r - d)
    return x


def droop(d, d0, give=.55):
    """Hair hangs: a strand tipped away from straight down more than it is when she stands falls part of the way back."""
    h = np.hypot(d[0], d[2]); t, t0 = np.arctan2(h, -d[1]), np.arctan2(np.hypot(d0[0], d0[2]), -d0[1])
    if t <= t0 or h < 1e-6: return d
    t = t0 + (t - t0) * (1 - give); l = np.linalg.norm(d); return np.array([d[0] / h * np.sin(t), -np.cos(t), d[2] / h * np.sin(t)]) * l


def apart(x, a, b):
    """Distance from a point to a capsule's middle line, and the way out."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; l = d @ d; t = np.clip((x - a) @ d / l, 0, 1) if l > 1e-9 else 0; v = x - a - d * t; n = np.linalg.norm(v); return n, v / (n or 1e-6)


def follow(chain, M, at, old, solids):
    """Local turns of a chain's three joints so it runs through the points it is led by, and how much each length gives: hair not at
    all, skirt up to STRETCH, so it can reach over her knees when she sits."""
    A = M[chain['root']]; pr = A[:3, :3]; x = g = pr @ (chain['pts'][0] - at[chain['root']]) + A[:3, 3]; out = []
    for i in range(3):
        d = chain['pts'][i + 1] - chain['pts'][i]; t = lead(chain, i + 1, M, at, old)
        if chain['kind'] == 'skirt': t = seated(chain, i + 1, M, g, t)
        if chain['kind'] == 'hair': last = lead(chain, i, M, at, old) if i else g; t = x + droop(t - last, d)
        t = clear(chain['pts'][i + 1], t, M, at, solids, A[:3, :3] @ np.cross([0, 1, 0], chain['out']) if chain['kind'] == 'skirt' else None); q = swing(pr @ d, t - x) @ pr; l = np.linalg.norm(d); give = np.clip(np.linalg.norm(t - x) / l, .92, STRETCH) if chain['kind'] == 'skirt' else 1.; out.append((pr.T @ q, give)); x = x + q @ d * give; pr = q
    return out


def bake(tr, chains, order, parent, rest, up, at, old, solids, fps=15):
    """Times, a quaternion list per chain joint, and where the lower skirt joints sit as the cloth gives."""
    end = max(t[-1] for t, _ in tr.values()); n = max(2, int(np.ceil(end * fps)) + 1); ts = np.linspace(0, end, n); out = {j: [] for c in chains for j in c['joints']}; slide = {j: [] for c in chains if c['kind'] == 'skirt' for j in c['joints'][1:]}
    for t in ts:
        M = world(sample(tr, t), order, parent, rest, up)
        for c in chains:
            f = follow(c, M, at, old, [s[:4] for s in solids if s[4] == c['kind']])
            for j, (m, _) in zip(c['joints'], f): out[j].append(R.from_matrix(m).as_quat())
            for i, j in enumerate(c['joints'][1:]):
                if j in slide: slide[j].append((c['pts'][i + 1] - c['pts'][i]) * f[i][1])
    for j, q in out.items():
        q = np.array(q)
        for i in range(1, len(q)):
            if q[i] @ q[i - 1] < 0: q[i] *= -1
        out[j] = q
    return ts, out, {j: np.array(v) for j, v in slide.items()}
