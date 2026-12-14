#!/usr/bin/env python3
"""Rendert aus den Fotos die Kamerafahrt-Videos in drei Stufen plus Poster, Web-Bilder und Kacheln.

Stufen
  4k   3840x2160, 30 fps  – große Bildschirme / Retina-Desktop
  hd   1920x1080, 60 fps  – Standard-Desktop, besonders flüssig
  m     720x1280, 60 fps  – Handy hochkant (eigene Bildausschnitte)

Zusätzlich (img): Hero-Kacheln, Collage-Bilder, Footer-Banner, OG-Bild, Logo und Icons.

Quelle: source-media/upscaled/*.webp (KI-hochskaliert, tools/upscale.py), sonst das Original.
Jedes Bild wird einmal farblich bearbeitet (Logo-Aubergine in den Schatten, warme Lichter);
pro Frame nur noch subpixel-genaue Transformation (OpenCV, kubisch) + Vignette.
Frames werden direkt an ffmpeg gestreamt (kein Zwischenspeicher).

Aufruf: python3 tools/make_media.py [hd|m|4k|img ...] [clipname ...]   (ohne Argument: alles)
"""
import math
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source-media"
UP = SRC / "upscaled"
VID = ROOT / "public" / "media" / "video"
IMG = ROOT / "public" / "media" / "img"
TIL = ROOT / "public" / "media" / "tiles"
for d in (VID, IMG, TIL):
    d.mkdir(parents=True, exist_ok=True)

TIERS = {"4k": (3840, 2160, 30, 24), "hd": (1920, 1080, 60, 23), "m": (720, 1280, 60, 25)}


def ease(t):
    return 0.5 - 0.5 * math.cos(math.pi * t)


@lru_cache(maxsize=8)
def source(name):
    """Hochskaliertes Bild laden (BGR) und einmal farblich bearbeiten."""
    p = UP / (Path(name).stem + ".webp")
    img = cv2.imread(str(p if p.exists() else SRC / name), cv2.IMREAD_COLOR)
    if not p.exists():
        f = 5400 / max(img.shape[:2])
        if f > 1:
            img = cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_LANCZOS4)
    a = img.astype(np.float32) / 255.0
    lum = a.mean(axis=2, keepdims=True)
    shadow = np.clip(1.0 - lum * 2.2, 0, 1)
    tint = np.array([0.149, 0.133, 0.208], np.float32)  # #352226 als BGR
    a = a * (1 - 0.18 * shadow) + tint * 0.18 * shadow
    high = np.clip(lum * 1.6 - 0.6, 0, 1)
    a = a + high * np.array([-0.01, 0.012, 0.03], np.float32)
    a = np.clip((a - 0.5) * 1.06 + 0.5, 0, 1)
    return (a * 255).astype(np.uint8)


@lru_cache(maxsize=8)
def vignette(W, H):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    v = 1 - 0.32 * np.clip(d - 0.45, 0, 1) ** 1.5
    return cv2.merge([v, v, v])


def render(img, W, H, zoom, cx, cy):
    ih, iw = img.shape[:2]
    s = max(W / iw, H / ih) * zoom
    cw, ch = W / s, H / s
    x0 = min(max(cx * iw - cw / 2, 0), iw - cw)
    y0 = min(max(cy * ih - ch / 2, 0), ih - ch)
    M = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
    out = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC if s > 0.6 else cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)
    return out


class Shot:
    def __init__(self, src, secs, z0, z1, c0, c1):
        self.src, self.secs, self.z0, self.z1, self.c0, self.c1 = src, secs, z0, z1, c0, c1

    def frame(self, t, W, H):  # t in 0..1
        e = ease(min(max(t, 0), 1))
        return render(source(self.src), W, H, self.z0 + (self.z1 - self.z0) * e,
                      self.c0[0] + (self.c1[0] - self.c0[0]) * e, self.c0[1] + (self.c1[1] - self.c0[1]) * e)


def encoder(path, W, H, fps, crf):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(fps),
           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", str(crf), "-pix_fmt", "yuv420p",
           "-profile:v", "high", "-level", "5.1" if W > 2000 else "4.2", "-g", str(fps * 2), "-movflags", "+faststart", "-an", str(path)]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE)


