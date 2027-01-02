"""Builds works/fungal-hand/hand.bin and hand.json.

Source: the WebXR Input Profiles generic hand (MIT, Amazon), a rigged 25-joint
hand. This script lengthens the fingers, adds a forearm, subdivides, then grows
the mycelium, gold traces, pads and moss points over that surface.

    python3 tools/fungal-hand/build.py      (numpy and scipy)
"""
import json, struct, pathlib
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import dijkstra

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent.parent / 'works' / 'fungal-hand'
rng = np.random.default_rng(578)

# ---------- read the glb
raw = (HERE / 'generic-hand-right.glb').read_bytes()
n = struct.unpack('<I', raw[12:16])[0]
g = json.loads(raw[20:20 + n]); blob = raw[28 + n:]
DT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); c = NC[a['type']]
    return np.frombuffer(blob, DT[a['componentType']], a['count'] * c, off).reshape(-1, c)
p = g['meshes'][0]['primitives'][0]; at = p['attributes']
P = acc(at['POSITION']).astype(float); F = acc(p['indices']).reshape(-1, 3).astype(int)
Ji = acc(at['JOINTS_0']).astype(int); Jw = acc(at['WEIGHTS_0']).astype(float)
if Jw.max() > 1.5: Jw = Jw / np.iinfo(acc(at['WEIGHTS_0']).dtype).max
skin = g['skins'][0]['joints']
names = [g['nodes'][i]['name'] for i in range(25)]
# right-handed turn: fingers up, back of the hand toward +z, thumb at -x; 1 unit = 10 cm
turn = lambda a: np.stack([a[:, 2], -a[:, 1], a[:, 0]], 1) * 10
P = turn(P); J = turn(np.array([g['nodes'][i]['translation'] for i in range(25)], float))
W = np.zeros((len(P), 25))
for k in range(4): np.add.at(W, (np.arange(len(P)), np.array(skin)[Ji[:, k]]), Jw[:, k])

# weld the uv seams
key = np.round(P * 2e4).astype(np.int64)
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
P, W, F = P[first], W[first], inv.reshape(-1)[F]
F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
W /= W.sum(1, keepdims=True)

CH = [[0, 1, 2, 3, 4]] + [[0] + list(range(s, s + 5)) for s in (5, 10, 15, 20)]
parent = [-1] * 25
for c in CH:
    for a, b in zip(c, c[1:]): parent[b] = a

# ---------- proportion: longer, slimmer phalanges
LONG = {1: 1.03, 2: 1.12, 3: 1.14, 4: 1}
for s in (5, 10, 15, 20): LONG.update({s: 1.03, s + 1: 1.14, s + 2: 1.16, s + 3: 1.14, s + 4: 1})
J2 = J.copy(); M = [np.eye(3)] * 25
for c in CH:
    for a, b in zip(c[1:], c[2:]):
        d = J[b] - J[a]; L = np.linalg.norm(d); u = d / L
        slim = .90 if a not in (1, 5, 10, 15, 20) else 1.0
        M[a] = np.eye(3) * slim + np.outer(u, u) * (LONG[a] - slim)
        J2[b] = J2[a] + u * L * LONG[a]
    M[c[-1]] = M[c[-2]]
P = sum(W[:, [j]] * ((P - J[j]) @ M[j].T + J2[j]) for j in range(25)); J = J2

# ---------- forearm: carry the open (or capped) wrist down in a taper
def edges(F):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); return e
cut = np.quantile(P[:, 1], .0) + .16
keep = (P[F][:, :, 1] > cut).all(1); F = F[keep]
es = {}
for a, b in edges(F): es[(a, b)] = 1
bd = {b: a for (a, b) in es if (b, a) not in es}
loops = []
seen = set()
for s0 in list(bd):
    if s0 in seen: continue
    L = [s0]; seen.add(s0); x = bd[s0]
    while x != s0 and x not in seen: L.append(x); seen.add(x); x = bd.get(x, s0)
    loops.append(L)
