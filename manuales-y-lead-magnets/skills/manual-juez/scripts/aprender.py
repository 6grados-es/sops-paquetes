#!/usr/bin/env python3
"""aprender.py · lo que enseña un manual cerrado, sin que las skills engorden (references/aprender.md).

  aprender.py pendiente <carpeta-manual>     qué falta por aprender (sale con 1 si hay algo)
  aprender.py dueno "<frase literal>" [--manual <carpeta>] [--casilla E2a]   apunta una corrección del dueño
  aprender.py aprender <lecciones.json>   comprueba las lecciones y las guarda (antes, haz el cambio que dicen)
  aprender.py peso                        cuánto ocupa cada pieza y su tope (sale con 1 si alguna se pasa)
  aprender.py resumen                     qué reglas trabajan y cuáles podrían salir

De cada causa sale una de cuatro cosas: nace un punto, se edita, se quita o se descarta. Por cada uno que nace, otro sale o lo mide un guion.
"""
import datetime, hashlib, json, os, re, sys
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

JUEZ = Path(__file__).resolve().parent.parent
CREAR = JUEZ.parent / "manual-crear"
REGLAS = CREAR / "references/reglas.md"
CASILLAS = [JUEZ / "references/paginas.md", JUEZ / "references/documento.md"]
REG = JUEZ / "references/lecciones.json"
SALIDAS = ("nueva", "editada", "quitada", "descartada")


def ahora():
    return datetime.datetime.now().isoformat(timespec="seconds")


def h(t):
    return hashlib.sha256(re.sub(r"\s+", " ", t).strip().encode()).hexdigest()[:12]


def trozos(ficheros):
    """{id: texto} de cada bloque «### ID …» hasta el siguiente título."""
    d = {}
    for f in ficheros:
        for m in re.finditer(r"^### ([A-Z][A-Za-z0-9-]*)\b(.*?)(?=^#{1,3} |\Z)", f.read_text(encoding="utf-8"), re.S | re.M):
            if m.group(1) in d:
                sys.exit(f"{f.name}: el identificador {m.group(1)} está repetido")
            d[m.group(1)] = m.group(0).strip()
    return d


def cargar():
    r = json.loads(REG.read_text(encoding="utf-8")) if REG.exists() else {}
    for k, v in (("desde", ahora()), ("reglas", {}), ("casillas", {}), ("dueno", []), ("lecciones", [])):
        r.setdefault(k, v)
    return r


def guardar(r):
    REG.write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


# --- los informes de un manual (los usan también vuelta.py y reparar.py) ---
def vueltas(carpeta):
    """[(n, informe)] de los juez-documento-finalN.md, en orden."""
    return sorted((int(m.group(1)), f) for f in carpeta.glob("juez-documento-final*.md") if (m := re.search(r"final(\d+)\.md$", f.name)))


def casillas_de(carpeta):
    """{id: texto} de las casillas con las que se juzga este manual: las de su vara o, si aún no la tiene, las de hoy."""
    base = carpeta / "vara" if (carpeta / "vara/vara.json").exists() else JUEZ / "references"
    return trozos([base / "paginas.md", base / "documento.md"])


def rojas(carpeta):
    return {k for k, t in casillas_de(carpeta).items() if t.startswith(f"### {k} 🔴")}


def fallos(f):
    """La lista de un fallos-finalN.json. K1 también se llama «gusto»: apuntado así, un rojo tiene que contar."""
    F = json.loads(f.read_text(encoding="utf-8")).get("fallos", [])
    for x in F:
        if re.search(r"\bK1\b|^gusto$", str(x.get("casilla")), re.I):
            x["casilla"] = "K1"
    return F


def bloquean(carpeta, F):
    """Los fallos que bloquean. Un solo recuento para el veredicto, el freno, quien repara y lo que se aprende."""
    k = rojas(carpeta)
    return [x for x in F if x.get("rojo") and x.get("casilla") in k]


def huellas(carpeta, n):
    return {k: hashlib.sha256(f.read_bytes()).hexdigest() if (f := carpeta / k).exists() else ""
            for k in (f"juez-documento-final{n}.md", f"juez-paginas-final{n}.md", f"fallos-final{n}.json")}


def sin_terminar(carpeta, n):
    """Los informes valen cuando vuelta.py --terminado los cierra con su huella."""
    enc, m = carpeta / f"encargo-juez-final{n}.md", carpeta / f"juez-terminado-final{n}.json"
    if not enc.exists() or "--terminado" not in enc.read_text(encoding="utf-8"):
        return None  # encargo anterior a este control
    if not m.exists():
        return f"la vuelta {n} no está cerrada: falta vuelta.py --terminado"
    if json.loads(m.read_text(encoding="utf-8")) != huellas(carpeta, n):
        return f"los informes de la vuelta {n} han cambiado después de cerrarla"
    return None


# --- qué falta por aprender ---
def clave(n, i):
    return i if re.match(r"V\d+-", i) else f"V{n}-{i}"


