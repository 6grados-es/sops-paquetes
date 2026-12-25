#!/usr/bin/env python3
"""Prepara la carpeta de un manual nuevo en ~/Manuales/manuales/<id>, ya lista para que el panel la recoja.

  python3 nuevo.py mi-presupuesto --titulo "Mi presupuesto" --frase "Qué consigues, en una línea" [--numero 8] [--carpeta <ruta>]

Crea web.json, privado.txt y para-el-juez.md, y pone la marca (marca.css, letras y logo). No pisa nada que ya exista.
"""
import argparse, json, re, sys
from pathlib import Path

import marca
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("id"); p.add_argument("--titulo", required=True); p.add_argument("--frase", required=True)
p.add_argument("--numero", type=int); p.add_argument("--carpeta")
a = p.parse_args()
if not re.fullmatch(r"[a-z0-9-]+", a.id):
    sys.exit("El id solo lleva minúsculas, números y guiones.")
raiz = marca.CASA / "manuales"
c = Path(a.carpeta).resolve() if a.carpeta else raiz / a.id
otros = {}
for f in raiz.glob("*/web.json"):
    d = json.loads(f.read_text(encoding="utf-8"))
    if "numero" in d and f.parent != c:
        otros[d["numero"]] = d.get("id")
n = a.numero if a.numero is not None else max(otros, default=0) + 1
if n in otros or a.id in otros.values():
    sys.exit(f"Ya hay un manual con ese número o id. Números cogidos: {sorted(otros)}")
(c / "dibujos").mkdir(parents=True, exist_ok=True); (c / "capturas").mkdir(exist_ok=True)


def pon(nombre, texto):
    f = c / nombre
    if not f.exists():
        f.write_text(texto, encoding="utf-8"); print("creado", f.name)


pon("web.json", json.dumps({"id": a.id, "numero": n, "titulo": a.titulo, "frase": a.frase, "version": "1.0", "pdf": a.id + ".pdf"}, ensure_ascii=False, indent=2) + "\n")
pon("privado.txt", "# Lo que no puede salir en este manual: una expresión por línea. «Aa:» delante distingue mayúsculas. No se publica.\n@[g]mail\n")
pon("para-el-juez.md", "# Para el juez\n\n## Fuentes del proceso real\n- <ruta: transcripción, dictado, repositorio en solo lectura>\n\n## Ya decidido por el dueño, no es fallo\n- <lo que ya se resolvió, con su fecha>\n")
marca.poner(c)
print(f"manual {n} · {a.titulo} · {c}")
