#!/usr/bin/env python3
"""rellenar.py <html> · antes de imprimir: pone cada «pág. N», el índice, la lista de comprobar y los recuentos.
data-pag sale de data-ancla (en una .pag); data-lista, de las anclas («indice») o de comprobar.json («comprobar»).
Reescribe el fichero; con un ancla o una lista que falta, no toca nada."""
import html, json, re, sys
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252


def etiquetas(s):
    """(inicio, fin, nombre, atributos) de cada etiqueta que abre, fuera de comentarios, guiones y estilos."""
    s = re.sub(r"(?s)<!--.*?-->|<(script|style)\b.*?</\1>", lambda m: " " * len(m[0]), s)
    for m in re.finditer(r"<([a-zA-Z][\w-]*)((?:\"[^\"]*\"|'[^']*'|[^<>\"'])*)>", s):
        yield m.start(), m.end(), m[1], {k: a or b for k, a, b in re.findall(r"([\w-]+)(?:\s*=\s*(?:\"([^\"]*)\"|'([^']*)'))?", m[2])}


def cierre(s, desde, nombre):
    hondo = 1
    for m in re.finditer(rf"<(/?){nombre}(?![\w-])[^>]*?(/?)>", s[desde:]):
        hondo += -1 if m[1] else 0 if m[2] else 1
        if not hondo:
            return desde + m.start()
    sys.exit(f"<{nombre}> sin cerrar")


def rellena(s, atributo, contenido):  # cambia lo de dentro, de atrás adelante para no mover las posiciones
    for _, fin, nombre, at in reversed([e for e in etiquetas(s) if atributo in e[3]]):
        s = s[:fin] + contenido(at[atributo]) + s[cierre(s, fin, nombre):]
    return s


def main(ruta):
    s, lista = ruta.read_text(encoding="utf-8"), ruta.parent / "comprobar.json"
    pags = [(i, fin, nombre) for i, fin, nombre, at in etiquetas(s) if "pag" in at.get("class", "").split()]
    anclas, titulos = {}, {}
    for i, _, _, at in etiquetas(s):
        if ancla := at.get("data-ancla"):
            n = sum(p[0] <= i for p in pags)
            if not n or ancla in anclas:
                sys.exit(f"data-ancla=\"{ancla}\": repetida o fuera de toda página")
            _, fin, nombre = pags[n - 1]
            h = re.search(r"(?s)<h[12][^>]*>(.*?)</h[12]>", s[fin:cierre(s, fin, nombre)])
            anclas[ancla], titulos[ancla] = n, " ".join(re.sub(r"<[^>]+>", " ", h[1]).split()) if h else ancla
    if rotas := sorted({at["data-pag"] for *_, at in etiquetas(s) if "data-pag" in at} - set(anclas)):
        sys.exit(f"Anclas que no existen: {', '.join(rotas)}")
    listas = {"indice": [f'{titulos[a]} <span>pág. <a data-pag="{a}">{n}</a></span>' for a, n in sorted(anclas.items(), key=lambda x: x[1]) if a != "indice"]}
    if lista.exists():
        listas["comprobar"] = [html.escape(x, quote=False) for x in json.loads(lista.read_text(encoding="utf-8"))]

    def de_lista(nombre):
        if not listas.get(nombre):
            sys.exit(f"data-lista=\"{nombre}\" vacía o desconocida (comprobar sale de comprobar.json; indice, de las data-ancla)")
        return "".join(f"<li>{x}</li>" for x in listas[nombre])

    s = rellena(rellena(s, "data-lista", de_lista), "data-pag", lambda a: str(anclas[a]))

    def cuenta(que):
        if que in listas:
            return str(len(listas[que]))
        m = re.fullmatch(r"\.([\w-]+)|\[([\w-]+)(?:=[\"']?([^\"'\]]*)[\"']?)?\]|([\w-]+)", que)
        n = m and sum(m[1] in at.get("class", "").split() if m[1] else
                      m[2] in at and m[3] in (None, at[m[2]]) if m[2] else nombre == m[4] for _, _, nombre, at in etiquetas(s))
        if not n:
            sys.exit(f"data-cuenta=\"{que}\": no cuenta nada")
        return str(n)

    ruta.write_text(rellena(s, "data-cuenta", cuenta), encoding="utf-8")
    print(f"✅ {ruta.name}: {len(pags)} páginas, {len(anclas)} anclas")


main(Path(sys.argv[1])) if len(sys.argv) == 2 else sys.exit(__doc__)
