"""Builds grip-hand.bin: KT's right hand round her controller (the page mirrors it for the left).

Base mesh: the generic right hand from @webxr-input-profiles/assets 1.0.20 (MIT, Copyright (c) 2019
Amazon), slimmed, given long almond nails and posed on the controller. Units: controller centimetres.

  npm pack @webxr-input-profiles/assets@1.0.20 && tar xzf webxr-input-profiles-assets-1.0.20.tgz
  pip install numpy scipy trimesh pygltflib
  python3 build-grip-hand.py package/dist/profiles/generic-hand/right.glb grip-hand.bin
"""
import sys
import numpy as np, pygltflib, trimesh
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R

SCALE = 82.0            # metres to controller cm, and a smaller hand (a 17.7 cm hand becomes 14.5)
FINGERS = ['index', 'middle', 'ring', 'pinky']
SLIM = {'thumb': (.84, .78, .74), 'index': (.84, .78, .72), 'middle': (.84, .78, .72), 'ring': (.84, .78, .72), 'pinky': (.84, .78, .74)}
STRETCH = 1.08          # fingers a touch longer for their width


def load(path):
    g = pygltflib.GLTF2().load(path); blob = g.binary_blob()
    def acc(i):
        a = g.accessors[i]; v = g.bufferViews[a.bufferView]
        t = {5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}[a.componentType]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a.type]
        o = (v.byteOffset or 0) + (a.byteOffset or 0); s = np.dtype(t).itemsize * c; st = v.byteStride or s
        return np.array([np.frombuffer(blob, t, c, o + k * st) for k in range(a.count)])
    p = g.meshes[0].primitives[0]; A = p.attributes; sk = g.skins[0]
    ibm = acc(sk.inverseBindMatrices).reshape(-1, 4, 4).transpose(0, 2, 1)
    names = [g.nodes[j].name.replace('-finger', '').replace('phalanx-', '') for j in sk.joints]
    P = acc(A.POSITION).astype(float); J = acc(A.JOINTS_0).astype(int); W = acc(A.WEIGHTS_0).astype(float)
    F = acc(p.indices).reshape(-1, 3).astype(int)
    U, first, inv = np.unique(np.round(P, 6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = inv[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]
    WW = np.zeros((len(U), len(names))); np.add.at(WW, (np.repeat(np.arange(len(U)), 4), J[first].ravel()), W[first].ravel())
    return U * SCALE, WW, F, names, np.array([np.linalg.inv(m) for m in ibm])


P, W, F, names, rest = load(sys.argv[1]); ix = {n: i for i, n in enumerate(names)}
O = rest[:, :3, 3] * SCALE; Q = np.array([m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0) for m in rest])   # joint origins and frames (-Z to the tip, +Y the back of the hand)

# Smooth it once (Loop), carrying the bone weights along.
cols = np.hstack([P, W, np.zeros((len(P), -W.shape[1] % 3))])
parts = [trimesh.remesh.subdivide_loop(cols[:, i:i + 3], F, iterations=1) for i in range(0, cols.shape[1], 3)]
PW, F = np.hstack([p[0] for p in parts])[:, :3 + W.shape[1]], parts[0][1]; P, W = PW[:, :3], np.clip(PW[:, 3:], 0, 1); W /= W.sum(1, keepdims=True)

chain = {f: ([f'{f}-proximal', f'{f}-intermediate', f'{f}-distal', f'{f}-tip'] if f != 'thumb' else ['thumb-metacarpal', 'thumb-proximal', 'thumb-distal', 'thumb-tip']) for f in ['thumb'] + FINGERS}
# ---- Slim: pull each finger toward its bone line, and the palm in from the sides.
D = np.zeros_like(P)
for f, c in chain.items():
    for k in range(3):
        a, b = O[ix[c[k]]], O[ix[c[k + 1]]]; d = (b - a) / np.linalg.norm(b - a); w = W[:, ix[c[k]]] + (W[:, ix[c[3]]] if k == 2 else 0)
        r = P - a; t = r @ d; perp = r - np.outer(t, d); s = SLIM[f][k]
        if f == 'thumb' and k == 0: s = .8
        D -= perp * ((1 - s) * w)[:, None]
palm = W[:, [i for i, n in enumerate(names) if 'metacarpal' in n and 'thumb' not in n] + [ix['wrist']]].sum(1)
cz, cx = O[ix['middle-metacarpal'], 2], O[ix['middle-metacarpal'], 0]
squeeze = .66 + .22 * np.clip((4.2 - P[:, 1]) / 5.5, 0, 1)      # narrow wrist, opening to the knuckles
D[:, 2] -= (P[:, 2] - cz) * (1 - squeeze) * palm; D[:, 0] -= (P[:, 0] - cx) * (.24 + .08 * np.clip((P[:, 1] - 1) / 3, 0, 1)) * palm
P = P + D
wy = O[0, 1]; over = P[:, 1] > wy - .4; P[over, 1] = wy - .4 + (P[over, 1] - wy + .4) * 2.9     # a longer forearm, for inside the sleeve

# ---- The controller as a distance field, so fingers wrap it without sinking in.
def bez(p0, p1, p2, p3, n=10):
    t = np.linspace(0, 1, n, endpoint=False)[:, None]; p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3
half = np.vstack([[[0, 3.5]], bez((4.2, 3.7), (6.2, 3.9), (7.4, 3.2), (7.9, 1.2)), bez((7.9, 1.2), (8.6, -1.4), (9.2, -4), (8.9, -5.6)),
                  bez((8.9, -5.6), (8.6, -7.2), (6.9, -7.2), (6.1, -5.6)), bez((6.1, -5.6), (5.4, -4.1), (4.9, -2.7), (3.4, -2.6)), [[3.4, -2.6], [0, -2.6]]])
poly = np.vstack([half, (half * [-1, 1])[::-1]])
def outline(p):
    a, b = poly, np.roll(poly, -1, 0); e = b - a; keep = (e ** 2).sum(1) > 1e-9; a, b, e = a[keep], b[keep], e[keep]
    v = p[:, None] - a; h = np.clip((v * e).sum(2) / (e ** 2).sum(1), 0, 1); d = np.linalg.norm(v - h[..., None] * e, axis=2).min(1)
    c = ((a[:, 1] > p[:, None, 1]) != (b[:, 1] > p[:, None, 1])) & (p[:, None, 0] < e[:, 0] * (p[:, None, 1] - a[:, 1]) / np.where(e[:, 1] == 0, 1e-9, e[:, 1]) + a[:, 0])
    return np.where(c.sum(1) % 2, -d, d)
def box(p, c, h, r, tilt=0):
    q = p - c; q = q @ R.from_euler('x', tilt).as_matrix(); q = np.abs(q) - np.array(h) + r
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def solid(p):
    w = p[:, 2] + .045 * np.maximum(0, -p[:, 1] - .6) ** 2; r = 1.2
    q = np.stack([outline(p[:, :2]) + r, np.abs(w) - 1.75 + r], 1)
    d = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    stick = np.maximum(np.hypot(p[:, 0] - 2.75, p[:, 1] + .65) - 1.04, p[:, 2] - 3.2)
    return np.minimum.reduce([d, box(p, [5.5, 3.6, .55], [1.5, .5, .6], .45), box(p, [5.5, 3.7, -.95], [1.35, .75, .75], .6, .3), stick])

# ---- Pose: wrist place and turn, then a few bends per finger, fitted to what each finger should touch.
base = np.diag([1., -1, -1])
def pose(x):
    G = {}; root = R.from_euler('xyz', x[3:6]).as_matrix() @ base; w0 = O[ix['wrist']]
    G['wrist'] = (root, x[:3]); out = np.zeros((len(names), 3, 4))
    def put(n, A, o): out[ix[n]] = np.c_[A, o - A @ O[ix[n]]]
    put('wrist', root, x[:3]); at = lambda j: root @ (O[ix[j]] - w0) + x[:3]
    for n in FINGERS: put(f'{n}-metacarpal', root, at(f'{n}-metacarpal'))
    k = 6
    for f, c in chain.items():
        o = at(c[0]); A = root
        if f == 'thumb': bends = [x[k:k + 3], (x[k + 3], 0, 0), (x[k + 4], 0, 0)]; k += 5
        else: bends = [(x[k], x[k + 1], 0), (x[k + 2], 0, 0), (x[k + 2] * .62, 0, 0)]; k += 3
        for i in range(3):
            q = Q[ix[c[i]]]; A = A @ q @ R.from_euler('yxz', [bends[i][1], -bends[i][0], bends[i][2]]).as_matrix() @ q.T
            put(c[i], A, o); o = o + A @ (O[ix[c[i + 1]]] - O[ix[c[i]]]) * (STRETCH if i < 2 else 1)
        put(c[3], A, o)
    return out
def joints(T): return np.einsum('nij,nj->ni', T[:, :, :3], O) + T[:, :, 3]
RAD = {'thumb': (.8, .62, .5), 'index': (.6, .5, .42), 'middle': (.6, .5, .42), 'ring': (.56, .47, .4), 'pinky': (.5, .42, .37)}
TOUCH = {'thumb': (2.95, -.72, 3.66), 'index': (5.75, 4.7, -.75), 'middle': (5.5, 1.9, -2.2), 'ring': (5.7, -.2, -2.2), 'pinky': (6.3, -2.1, -2.35)}
#       x: wrist xyz, turn xyz, thumb(5), index(3), middle(3), ring(3), pinky(3)
x0 = np.array([9.6, -8, -2, 0, 0, .15, .1, 0, 0, .2, .2] + [.5, 0, .7] + [.8, 0, .9] + [.9, 0, .9] + [.9, 0, .9], float)
lo = np.array([7, -14, -6, -.9, -.9, -.6, -.5, -.7, -.6, -.2, -.35] + [-.2, -.25, 0] + [0, -.12, .1] * 3); hi = np.array([13, -4, 2, .9, .9, 1.1, .9, .7, .6, .9, 1.1] + [1.5, .2, 1.7] + [1.6, .12, 1.8] * 3)
def cost(x):
    T = pose(x); j = joints(T); r = []; pts, rad = [], []
    for f, c in chain.items():
        J = j[[ix[n] for n in c]]; r += list((J[3] - TOUCH[f]) * (3 if f == 'thumb' else 2.2 if f == 'index' else .6))
        for k in range(3):
            for t in (.0, .33, .66, 1.):
                if f == 'thumb' and k == 0 and t < .5: continue
                pts.append(J[k] * (1 - t) + J[k + 1] * t); rad.append(RAD[f][k])
    m = j[[ix[f'{n}-metacarpal'] for n in FINGERS]]; p = j[[ix[f'{n}-proximal'] for n in FINGERS]]
    for t in (.35, .7): pts += list(m * (1 - t) + p * t); rad += [.72] * 4
    gap = solid(np.array(pts)) - np.array(rad); r += list(np.minimum(gap, 0) * 6); r += list(np.clip(gap[-4:], 0, 9) * .25)
    b = x[11:].reshape(4, 3); r += list((b[1:, 0] - b[:-1, 0] - .06) * .5) + list((b[1:, 2] - b[:-1, 2] - .04) * .4) + list(b[:, 1] * 1.2)
    fore = T[0, :, :3] @ [0, 1., 0]; r += list((fore - [.12, -.98, -.15]) * 3) + [max(0, x[2] + .6) * .8, max(0, x[0] - 10.9) * .6]
    return np.array(r + list((x[3:6] - [0, 0, .2]) * .1) + list(x[6:11] * .25))
best = None
for s in range(10):
    rng = np.random.default_rng(s); a = np.clip(x0 + rng.normal(0, .25, len(x0)) * (s > 0), lo + 1e-3, hi - 1e-3)
    f = least_squares(cost, a, bounds=(lo, hi), max_nfev=250)
    if best is None or f.cost < best.cost: best = f
X = best.x; T = pose(X); J = joints(T)
print('fit', round(best.cost, 2), X.round(2))
for f, c in chain.items(): print(' ', f, 'tip off by', np.linalg.norm(J[ix[c[3]]] - TOUCH[f]).round(2), J[ix[c[3]]].round(2))

# ---- Nails: long almonds, a little arched, sitting on the last bone of each finger.
def nail(f):
    c = chain[f]; n = ix[c[2]]; w = W[:, [n, ix[c[3]]]].sum(1) > .6; l = (P[w] - O[n]) @ Q[n]
    end = l[:, 2].min(); near = np.abs(l[:, 2] - (end * .62)) < .3; top = l[near, 1].max(); half = np.abs(l[near, 0]).max() * .86; mid = (l[near, 0].max() + l[near, 0].min()) / 2
    z0 = end * .5; length = (.5 * -end) + (.95 if f != 'thumb' else .9); nu, nv = 13, 22; v, t = [], []
    for side in (0, 1):
        for i in range(nv):
            s = i / (nv - 1); wid = half * min(1, (s / .1 + .04) ** .5 if s < .1 else 1) * (1 if s < .5 else np.sqrt(max(0, 1 - ((s - .5) / .5) ** 2.3)) * .97 + .03)
            for k in range(nu):
                a = (k / (nu - 1) * 2 - 1); x = a * wid
                y = top + .035 - (x * x) / (half * 2.1) + .06 * np.sin(s * np.pi * .8) - .16 * max(0, s - .45) ** 1.6 - (.07 if side else 0) - .03 * (s < .06)
                v.append([mid + x, y, z0 - s * length])
    q = lambda s, i, k: s * nu * nv + i * nu + k
    for i in range(nv - 1):
        for k in range(nu - 1):
            a, b, d, e = (q(0, i, k), q(0, i, k + 1), q(0, i + 1, k), q(0, i + 1, k + 1)); t += [[a, b, d], [b, e, d]]
            a, b, d, e = (q(1, i, k), q(1, i, k + 1), q(1, i + 1, k), q(1, i + 1, k + 1)); t += [[a, d, b], [b, d, e]]
    rim = [(0, k) for k in range(nu)] + [(i, nu - 1) for i in range(1, nv)] + [(nv - 1, k) for k in range(nu - 2, -1, -1)] + [(i, 0) for i in range(nv - 2, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]): t += [[q(0, *a), q(1, *a), q(0, *b)], [q(0, *b), q(1, *a), q(1, *b)]]
    v = np.array(v); gloss = np.zeros(len(v))
    s = np.repeat(np.arange(nv) / (nv - 1), nu); a = np.tile(np.linspace(-1, 1, nu), nv)
    gloss[:nu * nv] = np.exp(-((a + .38) / .17) ** 2) * np.exp(-((s - .5) / .24) ** 4)
    A = T[n]; return (v @ Q[n].T + O[n]) @ A[:, :3].T + A[:, 3], np.array(t), gloss

V = np.einsum('vn,nij,vj->vi', W, T[:, :, :3], P) + W @ T[:, :, 3]
blush = np.zeros(len(V)); thumb = W[:, [ix['thumb-distal'], ix['thumb-tip']]].sum(1) + W[:, ix['thumb-proximal']] * .45
for f, c in chain.items():
    for n, size, k in ((c[3], .62, .9), (c[1], .6, .45), (c[2], .45, .3)): blush = np.maximum(blush, k * np.exp(-(np.linalg.norm(V - J[ix[n]], axis=1) / size) ** 2))
vs, fs, M = [V], [F], [np.c_[np.clip(thumb, 0, 1), blush, np.zeros(len(V))]]; n = len(V)
for f in chain:
    a, b, g = nail(f); vs.append(a); fs.append(b + n); n += len(a); M.append(np.c_[np.full(len(a), f == 'thumb'), g, np.ones(len(a))])
V, F2, M = np.vstack(vs), np.vstack(fs), np.vstack(M)
N = np.zeros_like(V); fn = np.cross(V[F2[:, 1]] - V[F2[:, 0]], V[F2[:, 2]] - V[F2[:, 0]])
for k in range(3): np.add.at(N, F2[:, k], fn)
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
wrist = J[ix['wrist']]; arm = T[ix['wrist']][:, :3] @ [0, 1., 0]; a = wrist - arm * -.6; b = a + arm * 4.35; print('WRIST', a.round(2), 'WRIST_END', b.round(2)); print('wrist', wrist.round(2), 'forearm runs', arm.round(3), 'size', V.min(0).round(1), V.max(0).round(1), len(V), len(F2))
pad = lambda b: b + b'\0' * (-len(b) % 4)
assert np.abs(V).max() < 16.3, 'too big for the file format'
open(sys.argv[2], 'wb').write(np.array([len(V), len(F2)], 'u4').tobytes() + pad(np.round(V * 2000).astype('i2').tobytes()) + pad(np.round(N * 127).astype('i1').tobytes()) + pad(np.round(M * 255).astype('u1').tobytes()) + pad(F2.astype('u2').tobytes()))
