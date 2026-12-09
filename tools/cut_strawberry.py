"""Cut ONE strawberry-cat out of 002-.png (proper connected components)."""
import os
from collections import deque
from PIL import Image

SRC = r"C:\Users\cyh\Desktop\CE-p1zine\002-.png"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "assets")

im = Image.open(SRC).convert("RGBA")
im = im.crop(im.getbbox())          # drop the empty margins
W, H = im.size

# work on a small alpha map so the flood fill stays fast
scale = 400 / max(W, H)
sw, sh = max(1, round(W * scale)), max(1, round(H * scale))
alpha = im.split()[3].resize((sw, sh), Image.NEAREST).load()

seen = [[False] * sw for _ in range(sh)]
best = None
for y in range(sh):
    for x in range(sw):
        if seen[y][x] or alpha[x, y] < 20:
            continue
        q = deque([(x, y)])
        seen[y][x] = True
        minx = maxx = x
        miny = maxy = y
        count = 0
        while q:
            cx, cy = q.popleft()
            count += 1
            minx, maxx = min(minx, cx), max(maxx, cx)
            miny, maxy = min(miny, cy), max(maxy, cy)
            for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                if 0 <= nx < sw and 0 <= ny < sh and not seen[ny][nx] and alpha[nx, ny] >= 20:
                    seen[ny][nx] = True
                    q.append((nx, ny))
        if count > 200 and (best is None or count > best[0]):
            best = (count, minx, miny, maxx, maxy)

count, minx, miny, maxx, maxy = best
pad = 4
k = 1 / scale
box = (
    max(0, int((minx - pad) * k)),
    max(0, int((miny - pad) * k)),
    min(W, int((maxx + pad) * k)),
    min(H, int((maxy + pad) * k)),
)
one = im.crop(box)
one = one.crop(one.getbbox())

side = 420
w, h = one.size
r = min(1.0, side / max(w, h))
if r < 1.0:
    one = one.resize((max(1, round(w * r)), max(1, round(h * r))), Image.LANCZOS)
one.save(os.path.join(OUT, "strawberry-cat.png"), optimize=True)
print("component px:", count, "-> strawberry-cat.png", one.size)