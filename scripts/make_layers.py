"""Builds the photo-real ingredient layers for the sandwich builder.

Everything is cut from Your Way's own menu photos (output/_cache/menu_stories):
  - buns          <- the large Steak & Cheese photo, tinted per bread type (+ seeds / herbs)
  - proteins      <- the protein band of each sandwich's own photo
  - lettuce       <- the frilly leaves of the sandwich photo, keyed by colour
(The other veggies, cheese and sauces are too small/blurry in the photos to cut out,
so they stay as detailed vector drawings in src/components/Layers.tsx.)
Output: assets/layers/*.webp (+ src/data/layerAssets.ts with the require() map).
Run:  python scripts/make_layers.py
"""
import math
import os
import random
import zlib

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

from photo_util import SRC, bun_rows, clean

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'layers')
W = 1020  # strip width in px (~340pt at 3x)
os.makedirs(OUT, exist_ok=True)
saved: dict[str, tuple[str, float]] = {}


def save(key: str, im: Image.Image):
    im.save(os.path.join(OUT, f'{key}.webp'), 'WEBP', quality=82, method=6)
    saved[key] = (f'{key}.webp', im.height / im.width)


def src(name: str) -> Image.Image:
    return Image.open(os.path.join(SRC, f'{name}_product.png')).convert('RGBA')


def mul_alpha(im: Image.Image, mask: Image.Image) -> Image.Image:
    a = np.asarray(im.getchannel('A'), dtype=float) * np.asarray(mask, dtype=float) / 255
    im = im.copy()
    im.putalpha(Image.fromarray(a.astype('uint8')))
    return im


def edge_mask(w: int, h: int, seed: int, amp: float, ends: float = 0.5, feather: float = 1.2) -> Image.Image:
    """Organic outline: wobbly top/bottom edges and rounded ends (4x supersampled)."""
    rnd = random.Random(seed)
    k = 4
    W4, H4 = w * k, h * k
    waves = [(rnd.uniform(0, 6.3), rnd.uniform(2, 5), rnd.uniform(9, 17), rnd.uniform(0.3, 0.6)) for _ in range(6)]

    def wob(x, o):
        t = x / W4
        v = sum(a * math.sin(2 * math.pi * (f1 if i % 2 else f2) * t + ph + o) for i, (ph, f1, f2, a) in enumerate(waves))
        return 0.5 + 0.5 * max(-1, min(1, v / 1.4))

    top, bot = [], []
    r = h * ends * k
    for x in range(0, W4 + 1, 4):
        cap = 0.0
        if x < r:
            cap = 1 - math.sqrt(max(0, 1 - ((r - x) / r) ** 2))
        elif x > W4 - r:
            cap = 1 - math.sqrt(max(0, 1 - ((x - (W4 - r)) / r) ** 2))
        half = H4 / 2
        top.append((x, amp * k * wob(x, 0) + cap * half))
        bot.append((x, H4 - amp * k * wob(x, 3.1) - cap * half))
    m = Image.new('L', (W4, H4), 0)
    ImageDraw.Draw(m).polygon(top + bot[::-1], fill=255)
    return m.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(feather))


def shade_bottom(im: Image.Image, strength=0.35, start=0.55) -> Image.Image:
    """Darken the lower part so each layer reads as a volume sitting on the next."""
    a = np.asarray(im).astype(float)
    h = im.height
    y = np.linspace(0, 1, h)[:, None]
    f = 1 - strength * np.clip((y - start) / (1 - start), 0, 1)
    a[..., :3] *= f[..., None]
    return Image.fromarray(a.clip(0, 255).astype('uint8'))


def tint(im: Image.Image, color, s: float, contrast=1.0) -> Image.Image:
    a = np.asarray(im).astype(float)
    rgb = a[..., :3]
    c = np.array(color, dtype=float)
    rgb = rgb * (1 - s) + rgb * c / 255 * s
    rgb = (rgb - 128) * contrast + 128
    a[..., :3] = rgb
    return Image.fromarray(a.clip(0, 255).astype('uint8'))


