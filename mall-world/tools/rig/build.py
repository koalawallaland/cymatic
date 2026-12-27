"""Rebuild KT's skeleton: one build, two files. See README.md.

    python3 build.py game.glb host.glb hand.glb out-game.glb out-host.glb
"""
import copy, pathlib, re, sys
import numpy as np, cv2
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from glb import Glb, Writer; from mesh import *; import body, jacket
import hands, rig, clips
from body import CLOTH, HAIR, BOOT, HAND, SKIRT, EAR


def read(g):
    """The body (first primitive) with whole weight rows, ready to cut."""
    p = g.j['meshes'][0]['primitives'][0]; A = p['attributes']; a = lambda n: g.acc(A[n]); J, w = a('JOINTS_0').astype(int), a('WEIGHTS_0') / 255; n = len(g.j['skins'][0]['joints']); W = np.zeros((len(J), n)); np.add.at(W, (np.arange(len(J))[:, None], J), w)
    return Mesh(a('POSITION').astype(float), a('NORMAL') / 32767, a('TEXCOORD_0') / 65535, W, g.acc(p['indices']).reshape(-1, 3).astype(int), np.stack([g.acc(t['POSITION']) for t in p['targets']]))


def joints(g):
    N = g.j['nodes']; up = {c: i for i, n in enumerate(N) for c in n.get('children', [])}; at = lambda i: (at(up[i]) if i in up else 0) + np.array(N[i].get('translation', [0, 0, 0]), float)
    return {N[j]['name']: at(j) for j in g.j['skins'][0]['joints']}


GREEN, SKIN = 1, 2      # which painted patch the new surfaces use


def open_sleeve(m, L, side):
    """Cut one sleeve free and trim the torn strips. L: label per face. Returns the crease, the labels, and which faces are the sleeve's."""
    C = jacket.fit_crease(m.P, m.F[L == CLOTH], side); X = m.P[:, 0] * side; c = m.P[m.F].mean(1) * [side, 1, 1]
    near = lambda: np.nonzero((L == CLOTH) & (np.abs(m.P[m.F].mean(1)[:, 0] * side - .24) < .09) & (m.P[m.F][:, :, 1].min(1) < jacket.ARMPIT + .03) & (m.P[m.F][:, :, 1].max(1) > .98))[0]
    L = L[m.slice(near(), m.P[:, 1] - jacket.ARMPIT)]
    L = L[m.slice(near()[m.P[m.F[near()]][:, :, 1].min(1) < jacket.ARMPIT + 1e-6], jacket.wall(m.P, side, C))]
    c = m.P[m.F].mean(1); low = (c[:, 1] < jacket.ARMPIT) & (L == CLOTH) & (c[:, 1] > .95) & (c[:, 0] * side > .15); arm = low & (jacket.wall(c, side, C) > 0)
    trim = lambda q: q[:, 0] * side - np.interp(q[:, 1], jacket.TRIM[:, 0], jacket.TRIM[:, 1])
    for _ in range(3):      # a chip left on the wrong side of the cut joins the side it is attached to
        for mine, his in ((arm, low & ~arm), (low & ~arm, arm)):
            k = np.nonzero(mine)[0]; q = m.pieces(k); n = np.bincount(q); chip = k[(n[q] < 40)]
            if len(chip): arm[chip] = his is arm
    k = np.nonzero(arm & (c[:, 1] < 1.17))[0]; o = m.slice(k, trim(m.P)); L, arm = L[o], arm[o]; c = m.P[m.F].mean(1); gone = arm & (trim(c) < 0)
    m.drop(np.nonzero(gone)[0]); L, arm = L[~gone], arm[~gone]
    a = np.nonzero(arm)[0]; va = np.unique(m.F[a]); other = np.zeros(len(m.P), bool); other[m.F[~arm]] = True; dup = va[other[va] & (m.P[va, 1] < jacket.ARMPIT - 1e-6)]; to = np.arange(len(m.P)); to[dup] = m.copy(dup); m.F[a] = to[m.F[a]]
    v = np.unique(m.F[a]); m.tag[v[m.P[v, 1] < jacket.ARMPIT - 1e-6]] |= 1
    return C, L, arm


