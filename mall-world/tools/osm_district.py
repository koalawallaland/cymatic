"""Turn an OpenStreetMap area pull (Overpass JSON with geometry) into a compact district file for district.html.

usage: python3 osm_district.py <area.json.gz> <art-dir> <out.json> [--aerial <tile-dir> --aerial-out <img.jpg>]

Output (all lengths in decimetres, x east and z south of the area's centre, so the numbers stay small integers):
  {id, name, origin:[lat,lon], size:[w,h] (m), attribution,
   b: [[height_dm, kind, name, x0,z0, x1,z1, ...]],   buildings (outer ring only)
   r: [[class, width_dm, x0,z0, ...]],                roads and paths
   l: [[kind, x0,z0, ...]],                           rails ('rail') and waterways ('stream')
   p: [[kind, x0,z0, ...]],                           areas: park, water, plaza, parking
   a: [[x, z, name, note, link]],                     public art (OSM tourism=artwork + Wikidata public art)
   aerial: {img, bounds:[s,w,n,e]}                    US areas only (USGS, public domain)}
"""
import gzip, json, math, os, sys

sys.path.insert(0, os.path.dirname(__file__))

ROAD_W = {'motorway': 22, 'trunk': 18, 'primary': 16, 'secondary': 13, 'tertiary': 10, 'unclassified': 7, 'residential': 7,
          'living_street': 6, 'service': 5, 'pedestrian': 6, 'footway': 2.5, 'path': 2, 'cycleway': 2.5, 'steps': 2,
          'motorway_link': 8, 'trunk_link': 8, 'primary_link': 8, 'secondary_link': 7, 'track': 4, 'runway': 45, 'taxiway': 20}
CAP_BUILDINGS, CAP_ROADS = 4500, 2600


def dp(pts, tol):
    """Douglas-Peucker on an open polyline."""
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9
    i, dmax = 0, -1
    for k in range(1, len(pts) - 1):
        d = abs(dz * (pts[k][0] - a[0]) - dx * (pts[k][1] - a[1])) / L
        if d > dmax: i, dmax = k, d
    if dmax <= tol: return [a, b]
    return dp(pts[:i + 1], tol)[:-1] + dp(pts[i:], tol)


def ring(pts, tol):
    """Simplify a closed ring without collapsing it: split at the far point."""
    if pts and pts[0] == pts[-1]: pts = pts[:-1]
    if len(pts) < 4: return pts
    far = max(range(len(pts)), key=lambda k: (pts[k][0] - pts[0][0]) ** 2 + (pts[k][1] - pts[0][1]) ** 2)
    out = dp(pts[:far + 1], tol)[:-1] + dp(pts[far:] + [pts[0]], tol)[:-1]
    return out if len(out) >= 3 else pts


def height(t, asia):
    for k in ('height', 'building:height'):
        try: return float(str(t[k]).replace('m', '').split(';')[0])
        except (KeyError, ValueError): pass
    try: return float(t['building:levels']) * 3.2 + 1
    except (KeyError, ValueError): pass
    b = t.get('building', 'yes')
    if b in ('house', 'detached', 'semidetached_house', 'bungalow', 'garage', 'garages', 'shed', 'hut', 'roof', 'carport'): return 5.5 if b not in ('roof', 'carport') else 4
    if b in ('apartments', 'residential'): return 14 if asia else 11
    if b in ('commercial', 'retail', 'office'): return 16 if asia else 10
    if b in ('hangar', 'industrial', 'warehouse'): return 11
    if b in ('temple', 'shrine', 'church'): return 12
    return 10 if asia else 7


def kind(t):
    b = t.get('building', 'yes')
    if b in ('house', 'detached', 'semidetached_house', 'bungalow', 'apartments', 'residential', 'terrace', 'dormitory'): return 'home'
    if b in ('commercial', 'retail', 'office', 'hotel', 'mall', 'supermarket'): return 'shop'
    if b in ('hangar', 'industrial', 'warehouse', 'garage', 'garages', 'shed', 'military', 'bunker'): return 'works'
    if b in ('temple', 'shrine', 'church', 'cathedral', 'mosque', 'chapel'): return 'sacred'
    if t.get('amenity') in ('school', 'university', 'hospital') or b in ('school', 'university', 'hospital', 'public', 'civic', 'government'): return 'civic'
    return 'other'


