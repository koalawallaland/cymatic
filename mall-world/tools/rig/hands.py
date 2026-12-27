"""KT's hands, made from the generic hand in @webxr-input-profiles/assets 1.0.20 (MIT, Copyright (c) 2019 Amazon).

Slimmed the same way as her controller hands (studio/rig-lab/desk/build-grip-hand.py), given short almond nails, relaxed, and
set into her shirt cuff. Every finger has three joints; each joint keeps the axis it bends on and how bent it is at rest.
"""
import numpy as np, trimesh
from scipy.spatial.transform import Rotation as R
from glb import Glb
from mesh import normals

FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
SLIM = {'Thumb': (.82, .78, .74), 'Index': (.86, .80, .74), 'Middle': (.86, .80, .74), 'Ring': (.86, .80, .74), 'Pinky': (.86, .80, .76)}
# How she holds them at rest: bend at each joint and spread, in degrees.
RELAX = {'Thumb': (0, 12, 14, -16), 'Index': (14, 20, 10, 2), 'Middle': (20, 26, 12, 0), 'Ring': (26, 30, 14, -1), 'Pinky': (30, 32, 14, -4)}
SCALE = .80


def load(path):
    g = Glb(path); p = g.j['meshes'][0]['primitives'][0]; A = p['attributes']; sk = g.j['skins'][0]
    B = [np.linalg.inv(m.reshape(4, 4).T.astype(float)) for m in g.acc(sk['inverseBindMatrices'])]; names = [g.j['nodes'][j]['name'].replace('-finger', '').replace('phalanx-', '') for j in sk['joints']]
    P = g.acc(A['POSITION']).astype(float); J, w = g.acc(A['JOINTS_0']).astype(int), g.acc(A['WEIGHTS_0']).astype(float); w /= w.sum(1, keepdims=True); F = g.acc(p['indices']).reshape(-1, 3).astype(int)
    u, first, inv = np.unique(np.round(P, 6), axis=0, return_index=True, return_inverse=True); F = inv.ravel()[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]
    W = np.zeros((len(u), len(names))); np.add.at(W, (np.arange(len(u))[:, None], J[first]), w[first])
    turn = np.diag([-1., 1, -1]); flip = np.array([[-1.], [1], [-1]])      # fingers down, back of the hand to her right, thumb forward: her right hand as it hangs
    return u @ turn, W, F, names, np.array([turn @ b[:3, 3] for b in B]), np.array([turn @ (b[:3, :3] / np.linalg.norm(b[:3, :3], axis=0)) for b in B])


def nail(l, end, wide):
    """A short almond nail in its bone's own frame (tip is -z, back of the finger is +y). l: the skin points of the last bone."""
    near = np.abs(l[:, 2] - end * .62) < .004; near = near if near.sum() > 3 else l[:, 2] < end * .4; top = l[near, 1].max(); half = np.abs(l[near, 0] - np.median(l[near, 0])).max() * wide; mid = (l[near, 0].max() + l[near, 0].min()) / 2
    z0, length, nu, nv = end * .46, -.54 * end + .0045, 7, 9; v, t = [], []
    for side in (0, 1):
        for i in range(nv):
            s = i / (nv - 1); k = min(1, (s / .12 + .06) ** .5) * (1 if s < .5 else np.sqrt(max(0, 1 - ((s - .5) / .5) ** 2.4)) * .95 + .05)
            for j in range(nu): x = (j / (nu - 1) * 2 - 1) * half * k; v.append([mid + x, top + .0004 - x * x / (half * 2.1) + .0006 * np.sin(s * np.pi * .8) - .0016 * max(0, s - .45) ** 1.6 * 2 - (.0007 if side else 0) - .0005 * (s < .06), z0 - s * length])
    q = lambda s, i, j: s * nu * nv + i * nu + j
    for i in range(nv - 1):
        for j in range(nu - 1):
            a, b, d, e = (q(0, i, j), q(0, i, j + 1), q(0, i + 1, j), q(0, i + 1, j + 1)); t += [[a, b, d], [b, e, d]]; a, b, d, e = (x + nu * nv for x in (a, b, d, e)); t += [[a, d, b], [b, d, e]]
    rim = [(0, j) for j in range(nu)] + [(i, nu - 1) for i in range(1, nv)] + [(nv - 1, j) for j in range(nu - 2, -1, -1)] + [(i, 0) for i in range(nv - 2, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]): t += [[q(0, *a), q(1, *a), q(0, *b)], [q(0, *b), q(1, *a), q(1, *b)]]
    return np.array(v), np.array(t)


