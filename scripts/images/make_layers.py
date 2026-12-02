#!/usr/bin/env python3
"""Prépare les images d'une scène : détourage des plans sur aplat, WebP optimisé, image large.

Usage (depuis odyssee/) :
  .venv/bin/python scripts/images/make_layers.py scene-001 \
      --fond images_sources/scene-001-fond.jpg \
      --milieu images_sources/scene-001-milieu-brut.jpg \
      --premier-plan images_sources/scene-001-premier-plan-brut.jpg
  .venv/bin/python scripts/images/make_layers.py scene-003 --large images_sources/scene-003-large.jpg --profondeur-approx

Sorties dans public/scenes/<id>/ : fond.webp, milieu.webp (alpha), premier-plan.webp (alpha),
large.webp (composite des plans, ou image unique), profondeur.webp (approximation) ; chaque fichier < 300 Ko.
Détourage : la couleur d'aplat est mesurée sur les bords ; l'alpha vient de la « magentitude »
(canaux rouge+bleu contre vert) puis la couleur est dé-teintée (despill) pour éviter les liserés roses.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MAX_BYTES = 300 * 1024


def key_flat(im: Image.Image, gold_rays: bool = False) -> Image.Image:
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(border, axis=0)

    def mag(x):  # magentitude : (R+B)/2 - G
        return (x[..., 0] + x[..., 2]) / 2 - x[..., 1]

    m_bg = float(mag(bg))
    m = mag(a)
    lo, hi = 0.30 * m_bg, 0.80 * m_bg
    alpha = 1.0 - np.clip((m - lo) / (hi - lo), 0, 1)
    # proximité de la couleur d'aplat : renforce la transparence au cœur de l'aplat
    d = np.linalg.norm(a - bg, axis=-1) / 255.0
    alpha = np.where(d < 0.10, 0.0, alpha)
    # despill : retire la contribution de l'aplat dans les pixels semi-transparents
    af = np.clip(alpha, 0.02, 1)[..., None]
    rgb = (a - (1 - af) * bg) / af
    rgb = np.clip(rgb, 0, 255)
    # pixels semi-transparents : supprime la dominante magenta résiduelle (liserés, rayons de lumière)
    excess = np.clip(mag(rgb), 0, None) * (alpha < 0.98)
    rgb[..., 0] = np.clip(rgb[..., 0] - excess, 0, 255)
    rgb[..., 2] = np.clip(rgb[..., 2] - excess, 0, 255)
    if gold_rays:  # rayons de lumière : les pixels translucides prennent une teinte or chaude
        semi = (alpha > 0.02) & (alpha < 0.995) & ((rgb[..., 0] - rgb[..., 1]) > 20)
        gold = np.array([246, 205, 96], np.float32)
        rgb[semi] = 0.85 * gold + 0.15 * rgb[semi]
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    # nettoie les pixels totalement transparents (meilleure compression)
    out[alpha < 0.01] = 0
    return Image.fromarray(out, "RGBA")


def save_webp(im: Image.Image, path: Path, size=(1600, 900), q=80) -> int:
    im = im.resize(size, Image.LANCZOS)
    path.parent.mkdir(parents=True, exist_ok=True)
    for quality in (q, 72, 64, 56, 48):
        im.save(path, "WEBP", quality=quality, method=6, alpha_quality=quality if im.mode == "RGBA" else 100)
        if path.stat().st_size <= MAX_BYTES:
            break
    return path.stat().st_size


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("scene_id")
    ap.add_argument("--fond"); ap.add_argument("--milieu"); ap.add_argument("--premier-plan")
    ap.add_argument("--large")
    ap.add_argument("--gold-rays", action="store_true", help="teinte or pour les pixels translucides du plan milieu (rayon de lumière)")
    ap.add_argument("--profondeur-approx", action="store_true")
    args = ap.parse_args()
    out = ROOT / "public" / "scenes" / args.scene_id
    sizes = {}
    layers = []
    if args.fond:
        fond = Image.open(ROOT / args.fond).convert("RGBA").resize((1600, 900), Image.LANCZOS)
        sizes["fond.webp"] = save_webp(fond.convert("RGB"), out / "fond.webp", q=78)
        layers.append(fond)
    for name, src in (("milieu.webp", args.milieu), ("premier-plan.webp", args.premier_plan)):
        if src:
            k = key_flat(Image.open(ROOT / src), gold_rays=args.gold_rays and name == 'milieu.webp').resize((1600, 900), Image.LANCZOS)
            sizes[name] = save_webp(k, out / name)
            layers.append(Image.open(out / name).convert("RGBA"))
    if layers and not args.large:
        comp = layers[0].copy()
        for l in layers[1:]:
            comp.alpha_composite(l)
        sizes["large.webp"] = save_webp(comp.convert("RGB"), out / "large.webp", q=80)
    if args.large:
        sizes["large.webp"] = save_webp(Image.open(ROOT / args.large).convert("RGB"), out / "large.webp", q=80)
    if args.profondeur_approx:
        w, h = 800, 450
        y = np.linspace(0, 1, h)[:, None] ** 1.2
        lum = np.asarray(Image.open(out / "large.webp").convert("L").resize((w, h)), dtype=np.float32) / 255.0
        depth = np.clip(0.8 * y + 0.2 * (1 - lum), 0, 1) * np.ones((1, w))
        sizes["profondeur.webp"] = save_webp(Image.fromarray((depth * 255).astype(np.uint8), "L"), out / "profondeur.webp", size=(w, h), q=70)
    for k, v in sizes.items():
        print(f"{args.scene_id}/{k}: {v // 1024} Ko")


if __name__ == "__main__":
    main()