loop = max(loops, key=len); print('boundary loops', [len(l) for l in loops])
ring = np.array(loop); c0 = P[ring].mean(0); base = P[ring] - c0
steps = 11; prev = ring; newP = [P]; newW = [W]; cnt = len(P); newF = [F]
ell = np.stack([base[:, 0], base[:, 1] * 0, base[:, 2]], 1)
ang = np.arctan2(ell[:, 2] / .9, ell[:, 0]); rx = np.abs(ell[:, 0]).max(); rz = np.abs(ell[:, 2]).max()
oval = np.stack([np.cos(ang) * rx * .98, 0 * ang, np.sin(ang) * rz * .98], 1)
for s in range(1, steps + 1):
    t = s / steps; k = 1 - (1 - min(1, t * 1.6)) ** 2
    pr = (1 - k) * ell + k * oval
    pr = pr * (1 - .05 * np.sin(np.pi * min(t * 1.5, 1)) + .05 * t)
    pts = pr + c0 + np.array([0, -1.15 * t, 0]) + np.outer(np.full(len(ring), (1 - t) ** 2), [0, 0, 0]) + base * [0, 1 - k, 0]
    ids = np.arange(cnt, cnt + len(ring)); cnt += len(ring)
    w = np.zeros((len(ring), 25)); w[:, 0] = 1
    newP.append(pts); newW.append(w)
    nx = np.roll(np.arange(len(ring)), -1)
    newF += [np.stack([prev, prev[nx], ids], 1), np.stack([prev[nx], ids[nx], ids], 1)]; prev = ids
P = np.concatenate(newP); W = np.concatenate(newW); F = np.concatenate(newF)
used = np.unique(F); rm = -np.ones(len(P), int); rm[used] = np.arange(len(used)); P, W, F = P[used], W[used], rm[F]

# ---------- Loop subdivision, carrying the weights
def loop_sub(P, W, F):
    e = np.sort(edges(F), 1); uq, iv = np.unique(e, axis=0, return_inverse=True); iv = iv.reshape(-1)
    nf = len(F); opp = np.concatenate([F[:, 2], F[:, 0], F[:, 1]])
    X = np.concatenate([P, W], 1); ct = np.bincount(iv, minlength=len(uq))
    so = np.zeros((len(uq), X.shape[1])); np.add.at(so, iv, X[opp])
    mid = (X[uq[:, 0]] + X[uq[:, 1]]) / 2; inner = ct == 2
    E = mid.copy(); E[inner] = .375 * 2 * mid[inner] + .125 * so[inner]
    nv = len(P); deg = np.bincount(uq.reshape(-1), minlength=nv)
    ns = np.zeros_like(X); np.add.at(ns, uq[:, 0], X[uq[:, 1]]); np.add.at(ns, uq[:, 1], X[uq[:, 0]])
    beta = (5 / 8 - (3 / 8 + np.cos(2 * np.pi / np.maximum(deg, 3)) / 4) ** 2) / np.maximum(deg, 1)
    V = X * (1 - deg * beta)[:, None] + ns * beta[:, None]
    be = uq[~inner]; bs = np.zeros_like(X); np.add.at(bs, be[:, 0], X[be[:, 1]]); np.add.at(bs, be[:, 1], X[be[:, 0]])
    b = np.zeros(nv, bool); b[be.reshape(-1)] = True; V[b] = .75 * X[b] + .125 * bs[b]
    a, c, d = iv[:nf] + nv, iv[nf:2 * nf] + nv, iv[2 * nf:] + nv
    N = np.concatenate([np.stack([F[:, 0], a, d], 1), np.stack([F[:, 1], c, a], 1), np.stack([F[:, 2], d, c], 1), np.stack([a, c, d], 1)])
    X = np.concatenate([V, E]); return X[:, :3], X[:, 3:], N