def toast(im: Image.Image) -> Image.Image:
    """Toasted look: deeper browning toward the top crust + a few darker blisters."""
    a = np.asarray(im).astype(float)
    h, w = a.shape[:2]
    y = np.linspace(0, 1, h)[:, None]
    f = 0.84 + 0.12 * y
    a[..., 0] *= f * 0.98
    a[..., 1] *= f * 0.86
    a[..., 2] *= f * 0.7
    out = Image.fromarray(a.clip(0, 255).astype('uint8'))
    rnd = random.Random(5)
    spots = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(spots)
    for _ in range(int(w / 30)):
        x, yy = rnd.uniform(0.05, 0.95) * w, rnd.uniform(0.1, 0.6) * h
        rx, ry = rnd.uniform(6, 18), rnd.uniform(3, 7)
        d.ellipse((x - rx, yy - ry, x + rx, yy + ry), fill=rnd.randint(40, 90))
    spots = spots.filter(ImageFilter.GaussianBlur(4))
    dark = Image.new('RGBA', (w, h), (70, 32, 8, 255))
    dark.putalpha(Image.fromarray((np.asarray(spots) * (np.asarray(out.getchannel('A')) / 255)).astype('uint8')))
    out.alpha_composite(dark)
    return out


def sprinkle(im: Image.Image, kind: str, seed: int, y0: float, y1: float, n: int) -> Image.Image:
    """Oats + seeds (multigrain) or oregano + parmesan (oregano), clipped to the bun."""
    rnd = random.Random(seed)
    w, h = im.size
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for i in range(n):
        x = rnd.uniform(0.07, 0.93) * w
        y = rnd.uniform(y0, y1) * h
        k = 4
        if kind == 'multigrain':
            oat = i % 4 != 0
            rx, ry = (rnd.uniform(7, 10), rnd.uniform(3, 4.2)) if oat else (rnd.uniform(4.5, 6), rnd.uniform(2.5, 3.2))
            fill = (238, 214, 168, 255) if oat else (62, 44, 30, 255)
            edge = (176, 132, 78, 255) if oat else (25, 16, 10, 255)
        else:
            herb = i % 3 != 0
            rx, ry = (rnd.uniform(2.5, 5), rnd.uniform(1, 1.8)) if herb else (rnd.uniform(3.5, 6), rnd.uniform(3, 5))
            fill = (rnd.choice([58, 70, 84]), rnd.choice([96, 110, 126]), 34, 255) if herb else (255, 238, 190, 255)
            edge = (36, 64, 20, 255) if herb else (205, 160, 90, 255)
        sp = Image.new('RGBA', (int(rx * 2 * k + 8), int(ry * 2 * k + 8)), (0, 0, 0, 0))
        d = ImageDraw.Draw(sp)
        d.ellipse((4, 4, 4 + rx * 2 * k, 4 + ry * 2 * k), fill=fill, outline=edge, width=k)
        if kind == 'multigrain' and fill[0] > 200:
            d.ellipse((4 + rx * 0.5 * k, 4 + ry * 0.4 * k, 4 + rx * 1.3 * k, 4 + ry * 0.9 * k), fill=(250, 236, 206, 255))
        sp = sp.resize((max(1, sp.width // k), max(1, sp.height // k)), Image.LANCZOS).rotate(rnd.uniform(0, 180), expand=True, resample=Image.BICUBIC)
        layer.alpha_composite(sp, (int(x - sp.width / 2), int(y - sp.height / 2)))
    # drop a soft shadow under the bits, then clip everything to the bun
    sh = Image.new('RGBA', (w, h), (40, 20, 5, 0))
    sh.putalpha(layer.getchannel('A').point(lambda v: v * 0.35).filter(ImageFilter.GaussianBlur(1.5)))
    out = im.copy()
    out.alpha_composite(sh, (1, 2))
    out.alpha_composite(layer)
    out.putalpha(im.getchannel('A'))
    return out


# ---------- buns ----------
steak = clean('sw-steak-cheese')
steak_raw = src('sw-steak-cheese')
x_cols = np.where(np.asarray(steak.getchannel('A')).max(axis=0) > 0)[0]
x0, x1 = int(x_cols[0]), int(x_cols[-1])
top = steak.crop((x0, 44, x1, 164))
bottom = steak.crop((x0, 305, x1, 390))
top = mul_alpha(top, Image.new('L', top.size, 255).point(lambda v: v))
# feather the sliced edges
for im_name in ('top', 'bottom'):
    im = top if im_name == 'top' else bottom
    a = np.asarray(im.getchannel('A')).astype(float)
    h = a.shape[0]
    ramp = np.ones(h)
    if im_name == 'top':
        ramp[-4:] = np.linspace(1, 0.2, 4)
    else:
        ramp[:5] = np.linspace(0.15, 1, 5)
    a *= ramp[:, None]
    im.putalpha(Image.fromarray(a.astype('uint8')))


def smooth_silhouette(im: Image.Image, which: str, win: int = 41) -> Image.Image:
    """Replace the ragged cut-out edge with a smoothed contour (keeps the real photo inside)."""
    a = np.asarray(im.getchannel('A')) > 100
    h, w = a.shape
    edge = np.full(w, float(h))
    for x in range(w):
        ys = np.where(a[:, x])[0]
        if len(ys):
            edge[x] = ys[0] if which == 'top' else ys[-1]
    valid = edge < h if which == 'top' else edge > 0
    xs = np.where(valid)[0]
    seg = edge[xs[0]:xs[-1] + 1]
    # close notches (cut-out bites) with a rolling min/max, then smooth
    r = 12
    pad = np.pad(seg, r, mode='edge')
    win_ = np.lib.stride_tricks.sliding_window_view(pad, 2 * r + 1)
    seg = win_.min(axis=1) if which == 'top' else win_.max(axis=1)
    seg = seg + (2 if which == 'top' else -5)
    k = np.ones(win) / win
    e = np.convolve(np.pad(seg, win // 2, mode='edge'), k, mode='valid')
    k4 = 4
    poly = []
    for i, x in enumerate(range(xs[0], xs[-1] + 1)):
        poly.append((x * k4, e[i] * k4))
    if which == 'top':
        poly = poly + [(xs[-1] * k4, h * k4), (xs[0] * k4, h * k4)]
    else:
        poly = poly + [(xs[-1] * k4, 0), (xs[0] * k4, 0)]
    m = Image.new('L', (w * k4, h * k4), 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    m = m.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    out = im.copy()
    out.putalpha(m)
    return out


top = steak_raw.crop((x0, 44, x1, 164))
top.putalpha(steak.crop((x0, 44, x1, 164)).getchannel('A'))
top = smooth_silhouette(top, 'top')
ramp = np.ones(top.height); ramp[-4:] = np.linspace(1, 0.2, 4)
top.putalpha(Image.fromarray((np.asarray(top.getchannel('A')).astype(float) * ramp[:, None]).astype('uint8')))
bottom = smooth_silhouette(bottom, 'bottom')
top = top.resize((W, round(top.height * W / top.width)), Image.LANCZOS)
bottom = bottom.resize((W, round(bottom.height * W / bottom.width)), Image.LANCZOS)


def round_ends(im: Image.Image, corners: str, rad: float) -> Image.Image:
    """Round the loaf ends (the photo crop leaves them square)."""
    k = 4
    w, h = im.size
    r = rad * h * k
    m = Image.new('L', (w * k, h * k), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((0, 0, w * k - 1, h * k - 1), radius=r, fill=255)
    if corners == 'top':
        d.rectangle((0, h * k / 2, w * k, h * k), fill=255)
    else:
        d.rectangle((0, 0, w * k, h * k / 2), fill=255)
    return mul_alpha(im, m.resize((w, h), Image.LANCZOS))


top = round_ends(top, 'top', 0.5)
bottom = round_ends(bottom, 'bottom', 0.5)

BREADS = {
    'white': lambda im: im,
    'wheat': lambda im: tint(im, (168, 104, 58), 0.62, 1.05),
    'multigrain': lambda im: tint(im, (140, 88, 50), 0.72, 1.08),
    'oregano': lambda im: tint(im, (236, 196, 130), 0.3),
}
for b, fn in BREADS.items():
    for toasted in (False, True):
        t = fn(top)
        bt = fn(bottom)
        if b in ('multigrain', 'oregano'):
            t = sprinkle(t, b, 11, 0.12, 0.62, 70 if b == 'multigrain' else 110)
            bt = sprinkle(bt, b, 23, 0.35, 0.75, 18)
        if toasted:
            t, bt = toast(t), toast(bt)
        sfx = '_t' if toasted else ''
        save(f'bread_top_{b}{sfx}', t)
        save(f'bread_bot_{b}{sfx}', shade_bottom(bt, 0.25, 0.5))

# ---------- proteins (each sandwich's own photo) ----------
PROTEIN_SRC = {
    'baked-zinger': 'sw-baked-zinger', 'bbq-chicken': 'sw-bbq-chicken', 'grand-way': 'sw-grand-way',
    'halloumi': 'sw-halloumi', 'italian-melt': 'sw-italian-melt', 'mix-meat': 'sw-mix-meat',
    'omelette-cheese': 'sw-omelette-cheese', 'pulled-beef': 'sw-pulled-beef', 'roasted-chicken': 'sw-roasted-chicken',
    'spicy-bites': 'sw-spicy-bites', 'steak-cheese': 'sw-steak-cheese', 'tuna': 'sw-tuna', 'turkey': 'sw-turkey',
}
for key, name in PROTEIN_SRC.items():
    raw = src(name)
    cl = clean(name)
    y0, te, bs, y1 = bun_rows(cl)
    if name == 'sw-steak-cheese':
        te = 166
    hb = int((bs - te) * 0.5)
    rows = np.asarray(cl.getchannel('A'))[te: te + hb]
    cols = np.where((rows > 0).mean(axis=0) > 0.5)[0]
    cx0, cx1 = int(cols[0]) + 8, int(cols[-1]) - 8
    band = raw.crop((cx0, te + 1, cx1, te + hb))
    band = band.resize((W, round(band.height * W / band.width)), Image.LANCZOS)
    band.putalpha(Image.new('L', band.size, 255))
    band = mul_alpha(band, edge_mask(W, band.height, zlib.crc32(key.encode()) % 997, amp=band.height * 0.06, ends=0.35, feather=1.5))
    save(f'protein_{key}', shade_bottom(band, 0.3, 0.5))

# ---------- veggies ----------
# lettuce: the frilly leaves just above the bottom bun of the sandwich photo, keyed by colour
st = src('sw-steak-cheese')
band = st.crop((60, 266, 860, 304))
a = np.asarray(band).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
green = (g > r * 0.95) & (g > b * 1.25) & (g > 70)
m = Image.fromarray(np.where(green, 255, 0).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
band.putalpha(m)
band = band.resize((W, round(band.height * W / band.width)), Image.LANCZOS)
# two passes, shifted, so gaps between leaves fill in
lt = Image.new('RGBA', band.size, (0, 0, 0, 0))
lt.alpha_composite(ImageOps.mirror(band), (0, 5))
lt.alpha_composite(band.transform(band.size, Image.AFFINE, (1, 0, 37, 0, 1, 0)), (0, 2))
lt.alpha_composite(band)
save('veg_lettuce', shade_bottom(lt, 0.25, 0.5))

# ---------- TS map ----------
lines = ['// Generated by scripts/make_layers.py - do not edit by hand.', 'export const LAYER_IMG: Record<string, { src: number; ratio: number }> = {']
for k, (fname, ratio) in sorted(saved.items()):
    lines.append(f"  '{k}': {{ src: require('../../assets/layers/{fname}'), ratio: {ratio:.4f} }},")
lines.append('};')
with open(os.path.join(ROOT, 'src', 'data', 'layerAssets.ts'), 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(lines) + '\n')
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f'{len(saved)} layers, {total // 1024} KB')
