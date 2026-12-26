"""Does the jello network remember which group was pushed, and in what order? Reproduces the numbers in ../engines-math.js.
Bar set before the first run: a reader trained on half the starting states names the history in at least 75% of the unseen half
after the longest wait, and beats frozen links by 15 points. Usage: build jello.c, then python3 jello.py [starting states, default 200]"""
import ctypes, sys
from multiprocessing import Pool
import numpy as np

LIB = ctypes.CDLL('./jello.so'); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p); D = ctypes.c_double
N, WAITS, PAIRS = 60, np.array([0., 10, 100, 1000]), np.triu_indices(60, 1)
HISTORIES = {'where': [(0, 0), (1, 1)], 'order': [(0, 1), (1, 0)], 'none': [(-1, -1), (-1, -1)]}
MODES = ['adapt', 'frozen', 'put back']

def world(name):  # own pace of each oscillator, and the two groups of 20 that can be pushed
    r = np.random.default_rng(11 if name == 'primes' else name)
    primes = [p for p in range(2, 400) if all(p % q for q in range(2, int(p ** .5) + 1))][:N]
    w = np.log(np.array(primes, float)) if name == 'primes' else r.normal(size=N)
    group = np.full(N, -1, np.int8); p = r.permutation(N); group[p[:20]] = 0; group[p[20:40]] = 1
    return (w - w.mean()) / w.std(), group

def motion(job):  # one run: how alike every pair moves, at each wait
    name, sig, task, mode, h, q = job; w, group = world(name)
    th = np.random.default_rng([q, h, 78] if task == 'none' else [q, 77]).uniform(0, 2 * np.pi, N)
    A = np.full((N, N), 8 / (N - 1.)); np.fill_diagonal(A, 0); out = np.zeros((len(WAITS), N, N), np.float32)
    LIB.run(N, ptr(th), ptr(A), ptr(w), ptr(group), ptr(np.array(HISTORIES[task][h], np.int32)), mode, D(6), D(8), D(.1), D(5),
            D(200), D(50), ptr(WAITS), len(WAITS), D(20), ptr(out), D(sig), ctypes.c_ulong(q * 2654435761 + h * 97 + 12345))
    return out[:, PAIRS[0], PAIRS[1]]

def score(X, y, train):  # ridge reader
    Z = X - X[train].mean(0); T = Z[train]; G = T @ T.T
    a = np.linalg.solve(G + .1 * np.trace(G) / len(T) * np.eye(len(T)), y[train])
    return ((Z[~train] @ (T.T @ a) > 0) == (y[~train] > 0)).mean()

if __name__ == '__main__':
    states = int(sys.argv[1]) if len(sys.argv) > 1 else 200
    with Pool() as pool:
        def test(name, sig, task, mode, states):
            jobs = [(name, sig, task, mode, h, q) for q in range(states) for h in (0, 1)]
            X = np.array(pool.map(motion, jobs, chunksize=4), float); y = np.array([1. if j[4] else -1. for j in jobs]); train = np.array([j[5] < states // 2 for j in jobs])
            print(f'{name!s:7} jostle {sig}  {task:5} {MODES[mode]:8}', [f'{score(X[:, i], y, train):.1%}' for i in range(len(WAITS))], flush=True)
        for task in ('where', 'order'):
            for mode in (0, 1, 2): test('primes', 0., task, mode, states)
        test('primes', 0., 'none', 0, states)
        # what the capsule shows: how alike L and R, L and the rest, R and the rest move after the longest wait
        group = world('primes')[1]; a, b = group[PAIRS[0]], group[PAIRS[1]]; blocks = [((a == p) & (b == q)) | ((a == q) & (b == p)) for p, q in ((0, 1), (0, -1), (1, -1))]
        clue = lambda h, q: [float(v[m].mean()) for v in [motion(('primes', 0., 'where', 0, h, q))[3]] for m in blocks]
        for h in (0, 1): print('LR'[h], 'was pushed, 30 runs:', np.mean([clue(h, q) for q in range(30)], 0).round(2))
        print('unseen run:', np.round(clue(1, 100), 2)); print(f'that clue alone, on 200 unseen runs: {np.mean([(c[1] < c[2]) == (h == 0) for q in range(100, 200) for h in (0, 1) for c in [clue(h, q)]]):.1%}')
        for name, sig in ((21, 0.), (22, 0.), (11, .3), (11, 1.)):  # other networks, then jostled
            for task in ('where', 'order'):
                for mode in (0, 1): test(name, sig, task, mode, 80)