def area_kind(t):
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank' or t.get('water'): return 'water'
    if t.get('leisure') in ('park', 'garden', 'golf_course', 'pitch', 'playground', 'nature_reserve') or t.get('landuse') in ('grass', 'forest', 'meadow', 'recreation_ground', 'cemetery', 'village_green') or t.get('natural') in ('wood', 'scrub', 'grassland'): return 'park'
    if t.get('amenity') == 'parking': return 'parking'
    if t.get('highway') == 'pedestrian' or t.get('place') == 'square': return 'plaza'
    if t.get('aeroway') in ('apron', 'runway', 'taxiway'): return 'apron'
    if t.get('landuse') in ('military',): return 'military'
    if t.get('natural') == 'beach' or t.get('natural') == 'sand': return 'sand'
    return None


def convert(src, art_dir, out, aerial=None, aerial_out=None):
    d = json.load(gzip.open(src)); meta = d.get('_meta', {}); s, w, n, e = meta['bbox']
    lat0, lon0 = (s + n) / 2, (w + e) / 2; mx, my = 111320 * math.cos(math.radians(lat0)), 110574
    asia = lon0 > 60
    X = lambda lon: (lon - lon0) * mx; Z = lambda lat: -(lat - lat0) * my
    W2, H2 = (e - w) * mx / 2, (n - s) * my / 2
    inside = lambda x, z, pad=0: -W2 - pad <= x <= W2 + pad and -H2 - pad <= z <= H2 + pad
    dm = lambda v: int(round(v * 10))
    flat = lambda pts: [c for p in pts for c in (dm(p[0]), dm(p[1]))]
    B, R, Ls, P = [], [], [], []
    for el in d['elements']:
        if el['type'] != 'way' or 'geometry' not in el: continue
        t = el.get('tags', {}); pts = [(X(g['lon']), Z(g['lat'])) for g in el['geometry'] if g]
        if len(pts) < 2: continue
        cx = sum(p[0] for p in pts) / len(pts); cz = sum(p[1] for p in pts) / len(pts)
        closed = pts[0] == pts[-1] and len(pts) > 3
        if 'building' in t and closed:
            if not inside(cx, cz): continue
            rg = ring(pts, .4)
            if len(rg) >= 3: B.append([dm(height(t, asia)), kind(t), t.get('name:en') or t.get('name', '')] + flat(rg) + [(cx * cx + cz * cz)])
        elif 'highway' in t and t['highway'] in ROAD_W and not closed:
            if not any(inside(x, z, 60) for x, z in pts): continue
            R.append([t['highway'], dm(ROAD_W[t['highway']])] + flat(dp(pts, .6)))
        elif t.get('aeroway') in ('runway', 'taxiway') and not closed:
            R.append([t['aeroway'], dm(ROAD_W[t['aeroway']])] + flat(dp(pts, 1)))
        elif t.get('railway') in ('rail', 'subway', 'light_rail', 'tram', 'narrow_gauge') and t.get('tunnel') != 'yes' and not closed:
            if any(inside(x, z, 60) for x, z in pts): Ls.append(['rail'] + flat(dp(pts, 1)))
        elif t.get('waterway') in ('river', 'stream', 'canal') and not closed:
            if any(inside(x, z, 60) for x, z in pts): Ls.append([t['waterway']] + flat(dp(pts, 1)))
        elif closed:
            k = area_kind(t)
            if k and any(inside(x, z, 100) for x, z in pts): P.append([k] + flat(ring(pts, 1)))
    # multipolygon parks/water from relations (outer rings only)
    for el in d['elements']:
        if el['type'] != 'relation': continue
        k = area_kind(el.get('tags', {}))
        if not k: continue
        for m in el.get('members', []):
            if m.get('role') == 'outer' and m.get('geometry'):
                pts = [(X(g['lon']), Z(g['lat'])) for g in m['geometry'] if g]
                if len(pts) > 3 and any(inside(x, z, 100) for x, z in pts): P.append([k] + flat(ring(pts, 1.5)))
    B.sort(key=lambda b: b[-1]); B = [b[:-1] for b in B[:CAP_BUILDINGS]]
    R.sort(key=lambda r: -r[1]); R = R[:CAP_ROADS]
    # public art in or near the area
    A, seen = [], set()
    for f in sorted(os.listdir(art_dir)):
        a = json.load(open(os.path.join(art_dir, f)))
        if f.endswith('-osm.json'):
            for el in a.get('elements', []):
                t = el.get('tags', {}); lat = el.get('lat') or el.get('center', {}).get('lat'); lon = el.get('lon') or el.get('center', {}).get('lon')
                if lat is None: continue
                x, z = X(lon), Z(lat)
                if not inside(x, z, 40): continue
                name = t.get('name:en') or t.get('name') or t.get('artwork_type', 'artwork').replace('_', ' ')
                note = ' · '.join(v for v in [t.get('artist_name') or t.get('artist:en'), t.get('artwork_type', '').replace('_', ' '), t.get('start_date')] if v)
                link = ('https://www.wikidata.org/wiki/' + t['wikidata']) if t.get('wikidata') else ('https://www.openstreetmap.org/' + el['type'] + '/' + str(el['id']))
                key = (round(x / 8), round(z / 8), name)
                if key in seen: continue
                seen.add(key); A.append([dm(x), dm(z), name[:80], note[:120], link])
        elif f.endswith('-wikidata.json'):
            for b in a.get('results', {}).get('bindings', []):
                c = b.get('coord', {}).get('value', '')
                if not c.startswith('Point('): continue
                lon, lat = map(float, c[6:-1].split())
                x, z = X(lon), Z(lat)
                if not inside(x, z, 40): continue
                name = b.get('itemLabel', {}).get('value', '')
                if not name or name.startswith('Q'): continue
                note = ' · '.join(v for v in [b.get('creatorLabel', {}).get('value'), b.get('typeLabel', {}).get('value'), b.get('inception', {}).get('value', '')[:4]] if v)
                link = (b.get('article', {}).get('value') or b['item']['value']).replace('http://www.wikidata.org/entity/', 'https://www.wikidata.org/wiki/')
                key = (round(x / 8), round(z / 8), name)
                if key in seen: continue
                seen.add(key); A.append([dm(x), dm(z), name[:80], note[:120], link])
    res = {'id': meta['id'], 'name': meta['name'], 'origin': [round(lat0, 6), round(lon0, 6)], 'size': [round(W2 * 2), round(H2 * 2)],
           'attribution': 'Map data © OpenStreetMap contributors (ODbL 1.0)', 'fetched': meta.get('fetched'),
           'b': B, 'r': R, 'l': Ls, 'p': P, 'a': A[:400]}
    if aerial and os.path.isdir(aerial) and any(os.path.getsize(os.path.join(aerial, f)) for f in os.listdir(aerial) if f.endswith('.jpg')):
        from stitch_aerial import stitch
        info = stitch(aerial, aerial_out, 1536)
        res['aerial'] = {'img': 'assets/aerial/' + os.path.basename(aerial_out), 'bounds': info['bounds'], 'source': info['source']}
    json.dump(res, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
    return res


if __name__ == '__main__':
    a = sys.argv[1:]; aer = aout = None
    if '--aerial' in a: i = a.index('--aerial'); aer = a[i + 1]; aout = a[a.index('--aerial-out') + 1]
    r = convert(a[0], a[1], a[2], aer, aout)
    print(r['id'], 'buildings', len(r['b']), 'roads', len(r['r']), 'areas', len(r['p']), 'art', len(r['a']), 'aerial' if 'aerial' in r else '', os.path.getsize(a[2]) // 1024, 'KB')
