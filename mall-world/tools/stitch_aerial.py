"""Stitch USGS orthoimagery tiles (public domain) into one JPEG plus its exact lat/lon bounds.

usage: python3 stitch_aerial.py <tile-dir> <out.jpg> [max-px]
Tiles are named z_x_y.jpg (web-mercator XYZ). Missing or empty tiles are filled with dark gray.
Prints a JSON line: {"img":..., "bounds":[south, west, north, east], "px":[w, h]}.
"""
import json, math, os, sys
from PIL import Image

def lon(x, z): return x / 2 ** z * 360 - 180
def lat(y, z): n = math.pi - 2 * math.pi * y / 2 ** z; return math.degrees(math.atan(math.sinh(n)))

def stitch(d, out, cap=2048):
    tiles = [f[:-4].split('_') for f in os.listdir(d) if f.endswith('.jpg') and os.path.getsize(os.path.join(d, f)) > 0]
    tiles = [tuple(map(int, t)) for t in tiles]
    z = max(t[0] for t in tiles); tiles = [t for t in tiles if t[0] == z]
    xs = [t[1] for t in tiles]; ys = [t[2] for t in tiles]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    W, H = (x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256
    im = Image.new('RGB', (W, H), (40, 40, 40))
    for _, x, y in tiles:
        try: im.paste(Image.open(f'{d}/{z}_{x}_{y}.jpg').convert('RGB').resize((256, 256)), ((x - x0) * 256, (y - y0) * 256))
        except Exception: pass
    k = min(1, cap / max(W, H))
    if k < 1: im = im.resize((round(W * k), round(H * k)), Image.LANCZOS)
    im.save(out, quality=78)
    return {'img': os.path.basename(out), 'bounds': [lat(y1 + 1, z), lon(x0, z), lat(y0, z), lon(x1 + 1, z)], 'px': list(im.size),
            'source': 'USGS The National Map orthoimagery (public domain)'}

if __name__ == '__main__':
    print(json.dumps(stitch(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 2048)))
