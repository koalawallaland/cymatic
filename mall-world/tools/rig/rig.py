"""KT's skeleton: which joints are added, and how every point of her is shared between them."""
import numpy as np
from body import CLOTH, HAIR, BOOT, HAND, SKIRT, EAR, texel
from mesh import smooth
from hands import FINGERS
import jacket

SIDES = (('L', 1), ('R', -1))
# Strand and skirt chains: name, angle round her (0 in front, + to her left), and the heights of its three joints and its end.
HAIR_CHAINS = [(n + s, a * k, h) for n, a, h in (('HairFront', 30, (1.635, 1.535, 1.44, 1.35)), ('HairSide', 82, (1.63, 1.51, 1.40, 1.30)), ('HairBack', 128, (1.61, 1.47, 1.35, 1.25)), ('HairMid', 164, (1.60, 1.455, 1.33, 1.21))) for s, k in SIDES]
# How much of her head's turn each hair chain takes at its root, two joints and end; the rest goes with her chest. It eases round her, so strands never cross.
TURN = {'HairFront': (1, .85, .62, .45), 'HairSide': (1, .87, .70, .58), 'HairBack': (1, .92, .82, .74), 'HairMid': (1, .95, .88, .82)}
SKIRT_CHAINS = [(n, a, (.965, .79, .61, .425)) for n, a in (('SkirtF', 0), ('SkirtFL', 45), ('SkirtL', 90), ('SkirtBL', 135), ('SkirtB', 180), ('SkirtBR', -135), ('SkirtR', -90), ('SkirtFR', -45))]
HAIR_AXIS, SKIRT_AXIS = np.array([0, -.07]), np.array([0, .005])      # x, z of the line each set turns about


