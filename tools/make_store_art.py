"""Builds Play Store art from emulator captures in store/raw:  python tools/make_store_art.py"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'store', 'raw')
OUT = os.path.join(ROOT, 'store')
INK = (43, 29, 68)
IMPACT = 'C:/Windows/Fonts/impact.ttf'
BOLD = 'C:/Windows/Fonts/arialbd.ttf'

SHOTS = [
    ('01_turn', 'KESKİN VİRAJ!', 'Askıya tutun, dengede kal'),
    ('03_metrobus_brake', 'KIRMIZI IŞIK!', 'Metrobüste ani fren'),
    ('02_teyze', '"EVLADIM İNECEĞİM!"', 'Pazar arabalı teyzeye diren'),
    ('04_seat', 'BOŞ KOLTUK!', 'Dayıdan önce kap, otur'),
    ('05_night_strap', 'ASKI KOPTU!', '12 hat, gece seferleri'),
    ('06_splat', 'CIIIIIK!', 'Esprili düşme raporları'),
]


def font(path, sz):
    return ImageFont.truetype(path, sz)


def grad(W, H, cols):
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / (H - 1) * (len(cols) - 1)
        i = min(int(t), len(cols) - 2)
        f = t - i
        d.line([(0, y), (W, y)], fill=tuple(int(cols[i][k] + (cols[i + 1][k] - cols[i][k]) * f) for k in range(3)))
    return im


def rays(im, cx, cy, n=18, alpha=34):
    W, H = im.size
    r = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(r)
    for i in range(n):
        a0, a1 = i / n * 2 * math.pi, (i + 0.5) / n * 2 * math.pi
        d.polygon([(cx, cy), (cx + math.cos(a0) * 3000, cy + math.sin(a0) * 3000), (cx + math.cos(a1) * 3000, cy + math.sin(a1) * 3000)], fill=(255, 255, 255, alpha))
    return Image.alpha_composite(im.convert('RGBA'), r)


def outlined(d, xy, text, f, fill, stroke=INK, sw=8, anchor='mm'):
    d.text(xy, text, font=f, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)


def phone(shot, h):
    w = int(shot.width * h / shot.height)
    s = shot.resize((w, h), Image.LANCZOS)
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w, h], radius=42, fill=255)
    out = Image.new('RGBA', (w + 24, h + 24), (0, 0, 0, 0))
    ImageDraw.Draw(out).rounded_rectangle([0, 0, w + 23, h + 23], radius=54, fill=INK + (255,))
    out.paste(s, (12, 12), m)
    return out


def screenshots():
    d = os.path.join(OUT, 'screenshots')
    os.makedirs(d, exist_ok=True)
    W, H = 1080, 1920
    for i, (name, title, sub) in enumerate(SHOTS):
        bg = grad(W, H, [(255, 140, 60), (226, 64, 58), (43, 29, 68)])
        bg = rays(bg, W / 2, 200)
        dr = ImageDraw.Draw(bg)
        outlined(dr, (W / 2, 120), title, font(IMPACT, 104 if len(title) < 16 else 84), (255, 207, 61), sw=9)
        outlined(dr, (W / 2, 232), sub, font(BOLD, 50), (255, 255, 255), sw=6)
        shot = Image.open(os.path.join(RAW, name + '.png')).convert('RGB')
        p = phone(shot, H - 330)
        sh = Image.new('RGBA', bg.size)
        sh.paste((0, 0, 0, 120), (int((W - p.width) / 2) + 12, 312, int((W - p.width) / 2) + p.width + 12, 312 + p.height))
        bg = Image.alpha_composite(bg, sh.filter(ImageFilter.GaussianBlur(18)))
        bg.paste(p, (int((W - p.width) / 2), 300), p)
        bg.convert('RGB').save(os.path.join(d, '%02d_%s.png' % (i + 1, name)))
    print('screenshots written')


def feature():
    W, H = 1024, 500
    bg = grad(W, H, [(255, 150, 60), (226, 64, 58)])
    bg = rays(bg, 760, 250, 20, 40)
    shot = Image.open(os.path.join(RAW, '01_turn.png')).convert('RGB')
    crop = shot.crop((0, 380, 1080, 1840)).resize((int(1080 * 0.36), int(1460 * 0.36)), Image.LANCZOS)
    m = Image.new('L', crop.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, crop.width, crop.height], radius=30, fill=255)
    frame = Image.new('RGBA', (crop.width + 16, crop.height + 16))
    ImageDraw.Draw(frame).rounded_rectangle([0, 0, frame.width - 1, frame.height - 1], radius=38, fill=INK + (255,))
    frame.paste(crop, (8, 8), m)
    frame = frame.rotate(-6, expand=True, resample=Image.BICUBIC)
    bg.paste(frame, (W - frame.width - 40, int((H - frame.height) / 2) + 10), frame)
    d = ImageDraw.Draw(bg)
    # LED sign
    d.rounded_rectangle([46, 40, 404, 100], radius=12, fill=(17, 17, 17), outline=(70, 70, 70), width=5)
    d.text((225, 71), '500T > SON DURAK', font=font('C:/Windows/Fonts/courbd.ttf', 30), fill=(255, 162, 26), anchor='mm')
    outlined(d, (60, 150), 'KAPTAN', font(IMPACT, 124), (255, 207, 61), sw=10, anchor='lt')
    outlined(d, (60, 285), 'ARKAYI DÖRTLEYELİM!', font(IMPACT, 66), (255, 255, 255), sw=8, anchor='lt')
    outlined(d, (62, 382), 'Otobüste ayakta kal, askıyı bırakma!', font(BOLD, 30), (255, 230, 200), sw=5, anchor='lt')
    bg.convert('RGB').save(os.path.join(OUT, 'feature-1024x500.png'))
    print('feature written')


screenshots()
feature()