def right_hand(path):
    """Her right hand, relaxed, wrist joint at the origin, in metres, plus its 15 joints. kind: 0 skin, 1 nail; tint: 0 skin to 1 blush."""
    P, W, F, names, O, Q = load(path); ix = {n: i for i, n in enumerate(names)}
    chain = {f: [ix[f'{f.lower()}-{k}'] for k in (('proximal', 'intermediate', 'distal', 'tip') if f != 'Thumb' else ('metacarpal', 'proximal', 'distal', 'tip'))] for f in FINGERS}
    c = np.hstack([P, W, np.zeros((len(P), -W.shape[1] % 3))]); parts = [trimesh.remesh.subdivide_loop(c[:, i:i + 3], F, iterations=1) for i in range(0, c.shape[1], 3)]
    c, F = np.hstack([p[0] for p in parts])[:, :3 + W.shape[1]], parts[0][1]; P, W = c[:, :3], np.clip(c[:, 3:], 0, 1); W /= W.sum(1, keepdims=True)
    D = np.zeros_like(P)
    for f, c in chain.items():
        for k in range(3):
            a, b = O[c[k]], O[c[k + 1]]; d = (b - a) / np.linalg.norm(b - a); w = W[:, c[k]] + (W[:, c[3]] if k == 2 else 0); r = P - a; D -= (r - np.outer(r @ d, d)) * ((1 - (.84 if f == 'Thumb' and k == 0 else SLIM[f][k])) * w)[:, None]
    palm = W[:, [i for n, i in ix.items() if ('metacarpal' in n and 'thumb' not in n) or n == 'wrist']].sum(1); mid = O[ix['middle-metacarpal']]; up = np.clip((.045 - P[:, 1]) / .065, 0, 1)
    D[:, 2] -= (P[:, 2] - mid[2]) * (1 - (.68 + .2 * up)) * palm; D[:, 0] -= (P[:, 0] - mid[0]) * (.24 + .06 * (1 - up)) * palm; P = P + D
    # Joints follow the slimmer flesh a little: the knuckles close up with the palm.
    O2 = O.copy()
    for f, c in chain.items():
        if f != 'Thumb': s = O[c[0], 2] - mid[2]; O2[c, 2] -= s * .10
    P = P + np.einsum('vn,nj->vj', W, O2 - O); O = O2
    T = np.tile(np.eye(3, 4), (len(names), 1, 1)); axes = {}
    for f, c in chain.items():
        A, o = np.eye(3), O[c[0]]; bend = RELAX[f]
        for k in range(3):
            q = Q[c[k]]; ax, sp = -A @ q[:, 0], A @ q[:, 1]; turn = R.from_rotvec(ax * np.radians(bend[k])).as_matrix() @ (R.from_rotvec(sp * np.radians(bend[3])).as_matrix() if k == 0 else np.eye(3))
            A = turn @ A; T[c[k]] = np.c_[A, o - A @ O[c[k]]]; axes[f, k] = (o.copy(), -A @ q[:, 0], A @ q[:, 1]); o = o + A @ (O[c[k + 1]] - O[c[k]])
        T[c[3]] = np.c_[A, o - A @ O[c[3]]]; axes[f, 3] = (o.copy(),)
    V = np.einsum('vn,nij,vj->vi', W, T[:, :, :3], P) + W @ T[:, :, 3]
    # Fold every weight onto the 15 finger joints and the wrist (column 0).
    G = np.zeros((len(V), 16)); G[:, 0] = W[:, [i for n, i in ix.items() if n == 'wrist' or ('metacarpal' in n and 'thumb' not in n)]].sum(1)
    for i, f in enumerate(FINGERS):
        for k in range(4): G[:, 1 + i * 3 + min(k, 2)] += W[:, chain[f][k]]
    tint = np.zeros(len(V))
    for f in FINGERS:
        for k, size, amt in ((3, .008, .9), (0, .0075, .4), (1, .006, .38)):
            if f == 'Thumb' and k == 0: continue
            tint = np.maximum(tint, amt * np.exp(-(np.linalg.norm(V - axes[f, k][0], axis=1) / size) ** 2))
    vs, fs, gs, ts, ks, n = [V], [F], [G], [tint], [np.zeros(len(V), int)], len(V)
    for i, f in enumerate(FINGERS):
        b = chain[f][2]; w = W[:, [b, chain[f][3]]].sum(1) > .6; l = (P[w] - O[b]) @ Q[b]; v, t = nail(l, l[:, 2].min(), .8); v = (v @ Q[b].T + O[b]) @ T[b][:, :3].T + T[b][:, 3]
        g = np.zeros((len(v), 16)); g[:, 3 + i * 3] = 1; vs.append(v); fs.append(t + n); gs.append(g); ts.append(np.tile(np.repeat(np.linspace(0, 1, 9), 7), 2)); ks.append(np.ones(len(v), int)); n += len(v)
    V, F = np.vstack(vs), np.vstack(fs); w0 = O[ix['wrist']]; V = (V - w0) * SCALE; J = {k: ((v[0] - w0) * SCALE, *v[1:]) for k, v in axes.items()}
    return V, F, normals(V, F), np.vstack(gs), np.concatenate(ts), np.concatenate(ks), J
