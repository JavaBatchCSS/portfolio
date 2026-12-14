#!/usr/bin/env python3
"""Convertit les documents du projet en WebP pour le site (fiche complète, plans, images des .docx).

Usage : python3 tools/prepare_documents.py <dossier_uploads> <dossier_sortie>
Les .docx sont lus comme des archives zip : on en extrait word/media/image<N>.png.
"""
import re, subprocess, sys, tempfile, zipfile
from pathlib import Path
from PIL import Image

PDFS = {  # sortie -> (fichier PDF, largeur max)
    "fiche-montage": ("c1985d42-fiche_de_montage_de_la_Tente_2025.pdf", 2400),
    "plan-2026-globale": ("0e1f0ad7-Tente_2026.pdf", 2000),
    "plan-2026-mesures": ("bff4caf9-Tente_2026_-_mesure.pdf", 2000),
}
DOCX = {  # préfixe -> (fichier docx, nombre d'images)
    "evolution": ("13b0a1b9-_volution_du_projet_de_la_tente.docx", 6),
    "decoupe": ("d54d0635-decoupes.docx", 12),
}

def save_sizes(img, out, name, widths):
    for w in widths:
        target = min(w, img.width)
        img.resize((target, round(img.height * target / img.width)), Image.LANCZOS).save(out / f"{name}-{w}.webp", quality=82, method=6)

def main(src, out):
    src, out = Path(src), Path(out); out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, (pdf, width) in PDFS.items():
            subprocess.run(["pdftoppm", "-r", "260", "-png", "-singlefile", str(src / pdf), f"{tmp}/{name}"], check=True)
            img = Image.open(f"{tmp}/{name}.png").convert("RGB")
            save_sizes(img, out, name, (800, 1600, width) if width > 1600 else (800, 1600))
            print("pdf", name, img.size)
    for prefix, (docx, count) in DOCX.items():
        z = zipfile.ZipFile(src / docx)
        for n in range(1, count + 1):
            img = Image.open(z.open(f"word/media/image{n}.png")).convert("RGB")
            save_sizes(img, out, f"{prefix}-{n:02d}", (800, 1600))
        print("docx", prefix, count)

if __name__ == "__main__":
    main(*sys.argv[1:3])
