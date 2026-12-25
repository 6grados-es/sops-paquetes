#!/usr/bin/env python3
"""fondo.py <pdf>: dice qué páginas no son blancas de lado a lado (fondo de color, media página, franja o lomo).

Imprime {} si todas lo son; sale con 1 si alguna no. Usa pdftoppm (poppler), el mismo que el resto de guiones.
"""
import json, subprocess, sys, tempfile
from pathlib import Path

FINO = .05  # lo que puede ocupar un acento pegado al borde
CLARO = 246  # por debajo ya es color: caza también rosa, beige y gris muy claros


def tramos(si):
    """Cuántas filas (o columnas) seguidas de tres en tres o más: las líneas finas de una cuadrícula no son fondo."""
    return sum(len(t) for t in "".join("x" if v else " " for v in si).split() if len(t) > 2)


def mala(ppm):
    d = ppm.read_bytes()
    _, medidas, _, px = d.split(b"\n", 3)
    w, h = map(int, medidas.split())
    osc = lambda x, y: min(px[(y * w + x) * 3:(y * w + x) * 3 + 3]) < CLARO
    filas = tramos([osc(1, y) and osc(w - 2, y) and sum(osc(x, y) for x in range(1, w, 4)) > .5 * w / 4 for y in range(h)]) / h
    cols = tramos([osc(x, 1) and osc(x, h - 2) and sum(osc(x, y) for y in range(1, h, 4)) > .5 * h / 4 for x in range(w)]) / w
    bordes = [[osc(x, y) for x in range(w)] for y in (1, h - 2)] + [[osc(x, y) for y in range(h)] for x in (1, w - 2)]
    return max(filas, cols) > FINO or any(sum(b) > .8 * len(b) for b in bordes)


def paginas(pdf):
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(["pdftoppm", "-r", "24", str(pdf), str(Path(t) / "p")], check=True, stderr=subprocess.DEVNULL)
        return [i for i, f in enumerate(sorted(Path(t).glob("p-*.ppm")), 1) if mala(f)]


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    malas = paginas(sys.argv[1])
    print(json.dumps(malas) if malas else "{}")
    sys.exit(1 if malas else 0)
