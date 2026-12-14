#!/usr/bin/env python3
"""Erzeugt aus den Fotos in source-media/ die Kamerafahrt-Videos und Web-Bilder.

Jedes Video ist eine ruhige Kamerafahrt (Zoom + Schwenk mit Easing), farblich
an das Logo angeglichen (warm, leicht aubergine in den Schatten, Vignette).
Die Bilder werden subpixel-genau transformiert, darum ruckelt nichts
(ffmpeg-zoompan springt bei kleinen Quellen in ganzen Pixeln).

Aufruf:  python3 tools/make_media.py
Benötigt: Pillow, numpy, ffmpeg (libx264)
"""
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source-media"
VID = ROOT / "public" / "media" / "video"
IMG = ROOT / "public" / "media" / "img"
FPS = 30


def ease(t):  # easeInOutSine – ruhig, kein Ruck an Anfang/Ende
    return 0.5 - 0.5 * math.cos(math.pi * t)


def load(name):
    return Image.open(SRC / name).convert("RGB")


def grade(arr):
    """Look: Schatten leicht in Richtung Logo-Aubergine, Lichter warm, Vignette."""
    a = arr.astype(np.float32) / 255.0
    lum = a.mean(axis=2, keepdims=True)
    shadow = np.clip(1.0 - lum * 2.2, 0, 1)
    tint = np.array([0.208, 0.133, 0.149])  # #352226
    a = a * (1 - 0.18 * shadow) + tint * 0.18 * shadow
    high = np.clip(lum * 1.6 - 0.6, 0, 1)
    a = a + high * np.array([0.03, 0.012, -0.01])
    a = np.clip((a - 0.5) * 1.06 + 0.5, 0, 1)  # etwas Kontrast
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    vig = 1 - 0.32 * np.clip(d - 0.45, 0, 1) ** 1.5
    a = a * vig[..., None]
    return (np.clip(a, 0, 1) * 255).astype(np.uint8)


def frame(img, W, H, zoom, cx, cy):
    """Ausschnitt (zoom>=1) um Mittelpunkt cx/cy (0..1) subpixel-genau rendern."""
    iw, ih = img.size
    base = max(W / iw, H / ih)  # cover
    s = base * zoom
    cw, ch = W / s, H / s
    x0 = min(max(cx * iw - cw / 2, 0), iw - cw)
    y0 = min(max(cy * ih - ch / 2, 0), ih - ch)
    # affine: Ausgabe (x,y) -> Quelle (x0 + x/s, y0 + y/s)
    return img.transform((W, H), Image.AFFINE, (1 / s, 0, x0, 0, 1 / s, y0),
                         resample=Image.BICUBIC)


def shot(name, W, H, secs, z0, z1, c0, c1):
    img = load(name)
    if max(img.size) < 1400:  # vorab sanft hochskalieren -> weichere Interpolation
        f = 2
        img = img.resize((img.width * f, img.height * f), Image.LANCZOS)
    n = int(secs * FPS)
    out = []
    for i in range(n):
        t = ease(i / (n - 1))
        z = z0 + (z1 - z0) * t
        cx = c0[0] + (c1[0] - c0[0]) * t
        cy = c0[1] + (c1[1] - c0[1]) * t
        out.append(frame(img, W, H, z, cx, cy))
    return out


def encode(frames, W, H, path, crf=24):
    path.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p",
           "-profile:v", "high", "-movflags", "+faststart", "-an", str(path)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in frames:
        arr = grade(np.asarray(f))
        p.stdin.write(arr.tobytes())
    p.stdin.close()
    p.wait()
    print("video", path.relative_to(ROOT), f"{path.stat().st_size/1024:.0f} KB")


def montage(shots, fade):
    """Shots mit Überblendung (fade Sekunden) aneinanderhängen; Ende blendet in den Anfang -> nahtlose Schleife."""
    nf = int(fade * FPS)
    seq = []
    for s in shots:
        if not seq:
            seq = list(s)
            continue
        tail, head = seq[-nf:], s[:nf]
        mixed = [Image.blend(a, b, (k + 1) / (nf + 1)) for k, (a, b) in enumerate(zip(tail, head))]
        seq = seq[:-nf] + mixed + list(s[nf:])
    # Schleife: Ende in den Anfang blenden
    tail, head = seq[-nf:], seq[:nf]
    mixed = [Image.blend(a, b, (k + 1) / (nf + 1)) for k, (a, b) in enumerate(zip(tail, head))]
    return mixed + seq[nf:-nf]


