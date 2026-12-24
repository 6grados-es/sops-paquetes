#!/usr/bin/env python3
"""Pone la marca de marca.json en la carpeta de un manual: marca.css, las letras y el logo.

  python3 marca.py <carpeta-del-manual>

Lo llaman nuevo.py e imprimir.js: cambiar marca.json y volver a imprimir cambia el manual entero.
"""
import json, os, re, shutil, sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"
CASA = Path(os.environ.get("MANUALES_CASA") or Path.home() / "Manuales")


def leer():
    f = CASA / "marca.json"
    return json.loads(f.read_text(encoding="utf-8-sig")) if f.exists() else {}


def poner(carpeta):
    c, m = Path(carpeta), leer()
    css = (ASSETS / "marca.css").read_text(encoding="utf-8")
    shutil.copytree(ASSETS / "fuentes-tipo", c / "fuentes-tipo", dirs_exist_ok=True, ignore=shutil.ignore_patterns(".*"))
    propias, vars_ = "", {}
    for f in m.get("fuentes_propias") or []:
        origen = CASA / f["archivo"]
        shutil.copy2(origen, c / "fuentes-tipo" / origen.name)
        propias += f'@font-face{{font-family:"{f["familia"]}";src:url("fuentes-tipo/{origen.name}");font-weight:{f.get("peso", "100 900")}}}\n'
    for k, v in (m.get("colores") or {}).items():
        if not re.fullmatch(r"#[0-9a-fA-F]{3,8}", v):
            sys.exit(f"Color no válido en marca.json: {k} = {v}")
        vars_[f"--{k}"] = v
    for k, var in (("titulos", "--f-tit"), ("texto", "--f-txt"), ("mano", "--f-mano"), ("codigo", "--f-cod"), ("libro", "--f-libro")):
        if v := (m.get("tipografia") or {}).get(k):
            vars_[var] = re.sub(r"[<>{};]", "", v)
    css += propias + ":root{" + ";".join(f"{k}:{v}" for k, v in vars_.items()) + "}\n"
    logo = CASA / m.get("logo", "logo.svg")
    if logo.is_file():
        nombre = "logo-marca" + logo.suffix.lower()
        shutil.copy2(logo, c / nombre)
        # El logo va en todas las páginas, arriba a la derecha. Esa franja se deja libre (imprimir.js avisa si algo la pisa).
        css += f'.pag::after{{content:"";position:absolute;z-index:5;top:7mm;right:13mm;width:34mm;height:7mm;background:url("{nombre}") right center/contain no-repeat}}\n'
    (c / "marca.css").write_text(css, encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    poner(sys.argv[1])