def normals(P, F):
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, F[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
P, W, F = loop_sub(P, W, F); P, W, F = loop_sub(P, W, F)
N = normals(P, F)
print('hand', len(P), len(F), P.min(0), P.max(0))

# ---------- thickness: how much resin sits behind each point (light leaks through thin parts)
tree = cKDTree(P); th = np.full(len(P), 3.0)
for t in np.linspace(.06, 2.0, 60):
    d, i = tree.query(P - N * t); hit = (d < .05) & ((N[i] * N).sum(1) < -.1) & (th > 2.9); th[hit] = t
th = np.minimum(th, 1.4)
A = csr_matrix((np.ones(len(F) * 3), edges(F).T), (len(P), len(P))); A = ((A + A.T) > 0).astype(float)
Dg = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
for _ in range(12): th = .5 * th + .5 * (A @ th) / Dg

# ---------- graph over the surface
uq = np.unique(np.sort(edges(F), 1), axis=0); el = np.linalg.norm(P[uq[:, 0]] - P[uq[:, 1]], axis=1)
def graph(rough, mul=None):
    w = el * np.exp(rng.normal(0, rough, len(el)))
    if mul is not None: w = w * (mul[uq[:, 0]] + mul[uq[:, 1]]) / 2
    return coo_matrix((np.r_[w, w], (np.r_[uq[:, 0], uq[:, 1]], np.r_[uq[:, 1], uq[:, 0]])), (len(P), len(P))).tocsr()
def poisson(r, ok=None):
    o = rng.permutation(len(P) if ok is None else np.flatnonzero(ok)); alive = np.ones(len(P), bool); out = []
    for i in o:
        if alive[i]: out.append(i); alive[tree.query_ball_point(P[i], r)] = False
    return np.array(out)
ymin = P[:, 1].min()

TV, TN, TW, TS, TF = [], [], [], [], []; nv = [0]
def tube(pts, wts, rad, dist, sides, kind):
    k = len(pts)
    if k < 2: return
    tg = np.gradient(pts, axis=0); tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-9)
    up = np.cross(tg[0], [.31, .2, .93]); up /= np.linalg.norm(up); V = []; NN = []
    for i in range(k):
        up = up - tg[i] * (up @ tg[i]); up /= max(np.linalg.norm(up), 1e-9); bi = np.cross(tg[i], up)
        a = np.arange(sides) * 2 * np.pi / sides; r = np.outer(np.cos(a), up) + np.outer(np.sin(a), bi)
        V.append(pts[i] + r * rad[i]); NN.append(r)
    TV.append(np.concatenate(V)); TN.append(np.concatenate(NN)); TW.append(np.repeat(wts, sides, 0))
    TS.append(np.stack([np.repeat(dist, sides), np.full(k * sides, kind)], 1))
    i = np.arange(k - 1)[:, None] * sides; s = np.arange(sides)[None]; s2 = (s + 1) % sides
    a, b, c, d = (i + s), (i + s2), (i + sides + s), (i + sides + s2)
    TF.append(np.concatenate([np.stack([a, c, b], -1).reshape(-1, 3), np.stack([b, c, d], -1).reshape(-1, 3)]) + nv[0]); nv[0] += k * sides
def smooth(x, it):
    x = x.copy()
    for _ in range(it): x[1:-1] = .25 * x[:-2] + .5 * x[1:-1] + .25 * x[2:]
    return x
