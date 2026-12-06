"""Helpers to turn Your Way's menu photos into clean cut-out layers."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = r'C:\Users\USER\Desktop\abd\yourway\output\_cache\menu_stories'


def clean(name: str) -> Image.Image:
    """Load a product photo and strip the white sticker outline around it."""
    im = Image.open(os.path.join(SRC, f'{name}_product.png')).convert('RGBA')
    a = np.asarray(im).astype(int)
    rgb, al = a[..., :3], a[..., 3]
    whiteish = (rgb.min(axis=2) > 200) & (rgb.max(axis=2) - rgb.min(axis=2) < 40)
    grey = (rgb.max(axis=2) - rgb.min(axis=2) < 22) & (al < 252)
    cand = (al < 40) | whiteish | grey
    m = Image.fromarray(np.where(cand, 255, 0).astype('uint8'))
    pad = Image.new('L', (m.width + 2, m.height + 2), 255)
    pad.paste(m, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    outside = np.asarray(pad)[1:-1, 1:-1] == 128
    alpha = np.where(outside, 0, 255).astype('uint8')
    am = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(am)
    return im


def profile(im: Image.Image):
    """Mean colour of each row over the middle 60% of the width."""
    a = np.asarray(im).astype(float)
    w = im.width
    mid = a[:, int(w * 0.2): int(w * 0.8)]
    out = []
    for y in range(im.height):
        row = mid[y]
        vis = row[row[:, 3] > 128]
        out.append(vis[:, :3].mean(axis=0) if len(vis) else None)
    return out


def is_bread(c):
    return c is not None and c[0] > 195 and 105 < c[1] < 215 and c[2] < 150


def bun_rows(im):
    """(top_start, top_end, bottom_start, bottom_end) of the two bun halves."""
    p = profile(im)
    rows = [y for y, c in enumerate(p) if c is not None]
    y0, y1 = rows[0], rows[-1]
    te = y0
    while te < y1 and (is_bread(p[te]) or te - y0 < 15):
        te += 1
    bs = y1
    while bs > te and (is_bread(p[bs]) or y1 - bs < 15 or p[bs] is None):
        bs -= 1
    return y0, te, bs + 1, y1
