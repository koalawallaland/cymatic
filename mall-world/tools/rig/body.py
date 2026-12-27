"""What each part of KT's one-piece sculpt is: jacket and dress, hair, boots, hands, skirt, headphones."""
import numpy as np
from embreex import rtcore_scene as rts
from embreex.mesh_construction import TriangleMesh

CLOTH, HAIR, BOOT, HAND, SKIRT, EAR = range(6)


def texel(tex, uv):
    h, w = tex.shape[:2]; return tex[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)].astype(float)


def first_hits(P, F, origins, dirs):
    s = rts.EmbreeScene(); TriangleMesh(s, P[F].astype('f4')); h = s.run(np.asarray(origins, 'f4'), np.asarray(dirs, 'f4')); return np.unique(h[h >= 0])


def label(P, F, U, tex, w):
    c = texel(tex, U)[F].mean(1) * .5 + texel(tex, U[F].mean(1)) * .5; r, g, b = c.T; C = P[F].mean(1); x, y, z = np.abs(C[:, 0]), C[:, 1], C[:, 2]
    mx, mn = c.max(1), c.min(1); sat = (mx - mn) / (mx + 1); f = w[F]; L = np.zeros(len(F), int)
    hair = (y > 1.13) & (r > g * 1.28) & (sat > .28) & (g > b * .95); L[hair] = HAIR
    L[(mx < 70) & (y < .84)] = BOOT; hand = (x > .3) & (y < 1.065) & (y > .85) & (r > 150); L[hand] = HAND
    L[(y < 1.0) & ~hand & (r > 130) & (sat < .35) & (x < .36)] = SKIRT; L[(y > 1.76) & (x > .07) & (sat < .2) & (mx > 90) & (z > -.13)] = EAR
    def vote(L, rounds, only=None):
        for _ in range(rounds):
            V = np.zeros((w.max() + 1, 6))
            for k in range(3): np.add.at(V, (f[:, k], L), 1)
            S = V[f].sum(1); S[np.arange(len(F)), L] += 2; n = S.argmax(1); L = n if only is None else np.where(only(L), n, L)
        return L
    L = vote(L, 4)
    # Under her hair the jacket is painted hair-brown. Seen from inside her, the first thing out is the jacket, never a strand.
    H, T = np.meshgrid(np.linspace(1.15, 1.54, 420), np.linspace(0, 2 * np.pi, 1500, endpoint=False)); H, T = H.ravel(), T.ravel(); D = np.c_[np.cos(T), 0 * T, np.sin(T)]; shell = np.zeros(len(F), bool)
    for ox, oz in ((0, -.03), (.1, -.03), (-.1, -.03), (.17, -.04), (-.17, -.04), (.05, 0), (-.05, 0), (.2, -.04), (-.2, -.04), (.225, -.05), (-.225, -.05)): shell[first_hits(P, F, np.c_[0 * H + ox, H, 0 * H + oz], D)] = True
    size = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
    L[(L == HAIR) & shell & (y < 1.5)] = CLOTH
    th, ph = np.meshgrid(np.linspace(.15, 1.5, 300), np.linspace(0, 2 * np.pi, 900)); D = np.c_[(np.sin(th) * np.cos(ph)).ravel(), -np.cos(th).ravel(), (np.sin(th) * np.sin(ph)).ravel()]; hood = np.zeros(len(F), bool)
    for ox in (-.1, -.06, 0, .06, .1): hood[first_hits(P, F, np.tile([ox, 1.56, -.06], (len(D), 1)), D)] = True
    L[(L == HAIR) & hood & (size > .4e-4) & (y < 1.56) & ((x > .09) | (z < -.02))] = CLOTH
    # A curl the rays clipped: a small island of cloth inside hair goes back to hair.
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    k = np.nonzero((L == CLOTH) & (y > 1.2))[0]; n = w.max() + 1; e = f[k]; q = connected_components(coo_matrix((np.ones(2 * len(e)), (e[:, [0, 1]].ravel(), e[:, [1, 2]].ravel())), (n, n)), False)[1][e[:, 0]]; cnt = np.bincount(q); small = cnt[q] < 60
    brown = np.zeros(n); np.add.at(brown, w[F[hair]].ravel(), 1); L[k[small & (brown[e].min(1) > 0)]] = HAIR
    L[hair & (y < 1.5) & ((x > .236 + (1.45 - y) * .55) | ((z < -.07) & (x > .225 + np.maximum(1.45 - y, 0) * .55)))] = HAIR
    L[(L == CLOTH) & (y > 1.37) & (y < 1.5) & (z < -.07) & (x > .248 + (1.45 - y) * .55)] = HAIR      # green-tinged curl tips, out past the sleeve
    # A loose curl tip is hair all through.
    q = connected_components(coo_matrix((np.ones(2 * len(f)), (f[:, [0, 1]].ravel(), f[:, [1, 2]].ravel())), (n, n)), False)[1][f[:, 0]]; few = np.bincount(q)[q] < 200; L[few & (y > 1.2) & (np.bincount(q, hair)[q] > .3 * np.bincount(q)[q])] = HAIR
    L[few & (y < 1.47) & (z > .08)] = CLOTH      # her jacket's drawstrings are hair-brown too
    return vote(L, 2, lambda L: (L == HAIR) | (L == CLOTH))
