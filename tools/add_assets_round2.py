"""Add a few more stickers taken from the user's own zine folders.

- 01-.png  -> classical statue with a cat head (already transparent)
- 002-.png -> a 2x2 sheet of strawberry-cats (already transparent)

Outputs into public/assets/:
  statue-cat.png       single cut-out
  strawberry-cat.png   one strawberry-cat, cut out of the sheet
  strawberry-sheet.png the whole 2x2 sheet, trimmed
"""
import os
from PIL import Image

SRC = r"C:\Users\cyh\Desktop\CE-p1zine"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "assets")
os.makedirs(OUT, exist_ok=True)


def trim(im):
    bbox = im.getbbox()
    return im.crop(bbox) if bbox else im


def fit(im, max_side):
    w, h = im.size
    k = min(1.0, max_side / max(w, h))
    if k >= 1.0:
        return im
    return im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)


# ---------- 1. statue cat ----------
src = Image.open(os.path.join(SRC, "01-.png")).convert("RGBA")
statue = fit(trim(src), 720)
statue.save(os.path.join(OUT, "statue-cat.png"), optimize=True)
print("statue-cat.png", statue.size)

# ---------- 2. strawberry sheet + single ----------
sheet_src = Image.open(os.path.join(SRC, "002-.png")).convert("RGBA")
sheet = trim(sheet_src)
print("sheet trimmed:", sheet.size)

# split the trimmed sheet into 2x2 cells and keep the top-left non-empty one
w, h = sheet.size
best = None
for r in range(2):
    for c in range(2):
        box = (c * w // 2, r * h // 2, (c + 1) * w // 2, (r + 1) * h // 2)
        cell = sheet.crop(box)
        bbox = cell.getbbox()
        if not bbox:
            continue
        area = (bbox[2] - bbox[0]) * (bbox[3] - bbox[1])
        if best is None or area > best[0]:
            best = (area, cell.crop(bbox))
if best:
    single = fit(best[1], 420)
    single.save(os.path.join(OUT, "strawberry-cat.png"), optimize=True)
    print("strawberry-cat.png", single.size)

sheet_out = fit(sheet, 700)
sheet_out.save(os.path.join(OUT, "strawberry-sheet.png"), optimize=True)
print("strawberry-sheet.png", sheet_out.size)