def poster(frames, path, W):
    im = Image.fromarray(grade(np.asarray(frames[len(frames) // 3])))
    im.save(path, "WEBP", quality=72, method=6)
    print("poster", path.relative_to(ROOT))


def main():
    # ---------- Hero-Montage Desktop (16:9) ----------
    W, H = 1600, 900
    hero = montage([
        shot("5.webp", W, H, 5.0, 1.04, 1.18, (0.50, 0.40), (0.50, 0.30)),   # Kronleuchter, Push-in
        shot("2.webp", W, H, 5.0, 1.15, 1.04, (0.62, 0.45), (0.45, 0.50)),   # Bar, Pull-back + Schwenk
        shot("7.webp", W, H, 5.0, 1.06, 1.16, (0.35, 0.45), (0.55, 0.45)),   # Bankerlampen, Seitwärts
        shot("4.webp", W, H, 5.0, 1.18, 1.05, (0.30, 0.55), (0.60, 0.50)),   # Champagner-Regal
    ], fade=1.2)
    encode(hero, W, H, VID / "hero.mp4", crf=27)
    poster(hero, VID / "hero.webp", W)

    # ---------- Hero-Montage Mobil (9:16) ----------
    W, H = 720, 1280
    hero_m = montage([
        shot("3.webp", W, H, 5.0, 1.02, 1.14, (0.50, 0.45), (0.55, 0.35)),
        shot("5.webp", W, H, 5.0, 1.10, 1.02, (0.52, 0.40), (0.50, 0.50)),
        shot("2.webp", W, H, 5.0, 1.04, 1.14, (0.45, 0.50), (0.62, 0.48)),
        shot("7.webp", W, H, 5.0, 1.12, 1.03, (0.25, 0.50), (0.42, 0.50)),
    ], fade=1.2)
    encode(hero_m, W, H, VID / "hero-mobile.mp4", crf=26)
    poster(hero_m, VID / "hero-mobile.webp", W)

    # ---------- Raum-Clips (Schleifen, je ~7 s, hin und zurück) ----------
    clips = {
        "bar":       ("2.webp", 1280, 852, 1.03, 1.15, (0.45, 0.50), (0.62, 0.45)),
        "salon":     ("3.webp", 900, 1200, 1.02, 1.12, (0.50, 0.55), (0.55, 0.40)),
        "regal":     ("4.webp", 1280, 852, 1.05, 1.16, (0.25, 0.55), (0.55, 0.50)),
        "bibliothek": ("7.webp", 1280, 852, 1.32, 1.45, (0.58, 0.48), (0.68, 0.44)),
        "kronleuchter": ("5.webp", 1280, 852, 1.03, 1.20, (0.50, 0.45), (0.50, 0.25)),
        "terrasse":  ("6.webp", 720, 1280, 1.02, 1.12, (0.50, 0.65), (0.50, 0.55)),
    }
    for key, (src, W, H, z0, z1, c0, c1) in clips.items():
        fwd = shot(src, W, H, 4.0, z0, z1, c0, c1)
        loop = fwd + fwd[::-1][1:-1]  # Ping-Pong: nahtlos, ruhig
        encode(loop, W, H, VID / f"{key}.mp4", crf=25)
        poster(fwd, VID / f"{key}.webp", W)

    # ---------- Web-Bilder ----------
    for name, out, w in [("2.webp", "bar", 1600), ("3.webp", "salon", 1000), ("4.webp", "regal", 1600),
                         ("5.webp", "kronleuchter", 1600), ("6.webp", "terrasse", 800), ("7.webp", "bibliothek", 1600)]:
        im = load(name)
        if out == "bibliothek":  # linken Rand (Comic-Poster) wegschneiden
            im = im.crop((int(im.width * .3), 0, im.width, im.height))
        if im.width > w:
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        Image.fromarray(grade(np.asarray(im))).save(IMG / f"{out}.webp", "WEBP", quality=78, method=6)
    # Open-Graph-Bild 1200x630
    og = frame(load("5.webp"), 1200, 630, 1.05, 0.5, 0.4)
    Image.fromarray(grade(np.asarray(og))).convert("RGB").save(IMG / "og-image.jpg", "JPEG", quality=82)
    # Logo
    logo = Image.open(SRC / "1.png").convert("RGBA")
    logo.resize((320, 320), Image.LANCZOS).save(IMG / "logo.webp", "WEBP", quality=90, method=6)
    logo.resize((180, 180), Image.LANCZOS).save(ROOT / "public" / "apple-touch-icon.png")
    logo.resize((48, 48), Image.LANCZOS).save(ROOT / "public" / "favicon.png")
    print("Bilder fertig")


if __name__ == "__main__":
    main()