def edge_of(m, faces, others, side, C):
    """The open edge a cut left on one side, as vertex ids from the armpit behind, down and round to the armpit in front."""
    w = m.weld(); n = w.max() + 1; mine = np.zeros(len(m.P), bool); mine[m.F[faces]] = True; w2 = w + n * (~mine & (m.P[:, 1] < jacket.ARMPIT - 1e-6)); X = m.P[:, 0] * side
    ok = np.zeros(2 * n, bool); q = mine & (m.P[:, 1] < jacket.ARMPIT + 1e-5) & (m.P[:, 1] > 1.055) & (X > .14) & (X < .33); ok[w2[q]] = True
    ids = np.zeros(2 * n, int); ids[w2] = np.arange(len(m.P)); ch = [ids[c] for c in rim_loops(m.F, w2, ok) if len(c) > 2]
    start = np.array([C[1, 3] * side, jacket.ARMPIT, C[1, 4]]); end = np.array([C[1, 1] * side, jacket.ARMPIT, C[1, 2]])
    d = lambda a, b: np.linalg.norm(m.P[a] - b)
    if min(d(c[0], start) for c in ch) > min(d(c[-1], start) for c in ch): ch = [c[::-1] for c in ch]
    out = ch.pop(int(np.argmin([d(c[0], start) for c in ch]))).tolist()
    while ch and d(out[-1], end) > .006:
        k = int(np.argmin([d(c[0], m.P[out[-1]]) for c in ch]))
        if d(ch[k][0], m.P[out[-1]]) > .03: break
        out += ch.pop(k).tolist()
    return np.array(out), d(out[0], start), d(out[-1], end), sum(len(c) for c in ch)


# Painted into the empty corner of her texture (pixels): cloth for the new jacket walls, shirt pink, skin and nails.
SWATCH = {'cloth': (440, 1200, 250, 250), 'shirt': (720, 1200, 60, 60), 'skin': (820, 1200, 256, 60), 'nail': (820, 1290, 256, 60)}


def swatch_uv(name, a, b, tex):
    x, y, w, h = SWATCH[name]; return np.c_[(x + 6 + (w - 12) * np.clip(a, 0, 1)) / tex.shape[1], (y + 6 + (h - 12) * np.clip(b, 0, 1)) / tex.shape[0]]


def paint(tex, m, L):
    """Her texture with the new swatches, and the hair-brown under her hair turned to jacket green (it shows once the hair can move)."""
    t = tex.astype(float); rng = np.random.default_rng(7)
    def put(name, img): x, y, w, h = SWATCH[name]; t[y:y + h, x:x + w] = img
    x, y, w, h = SWATCH['cloth']; n = cv2.GaussianBlur(rng.normal(0, 1, (h, w)), (0, 0), 14, 9); n2 = cv2.GaussianBlur(rng.normal(0, 1, (h, w)), (0, 0), 3, 14); n = n / n.std() * 5 + n2 / n2.std() * 2.2; put('cloth', np.array([101, 103, 82]) + n[..., None] * [1, 1, .85])
    put('shirt', np.array([240, 209, 201])); x, y, w, h = SWATCH['skin']; k = np.linspace(0, 1, w)[None, :, None]; put('skin', np.array([248, 216, 203]) * (1 - k) + np.array([240, 178, 166]) * k)
    x, y, w, h = SWATCH['nail']; k = np.linspace(0, 1, w)[None, :, None]; put('nail', np.array([248, 168, 196]) * (1 - k) + np.array([244, 128, 178]) * k)
    C = m.P[m.F].mean(1); f = m.F[(L == CLOTH) & (C[:, 1] > 1.12) & (C[:, 1] < 1.505) & (C[:, 2] < .02) & ((m.tag[m.F] & 14).max(1) == 0)]
    mask = np.zeros(tex.shape[:2], 'u1'); size = np.array([tex.shape[1], tex.shape[0]])
    for tri in m.U[f]: cv2.fillConvexPoly(mask, np.round(tri * size).astype('i4'), 255)
    mask = cv2.dilate(mask, np.ones((3, 3), 'u1')) > 0; q = t[mask]; l = q @ [.3, .59, .11]; k = np.clip((q[:, 0] / (q[:, 1] + 1) - 1.03) / .10, 0, 1)[:, None]; l = 90 + (l - 118) * .35; t[mask] = q * (1 - k) + k * l[:, None] * np.array([1.02, 1.035, .81])
    # Pale specks in the crease between pocket and sleeve, where nothing used to show.
    f = m.F[(L == CLOTH) & (np.abs(C[:, 0]) > .212) & (np.abs(C[:, 0]) < .30) & (C[:, 1] > 1.04) & (C[:, 1] < 1.32) & (C[:, 2] < .085) & (C[:, 2] > -.02) & ((m.tag[m.F] & 14).max(1) == 0)]; mask[:] = 0
    for tri in m.U[f]: cv2.fillConvexPoly(mask, np.round(tri * size).astype('i4'), 255)
    q = t[mask > 0]; k = np.clip((q @ [.3, .59, .11] - 125) / 25, 0, 1)[:, None]; t[mask > 0] = q * (1 - k) + k * np.array([88, 90, 70])
    return np.clip(t, 0, 255).astype('u1')


