# -*- coding: utf-8 -*-
"""Prepare cut-out cat stickers, backgrounds and zine page images."""
import os
from PIL import Image, ImageDraw

SRC = r"C:\Users\cyh\Desktop\CE-p1zine"
OUT = os.path.join(SRC, "meme-zine", "public", "assets")
os.makedirs(OUT, exist_ok=True)

MARK = (255, 0, 255)


def remove_bg(img, thresh=32, seeds="border"):
    """Flood-fill near-white background from border seeds, return RGBA."""
    img = img.convert("RGB")
    w, h = img.size
    work = img.copy()
    seed_pts = []
    if seeds == "border":
        step = max(1, min(w, h) // 40)
        for x in range(0, w, step):
            seed_pts += [(x, 0), (x, h - 1)]
        for y in range(0, h, step):
            seed_pts += [(0, y), (w - 1, y)]
    for pt in seed_pts:
        px = work.getpixel(pt)
        if px == MARK:
            continue
        # only start from light pixels
        if min(px) > 200:
            ImageDraw.floodfill(work, pt, MARK, thresh=thresh)

    out = img.convert("RGBA")
    px = out.load()
    wk = work.load()
    for y in range(h):
        for x in range(w):
            if wk[x, y] == MARK:
                r, g, b, _ = px[x, y]
                px[x, y] = (r, g, b, 0)
    # trim transparent margin
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
    return out


def save(img, name, max_side=900):
    w, h = img.size
    if max(w, h) > max_side:
        k = max_side / max(w, h)
        img = img.resize((int(w * k), int(h * k)), Image.LANCZOS)
    path = os.path.join(OUT, name)
    img.save(path, "PNG", optimize=True)
    print("saved", name, img.size, round(os.path.getsize(path) / 1024), "KB")


# ---------- 1. split the 3x3 sticker sheet into 9 cut-out cats ----------
sheet = Image.open(os.path.join(SRC, "无字白底猫memeP图素材_1_我佛糍粑_来自小红书网页版.jpg"))
W, H = sheet.size
cell_w, cell_h = W // 3, H // 3
for r in range(3):
    for c in range(3):
        box = (c * cell_w, r * cell_h, (c + 1) * cell_w, (r + 1) * cell_h)
        cell = sheet.crop(box)
        cut = remove_bg(cell, thresh=34)
        save(cut, f"cat-{r * 3 + c + 1:02d}.png", max_side=520)

# ---------- 2. banana cat from the zine spread ----------
zine6 = Image.open(os.path.join(SRC, "p1zine", "project1-_画板 1-06.jpg"))
print("zine6 size", zine6.size)
# left page of the spread, around the banana cat
box = (int(5848 * 0.06), int(4135 * 0.10), int(5848 * 0.22), int(4135 * 0.58))
banana = zine6.crop(box)
cut = remove_bg(banana, thresh=28)
save(cut, "banana-cat.png", max_side=620)

# ---------- 3. checkerboard backgrounds ----------
def checkerboard(a, b, size=(600, 840), grid=30):
    img = Image.new("RGB", size, a)
    d = ImageDraw.Draw(img)
    for y in range(0, size[1], grid):
        for x in range(0, size[0], grid):
            if ((x // grid) + (y // grid)) % 2 == 0:
                d.rectangle([x, y, x + grid - 1, y + grid - 1], fill=b)
    return img

save(checkerboard((255, 255, 255), (191, 230, 245)), "bg-blue-checker.png", max_side=900)
save(checkerboard((255, 255, 255), (255, 175, 209)), "bg-pink-checker.png", max_side=900)
save(checkerboard((255, 249, 219), (246, 215, 67)), "bg-yellow-checker.png", max_side=900)

# ---------- 4. zine spreads for the guide page ----------
pages = {
    "zine-01.jpg": "project1-_画板 1-01.jpg",
    "zine-02.jpg": "project1-_画板 1-02.jpg",
    "zine-03.jpg": "project1-_画板 1-03.jpg",
    "zine-04.jpg": "project1-_画板 1-04.jpg",
    "zine-05.jpg": "project1-_画板 1-05.jpg",
    "zine-06.jpg": "project1-_画板 1-06.jpg",
    "zine-07.jpg": "project1-_画板 1-07.jpg",
    "zine-09.jpg": "project1-_画板 1-09.jpg",
    "zine-11.jpg": "project1-_画板 1-11.jpg",
}
for out_name, src_name in pages.items():
    im = Image.open(os.path.join(SRC, "p1zine", src_name)).convert("RGB")
    w, h = im.size
    k = 1400 / w
    im = im.resize((int(w * k), int(h * k)), Image.LANCZOS)
    p = os.path.join(OUT, out_name)
    im.save(p, "JPEG", quality=84, optimize=True, progressive=True)
    print("saved", out_name, im.size, round(os.path.getsize(p) / 1024), "KB")