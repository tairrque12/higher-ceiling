"""Turns rendered PNG frames into the webp files the page uses. usage: python scripts/door/pack.py <wide png dir> <tall png dir> <poster png dir>"""
import glob, os, sys
from PIL import Image
total = 0
for view, src in zip(("wide", "tall", "poster"), sys.argv[1:4]):
    out = os.path.join(os.path.dirname(__file__), "../../public/door/v1", view); os.makedirs(out, exist_ok=True)
    for f in glob.glob(os.path.join(src, "*.png")):
        name = os.path.basename(f)[:-4]; to = os.path.join(out, name + ".webp")
        Image.open(f).convert("RGB").save(to, quality=84 if name[0] == "k" or name == "o47" else 74, method=6)
        total += os.path.getsize(to)
print(f"{total / 1e6:.2f} MB")
