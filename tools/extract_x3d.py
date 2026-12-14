#!/usr/bin/env python3
"""Extrait la scène X3D d'un export FreeCAD « xhtml » et retire ses points de vue (définis dans viewer.js).

Usage : python3 tools/extract_x3d.py <entree.xhtml> <sortie.x3d>
"""
import re, sys
src, dst = sys.argv[1:3]
text = open(src, encoding="utf-8").read()
m = re.search(r"<X3D\b.*?</X3D>", text, re.S)
if not m:
    sys.exit("aucune scène X3D trouvée")
x3d = re.sub(r"<Viewpoint\b.*?(?:/>|</Viewpoint>)", "", m.group(0), flags=re.S)
open(dst, "w", encoding="utf-8").write(x3d)
print(dst, len(x3d), "octets")
