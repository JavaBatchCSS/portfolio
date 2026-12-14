#!/usr/bin/env python3
"""Supprime les métadonnées (auteur, titre, dates) des PDF publiés. Usage : python3 tools/strip_pdf_metadata.py fichier.pdf..."""
import sys
from pypdf import PdfReader, PdfWriter
for path in sys.argv[1:]:
    w = PdfWriter(clone_from=PdfReader(path))
    w.metadata = None
    w.add_metadata({"/Title": "", "/Author": ""})
    with open(path, "wb") as f:
        w.write(f)
    print("nettoyé", path)