def build(src, hand_file):
    g = Glb(src); m = read(g); H = joints(g); old = list(H); tex = cv2.imdecode(np.frombuffer(g.image(1), 'u1'), 1)[:, :, ::-1]; L = body.label(m.P, m.F, m.U, tex, m.weld()); seams = []
    for side in (1, -1):
        C, L, arm = open_sleeve(m, L, side); low = (L == CLOTH) & ~arm
        for sleeve, faces in ((1, arm), (0, low)):
            e, a, b, left = edge_of(m, np.nonzero(faces)[0], None, side, C); assert max(a, b) < .004, ('open edge not closed', side, sleeve, a, b)
            X = np.array([side, 0, 0]); hang = np.array([-.62 * side, -.42, 0]) if sleeve else np.array([.16 * side, 0, 0])
            V, W, N, F, st, sew = jacket.patch(m, e, lambda t: hang * np.sin(np.pi * np.clip(t * 1.05, 0, 1)) ** .7 * (.55 if sleeve else 1), 10, (0, .012, 0))
            q = V[F]; area = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); F = F[area > 1e-9]
            out = normals(V, F); mid = V.reshape(-1, 11, 3)[len(V) // 22, 5]; n = out[(len(V) // 22) * 11 + 5]; want = -X if sleeve else X
            if n @ want < 0: F = F[:, ::-1]; out = -out
            edge = np.minimum(st[:, 1], 1 - st[:, 1]) * 10; k = np.clip(edge / 1.5, 0, 1)[:, None]; N = N * (1 - k) + out * k; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
            ids = m.append(V, N, swatch_uv('cloth', st[:, 1] * .8 + .1, st[:, 0], tex), W, F, 1 if sleeve else 2); seams.append((ids, sew)); L = np.r_[L, np.full(len(F), CLOTH)]; arm = np.r_[arm, np.full(len(F), bool(sleeve))]; low = np.r_[low, np.full(len(F), not sleeve)]
    # ---- Hands: off below the shirt cuff, and the new ones set into it.
    V, F, N, G, tint, kind, J = hands.right_hand(hand_file); rows, places = {}, {}
    for s, k in rig.SIDES:
        rim = lambda p: p[:, 1] - (1.0135 + .32 * (p[:, 0] * k - .3645) + .08 * (p[:, 2] - .025)); mine = np.nonzero((L == HAND) & (m.P[m.F].mean(1)[:, 0] * k > 0))[0]
        L = L[m.slice(mine, rim(m.P))]; c = m.P[m.F].mean(1); gone = (L != SKIRT) & (L != HAIR) & (c[:, 0] * k > .3) & (rim(c) < 0) & (c[:, 1] > .8); m.drop(np.nonzero(gone)[0]); L = L[~gone]
        w = m.weld(); ok = np.zeros(w.max() + 1, bool); ok[w[(np.abs(rim(m.P)) < 1e-6) & (m.P[:, 0] * k > .3)]] = True; ids = np.zeros(w.max() + 1, int); ids[w] = np.arange(len(m.P)); ring = [ids[c] for c in rim_loops(m.F, w, ok) if len(c) > 2]; ring = np.concatenate(ring)
        # Order the cuff's edge round its own middle, then turn it inward to a short lining and close it.
        mid = (m.P[ring].max(0) + m.P[ring].min(0)) / 2; a = np.arctan2(m.P[ring, 2] - mid[2], (m.P[ring, 0] - mid[0]) * k); ring = ring[np.argsort(a)]; a = np.sort(a); ring = ring[np.r_[True, np.diff(a) > 1e-3]]; p = m.P[ring]; up = np.array([-.19 * k, .96, -.2]); n = len(ring)
        rings = [p, mid + (p - mid) * .93 + up * .0005, mid + (p - mid) * .86 + up * .006, mid + (p - mid) * .4 + up * .012, np.tile(mid + up * .013, (n, 1))]; i = np.arange(n); j = (i + 1) % n
        f = np.vstack([np.vstack([np.c_[i, j, i + n], np.c_[j, j + n, i + n]]) + r * n for r in range(4)]); f = f if k < 0 else f[:, ::-1]; v = np.vstack(rings); fn = normals(v, f)
        if fn[2 * n:3 * n].mean(0) @ up > 0: f = f[:, ::-1]; fn = -fn
        m.append(v, fn, swatch_uv('shirt', np.full(len(v), .5), np.full(len(v), .5), tex), np.tile(m.W[ring], (5, 1)), f, 4); L = np.r_[L, np.full(len(f), HAND)]
        # Her right hand as built, mirrored for the left; tilted to hang the way her own did.
        from scipy.spatial.transform import Rotation as R
        turn = R.from_euler('xyz', [-9, 0, -12], degrees=True).as_matrix(); mirror = np.diag([-1. if k > 0 else 1, 1, 1]); T = mirror @ turn; put = np.array([k * .3655, 1.0225, .018]); c0 = np.array([.028, 0, .018]) * 0
        hv = (V - V[np.abs(V[:, 1]) < .012].mean(0)) @ T.T + put; off = V[np.abs(V[:, 1]) < .012].mean(0); places[s] = {q: ((v[0] - off) @ T.T + put, *[(1 if k < 0 else -1) * (T @ x) for x in v[1:2]], *[(1 if k < 0 else -1) * (T @ x) for x in v[2:]]) for q, v in J.items()}
        uv = np.where(kind[:, None] == 1, swatch_uv('nail', tint, np.full(len(V), .5), tex), swatch_uv('skin', tint, np.full(len(V), .5), tex)); Wh = np.zeros((len(V), len(old))); Wh[:, old.index('Wrist' + s)] = 1
        rows[s] = (m.append(hv, N @ T.T, uv, Wh, F if k < 0 else F[:, ::-1], 8), G); L = np.r_[L, np.full(len(F), HAND)]
    # Chips that float free of her (under 80 points) are leftovers of the sculpt; hair curls stay.
    q = m.pieces(); n = np.bincount(q); chip = (n[q] < 40) & (L != HAIR) & (m.tag[m.F[:, 0]] == 0) & (m.P[m.F][:, :, 1].mean(1) < 1.6); m.drop(np.nonzero(chip)[0]); L = L[~chip]
    slim_thighs(m, L, H); L = free_hair(m, L, tex); q = m.pieces(); chip = (np.bincount(q)[q] < 40) & (L != HAIR) & ((m.tag[m.F[:, 0]] & 15) == 0); m.drop(np.nonzero(chip)[0]); L = L[~chip]; face_out(m); names, parent, at, W, chains = rig.build(m, L, old, H, places, rows, seams)
    return g, m, L, tex, old, names, parent, at, W, chains, places


# The host page's file keeps Unreal's names. Everything else is one skeleton.
HOST = {'Pelvis': 'pelvis', 'Spine': 'spine_01', 'Chest': 'spine_02', 'Neck': 'neck_01', 'Head': 'head'}
for S, k in (('L', 'l'), ('R', 'r')):
    HOST.update({n + S: f'{v}_{k}' for n, v in dict(Clavicle='clavicle', Shoulder='upperarm', UpperTwist='upperarm_twist_01', Elbow='lowerarm', ForeTwist='lowerarm_twist_01', Wrist='hand', Grip='hand_grip', Hip='thigh', Knee='calf', Ankle='foot', Toe='ball', Ear='ear').items()})
    HOST.update({f'{f}{S}{i}': f'{f.lower()}_0{i}_{k}' for f in hands.FINGERS for i in (1, 2, 3)})
for c in rig.HAIR_CHAINS + rig.SKIRT_CHAINS:
    kind, where = re.match('(Hair|Skirt)(.*)', c[0]).groups(); HOST.update({f'{c[0]}{i}': f'{kind.lower()}_{where.lower()}_0{i}' for i in (1, 2, 3)})

# What her hair and skirt may not pass through: joint, two ends in her standing pose, radius (metres), and which it is for.
SOLID = [('Head', (0, 1.755, -.035), (0, 1.755, -.035), .10, 'hair'), ('Neck', (0, 1.56, -.045), (0, 1.66, -.04), .055, 'hair'),
         ('Chest', (-.15, 1.455, -.035), (.15, 1.455, -.035), .085, 'hair'), ('Chest', (-.08, 1.34, -.02), (.08, 1.34, -.02), .125, 'hair')]
for s, k in rig.SIDES: SOLID += [(f'Shoulder{s}', (k * .175, 1.47, -.04), (k * .285, 1.265, -.055), .07, 'hair'), (f'Hip{s}', (k * .084, .93, -.045), (k * .076, .508, -.03), .078, 'skirt'), (f'Knee{s}', (k * .076, .508, -.03), (k * .05, .20, -.05), .062, 'skirt')]


def slim_thighs(m, L, H):
    """Her legs from the knee up are under her skirt, but filled it and showed between its pleats when she sat. Taper them up there."""
    legs, rest = np.zeros(len(m.P), bool), np.zeros(len(m.P), bool); legs[m.F[L == BOOT]] = True; rest[m.F[L != BOOT]] = True; legs &= ~rest
    for s, k in rig.SIDES:
        h, n = H['Hip' + s], H['Knee' + s]; q = legs & (m.P[:, 0] * k > 0) & (m.P[:, 1] > .43); t = (h[1] - m.P[q, 1:2]) / (h[1] - n[1]); ax = h + (n - h) * t; ax[:, 1] = m.P[q, 1]
        m.P[q] = ax + (m.P[q] - ax) * (1 - .3 * rig.ramp(.43, .51, m.P[q, 1:2]) - .28 * rig.ramp(.55, .66, m.P[q, 1:2])); m.src[q] = -1


def face_out(m):
    """A few hundred triangles below her neck were sculpted facing the wrong way: dark slivers in the pleats once the skirt moves. Turn them."""
    t = m.P[m.F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20; q = ((n * m.N[m.F].mean(1)).sum(1) < -.05) & (t[:, :, 1].max(1) < 1.5); m.F[q] = m.F[q][:, ::-1]; print('turned to face out:', int(q.sum()))


def free_hair(m, L, tex):
    """Where a strand of the back or sides was fused to the jacket, part them (the two front locks were sculpted into her collar and stay there), close the jacket underneath, and give strands that were open on that side a back."""
    t = m.P[m.F]; low = (t[:, :, 1].max(1) < 1.56) & (t[:, :, 2].mean(1) < -.03); hf = np.nonzero((L == HAIR) & low)[0]; other = np.zeros(len(m.P), bool); other[m.F[L != HAIR]] = True; w = m.weld(); ow = np.zeros(w.max() + 1, bool); ow[w[other]] = True
    v = np.unique(m.F[hf]); dup = v[other[v]]; to = np.arange(len(m.P)); to[dup] = m.copy(dup); m.F[hf] = to[m.F[hf]]; v = np.unique(m.F[hf]); m.tag[v] |= 16; w = m.weld(); n = w.max() + 1
    # Holes left in the cloth: small closed edges on the seam get a fan.
    cf = np.nonzero(L == CLOTH)[0]; cut = np.zeros(n, bool); cut[w[v]] = True; ids = np.zeros(n, int); ids[w[m.F[cf]].ravel()] = m.F[cf].ravel(); add = []
    for c in rim_loops(m.F[cf], w, cut):
        c = ids[c[:-1] if c[0] == c[-1] else c]; gap = np.linalg.norm(m.P[c[0]] - m.P[c[-1]]) if len(c) > 2 else 9
        if gap > .08 or np.ptp(m.P[c], axis=0).max() > .2: continue
        c = m.copy(c); m.src[c] = -1; m.tag[c] = 0; dress = np.median(body.texel(tex, m.U[c])[:, 0]) > 165; m.U[c] = swatch_uv('shirt' if dress else 'cloth', np.full(len(c), .5), np.linspace(.3, .6, len(c)), tex); mid = m.copy(c[:1])[0]
        for a in 'PNW': getattr(m, a)[mid] = getattr(m, a)[c].mean(0)
        m.src[mid] = -1; add += [[c[(i + 1) % len(c)], c[i], mid] for i in range(len(c))]
    if add: m.F = np.vstack([m.F, add]); L = np.r_[L, np.full(len(add), CLOTH)]
    # Open strands: a second skin facing in, a few rings from the edge.
    hf = np.nonzero((L == HAIR) & (m.P[m.F][:, :, 1].mean(1) < 1.6))[0]; f = w[m.F[hf]] if len(w) == len(m.P) else m.weld()[m.F[hf]]; k = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); _, inv, cnt = np.unique(k, axis=0, return_inverse=True, return_counts=True); edge = np.zeros(f.max() + 1, bool); edge[k[cnt[inv.ravel()] == 1]] = True
    for _ in range(3): edge[f[edge[f].any(1)]] = True
    b = m.F[hf[edge[f].any(1)]]; v = np.unique(b); to = np.arange(len(m.P)); to[v] = m.copy(v); m.P[to[v]] -= m.N[v] * .0004; m.N[to[v]] *= -1; m.src[to[v]] = -1; m.tag[to[v]] |= 16; m.F = np.vstack([m.F, to[b][:, ::-1]]); print('strands parted at', len(dup), 'points,', len(add), 'triangles closing the jacket,', len(b), 'strand backs')
    return np.r_[L, np.full(len(b), HAIR)]


def page_notes(to, old, at, chains, places):
    """What a page needs to move the new joints. review-engine/kt-springs.js reads it from the armature's extras.
    goals: for each point of a chain, the joints that lead it: name, share, where the point sits from that joint, and whose leg it is (1 left, 2 right).
    solids' radius is per chain point ('clear'): never more than her standing pose leaves room for."""
    r = lambda v: [round(float(x), 5) for x in v]; share = lambda g, p: [[to(n), round(float(v / g[g > .02].sum()), 4), *r(p - at[n]), 0 if n[:-1] not in ('Hip', 'Knee', 'Ankle') else 1 if n[-1] == 'L' else 2] for n, v in zip(old, g) if v > .02]
    return {'version': 2, 'chest': to('Chest'), 'seat': clips.SEAT, 'legs': {s: {'hip': to('Hip' + s), 'knee': to('Knee' + s), 'foot': to('Ankle' + s)} for s in 'LR'},
            'chains': [{'kind': c['kind'], 'out': r(c['out']), 'lat': clips.aside(c['out']), 'root': to(c['root']), 'joints': [to(n) for n in c['joints']], 'points': [r(p) for p in c['pts']], 'goals': [share(g, np.array(p)) for g, p in zip(c['was'], c['pts'])]} for c in chains],
            'solids': [{'joint': to(n), 'a': r(np.array(a) - at[n]), 'b': r(np.array(b) - at[n]), 'for': k, 'clear': [[round(max(0., min(rad, clips.apart(np.array(p), a, b)[0] - .004)), 4) for p in c['pts']] for c in chains if c['kind'] == k]} for n, a, b, rad, k in SOLID],
            'hands': {s: {f: [{'joint': to(f'{f}{s}{i + 1}'), 'bend': r(places[s][f, i][1]), 'spread': r(places[s][f, i][2]), 'rest': hands.RELAX[f][i]} for i in range(3)] for f in hands.FINGERS} for s in 'LR'}, 'spread': {f: hands.RELAX[f][3] for f in hands.FINGERS},
            'arms': {s: {k: to(n + s) for k, n in dict(clavicle='Clavicle', upper='Shoulder', upperTwist='UpperTwist', fore='Elbow', foreTwist='ForeTwist', hand='Wrist').items()} for s in 'LR'}}


def save(built, g, webp, out, to=lambda n: n):
    """Write one file. g: the original it replaces, for its face parts, clips and joint names."""
    src, m, _, _, old, names, parent, at, W, chains, places = built; j = copy.deepcopy(g.j); w = Writer(); A0 = g.j['accessors']; p0, q0 = g.j['meshes'][0]['primitives'][:2]
    assert np.array_equal(g.acc(p0['attributes']['POSITION']), src.acc(src.j['meshes'][0]['primitives'][0]['attributes']['POSITION'])), 'the two files are not the same body'
    sk = j['skins'][0]; mine = [j['nodes'][i]['name'] for i in sk['joints']]; assert mine == [to(n) for n in old], mine; W = W[m.prune()]; ok = m.src >= 0
    J, B, kept = rig.pack(W, g.acc(p0['attributes']['JOINTS_0']), g.acc(p0['attributes']['WEIGHTS_0']), m.src)
    def back(name, v, kind, top):      # points that were there before go back byte for byte
        a = g.acc(p0['attributes'][name]); q = np.clip(np.round(v * top), -top, top).astype(a.dtype) if top else v.astype('<f4'); q[ok] = a[m.src[ok]]; return w.add(q, kind, bool(top), 34962, not top)
    cp = lambda i, target=None: w.add(g.acc(i), A0[i]['type'], A0[i].get('normalized', False), target, 'min' in A0[i])
    p, q = j['meshes'][0]['primitives'][:2]
    p['attributes'] = dict(POSITION=back('POSITION', m.P, 'VEC3', 0), NORMAL=back('NORMAL', m.N, 'VEC3', 32767), TEXCOORD_0=back('TEXCOORD_0', m.U, 'VEC2', 65535), JOINTS_0=w.add(J, 'VEC4', target=34962), WEIGHTS_0=w.add(B, 'VEC4', True, 34962))
    p['indices'] = w.add(m.F.astype('<u4').reshape(-1, 1), 'SCALAR', target=34963); p['targets'] = [{'POSITION': w.sparse(d)} for d in m.M]
    q['attributes'] = {k: cp(i, 34962) for k, i in q0['attributes'].items()}; q['indices'] = cp(q0['indices'], 34963); q['targets'] = [{'POSITION': w.sparse(g.acc(t['POSITION']))} for t in q0['targets']]

    # ---- Joints: the old ones keep their numbers, new ones follow. The lining that used to fill the holes under her arms goes.
    N = j['nodes']
    if N[-1]['name'] == 'KT_Lining':
        N.pop(); [n['children'].remove(len(N)) for n in N if len(N) in n.get('children', [])]; j['meshes'] = j['meshes'][:1]
    num = dict(zip(old, sk['joints'])); name = {i: n for n, i in num.items()}; before = {n: None for n in old}; before.update({name[c]: name[i] for i, n in enumerate(N) if i in name for c in n.get('children', [])}); now = {**before, **parent, 'ShoulderL': 'ClavicleL', 'ShoulderR': 'ClavicleR'}
    for n in names[len(old):]: num[n] = len(N); N.append({'name': to(n)})
    for n in names[len(old):] + ['ShoulderL', 'ShoulderR']:
        N[num[n]]['translation'] = (at[n] - at[now[n]]).tolist(); N[num[now[n]]].setdefault('children', []).append(num[n])
    for s in 'LR': N[num['Chest']]['children'].remove(num['Shoulder' + s])
    sk['joints'] = [num[n] for n in names]; ib = g.acc(g.j['skins'][0]['inverseBindMatrices']); assert np.abs(ib[:, 12:15] + np.array([at[n] for n in old])).max() < 1e-4, 'joints are not where the skin says'
    I = np.tile(np.eye(4, dtype='<f4').ravel(), (len(names), 1)); I[:, 12:15] = [-at[n] for n in names]; I[:len(old)] = ib; sk['inverseBindMatrices'] = w.add(I, 'MAT4')

    # ---- Clips: old channels as they were, plus the hair and skirt.
    arm = next(n for n in N if num['Pelvis'] in n.get('children', [])); up = np.eye(4); up[:3, 3] = arm.get('translation', [0, 0, 0]); rest = {n: np.array(g.j['nodes'][num[n]].get('translation', [0, 0, 0]), float) for n in old}; order = []
    def visit(n): order.append(n); [visit(c) for c in old if before[c] == n]
    visit('Pelvis')
    for a, a0 in zip(j['animations'], g.j['animations']):
        tr = {(name[c['target']['node']], c['target']['path']): v for c, v in zip(a0['channels'], clips.tracks(g, a0).values())}; times = {}
        for s in a['samplers']: i = s['input']; times[i] = s['input'] = times[i] if i in times else cp(i)
        for c in a['channels']:
            i = a0['samplers'][c['sampler']]['output']; n = name[c['target']['node']]; v = g.acc(i)
            if n in ('ShoulderL', 'ShoulderR') and c['target']['path'] == 'translation': v = (v + (at['Chest'] - at['Clavicle' + n[-1]])).astype('<f4')      # the collarbone now covers part of the way
            a['samplers'][c['sampler']]['output'] = w.add(v, A0[i]['type'], A0[i].get('normalized', False))
        ts, qs, slide = clips.bake(tr, chains, order, before, rest, up, at, old, SOLID); T = w.add(ts.astype('<f4')[:, None], 'SCALAR', bounds=True)
        for n, v in qs.items(): a['samplers'].append({'input': T, 'output': w.add(np.round(v * 32767).astype('<i2'), 'VEC4', True), 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': num[n], 'path': 'rotation'}})
        for n, v in slide.items(): a['samplers'].append({'input': T, 'output': w.add(v.astype('<f4'), 'VEC3'), 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': num[n], 'path': 'translation'}})
    arm.setdefault('extras', {})['rig'] = page_notes(to, old, at, chains, places)
    for i, im in enumerate(j['images']): im['bufferView'] = w.view(webp if i == 1 else g.image(i))
    j['asset']['generator'] = 'KT rig 2 (mall-world/tools/rig/build.py)'; w.save(out, j); return kept, len(m.P), len(m.F), len(names)


if __name__ == '__main__':
    game, host, hand, out_game, out_host = sys.argv[1:6]
    if 'ClavicleL' in joints(Glb(game)): sys.exit('this model already has the new skeleton: start from the original (see README.md)')
    b = build(game, hand); webp = cv2.imencode('.webp', paint(b[3], b[1], b[2])[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, 96])[1].tobytes()
    for src, out, to in ((game, out_game, lambda n: n), (host, out_host, HOST.get)):
        print(out, 'kept %d of %d points exactly, %d triangles, %d joints' % save(copy.deepcopy(b), Glb(src), webp, out, to), pathlib.Path(out).stat().st_size, 'bytes')
