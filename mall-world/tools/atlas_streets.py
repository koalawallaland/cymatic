"""Build mall-world/atlas-streets.json: a small, map-only copy of the real districts for the Resonance map.

usage: python3 mall-world/tools/atlas_streets.py [districts-dir] [out.json]
       (defaults: mall-world/districts/ and mall-world/atlas-streets.json)

The district files (tools/osm_district.py, OpenStreetMap, ODbL) hold buildings, art and every footpath for the
walkable district pages. The map only needs a picture of each place's streets, so this keeps, per district:

  r: roads  [[cls, x0,y0,t0, dx,dy,dt, ...]]  cls 0 major, 1 minor, 2 small; t = reach time 0..99 from the centre
  w: water  [[x0,y0, dx,dy, ...]]             water areas, closed rings
  l: rivers [[x0,y0, dx,dy, ...]]             waterways as lines
  o: outline [[x0,y0, dx,dy, ...]]            a rim around where the streets are (closed ring)
  c: [x, y]                                   the district's centre, where the reach starts

All points are on the plate, 0..Q (Q = 600), after the first point each is a step from the one before (so most
numbers are one or two digits). The reach time is a cheap travel-time ("isochrone") stand-in: a shortest path over
the street network from the centre, faster on big roads, with short walks between streets that nearly touch.

Standard library only.
"""
import heapq, json, math, os, sys

Q = 600                     # plate units
MARGIN = .05                # of the plate, on every side
CAP_POINTS = 1100           # road vertices per district, before the smaller roads are dropped
MAJOR = {'motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'runway'}
MINOR = {'tertiary', 'unclassified', 'residential', 'living_street', 'secondary_link', 'taxiway'}
SPEED = (1.0, .7, .45)      # along major, minor, small roads
WALK = .25                  # between streets that nearly touch, and from the centre to the first street
GRID = 64                   # outline raster


def cls_of(highway):
    return 0 if highway in MAJOR else 1 if highway in MINOR else 2


def clip_segment(a, b, box):
    """Liang-Barsky against the rectangle box = (x0, y0, x1, y1). Returns the clipped segment or None."""
    bx0, by0, bx1, by1 = box
    (x0, y0), (x1, y1) = a, b; dx, dy = x1 - x0, y1 - y0; t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x0 - bx0), (dx, bx1 - x0), (-dy, y0 - by0), (dy, by1 - y0)):
        if p == 0:
            if q < 0: return None
            continue
        r = q / p
        if p < 0:
            if r > t1: return None
            t0 = max(t0, r)
        else:
            if r < t0: return None
            t1 = min(t1, r)
    return (x0 + t0 * dx, y0 + t0 * dy), (x0 + t1 * dx, y0 + t1 * dy)


def clip_polyline(pts, box):
    """Split a polyline into the runs that lie inside the rectangle."""
    runs, cur = [], []
    for a, b in zip(pts, pts[1:]):
        s = clip_segment(a, b, box)
        if not s:
            if len(cur) > 1: runs.append(cur)
            cur = []; continue
        if cur and math.dist(cur[-1], s[0]) < 1e-6: cur.append(s[1])
        else:
            if len(cur) > 1: runs.append(cur)
            cur = [s[0], s[1]]
    if len(cur) > 1: runs.append(cur)
    return runs


def clip_ring(pts, box):
    """Sutherland-Hodgman against the rectangle."""
    x0, y0, x1, y1 = box
    def cut(poly, inside, cross):
        out = []
        for i, p in enumerate(poly):
            q = poly[i - 1]
            if inside(p):
                if not inside(q): out.append(cross(q, p))
                out.append(p)
            elif inside(q): out.append(cross(q, p))
        return out
    def at_x(x):
        return lambda q, p: (x, q[1] + (p[1] - q[1]) * (x - q[0]) / ((p[0] - q[0]) or 1e-9))
    def at_y(y):
        return lambda q, p: (q[0] + (p[0] - q[0]) * (y - q[1]) / ((p[1] - q[1]) or 1e-9), y)
    poly = list(pts)
    for inside, cross in ((lambda p: p[0] >= x0, at_x(x0)), (lambda p: p[0] <= x1, at_x(x1)), (lambda p: p[1] >= y0, at_y(y0)), (lambda p: p[1] <= y1, at_y(y1))):
        if not poly: break
        poly = cut(poly, inside, cross)
    return poly


def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9
    i, dmax = 0, -1
    for k in range(1, len(pts) - 1):
        d = abs(dy * (pts[k][0] - a[0]) - dx * (pts[k][1] - a[1])) / L
        if d > dmax: i, dmax = k, d
    if dmax <= tol: return [a, b]
    return dp(pts[:i + 1], tol)[:-1] + dp(pts[i:], tol)


def ring_dp(pts, tol):
    """Simplify a closed ring without collapsing it: split at the point farthest from the first."""
    if len(pts) < 4: return pts
    far = max(range(len(pts)), key=lambda k: math.dist(pts[k], pts[0]))
    out = dp(pts[:far + 1], tol)[:-1] + dp(pts[far:] + [pts[0]], tol)[:-1]
    return out if len(out) >= 3 else pts


