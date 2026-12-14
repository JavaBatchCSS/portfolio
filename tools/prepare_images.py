#!/usr/bin/env python3
"""Floute les visages (pixellisation irréversible) puis exporte des WebP.

Usage : python3 tools/prepare_images.py <dossier_sources> <dossier_sortie>
Les originaux ne doivent JAMAIS être ajoutés au dépôt.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

# nom_sortie: (fichier source, [(cx, cy, rx, ry), ...] visages à masquer)
IMAGES = {
    "chantier-table": ("1.jpg", [(1060, 640, 85, 95)]),
    "table-finie": ("2.jpg", []),
    "tente-baches": ("3.jpg", []),
    "fiche-montage": ("4.jpg", []),
    "equipe": ("5.jpg", [
        (215, 420, 200, 200), (570, 690, 150, 150), (910, 860, 110, 120),
        (1165, 745, 120, 130), (1430, 680, 110, 120), (1590, 690, 100, 110),
        (1735, 610, 100, 110)]),
    "couchages": ("6.jpg", []),
}
WIDTHS = (1600, 800)
MARGIN = 1.12  # marge de sécurité autour de chaque visage
CELLS = 7  # nombre de gros pixels sur le diamètre d'un visage


def anonymise(img, faces):
    for cx, cy, rx, ry in faces:
        rx, ry = round(rx * MARGIN), round(ry * MARGIN)
        box = (cx - rx, cy - ry, cx + rx, cy + ry)
        region = img.crop(box)
        small = region.resize((CELLS, max(1, round(CELLS * ry / rx))), Image.BILINEAR)
        blocky = small.resize(region.size, Image.NEAREST)
        mask = Image.new("L", region.size, 0)
        ImageDraw.Draw(mask).ellipse((0, 0, region.size[0] - 1, region.size[1] - 1), fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(6))
        img.paste(blocky, box[:2], mask)
    return img


def main(src, out):
    src, out = Path(src), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    for name, (file, faces) in IMAGES.items():
        img = anonymise(Image.open(src / file).convert("RGB"), faces)
        for w in WIDTHS:
            h = round(img.height * min(w, img.width) / img.width)
            img.resize((min(w, img.width), h), Image.LANCZOS).save(out / f"{name}-{w}.webp", quality=80, method=6)
        print("ok", name, len(faces), "visage(s) masqué(s)")


if __name__ == "__main__":
    main(*sys.argv[1:3])