def ramp(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def angle(P, axis): return np.degrees(np.arctan2(P[:, 0] - axis[0], P[:, 2] - axis[1]))


def verts_of(m, L, *labels):
    v = np.zeros(len(m.P), bool); v[m.F[np.isin(L, labels)]] = True; return v


def chain_points(P, W, chains, axis, band, wide):
    """Where each chain runs: the middle of the cloth or hair there, and what moved that spot before (its share of the old joints)."""
    th = angle(P, axis); pts, was = [], []
    for name, a, hs in chains:
        near = np.abs((th - a + 180) % 360 - 180); p, g = [], []
        for h in hs:
            q = np.argsort((near / wide) ** 2 + ((P[:, 1] - h) / band) ** 2)[:40]
            c = np.median(P[q], 0); r = np.hypot(c[0] - axis[0], c[2] - axis[1]); p.append([axis[0] + r * np.sin(np.radians(a)), h, axis[1] + r * np.cos(np.radians(a))]); g.append(W[q].mean(0))
        pts.append(p); was.append(g)
    return np.array(pts), np.array(was)


def share_round(th, chains):
    """Each point's share of the two chains either side of it."""
    a = np.array([c[1] for c in chains], float) % 360; o = np.argsort(a); a = a[o]; t = np.asarray(th) % 360; i = np.searchsorted(a, t, 'right') - 1; j = (i + 1) % len(a); i = i % len(a)
    gap = (a[j] - a[i]) % 360; gap[gap == 0] = 360; k = ((t - a[i]) % 360) / gap; k = k * k * (3 - 2 * k); S = np.zeros((len(t), len(a))); S[np.arange(len(t)), o[i]] += 1 - k; S[np.arange(len(t)), o[j]] += k; return S


def down(y, hs, blend=.46):
    """How far down a chain a height is, as shares of (above it, joint 1, 2, 3)."""
    hs = np.array(hs); s = np.interp(-y, -hs, [0, 1, 2, 3]); s = np.where(y > hs[0], -(y - hs[0]) / (hs[0] - hs[1]), s); c = [ramp(k - blend, k + blend, s) for k in range(3)]
    return np.c_[1 - c[0], c[0] - c[0] * c[1], c[0] * c[1] * (1 - c[2]), c[0] * c[1] * c[2]]


def build(m, L, old, H, hand_joints, hand_rows, seams):
    """Names, parents, rest places and the new weight table. old: original joint names, H: their places."""
    ix = {n: i for i, n in enumerate(old)}; names = list(old); parent = {}; at = dict(H); P = m.P
    def add(n, p, where): names.append(n); parent[n] = p; at[n] = np.asarray(where, float)
    for s, k in SIDES:
        add('Clavicle' + s, 'Chest', [k * .035, 1.478, -.035]); add('UpperTwist' + s, 'Shoulder' + s, H['Shoulder' + s]); add('ForeTwist' + s, 'Elbow' + s, (H['Elbow' + s] + H['Wrist' + s]) / 2); add('Toe' + s, 'Ankle' + s, [k * .052, .032, .058])
    for s, k in SIDES:
        for f in FINGERS:
            for i in range(3): add(f'{f}{s}{i + 1}', f'Wrist{s}' if i == 0 else f'{f}{s}{i}', hand_joints[s][f, i][0])
    for s, k in SIDES: add('Ear' + s, 'Head', [k * .085, 1.80, -.03])
    hv, sv = verts_of(m, L, HAIR), verts_of(m, L, SKIRT); real = m.src >= 0
    arms = [ix[n + s] for n in ('Shoulder', 'Elbow', 'Wrist', 'Grip') for s in 'LR']; plain = m.W.copy(); plain[:, arms] = 0; lone = plain.sum(1) < .04
    c = np.clip((P[:, 1] - H['Spine'][1]) / (H['Chest'][1] - H['Spine'][1]), 0, 1); plain[lone] = 0; plain[lone, ix['Chest']] = c[lone]; plain[lone, ix['Spine']] = 1 - c[lone]; plain /= plain.sum(1, keepdims=True)
    chains = []
    for group, v, ax, band, wide, root in ((HAIR_CHAINS, hv & real & (P[:, 1] < 1.66), HAIR_AXIS, .03, 12, 'Head'), (SKIRT_CHAINS, sv & real, SKIRT_AXIS, .02, 11, 'Pelvis')):
        pts, was = chain_points(P[v], plain[v], group, ax, band, wide)
        for (n, a, hs), p, g in zip(group, pts, was):
            if root == 'Head': g = np.zeros((4, len(old))); g[:, ix['Head']] = TURN[n[:-1]]; g[:, ix['Chest']] = 1 - g[:, ix['Head']]
            for i in range(3): add(f'{n}{i + 1}', root if i == 0 else f'{n}{i}', p[i])
            chains.append(dict(name=n, root=root, kind='hair' if root == 'Head' else 'skirt', out=np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))]), joints=[f'{n}{i + 1}' for i in range(3)], pts=p, was=g))
    new = {n: i for i, n in enumerate(names)}; W = np.zeros((len(P), len(names))); W[:, :len(old)] = m.W; w = m.weld(); w2 = w + (w.max() + 1) * (m.tag & 1)

    # ---- Jacket, sleeves, hands. How much each point belongs to the arm is one smooth step across the armhole, and below the armpit the two sides part.
    cloth = verts_of(m, L, CLOTH, HAND) & (P[:, 1] > .97) & (P[:, 1] < 1.6); sleeve = ((m.tag & 1) == 1) | (np.abs(P[:, 0]) > .285)
    for s, k in SIDES:
        X = P[:, 0] * k; me = cloth & (X > .02); below = np.maximum(jacket.ARMPIT - P[:, 1], 0); u = X - .2 + np.where(sleeve, 1.3 * below, -1.3 * below)
        a = np.where(me, ramp(-.055, .06, u), 0); a[me & sleeve & (P[:, 1] < 1.2)] = 1; a[me & ~sleeve & (P[:, 1] < 1.27)] = 0
        a = smooth(a[:, None], m.F, w2, 14)[:, 0] * me; a = np.where(a < .012, 0, np.where(a > .988, 1, a)); keep = me & (a == 0) & (m.W[:, arms].sum(1) < .004)
        sh, el, wr = (H[n + s] for n in ('Shoulder', 'Elbow', 'Wrist')); d = (el - sh) / np.linalg.norm(el - sh) + (wr - el) / np.linalg.norm(wr - el); d /= np.linalg.norm(d); e = ramp(-.06, .06, (P - el) @ d)
        o = m.W[:, [ix[n + s] for n in ('Shoulder', 'Elbow', 'Wrist', 'Grip')]]; f = (wr - el) / np.linalg.norm(wr - el); hand = np.where(o.sum(1) > .3, (o[:, 2] + o[:, 3]) / np.maximum(o.sum(1), 1e-9), ramp(-.03, .03, (P - wr) @ f)) * e
        up, fo = (P - sh) @ (el - sh) / ((el - sh) @ (el - sh)), (P - el) @ (wr - el) / ((wr - el) @ (wr - el)); tu, tf = 1 - ramp(.1, .85, up), ramp(.15, .9, fo)
        q = me & ~keep; W[q] = 0; W[q, :len(old)] = plain[q] * (1 - a[q])[:, None]
        for n, v in (('Shoulder', (1 - e) * (1 - tu)), ('UpperTwist', (1 - e) * tu), ('Elbow', (e - hand) * (1 - tf)), ('ForeTwist', (e - hand) * tf), ('Wrist', hand)): W[q, new[n + s]] += (a * v)[q]
        c = ramp(.05, .155, X) * ramp(1.27, 1.40, P[:, 1]) * me; i = new['Clavicle' + s]; W[:, i] += W[:, ix['Chest']] * c; W[:, ix['Chest']] *= 1 - c
    # ---- The new jacket walls hang from the edges they are sewn to.
    for ids, sew in seams:
        a, b = (W[i] * (1 - k[:, None]) + W[j] * k[:, None] for i, j, k in sew); n = len(ids) // len(a); s = np.linspace(0, 1, n)[None, :, None]; W[ids] = (a[:, None] * (1 - s) + b[:, None] * s).reshape(len(ids), -1)
    # ---- Fingers
    for s, (rows, G) in hand_rows.items():
        W[rows] = 0; W[rows, ix['Wrist' + s]] = G[:, 0]
        for i, f in enumerate(FINGERS):
            for k in range(3): W[rows, new[f'{f}{s}{k + 1}']] = G[:, 1 + i * 3 + k]
    # ---- Toes
    bv = verts_of(m, L, BOOT)
    for s, k in SIDES: q = bv & (P[:, 0] * k > 0) & (P[:, 1] < .12); t = ramp(.03, .085, P[:, 2]) * q; W[:, new['Toe' + s]] = W[:, ix['Ankle' + s]] * t; W[:, ix['Ankle' + s]] *= 1 - t
    # ---- Headphones: rigid, easing into the hair where they join it
    ev = verts_of(m, L, EAR); both = ev & verts_of(m, L, HAIR, CLOTH, BOOT)
    from scipy.spatial import cKDTree
    if both.any():
        d = cKDTree(P[both]).query(P[ev])[0]; t = np.zeros(len(P)); t[ev] = ramp(0, .012, d)
        for s, k in SIDES: q = t * (P[:, 0] * k > 0); W[:, new['Ear' + s]] = W[:, ix['Head']] * q; W[:, ix['Head']] *= 1 - q
    # ---- Hair and skirt
    touch = hv & verts_of(m, L, CLOTH) & (P[:, 1] < 1.62); glue = np.zeros(len(P)); glue[hv] = np.exp(-(cKDTree(P[touch]).query(P[hv])[0] / .009) ** 2) if touch.any() else 0
    back = ~((P[:, 2] > -.03) & (np.abs(P[:, 0]) < .15)); glue *= np.where(back, ramp(1.50, 1.56, P[:, 1]), 1); front = touch & ~back
    if front.any(): glue[hv & ~back] = np.exp(-(cKDTree(P[front]).query(P[hv & ~back])[0] / .055) ** 2)      # her front locks run into her collar: they keep following head and chest there, and only sway higher up
    q = hv & (P[:, 1] < 1.72); S = share_round(angle(P[q], HAIR_AXIS), HAIR_CHAINS); Y = np.zeros((q.sum(), len(names)))
    for i, (n, a, hs) in enumerate(HAIR_CHAINS):
        D = down(P[q, 1], hs) * S[:, i:i + 1]; Y[:, ix['Head']] += D[:, 0]
        for k in range(3): Y[:, new[f'{n}{k + 1}']] = D[:, k + 1]
    base = W[touch]; near = cKDTree(P[touch]).query(P[q])[1] if touch.any() else None; g = glue[q][:, None]; own = np.where(back[q][:, None], base[near], np.pad(plain, ((0, 0), (0, len(names) - len(old))))[q]) if near is not None else 0; W[q] = Y * (1 - g) + own * g
    q = sv & ~bv; t = 1 - ramp(.70, .96, P[q, 1]); S = share_round(angle(P[q], SKIRT_AXIS), SKIRT_CHAINS); Y = np.zeros((q.sum(), len(names)))
    for i, (n, a, hs) in enumerate(SKIRT_CHAINS):
        D = down(P[q, 1], hs) * S[:, i:i + 1]; Y[:, new[f'{n}1']] = D[:, 0] + D[:, 1]
        for k in (1, 2): Y[:, new[f'{n}{k + 1}']] = D[:, k + 1]
    W[q] = Y * t[:, None] + W[q] * (1 - t[:, None])
    return names, parent, at, W, chains


def pack(W, J0, W0, src):
    """Four influences a point, adding to exactly 255. Points whose shares did not change keep their original bytes."""
    o = np.argsort(-W, 1, kind='stable')[:, :4]; v = np.take_along_axis(W, o, 1); v[v < .002] = 0; v /= v.sum(1, keepdims=True); r = v * 255; b = np.floor(r).astype(int); left = 255 - b.sum(1); k = np.argsort(-(r - b), 1)
    for i in range(4): b[np.arange(len(b)), k[:, i]] += left > i
    o[b == 0] = 0; J, B = o.astype('u1'), b.astype('u1'); same = np.nonzero(src >= 0)[0]; full = np.zeros((len(same), W.shape[1])); np.add.at(full, (np.arange(len(same))[:, None], J0[src[same]].astype(int)), W0[src[same]] / 255.)
    q = same[np.abs(full - W[same]).max(1) < .002]; J[q], B[q] = J0[src[q]], W0[src[q]]; return J, B, len(q)
