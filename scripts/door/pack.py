"""Turns rendered PNG frames into the webp files the page uses.
usage: python scripts/door/pack.py <png dir> <folder under public/door, for example v4/tall>
Browsers keep these files for a year, so new pictures always need a new folder: update "folder" in src/launch/shots.json."""
import glob, os, sys
from PIL import Image
src, folder = sys.argv[1:3]
out = os.path.join(os.path.dirname(__file__), "../../public/door", folder); os.makedirs(out, exist_ok=True)
total = 0
last = max((os.path.basename(f)[:-4] for f in glob.glob(os.path.join(src, "o*.png"))), key=lambda n: int(n[1:]), default="")
for f in glob.glob(os.path.join(src, "*.png")):
    name = os.path.basename(f)[:-4]; to = os.path.join(out, name + ".webp")
    Image.open(f).convert("RGB").save(to, quality=93 if name[0] in "kp" or name == last else 86, method=6)
    total += os.path.getsize(to)
print(f"{total / 1e6:.2f} MB")
