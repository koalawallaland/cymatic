#!/usr/bin/env python3
"""Cut a plush turnaround sheet into four see-through views for the plush shop.

A sheet shows one plush four times in a row (front, three-quarter, side, back)
on a soft lilac background. This script keys out the background, finds the four
plush, and writes them as WebP images that share one canvas size, so the
turntable in the shop does not jump between views.

    python3 cut.py SHEET.png ID [--out ../art]

writes ID-0.webp … ID-3.webp. Needs numpy, scipy and Pillow.
"""
import argparse
import pathlib

import numpy as np
from PIL import Image
from scipy import ndimage

HEIGHT = 640        # height of every output view, in pixels
PAD = 0.04          # empty margin around the plush, as a share of the height


def background(rgb):
    """Fit a smooth quadratic to the sheet's border: the lilac backdrop."""
    h, w, _ = rgb.shape
    ys, xs = np.mgrid[0:h, 0:w]
    edge = np.zeros((h, w), bool)
    b = max(4, h // 40)
    edge[:b], edge[-b:], edge[:, :b], edge[:, -b:] = True, True, True, True
    x, y = xs / w - .5, ys / h - .5
    terms = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)
    a = terms[edge]
    out = np.empty_like(rgb)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(a, rgb[..., c][edge], rcond=None)
        out[..., c] = terms @ coef
    return out


def key(rgb):
    """Alpha in 0..1: 0 for backdrop joined to the border, 1 for plush."""
    dist = np.linalg.norm(rgb - background(rgb), axis=-1)
    near = dist < 16
    lab, _ = ndimage.label(near)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    # Soft shadows under the feet are darker backdrop: drop them too.
    base = background(rgb)
    tint = np.linalg.norm(rgb / rgb.sum(-1, keepdims=True).clip(1) - base / base.sum(-1, keepdims=True), axis=-1)
    shade = (tint < .012) & (rgb.mean(-1) < base.mean(-1) + 4) & (dist < 70)
    # Smooth, backdrop-coloured areas next to the backdrop (vignette, shading
    # between ears and arms) are backdrop too; fur and fabric are textured.
    lum = rgb.mean(-1)
    rough = np.sqrt(np.maximum(ndimage.uniform_filter(lum * lum, 5) - ndimage.uniform_filter(lum, 5) ** 2, 0))
    smooth = (dist < 40) & (rough < 3.2) & (tint < .014)
    lab, _ = ndimage.label(shade | smooth | bg)
    bg = np.isin(lab, np.unique(lab[bg]))
    solid = ~bg
    solid = ndimage.binary_opening(solid, iterations=2)
    lab, n = ndimage.label(solid)
    if n:  # keep only real pieces, not specks
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        solid = np.isin(lab, 1 + np.flatnonzero(sizes > solid.size * 0.002))
    alpha = ndimage.gaussian_filter(solid.astype(float), 1.1)
    return np.clip((alpha - .15) / .7, 0, 1)


def views(alpha, want=4):
    """Return one mask per plush, left to right.

    Cut near each quarter line at the emptiest column, then keep in each slice
    only the pieces whose middle falls inside it, so an ear that pokes into the
    next view does not come along.
    """
    solid = alpha > .5
    h, w = solid.shape
    occ = ndimage.uniform_filter1d(solid.sum(0).astype(float), 9)
    cuts = []
    for i in range(1, want):
        lo, hi = int(w * (i / want - .09)), int(w * (i / want + .09))
        cuts.append(lo + int(np.argmin(occ[lo:hi])))
    edges = [0] + cuts + [w]
    lab, n = ndimage.label(solid)
    mids = ndimage.center_of_mass(solid, lab, range(1, n + 1)) if n else []
    out = []
    for x0, x1 in zip(edges, edges[1:]):
        keep = [k + 1 for k, (_, cx) in enumerate(mids) if x0 <= cx < x1]
        m = np.zeros_like(solid)
        m[:, x0:x1] = np.isin(lab[:, x0:x1], keep)
        # pieces that straddle the cut (one blob across two views) stay too
        for k, (_, cx) in enumerate(mids):
            if not x0 <= cx < x1:
                part = lab[:, x0:x1] == k + 1
                if part.sum() > solid.size * 0.004:
                    m[:, x0:x1] |= part
        out.append(m)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet')
    ap.add_argument('id')
    ap.add_argument('--out', default=str(pathlib.Path(__file__).resolve().parent.parent / 'art'))
    args = ap.parse_args()
    im = Image.open(args.sheet).convert('RGB')
    rgb = np.asarray(im, float)
    alpha = key(rgb)
    bg = background(rgb)
    masks = views(alpha)
    boxes = []
    for m in masks:
        ys, xs = np.nonzero(m)
        if not len(ys):
            continue
        boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    if len(boxes) != 4:
        raise SystemExit(f'found {len(boxes)} plush, expected 4')
    top = min(b[1] for b in boxes)
    floor = max(b[3] for b in boxes)
    width = max(b[2] - b[0] for b in boxes)
    pad = int((floor - top) * PAD)
    cw, ch = width + 2 * pad, floor - top + 2 * pad
    # Pull the lilac out of soft edges so they sit cleanly on any colour.
    a = alpha[..., None]
    clean = np.where(a > .02, (rgb - (1 - a) * bg) / np.maximum(a, .02), rgb)
    clean = np.clip(clean, 0, 255)
    out = pathlib.Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    scale = HEIGHT / ch
    for i, (x0, y0, x1, y1) in enumerate(boxes):
        canvas = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
        grow = ndimage.binary_dilation(masks[i], iterations=3)
        own = (alpha * grow)[top:floor, x0:x1]
        piece = Image.fromarray(np.dstack([clean[top:floor, x0:x1], own * 255]).astype(np.uint8))
        # Centre each view, feet on the shared floor line.
        canvas.paste(piece, ((cw - (x1 - x0)) // 2, pad))
        canvas = canvas.resize((round(cw * scale), HEIGHT), Image.LANCZOS)
        path = out / f'{args.id}-{i}.webp'
        canvas.save(path, 'WEBP', quality=86, method=6)
        print(path, canvas.size, path.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