def nombres(carpeta, f):
    """Una versión nueva de un manual aprobado va en otra carpeta («viene_de» en web.json) con los informes de la vieja: no se aprende dos veces."""
    w = carpeta / "web.json"
    antes = json.loads(w.read_text(encoding="utf-8")).get("viene_de") if w.exists() else None
    g = carpeta.parent / antes / f.name if antes else None
    return {carpeta.name} | ({antes} if g and g.exists() and g.read_bytes() == f.read_bytes() else set())


def faltan(carpeta, r):
    """Lo del dueño, siempre. Lo del juez, una vez: cuando el manual se cierra (ENTREGAR o PARAR) y solo lo que bloqueaba.
    Aprender en cada vuelta y de cada aviso hincha las reglas sin fin."""
    import vuelta
    carpeta = Path(carpeta).resolve()
    pega = [{"origen": "dueno", "fallo": p["id"], "que": p["frase"], "manual": p.get("manual", "")} for p in r["dueno"] if not p.get("aprendida")]
    v = vueltas(carpeta)
    if v and (p := sin_terminar(carpeta, v[-1][0])):
        return pega + [{"falta": p}]
    if vuelta.decidir(carpeta)[0] not in ("ENTREGAR", "PARAR"):
        return pega
    hechas = {(x["manual"], i) for x in r["lecciones"] for i in x.get("fallos") or [clave(x.get("vuelta"), str(x.get("fallo_id")))]}
    desde, vistos = datetime.datetime.fromisoformat(r["desde"]).timestamp(), set()
    for n, inf in v:
        f = carpeta / f"fallos-final{n}.json"
        if inf.stat().st_mtime < desde or not f.exists():
            continue
        for x in bloquean(carpeta, fallos(f)):
            i = clave(n, x["id"])
            if i not in vistos and not any((k, i) in hechas for k in nombres(carpeta, f)):
                vistos.add(i)
                pega.append({"origen": "juez", "fallo": i, "casilla": x["casilla"], "que": x["fallo"], "causa": x.get("causa", "")})
    return sorted(pega, key=lambda x: (x.get("origen", ""), x.get("casilla", "")))


def pendiente(carpeta):
    f = faltan(carpeta, cargar())
    if not f:
        print("Nada pendiente de aprender.")
        return
    print("\n".join(json.dumps(x, ensure_ascii=False) for x in f))
    print(f"\n{len(f)} por aprender: júntalos por causa y sigue references/aprender.md")
    sys.exit(1)


# --- el freno: lo que pueden ocupar las skills ---
def peso():
    """[(qué, cuánto, tope)].."""
    b = lambda *ff: sum(len(f.read_bytes()) for f in ff)
    lin = lambda *ff: sum(len(f.read_text(encoding="utf-8").splitlines()) for f in ff)
    mayor = lambda d: max((len(t.encode()), k) for k, t in d.items())
    (r, rk), (c, ck), medir = mayor(trozos([REGLAS])), mayor(trozos(CASILLAS)), JUEZ / "scripts/medir.js"
    guiones = [f for s in (CREAR, JUEZ) for f in (s / "scripts").iterdir() if f.suffix in (".py", ".js")]
    return [("reglas.md, bytes", b(REGLAS), 24000), (f"la regla más larga ({rk})", r, 2500),
            ("casillas, bytes", b(*CASILLAS), 18000), (f"la casilla más larga ({ck})", c, 1500),
            ("SKILL.md de crear, bytes", b(CREAR / "SKILL.md"), 9000), ("SKILL.md del juez, bytes", b(JUEZ / "SKILL.md"), 5000),
            ("medir.js, líneas", lin(medir), 455), ("medir.js, bytes", b(medir), 74000), ("todos los guiones, bytes", b(*guiones), 218000)]


def existe(d, puntos):
    """¿Existe ese sitio? Una regla o casilla (R07, E2a), una pieza (pieza:mapa) o una comprobación (medir.js:J1)."""
    if ":" not in d:
        return d in puntos
    f, t = d.split(":", 1)
    if f == "pieza":
        return (CREAR / f"assets/piezas/{t}.html").exists()
    return any(g.exists() and re.search(rf"\b{re.escape(t)}\b", g.read_text(encoding="utf-8")) for g in (JUEZ / "scripts" / f, CREAR / "scripts" / f))