def finish(frame, W, H):
    return cv2.multiply(frame.astype(np.float32), vignette(W, H)).astype(np.uint8)


def write_montage(name, shots, fade, tier):
    """Shots mit Überblendung; das Ende blendet in den Anfang (nahtlose Schleife)."""
    W, H, fps, crf = TIERS[tier]
    starts, t = [], 0.0
    for s in shots:
        starts.append(t); t += s.secs - fade
    total = t  # Länge der Schleife
    n = int(round(total * fps))
    p = encoder(VID / f"{name}-{tier}.mp4", W, H, fps, crf)
    poster = None
    for i in range(n):
        tt = i / fps
        layers = []  # (Zeit im Shot, Shot)
        for k, s in enumerate(shots):
            for off in (0.0, total):  # letzter Shot läuft über das Schleifenende hinaus
                lt = tt + off - starts[k]
                if 0 <= lt < s.secs:
                    layers.append((lt, s))
        layers.sort(key=lambda x: -x[0])  # ältere Ebene unten, neue blendet darüber ein
        img = layers[0][1].frame(layers[0][0] / layers[0][1].secs, W, H).astype(np.float32)
        for lt, s in layers[1:]:
            w = min(1.0, lt / fade)
            img = img * (1 - w) + s.frame(lt / s.secs, W, H).astype(np.float32) * w
        fr = finish(img.astype(np.uint8), W, H)
        if i == n // 6:
            poster = fr
        p.stdin.write(fr.tobytes())
    p.stdin.close(); p.wait()
    save_poster(poster, name, tier)
    print("video", name, tier, f"{(VID / f'{name}-{tier}.mp4').stat().st_size / 1e6:.1f} MB", flush=True)


def write_clip(name, shot, tier):
    """Ruhige Fahrt hin und zurück (Ping-Pong) -> nahtlose Schleife."""
    W, H, fps, crf = TIERS[tier]
    n = int(shot.secs * fps)
    idx = list(range(n)) + list(range(n - 2, 0, -1))
    p = encoder(VID / f"{name}-{tier}.mp4", W, H, fps, crf)
    for j, i in enumerate(idx):
        fr = finish(shot.frame(i / (n - 1), W, H), W, H)
        if j == n // 3:
            save_poster(fr, name, tier)
        p.stdin.write(fr.tobytes())
    p.stdin.close(); p.wait()
    print("video", name, tier, f"{(VID / f'{name}-{tier}.mp4').stat().st_size / 1e6:.1f} MB", flush=True)


def save_poster(fr, name, tier):
    if tier == "4k":
        return  # 4K nutzt das HD-Poster
    cv2.imwrite(str(VID / f"{name}-{tier}.webp"), fr, [cv2.IMWRITE_WEBP_QUALITY, 72])


# ---------- Drehbuch ----------
# Jedes Foto kommt auf der Seite genau einmal vor (Liste in README.md).
CLIPS = {  # name: (Desktop-Shot, Handy-Shot)
    "leuchter":     (Shot("leuchter.jpg", 4, 1.00, 1.12, (.50, .47), (.50, .40)), Shot("leuchter.jpg", 4, 1.02, 1.12, (.50, .50), (.50, .42))),
    "kronleuchter": (Shot("5.webp", 4, 1.03, 1.20, (.50, .45), (.50, .25)), Shot("5.webp", 4, 1.02, 1.12, (.50, .45), (.50, .30))),
    "flaschen":     (Shot("flaschen.jpg", 4, 1.05, 1.16, (.25, .55), (.55, .50)), Shot("flaschen.jpg", 4, 1.02, 1.10, (.18, .55), (.34, .50))),
    "lampen":       (Shot("lampen.jpg", 4, 1.03, 1.14, (.40, .50), (.55, .45)), Shot("lampen.jpg", 4, 1.02, 1.10, (.30, .50), (.42, .45))),
    "salon":        (Shot("3.webp", 4, 1.02, 1.12, (.50, .55), (.55, .40)), Shot("3.webp", 4, 1.02, 1.12, (.50, .55), (.55, .40))),
}


def videos(tier, only=None):
    for name, (desk, mob) in CLIPS.items():
        if only and name not in only:
            continue
        write_clip(name, mob if tier == "m" else desk, tier)


