"""Do prime paces change how a network breaks into islands? 400 oscillators, 40 runs each for primes and for fakes that keep 2, 3 and 5.
Usage: build islands.c, then python3 islands.py [runs, default 40]"""
import ctypes, sys
from multiprocessing import Pool
import numpy as np

LIB = ctypes.CDLL('./islands.so'); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p); D = ctypes.c_double; N = 400

def paces(kind, r):
    if kind == 'primes': p = [q for q in range(2, 4000) if all(q % d for d in range(2, int(q ** .5) + 1))][:N]
    else:
        p, k = [2, 3, 5], 7
        while len(p) < N:
            if k % 2 and k % 3 and k % 5 and r.random() < min(1, 3.75 / np.log(k)): p.append(k)
            k += 1
    w = np.log(np.array(p, float)); return (w - w.mean()) / w.std()

def islands(job):
    kind, q = job; w = paces(kind, np.random.default_rng([q, 0, 7])); th = np.random.default_rng([q, 5]).uniform(0, 2 * np.pi, N)
    A = np.full((N, N), 8 / (N - 1.)); np.fill_diagonal(A, 0); LIB.settle(N, 1000, ptr(th), ptr(A), ptr(w), D(6), D(8), D(.1))
    left, count = set(range(N)), 0
    while left:
        count += 1; todo = [left.pop()]
        while todo: near = left & set(np.nonzero(A[todo.pop()] > .05)[0].tolist()); left -= near; todo += near
    return count

if __name__ == '__main__':
    runs = int(sys.argv[1]) if len(sys.argv) > 1 else 40; got = {}
    with Pool() as pool:
        for kind in ('primes', 'fakes'):
            n = got[kind] = np.array(pool.map(islands, [(kind, q) for q in range(runs)], chunksize=1)); print(f'{kind}: {n.mean():.2f} islands on average, spread {n.std(ddof=1):.1f}, from {n.min()} to {n.max()}', n.tolist(), flush=True)
    a, b = got['primes'], got['fakes']; gap = b.mean() - a.mean(); both = np.r_[a, b]; r = np.random.default_rng(0)
    print(f'gap {gap:.2f}; shuffling the labels does this well {np.mean([abs((s := r.permutation(both))[:runs].mean() - s[runs:].mean()) >= abs(gap) for _ in range(20000)]):.0%} of the time')