def aprender(fichero):
    """Cada lección, una causa: {manual, origen, fallos: ["V1-F2"…], causa, salida, donde: ["R07", "medir.js:J1"…], sale, porque}."""
    r, reglas, cas = cargar(), trozos([REGLAS]), trozos(CASILLAS)
    puntos, antes = {**reglas, **cas}, {**r["reglas"], **r["casillas"]}
    nuevas, pegas = json.loads(Path(fichero).read_text(encoding="utf-8")), []
    for x in nuevas:
        s, donde, sale = x.get("salida"), x.get("donde") or [], x.get("sale")
        mal = lambda t: pegas.append(f"{x.get('manual')}·{', '.join(x.get('fallos') or ['?'])}: {t}")
        if x.get("origen") not in ("juez", "dueno") or not x.get("causa") or not x.get("fallos") or s not in SALIDAS:
            mal(f"faltan origen (juez o dueno), fallos, causa o salida ({', '.join(SALIDAS)})")
            continue
        if s in ("nueva", "descartada") and not x.get("porque"):
            mal("di en «porque» por qué no basta con editar un punto que ya hay" if s == "nueva" else "di en «porque» por qué no enseña nada nuevo")
        if s != "descartada" and not donde:
            mal("falta «donde»")
        if s in ("nueva", "editada") and (no := [d for d in donde if not existe(d, puntos)]):
            mal(f"no existe {', '.join(no)}")
        if s == "nueva":
            if ya := [d for d in donde if d in antes]:
                mal(f"{', '.join(ya)} ya existía: es «editada»")
            if any(":" not in d for d in donde) and not any(":" in d for d in donde) and not (sale in antes and sale not in puntos):
                mal("por cada punto que nace, otro sale («sale»: su id, ya borrado) o lo mide un guion o una pieza (en «donde»)")
        if s == "editada" and not any(":" in d or (d in antes and d in puntos and antes[d]["h"] != h(puntos[d])) for d in donde):
            mal(f"{', '.join(donde)} no ha cambiado")
        if s == "quitada" and (hay := [d for d in donde if d in puntos or d not in antes]):
            mal(f"{', '.join(hay)} sigue ahí o nunca estuvo")
        if x["origen"] == "dueno":
            if no := [i for i in x["fallos"] if i not in {p["id"] for p in r["dueno"]}]:
                mal(f"{', '.join(no)} no está apuntada (aprender.py dueno …)")
            if s == "descartada" or not any(d in cas or ":" in d for d in donde):
                mal("lo que vio el dueño lo tenía que haber visto el juez: en «donde» va también una casilla, una comprobación o una pieza")
    pegas += [f"{q}: {n} de {t}. Quita o junta antes de guardar" for q, n, t in peso() if n > t]
    if pegas:
        sys.exit("NO SE GUARDA:\n- " + "\n- ".join(pegas))
    t = ahora()
    for x in nuevas:
        r["lecciones"].append({**x, "cuando": t})
        for p in r["dueno"]:
            if x["origen"] == "dueno" and p["id"] in x["fallos"]:
                p["aprendida"] = t
    for k, hoy in (("reglas", reglas), ("casillas", cas)):
        r[k] = {i: r[k][i] if i in r[k] and r[k][i]["h"] == h(x) else {"h": h(x), "desde": t} for i, x in hoy.items()}
    guardar(r)
    print(f"Aprendidas {len(nuevas)}. Reglas: {len(reglas)} · casillas: {len(cas)}. Guardado en tu copia de las skills.")


def del_dueno(frase, manual="", casilla=""):
    r = cargar()
    i = f"P{len(r['dueno']) + 1}"
    r["dueno"].append({"id": i, "frase": frase, "manual": manual, "casilla": casilla, "cuando": ahora()})
    guardar(r)
    print(f"Apuntada como {i}. Hasta que se aprenda, no se aprueba nada.")


def resumen():
    r, puntos = cargar(), {**trozos([REGLAS]), **trozos(CASILLAS)}
    usos, mes = {}, (datetime.datetime.now() - datetime.timedelta(days=30)).isoformat()
    for x in r["lecciones"]:
        for d in x.get("donde") or [x.get("regla"), x.get("casilla")]:
            usos[d] = usos.get(d, 0) + 1
    print(f"{len(r['lecciones'])} lecciones · " + " · ".join(f"{s}: {n}" for s in SALIDAS if (n := sum(x.get("salida") == s for x in r["lecciones"]))))
    for k in sorted(puntos, key=lambda k: -usos.get(k, 0))[:8]:
        print(f"  {usos.get(k, 0):>3} · {puntos[k].splitlines()[0].lstrip('# ')}")
    viejas = [k for k in puntos if usos.get(k, 0) < 3 and {**r["reglas"], **r["casillas"]}.get(k, {}).get("desde", mes) < mes]
    print("Podrían salir (un mes o más y menos de 3 usos): " + (", ".join(viejas) or "ninguna"))


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    a = sys.argv[1:]
    if a[:1] in (["aprender"], ["dueno"]):  # varios chats hacen manuales a la vez: quien escribe espera su turno
        _candado = open(JUEZ / "references/.candado", "w", encoding="utf-8")
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(_candado.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl
            fcntl.flock(_candado, fcntl.LOCK_EX)
    if a[:1] == ["pendiente"] and len(a) == 2:
        pendiente(a[1])
    elif a[:1] == ["aprender"] and len(a) == 2:
        aprender(a[1])
    elif a[:1] == ["dueno"] and len(a) >= 2:
        o = dict(zip(a[2::2], a[3::2]))
        del_dueno(a[1], o.get("--manual", ""), o.get("--casilla", ""))
    elif a == ["peso"]:
        for q, n, t in (P := peso()):
            print(f"{'❌' if n > t else '✅'} {q}: {n} de {t}")
        sys.exit(any(n > t for _, n, t in P))
    elif a == ["resumen"]:
        resumen()
    else:
        sys.exit(__doc__)