def save(im, path, w, q=80):
    r = cv2.resize(im, (w, round(im.shape[0] * w / im.shape[1])), interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(path), r, [cv2.IMWRITE_WEBP_QUALITY, q] if str(path).endswith("webp") else [cv2.IMWRITE_JPEG_QUALITY, 84])


# Alle Fotos für die Collage (Hochformat 4:5); x0 = linker Rand, Lounge ohne das Comic-Bild an der Wand
COLLAGE = [("blau.jpg", "blau", 0), ("regalseite.jpg", "regalseite", 0), ("lounge.jpg", "lounge", .36),
           ("blumen.jpg", "blumen", 0), ("tiki.jpg", "tiki", 0), ("martini.jpg", "martini", 0),
           ("coupe.jpg", "coupe", 0), ("gruen.jpg", "gruen", 0), ("leuchter.jpg", "leuchter", 0),
           ("5.webp", "kronleuchter", 0), ("flaschen.jpg", "flaschen", 0), ("lampen.jpg", "lampen", 0),
           ("theke.jpg", "tresen", 0)]


def images():
    # Kacheln für den Hero-Streifen, 600x840 (2x)
    for i, (f, cx, cy, z) in enumerate([("tiki.jpg", .5, .55, 1.0), ("martini.jpg", .5, .62, 1.0),
                                         ("coupe.jpg", .5, .55, 1.0), ("gruen.jpg", .5, .62, 1.0)]):
        cv2.imwrite(str(TIL / f"t{i + 1}.webp"), render(source(f), 600, 840, z, cx, cy), [cv2.IMWRITE_WEBP_QUALITY, 80])
    # Collage-Bilder (Hochformat 4:5), Lounge ohne den linken Teil (Comic-Bild an der Wand)
    for f, out, x0 in COLLAGE:
        im = source(f)
        im = im[:, int(im.shape[1] * x0):]
        h, w = im.shape[:2]
        if w / h > .8:  # auf 4:5 zuschneiden
            nw = int(h * .8); im = im[:, (w - nw) // 2:(w - nw) // 2 + nw]
        else:
            nh = int(w / .8); im = im[(h - nh) // 2:(h - nh) // 2 + nh]
        for wd in (800, 1600):
            save(im, IMG / f"{out}-{wd}.webp", wd)
    # Footer-Banner: Theke mit Hockern als breites Band
    th = source("theke.jpg")
    h, w = th.shape[:2]
    band = th[int(h * .28):int(h * .28) + int(w / 3.6)]
    for wd in (1600, 3200):
        save(band, IMG / f"theke-{wd}.webp", wd, 78)
    og = render(source("lounge.jpg"), 1200, 630, 1.0, .68, .45)
    cv2.imwrite(str(IMG / "og-image.jpg"), og, [cv2.IMWRITE_JPEG_QUALITY, 84])
    # Logo
    logo = cv2.imread(str(UP / "1.webp") if (UP / "1.webp").exists() else str(SRC / "1.png"), cv2.IMREAD_UNCHANGED)
    if logo.shape[2] == 3:  # hochskaliertes Logo hat keinen Alphakanal -> Kreis-Maske
        h, w = logo.shape[:2]
        mask = np.zeros((h, w), np.uint8); cv2.circle(mask, (w // 2, h // 2), int(min(h, w) * .497), 255, -1, cv2.LINE_AA)
        logo = cv2.merge([*cv2.split(logo), mask])
    for size, path in [(640, IMG / "logo.webp"), (180, ROOT / "public" / "apple-touch-icon.png"), (48, ROOT / "public" / "favicon.png")]:
        r = cv2.resize(logo, (size, size), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(path), r, [cv2.IMWRITE_WEBP_QUALITY, 92] if str(path).endswith("webp") else [])
    print("Bilder fertig", flush=True)


if __name__ == "__main__":
    args = sys.argv[1:] or ["img", "m", "hd", "4k"]
    only = [a for a in args if a in CLIPS] or None  # z. B. "m hd leuchter" rendert nur diesen Clip
    for j in [a for a in args if a not in CLIPS]:
        images() if j == "img" else videos(j, only)
