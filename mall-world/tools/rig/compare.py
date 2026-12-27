"""Proof that the old clips still look the same: skins every point of the old and new model through every clip and measures the gap.

    python3 compare.py old.glb new.glb
"""
import sys, pathlib
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from glb import Glb
from clips import tracks, sample, world


def load(path):
    g = Glb(path); N = g.j['nodes']; sk = g.j['skins'][0]; names = [N[i]['name'] for i in sk['joints']]; num = dict(zip(names, sk['joints'])); inv = {i: n for n, i in num.items()}
    parent = {inv[c]: inv[i] for i in inv for c in N[i].get('children', [])}; arm = next(n for n in N if sk['joints'][0] in n.get('children', []) or any(c in inv and inv[c] not in parent for c in n.get('children', []))); up = np.eye(4); up[:3, 3] = arm.get('translation', [0, 0, 0])
    order = []
    def visit(n): order.append(n); [visit(c) for c in names if parent.get(c) == n]
    [visit(n) for n in names if n not in parent]
    p = g.j['meshes'][0]['primitives'][0]['attributes']; ib = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); return dict(g=g, names=names, parent=parent, order=order, up=up, ib=ib, rest={n: np.array(N[num[n]].get('translation', [0, 0, 0]), float) for n in names}, P=g.acc(p['POSITION']).astype(float), U=g.acc(p['TEXCOORD_0']) / 65535, J=g.acc(p['JOINTS_0']).astype(int), W=g.acc(p['WEIGHTS_0']) / 255)


def skinned(m, local, rows):
    M = world(local, m['order'], m['parent'], m['rest'], m['up']); T = np.array([M[n] for n in m['names']]) @ m['ib']; B = np.einsum('vk,vkij->vij', m['W'][rows], T[m['J'][rows]]); return np.einsum('vij,vj->vi', B[:, :3, :3], m['P'][rows]) + B[:, :3, 3]


if __name__ == '__main__':
    a, b = load(sys.argv[1]), load(sys.argv[2]); d, i = cKDTree(np.c_[a['P'], a['U'] * .05]).query(np.c_[b['P'], b['U'] * .05]); same = np.nonzero(d < 1e-7)[0]; i = i[same]
    # Fold the new joints onto the ones they came from, to see which points were left alone.
    up = lambda n: n if n in a['names'] else up(b['parent'][n]); to = np.array([a['names'].index(up(n)) for n in b['names']]); n = len(a['names']); A, B = np.zeros((len(same), n)), np.zeros((len(same), n)); r = np.arange(len(same))[:, None]
    np.add.at(A, (r, a['J'][i]), a['W'][i]); np.add.at(B, (r, to[b['J'][same]]), b['W'][same]); part = lambda *w: sum(b['W'][same][:, k] * np.isin(b['J'][same][:, k], [q for q, x in enumerate(b['names']) if x.lower().startswith(w)]) for k in range(4)) > .004
    hair, skirt = part('hair'), part('skirt'); left = (np.abs(A - B).max(1) < .005) & ~hair & ~skirt; arm = ~left & ~hair & ~skirt
    groups = {'untouched': left, 'jacket and sleeves': arm, 'hair': hair, 'skirt': skirt}; print(len(a['P']), 'points before,', len(b['P']), 'after,', len(same), 'shared:', {k: int(v.sum()) for k, v in groups.items()})
    print('standing still, everything:', round(float(np.linalg.norm(skinned(a, {}, i) - skinned(b, {}, same), axis=1).max()) * 1000, 4), 'mm'); worst = 0
    for x, y in zip(a['g'].j['animations'], b['g'].j['animations']):
        ta, tb = tracks(a['g'], x), tracks(b['g'], y); end = max(t[-1] for t, _ in ta.values()); D = np.array([np.linalg.norm(skinned(a, sample(ta, t), i) - skinned(b, sample(tb, t), same), axis=1) for t in np.linspace(0, end, 40)]) * 1000
        print(x['name'], {k: f'max {D[:, v].max():.2f} mm, median {np.median(D[:, v]):.2f}' for k, v in groups.items()}); worst = max(worst, D[:, left].max())
    print('worst on untouched points:', round(float(worst), 3), 'mm'); sys.exit(worst > 2)