def grow(rough, spacing, depth, r0, rmax, kind, sides, roots, thin=2, wob=.0, ok=None, fuse=0):
    """Shortest-path tree from the roots to scattered tips. Shared trunks thicken; fuse adds cross-links."""
    G = graph(rough); D, pre, src = dijkstra(G, indices=roots, return_predecessors=True, min_only=True)
    tips = poisson(spacing, ok); flow = np.zeros(len(P)); nodes = set()
    for t in tips:
        x = t
        while x >= 0: flow[x] += 1; nodes.add(x); x = pre[x]
    kids = {}
    for x in nodes:
        if pre[x] >= 0: kids.setdefault(pre[x], []).append(x)
    starts = [(pre[x] if pre[x] >= 0 else x, x) for x in nodes if pre[x] < 0 or len(kids[pre[x]]) > 1]
    rad = lambda i: np.minimum(rmax, r0 * flow[i] ** .30)
    jig = smooth(rng.normal(0, 1, len(P)), 1); dep = depth * (1 + wob * jig)
    total = 0
    def put(ids, rr):
        nonlocal total
        ids = np.array(ids)
        if len(ids) > 2 * thin + 1: ids = ids[np.unique(np.r_[np.arange(0, len(ids), thin), len(ids) - 1])]
        x = smooth(P[ids] - N[ids] * np.minimum(dep[ids], th[ids] * .42)[:, None], 8)
        r = smooth(rr(ids), 2)
        if ids[-1] not in kids: r = r * np.r_[np.ones(max(0, len(r) - 4)), [.85, .65, .42, .12][-min(4, len(r)):]]
        tube(x, W[ids], r, D[ids], sides, kind); total += len(ids)
    for a, x in starts:
        path = [a, x] if a != x else [x]
        while len(kids.get(x, [])) == 1: x = kids[x][0]; path.append(x)
        put(path, rad)
    if fuse:
        nl = np.array(sorted(nodes)); kt = cKDTree(P[nl])
        for a in rng.choice(nl, fuse):
            c = nl[kt.query_ball_point(P[a], spacing * 1.3)]; c = c[np.abs(D[c] - D[a]) < spacing]
            c = c[np.linalg.norm(P[c] - P[a], axis=1) > spacing * .7]
            if len(c) == 0: continue
            b = rng.choice(c); _, q = dijkstra(G, indices=a, return_predecessors=True, limit=spacing * 3)
            path = [b]
            while q[path[-1]] >= 0: path.append(q[path[-1]])
            put(path, lambda i: np.full(len(i), r0 * .9))
    print('grow', kind, 'tips', len(tips), 'points', total); return D
low = np.flatnonzero(P[:, 1] < ymin + .05)
roots = low[np.unique(np.round(np.linspace(0, len(low) - 1, 30)).astype(int))]
D = grow(.75, .046, .040, .0015, .0068, 0, 3, roots, 2, .45, fuse=900)          # hyphae just under the surface
grow(.85, .11, .15, .0017, .0075, 1, 3, roots, 2, .5, fuse=160)              # deeper strands

# ---------- gold: one smooth trace from the cuff to each fingertip and knuckle, both faces
def nearest(q, face):
    c = np.linalg.norm(P - q, axis=1) + 3 * (N @ np.array(face) < .55); return int(np.argmin(c))
targets = []
for c, side in zip(CH, (-.02, -.03, 0, .03, .03)):
    tip, dis, mid, pro = J[c[-1]], J[c[-2]], J[c[-3]], J[c[-4]] if len(c) > 5 else J[c[-3]]
    up = (tip - dis) / np.linalg.norm(tip - dis)
    targets.append((nearest(tip - up * .015, (0, 0, -1)), 1)); targets.append((nearest(dis * .45 + mid * .55, (0, 0, 1)), 1))
    if len(c) > 5: targets.append((nearest(pro * .9 + mid * .1, (0, 0, 1)), 1))
dors = np.array([t for t, _ in targets]); gs = low[[int(len(low) * q) for q in (.1, .35, .6, .85)]]
Gg = graph(.16); Dg2, pre = dijkstra(Gg, indices=gs, return_predecessors=True, min_only=True)[:2]
fl = np.zeros(len(P)); own = {}
for t in dors:
    x = t
    while x >= 0: fl[x] += 1; x = pre[x]
done = set(); pads = []
for t in dors[np.argsort(-Dg2[dors])]:
    path = [t]; x = pre[t]
    while x >= 0:
        path.append(x)
        if x in done: break
        x = pre[x]
    done.update(path); ids = np.array(path); m = smooth(P[ids], 14); _, q = tree.query(m)
    lift = P[q] + N[q] * (((m - P[q]) * N[q]).sum(1) * 0)[:, None]; m = m - N[q] * (((m - P[q]) * N[q]).sum(1))[:, None] + N[q] * .004
    tube(smooth(m, 3), W[ids], smooth(.0042 + .0012 * np.minimum(fl[ids], 5), 3), Dg2[ids], 6, 2); pads.append(t)

# ---------- moss points: thick at the cuff, one drift up the thumb side
ar = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1); ar[P[F][:, :, 1].mean(1) > ymin + 1.1] = 0
fi = rng.choice(len(F), 60000, p=ar / ar.sum()); b = rng.dirichlet([1, 1, 1], len(fi))[:, :, None]
MP, MN = (P[F[fi]] * b).sum(1), (N[F[fi]] * b).sum(1); hgt = MP[:, 1] - ymin
noise = np.zeros(len(MP))
for _ in range(7):
    noise += np.sin(MP @ rng.normal(0, 3.6, 3) + rng.uniform(0, 6.3))