def length(pts):
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def pairs(a, start):
    return [(a[i] / 10, a[i + 1] / 10) for i in range(start, len(a) - 1, 2)]


def outline(roads):
    """A rim around where the streets are: rasterise them, blur, threshold, trace the biggest contour."""
    g = [[0.0] * GRID for _ in range(GRID)]; cell = Q / GRID
    for _, pts in roads:
        for a, b in zip(pts, pts[1:]):
            n = max(1, int(math.dist(a, b) / (cell / 2)))
            for k in range(n + 1):
                x = a[0] + (b[0] - a[0]) * k / n; y = a[1] + (b[1] - a[1]) * k / n
                i, j = min(GRID - 1, int(y / cell)), min(GRID - 1, int(x / cell)); g[i][j] += 1
    ker = [math.exp(-(d * d) / (2 * 2.2 ** 2)) for d in range(-6, 7)]
    def blur(m, horiz):
        out = [[0.0] * GRID for _ in range(GRID)]
        for i in range(GRID):
            for j in range(GRID):
                s = 0.0
                for k, w in enumerate(ker):
                    ii, jj = (i, j + k - 6) if horiz else (i + k - 6, j)
                    if 0 <= ii < GRID and 0 <= jj < GRID: s += m[ii][jj] * w
                out[i][j] = s
        return out
    g = blur(blur(g, True), False)
    vals = sorted(v for row in g for v in row if v > 0)
    if not vals: return [], lambda x, y: True
    thr = vals[len(vals) // 2] * .22
    inside = [[g[i][j] > thr for j in range(GRID)] for i in range(GRID)]
    # Fill holes: anything not reachable from the border through "outside" cells is inside.
    seen = [[False] * GRID for _ in range(GRID)]; stack = [(i, j) for i in range(GRID) for j in (0, GRID - 1)] + [(i, j) for j in range(GRID) for i in (0, GRID - 1)]
    while stack:
        i, j = stack.pop()
        if not (0 <= i < GRID and 0 <= j < GRID) or seen[i][j] or inside[i][j]: continue
        seen[i][j] = True; stack += [(i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)]
    inside = [[inside[i][j] or not seen[i][j] for j in range(GRID)] for i in range(GRID)]
    # Marching squares on the filled mask (padded so contours close), edges joined into loops.
    P = GRID + 2; m = [[0] * P for _ in range(P)]
    for i in range(GRID):
        for j in range(GRID): m[i + 1][j + 1] = 1 if inside[i][j] else 0
    edges = {}
    for i in range(P - 1):
        for j in range(P - 1):
            a, b, c, d = m[i][j], m[i][j + 1], m[i + 1][j + 1], m[i + 1][j]
            mid = {'t': (j + .5, i), 'r': (j + 1, i + .5), 'b': (j + .5, i + 1), 'l': (j, i + .5)}
            code = a * 8 + b * 4 + c * 2 + d
            segs = {1: ['lb'], 2: ['br'], 3: ['lr'], 4: ['tr'], 5: ['tl', 'br'], 6: ['tb'], 7: ['tl'], 8: ['tl'], 9: ['tb'], 10: ['tr', 'lb'], 11: ['tr'], 12: ['lr'], 13: ['br'], 14: ['lb']}.get(code, [])
            for s in segs:
                p, q = mid[s[0]], mid[s[1]]; edges.setdefault(p, []).append(q); edges.setdefault(q, []).append(p)
    loops, used = [], set()
    for start in list(edges):
        if start in used: continue
        loop, cur, prev = [start], start, None
        used.add(start)
        while True:
            nxt = [q for q in edges[cur] if q != prev and q not in used]
            if not nxt: break
            prev, cur = cur, nxt[0]; used.add(cur); loop.append(cur)
        if len(loop) > 8: loops.append(loop)
    if not loops: return [], lambda x, y: True
    best = max(loops, key=len)
    ring = [((x - 1) * cell, (y - 1) * cell) for x, y in best]
    # Smooth the staircase a little (Chaikin, twice), then simplify.
    for _ in range(2):
        out = []
        for k in range(len(ring)):
            a, b = ring[k], ring[(k + 1) % len(ring)]
            out += [(.75 * a[0] + .25 * b[0], .75 * a[1] + .25 * b[1]), (.25 * a[0] + .75 * b[0], .25 * a[1] + .75 * b[1])]
        ring = out
    ring = ring_dp(ring, 1.2)
    def is_in(x, y):
        i, j = int(y / cell), int(x / cell)
        return 0 <= i < GRID and 0 <= j < GRID and inside[i][j]
    return ring, is_in


def reach(roads, centre):
    """Shortest travel time from the centre to every road vertex (dense graph, then read back at the kept vertices)."""
    nodes, adj = [], []
    def add(p):
        nodes.append(p); adj.append([]); return len(nodes) - 1
    per_road = []
    for cls, pts in roads:
        prev = add(pts[0]); at_vertex = [prev]
        for a, b in zip(pts, pts[1:]):
            n = max(1, int(math.dist(a, b) / 6))
            for k in range(1, n + 1):
                node = add((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
                w = math.dist(nodes[prev], nodes[node]) / SPEED[cls]; adj[prev].append((node, w)); adj[node].append((prev, w)); prev = node
            at_vertex.append(prev)
        per_road.append(at_vertex)                                # the node at each kept vertex
    # Walk between streets that nearly touch (intersections the simplification moved, and real crossings).
    R = 5.0; buckets = {}
    for i, (x, y) in enumerate(nodes): buckets.setdefault((int(x // R), int(y // R)), []).append(i)
    for i, (x, y) in enumerate(nodes):
        bx, by = int(x // R), int(y // R)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for j in buckets.get((bx + dx, by + dy), ()):
                    if j <= i: continue
                    d = math.dist(nodes[i], nodes[j])
                    if d < R: w = d / WALK; adj[i].append((j, w)); adj[j].append((i, w))
    INF = float('inf'); dist = [INF] * len(nodes); heap = []
    near = sorted(range(len(nodes)), key=lambda i: math.dist(nodes[i], centre))[:12]
    for i in near:
        dist[i] = math.dist(nodes[i], centre) / WALK; heapq.heappush(heap, (dist[i], i))
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]: continue
        for v, w in adj[u]:
            if d + w < dist[v]: dist[v] = d + w; heapq.heappush(heap, (dist[v], v))
    fin = sorted(d for d in dist if d < INF)
    top = fin[int(len(fin) * .97)] if fin else 1
    return [[min(99, round(99 * dist[n] / top)) if dist[n] < INF else 99 for n in ids] for ids in per_road]


def delta(pts, extra=None):
    out, px, py, pe = [], 0, 0, 0
    for k, (x, y) in enumerate(pts):
        x, y = round(x), round(y)
        out += [x - px, y - py]; px, py = x, y
        if extra is not None: out.append(extra[k] - pe); pe = extra[k]
    return out


def build(src):
    d = json.load(open(src)); w, h = d['size']; side = max(w, h)
    scale = Q * (1 - 2 * MARGIN) / side
    P = lambda p: (Q / 2 + p[0] * scale, Q / 2 + p[1] * scale)
    box = (Q / 2 - w / 2 * scale, Q / 2 - h / 2 * scale, Q / 2 + w / 2 * scale, Q / 2 + h / 2 * scale)
    clip = lambda pts: clip_polyline(pts, box)
    roads = []
    for r in d['r']:
        cls = cls_of(r[0])
        for run in clip([P(p) for p in pairs(r, 2)]):
            run = dp(run, .9)
            if length(run) >= 3: roads.append((cls, run))
    ring, is_in = outline(roads)
    # Keep what's inside the rim, biggest roads first, until the vertex budget is spent.
    roads = [(c, pts) for c, pts in roads if is_in(*pts[len(pts) // 2])]
    roads.sort(key=lambda r: -length(r[1]) * (3, 1.6, 1)[r[0]] / len(r[1]) ** .5)   # long, straight, big roads first
    kept, n = [], 0
    for c, pts in roads:
        if n + len(pts) > CAP_POINTS: continue
        kept.append((c, pts)); n += len(pts)
    centre = P((0, 0))
    times = reach(kept, centre)
    water, rivers = [], []
    for a in d['p']:
        if a[0] != 'water': continue
        poly = clip_ring([P(p) for p in pairs(a, 1)], box)
        if len(poly) >= 3:
            poly = ring_dp(poly, 1.0)
            area = abs(sum(poly[k][0] * poly[k - 1][1] - poly[k - 1][0] * poly[k][1] for k in range(len(poly)))) / 2
            if len(poly) >= 3 and area > 6: water.append(poly)
    for l in d['l']:
        if l[0] not in ('river', 'canal', 'stream'): continue
        for run in clip([P(p) for p in pairs(l, 1)]):
            run = dp(run, 1.0)
            if length(run) >= 4: rivers.append(run)
    return {
        'n': d['name'], 'c': [round(centre[0]), round(centre[1])],
        'r': [[c] + delta(pts, t) for (c, pts), t in zip(kept, times)],
        'w': [delta(p) for p in water], 'l': [delta(p) for p in rivers],
        'o': [delta(ring)] if ring else [],
    }


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'districts')
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', 'atlas-streets.json')
    data = {'v': 1, 'q': Q, 'attribution': '© OpenStreetMap contributors (ODbL 1.0)', 'd': {}}
    for f in sorted(os.listdir(src)):
        if not f.endswith('.json'): continue
        key = f[:-5]; data['d'][key] = build(os.path.join(src, f))
        r = data['d'][key]['r']; print(f'{key:20s} roads {len(r):4d}  points {sum((len(x) - 1) // 3 for x in r):5d}  water {len(data["d"][key]["w"])}  rivers {len(data["d"][key]["l"])}', flush=True)
    with open(out, 'w') as fh: json.dump(data, fh, separators=(',', ':'), ensure_ascii=False)
    print(out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
