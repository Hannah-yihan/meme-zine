# -*- coding: utf-8 -*-
"""Re-cut the banana cat with corrected coordinates."""
import os
from PIL import Image, ImageDraw

SRC = r"C:\Users\cyh\Desktop\CE-p1zine"
OUT = os.path.join(SRC, "meme-zine", "public", "assets")
MARK = (255, 0, 255)


def remove_bg(img, thresh=28):
    img = img.convert("RGB")
    w, h = img.size
    work = img.copy()
    step = max(1, min(w, h) // 50)
    pts = []
    for x in range(0, w, step):
        pts += [(x, 0), (x, h - 1)]
    for y in range(0, h, step):
        pts += [(0, y), (w - 1, y)]
    for pt in pts:
        px = work.getpixel(pt)
        if px == MARK:
            continue
        if min(px) > 200:
            ImageDraw.floodfill(work, pt, MARK, thresh=thresh)

    out = img.convert("RGBA")
    p, q = out.load(), work.load()
    for y in range(h):
        for x in range(w):
            if q[x, y] == MARK:
                r, g, b, _ = p[x, y]
                p[x, y] = (r, g, b, 0)
    bbox = out.getbbox()
    return out.crop(bbox) if bbox else out


zine6 = Image.open(os.path.join(SRC, "p1zine", "project1-_画板 1-06.jpg"))
box = (960, 1040, 2060, 3000)
cut = remove_bg(zine6.crop(box), thresh=26)
w, h = cut.size
if max(w, h) > 620:
    k = 620 / max(w, h)
    cut = cut.resize((int(w * k), int(h * k)), Image.LANCZOS)
p = os.path.join(OUT, "banana-cat.png")
cut.save(p, "PNG", optimize=True)
print("saved", cut.size, round(os.path.getsize(p) / 1024), "KB")