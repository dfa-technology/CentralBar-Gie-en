#!/usr/bin/env python3
"""Hochformat-Kacheln für den Bilderstreifen im Intro (wie Referenz 11eleven)."""
from pathlib import Path
import numpy as np
from PIL import Image
import sys
sys.path.insert(0, str(Path(__file__).parent))
from make_media import grade, SRC

OUT = Path(__file__).resolve().parent.parent / "public" / "media" / "tiles"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 300, 420
# (Datei, Mittelpunkt x, y, Zoom) – Ausschnitte bewusst unterschiedlich
crops = [
    ("4.webp", .12, .55, 1.0), ("2.webp", .32, .35, 1.3), ("3.webp", .62, .45, 1.6), ("6.webp", .45, .55, 1.25),
    ("5.webp", .50, .28, 1.5), ("7.webp", .50, .55, 1.7), ("2.webp", .78, .40, 1.5), ("4.webp", .52, .55, 1.3),
]
for i, (f, cx, cy, z) in enumerate(crops):
    im = Image.open(SRC / f).convert("RGB")
    iw, ih = im.size
    s = max(W / iw, H / ih) * z
    cw, ch = W / s, H / s
    x0 = min(max(cx * iw - cw / 2, 0), iw - cw); y0 = min(max(cy * ih - ch / 2, 0), ih - ch)
    t = im.transform((W, H), Image.AFFINE, (1 / s, 0, x0, 0, 1 / s, y0), resample=Image.BICUBIC)
    Image.fromarray(grade(np.asarray(t))).save(OUT / f"t{i+1}.webp", "WEBP", quality=74, method=6)
print("tiles ok")