drift = np.exp(-((MP[:, 0] + .34) / .20) ** 2) * (MN[:, 2] > -.5)
line = .15 + .035 * noise + .46 * drift
ok = np.flatnonzero((hgt > .01) & (hgt < line)); mt = cKDTree(MP[ok]); alive = np.ones(len(ok), bool); ms = []
for i in range(len(ok)):
    if alive[i]: ms.append(ok[i]); alive[mt.query_ball_point(MP[ok[i]], .0085)] = False
ms = np.array(ms); edge = np.clip((line[ms] - hgt[ms]) / .22, .2, 1)
print('moss', len(ms), 'pads', len(pads))

# ---------- flex axes
axis = np.zeros((25, 3))
for c in CH:
    d = J[c[-1]] - J[c[2]]; d /= np.linalg.norm(d)
    palm = np.array([0, 0, -1.]) if c[1] != 1 else np.array([.75, -.1, -.65])
    a = np.cross(d, palm); axis[c[1:]] = a / np.linalg.norm(a)

# ---------- pack
V = np.concatenate(TV); VN = np.concatenate(TN); VW = np.concatenate(TW); VS = np.concatenate(TS); VF = np.concatenate(TF)
def top4(W):
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True)
    q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); return i.astype(np.uint8), q.astype(np.uint8)
n8 = lambda n: np.concatenate([np.clip(np.round(n * 127), -127, 127), np.zeros((len(n), 1))], 1).astype(np.int8)
LO, HI = -3.2, 3.2
q16 = lambda p: np.concatenate([np.round((p - LO) / (HI - LO) * 65535), np.zeros((len(p), 1))], 1).astype(np.uint16)
buf = b''; meta = {}
def add(name, a):
    global buf
    buf += b'\0' * (-len(buf) % 4); meta[name] = {'off': len(buf), 'len': int(a.size), 'type': a.dtype.name, 'size': int(a.shape[1]) if a.ndim > 1 else 1}; buf += a.tobytes()
i, w = top4(W)
add('pos', q16(P)); add('nor', n8(N)); add('ji', i); add('jw', w); add('thick', np.round(th / 1.4 * 255).astype(np.uint8)); add('idx', F.astype(np.uint16 if len(P) < 65536 else np.uint32).ravel())
kind = VS[:, 1]; face = kind[VF[:, 0]]
for nm, sel in (('hy', face < 2), ('au', face == 2)):
    f = VF[sel]; u = np.unique(f); r = np.zeros(len(V), int); r[u] = np.arange(len(u)); i, w = top4(VW[u])
    add(nm + 'Pos', q16(V[u])); add(nm + 'Nor', n8(VN[u])); add(nm + 'Ji', i); add(nm + 'Jw', w)
    add(nm + 'S', np.round(np.stack([VS[u, 0] / D[np.isfinite(D)].max() * 255, VS[u, 1] * 127], 1)).clip(0, 255).astype(np.uint8))
    add(nm + 'Idx', r[f].astype(np.uint32).ravel()); print(nm, len(u), len(f))
add('mossPos', MP[ms].astype(np.float32)); add('mossNor', MN[ms].astype(np.float32)); add('mossSize', edge.astype(np.float32))
OUT.mkdir(exist_ok=True, parents=True); (OUT / 'hand.bin').write_bytes(buf)
rd = lambda a: [[round(float(x), 4) for x in r] for r in a]
pi = top4(W[pads]); own = [int(np.argmax(W[t])) for t in pads]
(OUT / 'hand.json').write_text(json.dumps({'range': [LO, HI], 'names': names, 'parent': parent, 'joints': rd(J), 'axis': rd(axis), 'base': round(float(ymin), 4),
    'pads': [{'p': a, 'n': b, 'j': o} for a, b, o in zip(rd(P[pads]), rd(N[pads]), own)], 'arrays': meta}))
print('bytes', len(buf))
