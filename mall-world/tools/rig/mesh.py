"""KT's body mesh as numpy arrays: labels, clean cuts, and patches over the holes a cut leaves."""
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components


class Mesh:
    """P N U: position, normal, uv. W: a full weight table over the original joints. M: morph deltas (shapes, V, 3). src: which original vertex (-1: new)."""
    def __init__(s, P, N, U, W, F, morphs):
        s.P, s.N, s.U, s.W, s.F = P, N, U, W, F; s.M = morphs; s.src = np.arange(len(P)); s.tag = np.zeros(len(P), int)

    def mix(s, a, b, t):
        """New vertices part of the way from a to b."""
        t = t[:, None]; k = len(s.P)
        for n in 'PNUW': v = getattr(s, n); setattr(s, n, np.vstack([v, v[a] * (1 - t) + v[b] * t]))
        s.M = np.concatenate([s.M, (s.M[:, a] * (1 - t) + s.M[:, b] * t).astype('f4')], 1); s.src = np.r_[s.src, np.full(len(a), -1)]; s.tag = np.r_[s.tag, np.zeros(len(a), int)]
        return np.arange(k, k + len(a))

    def copy(s, v):
        k = len(s.P)
        for n in 'PNUW': a = getattr(s, n); setattr(s, n, np.vstack([a, a[v]]))
        s.M = np.concatenate([s.M, s.M[:, v]], 1); s.src = np.r_[s.src, s.src[v]]; s.tag = np.r_[s.tag, s.tag[v]]; return np.arange(k, k + len(v))

    def append(s, P, N, U, W, F, tag=0):
        k = len(s.P); s.P = np.vstack([s.P, P]); s.N = np.vstack([s.N, N]); s.U = np.vstack([s.U, U]); s.W = np.vstack([s.W, W])
        s.M = np.concatenate([s.M, np.zeros((len(s.M), len(P), 3), 'f4')], 1); s.src = np.r_[s.src, np.full(len(P), -1)]; s.tag = np.r_[s.tag, np.full(len(P), tag)]
        s.F = np.vstack([s.F, np.asarray(F) + k]); return np.arange(k, k + len(P))

    def weld(s, tol=1e-5):
        _, i = np.unique(np.round(s.P / tol).astype(np.int64), axis=0, return_inverse=True); return i.ravel()

    def slice(s, faces, d):
        """Split the given faces where d (one value per vertex) changes sign. Returns, for every face, the face it came from."""
        F = s.F; sg = d > 0; f = F[faces]; n = sg[f].sum(1); cut = faces[(n == 1) | (n == 2)]; origin = np.arange(len(F))
        if not len(cut): return origin
        f = F[cut]; odd = np.where(sg[f].sum(1, keepdims=True) == 1, sg[f], ~sg[f]).argmax(1); f = f[np.arange(len(f))[:, None], (odd[:, None] + [0, 1, 2]) % 3]
        e = np.vstack([f[:, [0, 1]], f[:, [0, 2]]]); e = np.sort(e, 1); ue, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel()
        t = d[ue[:, 0]] / (d[ue[:, 0]] - d[ue[:, 1]]); new = s.mix(ue[:, 0], ue[:, 1], t)[inv]; a, b = new[:len(f)], new[len(f):]
        s.F = np.vstack([np.delete(F, cut, 0), np.c_[f[:, 0], a, b], np.c_[a, f[:, 1], f[:, 2]], np.c_[a, f[:, 2], b]])
        return np.r_[np.delete(origin, cut), cut, cut, cut]

    def drop(s, faces): s.F = np.delete(s.F, faces, 0)

    def pieces(s, faces=None):
        w = s.weld(); f = w[s.F if faces is None else s.F[faces]]; n = w.max() + 1
        l = connected_components(coo_matrix((np.ones(2 * len(f)), (f[:, [0, 1]].ravel(), f[:, [1, 2]].ravel())), (n, n)), False)[1]; return l[f[:, 0]]

    def prune(s):
        used = np.zeros(len(s.P), bool); used[s.F] = True; to = np.cumsum(used) - 1; s.F = to[s.F]
        for n in ('P', 'N', 'U', 'W', 'src', 'tag'): setattr(s, n, getattr(s, n)[used])
        s.M = s.M[:, used]; return used


def rim_loops(F, w, at):
    """Open edges as chains of welded vertex ids. at: welded id -> keep?"""
    f = w[F]; e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); k = np.sort(e, 1); _, inv, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); e = e[c[inv.ravel()] == 1]
    e = e[at[e[:, 0]] & at[e[:, 1]]]; nxt = {}
    for a, b in e: nxt.setdefault(a, []).append(b)
    chains = []
    while nxt:
        heads = set(nxt) - {b for v in nxt.values() for b in v}; a = next(iter(heads or nxt)); c = [a]
        while nxt.get(a):
            b = nxt[a].pop(); nxt[a] or nxt.pop(a); c.append(b); a = b
        nxt.pop(a, None) if a in nxt and not nxt[a] else None; chains.append(c)
    return chains


def smooth(values, F, w, rounds, lam=.5, hold=None):
    """Even out per-vertex values over the welded surface."""
    n = w.max() + 1; f = w[F]; e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1
    L = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; x = np.zeros((n, values.shape[1])); x[w] = values; h = np.zeros(n, bool)
    if hold is not None: h[w[hold]] = True
    x0 = x.copy()
    for _ in range(rounds): x = x + lam * (L @ x - x); x[h] = x0[h]
    lone = np.asarray(A.sum(1)).ravel() == 0; x[lone] = x0[lone]
    return x[w]


def normals(P, F, w=None):
    w = np.arange(len(P)) if w is None else w; n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros((w.max() + 1, 3))
    for k in range(3): np.add.at(N, w[F[:, k]], n)
    return (N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-20))[w]
