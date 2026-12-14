#!/usr/bin/env python3
"""KI-Hochskalierung der Fotos (EDSR x4, OpenCV dnn_superres) für die 4K-Videos.
Modell: EDSR_x4.pb (github.com/Saafke/EDSR_Tensorflow). Aufruf: python3 tools/upscale.py <pfad/zu/EDSR_x4.pb>
Ergebnis: source-media/upscaled/<name>.webp (ca. 5400 px breit)."""
import sys, time
from pathlib import Path
import cv2

ROOT = Path(__file__).resolve().parent.parent
src, out = ROOT / "source-media", ROOT / "source-media" / "upscaled"
out.mkdir(exist_ok=True)
sr = cv2.dnn_superres.DnnSuperResImpl_create()
sr.readModel(sys.argv[1]); sr.setModel("edsr", 4)
cv2.setNumThreads(4)
for f in sys.argv[2:] or ["2.webp", "3.webp", "4.webp", "5.webp", "6.webp", "7.webp"]:
    t = time.time()
    img = cv2.imread(str(src / f))
    # große Vorlagen vorher auf 1400 px Kante: x4 ergibt 5600 px (genug für 4K) bei halber Rechenzeit
    k = 1400 / max(img.shape[:2])
    if k < 1:
        img = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    # in Kacheln mit Überlappung rechnen (spart Speicher)
    h, w = img.shape[:2]; T, O = 320, 16
    res = None
    import numpy as np
    res = np.zeros((h * 4, w * 4, 3), np.uint8)
    for y in range(0, h, T):
        for x in range(0, w, T):
            y0, x0 = max(0, y - O), max(0, x - O)
            y1, x1 = min(h, y + T + O), min(w, x + T + O)
            up = sr.upsample(img[y0:y1, x0:x1])
            cy, cx = (y - y0) * 4, (x - x0) * 4
            th, tw = (min(h, y + T) - y) * 4, (min(w, x + T) - x) * 4
            res[y*4:y*4+th, x*4:x*4+tw] = up[cy:cy+th, cx:cx+tw]
    # große Vorlagen (2000 px) nach x4 auf 5400 px Kante begrenzen
    k = 5400 / max(res.shape[:2])
    if k < 1:
        res = cv2.resize(res, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(out / (Path(f).stem + ".webp")), res, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(f, img.shape, "->", res.shape, f"{time.time()-t:.0f}s", flush=True)
