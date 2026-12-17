"""Draws the app icon: the panicking hero hanging on to a yellow bus strap, a bus behind him.

  python tools/make_icon.py
Writes store/icon-512.png, the adaptive-icon layers and legacy mipmaps.
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'app', 'src', 'main', 'res')
INK = (43, 29, 68)
SKIN = (242, 194, 155)
HAIR = (58, 36, 22)
HOODIE = (63, 174, 106)
YEL = (245, 197, 24)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def background(S):
    im = Image.new('RGBA', (S, S))
    d = ImageDraw.Draw(im)
    top, bot = (255, 140, 60), (226, 64, 58)
    for y in range(S):
        d.line([(0, y), (S, y)], fill=lerp(top, bot, y / S) + (255,))
    rays = Image.new('RGBA', (S, S))
    rd = ImageDraw.Draw(rays)
    cx, cy = S * 0.5, S * 0.42
    for i in range(18):
        a0, a1 = i / 18 * 2 * math.pi, (i + 0.5) / 18 * 2 * math.pi
        rd.polygon([(cx, cy), (cx + math.cos(a0) * S, cy + math.sin(a0) * S), (cx + math.cos(a1) * S, cy + math.sin(a1) * S)], fill=(255, 255, 255, 40))
    im = Image.alpha_composite(im, rays)
    # bus front at the bottom
    d = ImageDraw.Draw(im)
    bx0, bx1, by0 = S * 0.12, S * 0.88, S * 0.66
    d.rounded_rectangle([bx0, by0, bx1, S * 1.1], radius=S * 0.08, fill=(240, 240, 236, 255), outline=INK + (255,), width=int(S * 0.018))
    d.rounded_rectangle([bx0 + S * 0.05, by0 + S * 0.035, bx1 - S * 0.05, by0 + S * 0.10], radius=S * 0.02, fill=(20, 20, 20, 255))
    d.rounded_rectangle([bx0 + S * 0.05, by0 + S * 0.12, bx1 - S * 0.05, S * 0.98], radius=S * 0.03, fill=(70, 120, 150, 255), outline=INK + (255,), width=int(S * 0.012))
    # LED dots "500T"
    for k in range(4):
        x = S * 0.40 + k * S * 0.055
        d.ellipse([x, by0 + S * 0.055, x + S * 0.03, by0 + S * 0.08], fill=(255, 162, 26, 255))
    return im


def hero(S):
    im = Image.new('RGBA', (S, S))
    d = ImageDraw.Draw(im)
    w = int(S * 0.022)
    # strap and yellow loop
    sx = S * 0.60
    d.line([(sx, -10), (sx, S * 0.17)], fill=(42, 45, 51, 255), width=int(S * 0.05))
    d.rounded_rectangle([sx - S * 0.075, S * 0.15, sx + S * 0.075, S * 0.33], radius=S * 0.06, outline=(122, 93, 5, 255), width=int(S * 0.045))
    d.rounded_rectangle([sx - S * 0.072, S * 0.153, sx + S * 0.072, S * 0.327], radius=S * 0.058, outline=YEL + (255,), width=int(S * 0.032))
    # body (hoodie) leaning
    hx, hy = S * 0.42, S * 0.55
    d.rounded_rectangle([hx - S * 0.24, hy + S * 0.08, hx + S * 0.2, S * 1.05], radius=S * 0.08, fill=(255, 176, 32, 255), outline=INK + (255,), width=w)
    d.rounded_rectangle([hx - S * 0.17, hy + S * 0.12, hx + S * 0.14, S * 1.1], radius=S * 0.07, fill=HOODIE + (255,), outline=INK + (255,), width=w)
    for bx in (-0.1, 0.07):
        d.line([(hx + bx * S, hy + S * 0.13), (hx + bx * S, S)], fill=(190, 120, 20, 255), width=int(S * 0.025))
    # arm up to the loop
    d.line([(hx + S * 0.12, hy + S * 0.16), (sx - S * 0.01, S * 0.31)], fill=INK + (255,), width=int(S * 0.095))
    d.line([(hx + S * 0.12, hy + S * 0.16), (sx - S * 0.01, S * 0.31)], fill=HOODIE + (255,), width=int(S * 0.07))
    d.ellipse([sx - S * 0.06, S * 0.26, sx + S * 0.05, S * 0.36], fill=SKIN + (255,), outline=INK + (255,), width=w)
    # head
    r = S * 0.17
    d.ellipse([hx - r, hy - r, hx + r, hy + r], fill=SKIN + (255,), outline=INK + (255,), width=w)
    pts = []
    for k in range(13):
        a = math.pi + k / 12 * math.pi
        rr = r * (1.18 if k % 2 else 1.0)
        pts.append((hx + math.cos(a) * rr, hy - r * 0.12 + math.sin(a) * rr))
    pts += [(hx + r, hy - r * 0.15), (hx - r, hy - r * 0.15)]
    d.polygon(pts, fill=HAIR + (255,), outline=INK + (255,))
    # panic eyes and mouth
    for ex in (-0.42, 0.42):
        cx = hx + ex * r
        d.ellipse([cx - r * 0.3, hy - r * 0.15, cx + r * 0.3, hy + r * 0.45], fill=(255, 255, 255, 255), outline=INK + (255,), width=w)
        d.ellipse([cx - r * 0.08, hy + r * 0.07, cx + r * 0.08, hy + r * 0.23], fill=INK + (255,))
    d.ellipse([hx - r * 0.22, hy + r * 0.55, hx + r * 0.22, hy + r * 0.95], fill=(122, 32, 48, 255), outline=INK + (255,), width=w)
    # sweat drops
    for (x, y, s) in ((hx - r * 1.25, hy - r * 0.6, 1.0), (hx + r * 1.1, hy - r * 0.9, 0.8), (hx - r * 1.05, hy + r * 0.3, 0.7)):
        rr = S * 0.03 * s
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(143, 216, 255, 255), outline=INK + (255,), width=max(2, w // 2))
        d.polygon([(x - rr * 0.8, y - rr * 0.4), (x, y - rr * 2.4), (x + rr * 0.8, y - rr * 0.4)], fill=(143, 216, 255, 255))
    return im


def main():
    S = 1024
    bg = background(S)
    fg = hero(S)
    shadow = Image.new('RGBA', (S, S))
    shadow.paste((0, 0, 0, 90), mask=fg.split()[3])
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    full = Image.alpha_composite(bg, shadow.transform((S, S), Image.AFFINE, (1, 0, -10, 0, 1, -14)))
    full = Image.alpha_composite(full, fg)
    os.makedirs(os.path.join(ROOT, 'store'), exist_ok=True)
    full.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'store', 'icon-512.png'))
    # adaptive layers: foreground scaled into the 66% safe zone
    nd = os.path.join(RES, 'drawable-nodpi'); os.makedirs(nd, exist_ok=True)
    bg.resize((432, 432), Image.LANCZOS).save(os.path.join(nd, 'ic_launcher_bg.png'))
    fgc = Image.new('RGBA', (S, S))
    small = Image.alpha_composite(shadow, fg).resize((int(S * 0.78), int(S * 0.78)), Image.LANCZOS)
    fgc.paste(small, (int(S * 0.11), int(S * 0.11)), small)
    fgc.resize((432, 432), Image.LANCZOS).save(os.path.join(nd, 'ic_launcher_fg.png'))
    for name, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
        dd = os.path.join(RES, 'mipmap-' + name); os.makedirs(dd, exist_ok=True)
        mask = Image.new('L', (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S, S], radius=S * 0.22, fill=255)
        ic = Image.new('RGBA', (S, S)); ic.paste(full, (0, 0), mask)
        ic.resize((px, px), Image.LANCZOS).save(os.path.join(dd, 'ic_launcher.png'))
    ad = os.path.join(RES, 'mipmap-anydpi-v26'); os.makedirs(ad, exist_ok=True)
    open(os.path.join(ad, 'ic_launcher.xml'), 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@drawable/ic_launcher_bg" />\n    <foreground android:drawable="@drawable/ic_launcher_fg" />\n</adaptive-icon>\n')
    print('icons written')


main()
