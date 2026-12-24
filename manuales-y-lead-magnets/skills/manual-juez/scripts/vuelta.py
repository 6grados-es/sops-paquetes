#!/usr/bin/env python3
"""vuelta.py · lleva las vueltas del juez de un manual. Fuera del sandbox: usa Chrome.

  vuelta.py <carpeta> --vara                 al empezar el manual: fija las casillas, las reglas y los guiones con que se juzgará
  vuelta.py <carpeta>                        comprueba, prepara el expediente y escribe el encargo de cada juez
  vuelta.py <carpeta> --terminado            cuando han acabado los jueces: junta sus partes y calcula el veredicto
  vuelta.py <carpeta> --decidir              ENTREGAR, OTRA VUELTA o PARAR
  vuelta.py <carpeta> --exportar             con ENTREGAR (o PARAR): saca el PDF, mide el papel y firma la web con él
  vuelta.py <carpeta> --ronda-nueva "<frase del dueño>"   una vuelta entera con las casillas de hoy
  vuelta.py <carpeta> --restaurar N          deja el manual como lo vio la vuelta N

La primera vuelta juzga el manual entero; las demás comprueban la lista de lo que bloqueaba y lo que ha cambiado.
Se juzga la web y el PDF se exporta al final; un manual con vara de antes (o solo en PDF) se sigue juzgando sobre su PDF."""
import datetime, difflib, json, os, re, shutil, subprocess, sys, tempfile
from collections import Counter
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI)); sys.dont_write_bytecode = True
import aprender, expediente

JUEZ, CREAR, TOPE = AQUI.parent, AQUI.parent.parent / "manual-crear", 3
MODELO = {"lector": "Haiku"}
ahora = lambda: datetime.datetime.now().isoformat(timespec="seconds")
cargar = lambda f: json.loads(f.read_text(encoding="utf-8"))
guardar = lambda f, x: f.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


# --- la vara: con qué se juzga este manual, igual de la primera vuelta a la última ---
def vara(c):
    f = c / "vara/vara.json"
    return cargar(f) if f.exists() else None


def fijar_vara(c, n, **mas):
    v = c / "vara"
    v.mkdir(exist_ok=True)
    for f in (JUEZ / "references/paginas.md", JUEZ / "references/documento.md", CREAR / "references/reglas.md", AQUI / "ordenes.py"):
        shutil.copy2(f, v / f.name)
    (v / "medir.js").write_text((AQUI / "medir.js").read_text(encoding="utf-8").replace("'../../manual-crear/", f"'{CREAR.as_posix()}/"), encoding="utf-8")
    guardar(v / "vara.json", {"desde_vuelta": n, "fecha": ahora(), **({"sobre": "web"} if con_web(c) and (mas.get("ronda") or not ultima(c)) else {}), **mas})


def con_web(c):
    return "web" in cargar(c / "web.json").get("formatos", ["pdf", "web"])


def en_web(c):
    """La vara dice sobre qué se juzga; sin vara y sin vueltas, sobre la web."""
    v = vara(c)
    return con_web(c) and (v.get("sobre") == "web" if v else not ultima(c))


def doc(c):
    """Lo que se juzga: la web o el PDF."""
    f = c / cargar(c / "web.json")["pdf"]
    return f.with_suffix(".web.html") if en_web(c) else f


def firma(f):
    """La web se firma con lo que dice y enseña (web.py); el PDF, entero."""
    b = f.read_bytes()
    return (re.search(rb'name="manual-fuente" content="(\w+)', b) or [None, b])[1]


def sacar_web(c, *mas):
    if subprocess.run([sys.executable, str(CREAR / "scripts/web.py"), str(c), *mas]).returncode:
        sys.exit("La web no sale: se arregla antes de seguir.")


def medir(c, html, pdf):
    if subprocess.run(["node", str(guion(c, "medir.js")), str(html), str(pdf), str(c / "juez-guion.json")]).returncode:
        sys.exit("El guion tiene 🔴: se arreglan antes de seguir.")


def guion(c, k):
    return c / "vara" / k if (c / "vara" / k).exists() else AQUI / k


def ultima(c):
    return max([n for n, _ in aprender.vueltas(c)] + [0])


def ciclo(c):
    """[(n, veredicto, cuántos bloquean)] de las vueltas juzgadas con esta vara."""
    d = vara(c)
    r = [(int(re.search(r"final(\d+)", f.name)[1]), cargar(f).get("veredicto", ""), len(aprender.bloquean(c, aprender.fallos(f)))) for f in c.glob("fallos-final*.json")]
    return sorted(x for x in r if d and x[0] >= d["desde_vuelta"])


def decidir(c):
    """(estado, frase, mejor vuelta). Otra vuelta solo compensa si la última dejó menos fallos que bloquean."""
    v, tope = ciclo(c), (vara(c) or {}).get("tope", TOPE)
    if not v:
        return "OTRA VUELTA", "Aún no hay vueltas con su vara.", None
    mejor, (n, ver, rojos), quedan = min(v, key=lambda x: (x[2], -x[0]))[0], v[-1], tope - len(v)
    quedan_t = f"Queda{'n' if quedan > 1 else ''} {quedan}."
    if ver == "ENTREGAR" and not rojos:
        f = doc(c)
        k = c / "versiones" / f"{f.stem}-vuelta{n}{f.suffix}"
        if not (f.exists() and k.exists() and firma(f) != firma(k)):
            return "ENTREGAR", f"Vuelta {n}: ENTREGAR.", n
        if quedan <= 0:
            return "PARAR", f"La vuelta {n} dio ENTREGAR, pero ha cambiado después y ya van {tope} vueltas: vale el de la vuelta {n} (--restaurar {n}).", n
        return "OTRA VUELTA", f"La vuelta {n} dio ENTREGAR, pero ha cambiado después: hay que juzgarlo otra vez. {quedan_t}", n
    if ver == "ENTREGAR":
        return "ARREGLAR", f"Vuelta {n}: el juez escribió ENTREGAR, pero su lista tiene {rojos} rojos que bloquean. Manda la lista: se repara.", mejor
    if len(v) >= 2 and rojos >= v[-2][2]:
        return "PARAR", f"La vuelta {n} no mejora a la {v[-2][0]} ({v[-2][2]} → {rojos} rojos): se para y se queda la vuelta {mejor}.", mejor
    if quedan <= 0:
        return "PARAR", f"Tope de {tope} vueltas ({' → '.join(str(x[2]) for x in v)} rojos): se para y se queda la vuelta {mejor}.", mejor
    return "OTRA VUELTA", f"Vuelta {n}: {rojos} rojos{f' (antes {v[-2][2]})' if len(v) >= 2 else ''}. {quedan_t}", mejor


# --- qué ha cambiado desde la vuelta anterior ---
def norm(t):
    """El texto de una página sin su pie («manual N», «n/m») ni los números de «pág. N», que se corren al meter una página."""
    t = re.sub(r"\bmanual\s*\d+\b|\b\d+\s*/\s*\d+\b|\s\d+\s*$", " ", t)
    return re.sub(r"\s+", " ", re.sub(r"(?i)\bp[áa]gs?\.?\s*\d+(\s*(,|y|a|e|o|-|–)\s*\d+)*", "pág.", t)).strip()


def distinto(t, viejas):
    """(palabras que gana, palabras que pierde) frente a la página más parecida de antes. Sin orden: pdftotext baraja las columnas."""
    a = Counter(t.split())
    b = min((Counter(v.split()) for v in viejas), key=lambda b: sum((a - b).values()) + sum((b - a).values()), default=Counter())
    return a - b, b - a


def frases(t, viejas, tope=6):
    pal = t.split()
    vieja = max(viejas, key=lambda v: len(set(pal) & set(v.split())), default="").split()
    r = [" ".join(pal[max(0, a - 4):b + 4]) for op, _, _, a, b in difflib.SequenceMatcher(None, vieja, pal, autojunk=False).get_opcodes() if op != "equal"]
    return " … ".join(f"«{x[:220]}»" for x in r[:tope]) + (f" … y {len(r) - tope} más" if len(r) > tope else "")


def cambios(antes, pags, huella):
    """({página: qué texto cambia}, [páginas que solo cambian de aspecto])."""
    viejas, hoy = [norm(t) for t in antes.get("textos", [])], [norm(t) for t in pags]
    difs = [distinto(t, viejas) for t in hoy]
    # lo que cambia igual en más de media guía es el pie
    pie = [{w for w, k in Counter(w for d in difs for w in d[i]).items() if len(pags) > 3 and k > len(pags) / 2} for i in (0, 1)]
    texto = {p: frases(hoy[p - 1], viejas) for p, d in enumerate(difs, 1) if set(d[0]) - pie[0] or set(d[1]) - pie[1]}
    vieja = antes.get("huella") or []
    return texto, [p for p, (a, b) in enumerate(zip(vieja, huella), 1) if a != b and p not in texto] if len(vieja) == len(huella) else []


def paginas_de(t):
    return {int(p) for m in re.findall(r"p[áa]g(?:ina)?s?\.?\s*((?:\d+(?:\s*(?:,|y|-|–)\s*)?)+)", t, re.I) for p in re.findall(r"\d+", m)}


def comprobacion(c, n, pags, huella):
    """Los huecos del encargo de comprobación. No hay vuelta si algo ha cambiado y nadie lo ha dicho: ahí nacían los fallos nuevos."""
    lista = aprender.bloquean(c, aprender.fallos(c / f"fallos-final{n - 1}.json"))
    arr = (c / f"arreglos-v{n}.md").read_text(encoding="utf-8")
    if faltan := [x["id"] for x in lista if not re.search(rf"(?<![\w-]){re.escape(x['id'])}(?![\w-])", arr)]:
        sys.exit(f"NO HAY VUELTA: arreglos-v{n}.md no dice qué pasó con {', '.join(faltan)}.")
    texto, aspecto = cambios(cargar(c / f"paginas-final{n - 1}.json"), pags, huella)
    dichas = {int(p) for x in lista for p in x["paginas"]} | paginas_de(arr)
    estilo = len(aspecto) > len(pags) / 2
    if callan := [p for p in [*texto, *([] if estilo else aspecto)] if p not in dichas]:
        sys.exit(f"NO HAY VUELTA: han cambiado las págs. {', '.join(map(str, sorted(callan)))} y ni la lista ni arreglos-v{n}.md las nombran. Di ahí qué cambió y por qué, o deja la página como estaba.")
    notas = [f"   - pág. {p}: {t}" for p, t in texto.items()]
    if aspecto:
        notas.append(f"   - págs. {', '.join(map(str, aspecto))}: solo ha cambiado el aspecto. Mira si algo se corta, se pisa o deja de leerse.")
    filas = [f"   - {x['id']} · {x['casilla']} · págs. {', '.join(map(str, x['paginas']))}: {x['fallo']}" for x in lista if x["casilla"] != "L1"]
    mirar = sorted({p for p in [*texto, *aspecto, *dichas] if 0 < p <= len(pags)})
    return lista, {"LISTA": "\n".join(filas) or "   - (nada)", "MIRAR": ", ".join(map(str, mirar)) or "ninguna", "CAMBIOS": "\n".join(notas) or "   - (nada en el texto ni en el dibujo)"}


# --- preparar una vuelta ---
def html_de(c):
    return next((f for f in (c / "manual.final.html", c / "manual.html", c / f"{c.name}.final.html", c / f"{c.name}.html") if f.exists()), None)


def listo(c, pdf, html, entera):
    """Todo lo que ve una máquina, antes de gastar un juez."""
    web, md = pdf.suffix == ".html", c / (Path(cargar(c / "web.json")["pdf"]).stem + ".md")
    if not html or not (web or pdf.exists()):
        sys.exit(f"Falta {pdf.name} o su HTML.")
    if html.stat().st_mtime > (md if web and md.exists() else html if web else pdf).stat().st_mtime + 1:
        sys.exit(f"El HTML es más nuevo que {'el gemelo: sácalo' if web else 'el PDF: imprímelo'} otra vez antes de juzgar.")
    nuevo, prueba = (c / "afirmaciones.json").exists(), c / "prueba-ordenes.md"
    o = subprocess.run([sys.executable, str(guion(c, "ordenes.py")), str(c), *(["--probar"] if nuevo else [])], capture_output=True, text=True, encoding="utf-8")
    print(o.stdout.strip()[-3000:])
    if o.returncode:
        sys.exit("Las órdenes tienen ❌: se arreglan antes de llamar al juez.")
    if not (nuevo or entera or re.search(r"^0 órdenes", o.stdout, re.M)) and (not prueba.exists() or md.exists() and prueba.stat().st_mtime < md.stat().st_mtime):
        sys.exit("Falta prueba-ordenes.md más nuevo que el gemelo: prueba cada orden y apunta qué dio.")
    if not web:
        medir(c, html, pdf)
    else:
        sacar_web(c, "--sin-pdf")
        b = c / ".borrador.pdf"  # para que el guion lea el texto; no es el PDF del manual y se borra
        try:
            subprocess.run(["node", str(CREAR / "scripts/imprimir.js"), str(html), str(b)], check=True)
            os.environ["MANUAL_WEB"] = "1"
            medir(c, html, b)
        finally:
            os.environ.pop("MANUAL_WEB", None)
            b.unlink(missing_ok=True)
    if entera:
        return
    if faltan := [f for f in ("afirmaciones.json", "comprension.json") if not ultima(c) and not (c / f).exists()]:
        sys.exit(f"NO HAY VUELTA: falta {' y '.join(faltan)} (skill manual-crear).")
    if not ultima(c):
        ficha = (c / "ficha.md").read_text(encoding="utf-8") if (c / "ficha.md").exists() else ""
        if "Tamaño" in aprender.casillas_de(c).get("C4", ""):
            t = (re.search(r"^## Tamaño.*?$(.*?)(?=^## |\Z)", ficha, re.M | re.S) or ["", ""])[1].strip()
            *l, fin = t.split("\n")
            p = re.split(r"^\W*([a-d])\)", "\n".join(l), flags=re.M)
            llenas = {k for k, x in zip(p[1::2], p[2::2]) if re.search(r":[ *]*\w|\S.*\n\W*\w", x.strip())}
            if len(llenas) < 4 or not re.search(r"(?i)p[áa]g|lámina", fin):
                sys.exit("NO HAY VUELTA: ficha.md «## Tamaño»: a), b), c), d), con texto tras «:» o debajo, y al final cuántas páginas salen y por qué.")
        dice = lambda k: any(paginas_de(x) for x in ficha.splitlines() if re.search(rf"(?<![\w-]){k}(?![\w-])", x))
        if faltan := [k for k in sorted(aprender.rojas(c) - {"L1"}) if not dice(k)]:
            sys.exit(f"NO HAY VUELTA: ficha.md no dice en qué página cumple este manual las casillas {', '.join(faltan)} («Casillas del juez», skill manual-crear).")


def preparar(c):
    if (e := decidir(c))[0] not in ("OTRA VUELTA", "ARREGLAR"):
        sys.exit(f"NO HAY VUELTA: {e[1]}")
    n, html = ultima(c) + 1, html_de(c)
    if not vara(c):
        fijar_vara(c, n)
    entera, pdf = vara(c).get("ronda") == n or not ciclo(c), doc(c)
    if not entera and not (c / f"arreglos-v{n}.md").exists() and ciclo(c)[-1][2]:
        sys.exit(f"NO HAY VUELTA: falta arreglos-v{n}.md. Antes se repara con python3 \"{CREAR / 'scripts/reparar.py'}\" \"{c}\"")
    if not entera and not (c / f"arreglos-v{n}.md").exists():
        (c / f"arreglos-v{n}.md").write_text("", encoding="utf-8")  # cambió tras un ENTREGAR: las páginas tocadas se dicen aquí
    listo(c, pdf, html, vara(c).get("ronda") == n)
    (pags, huella), d = expediente.preparar(c, n, pdf, html), expediente.sitio(c, n)
    web = pdf.suffix == ".html"
    valores = {"manual": c.name, "N": n, "PAGINAS": len(pags), "EXP": d, "VARA": c / "vara", "PDF": d / "texto.md" if web else d / "copia" / pdf.name, "SALIDA": d / "parte-lector.json", "FORMA": "en su versión web" if web else "en PDF"}
    if entera:
        lista, jueces = [], {}
        for k, t in aprender.casillas_de(c).items():
            jueces.setdefault((re.search(r"^Juez: (\w+)", t, re.M) or [0, "uso"])[1], []).append(k)
    else:
        lista, mas = comprobacion(c, n, pags, huella)
        valores.update(mas)
        jueces = {"comprobacion": [x["id"] for x in lista if x["casilla"] != "L1"], **({"lector": ["L1"]} if any(x["casilla"] == "L1" for x in lista) else {})}
    if "lector" in jueces and not (c / "comprension.json").exists():
        print("AVISO · sin comprension.json: esta vuelta va sin el lector nuevo (L1).")
        del jueces["lector"]
    if "lector" in jueces:
        valores["PREGUNTAS"] = "\n".join(f"{i}. {x['pregunta']}" for i, x in enumerate(cargar(c / "comprension.json"), 1))
    cas = aprender.casillas_de(c)
    for j, suyas in jueces.items():
        t = expediente.encargo(j, {**valores, "JUEZ": j, "CASILLAS": "\n\n".join(cas[k] for k in suyas if k in cas)}, *["web"] * web)
        (d / f"encargo-{j}.md").write_text(t, encoding="utf-8")
    guardar(d / "vuelta.json", {"jueces": jueces, "paginas": len(pags), "lista": lista})
    guardar(c / f"paginas-final{n}.json", {"pdf_hecho": datetime.datetime.fromtimestamp(pdf.stat().st_mtime).isoformat(timespec="seconds"), "textos": pags, "huella": huella})
    (c / "versiones").mkdir(exist_ok=True)  # la web enseña todas las versiones que vio el juez
    for f in (pdf, html, c / (Path(cargar(c / "web.json")["pdf"]).stem + ".md")):
        if f.exists():
            shutil.copy2(f, c / "versiones" / f"{f.stem}-vuelta{n}{f.suffix}")
    t = f"# Vuelta {n} del juez · {c.name}\n\nLanza a la vez un subagente nuevo (manual-mirar; si el chat no lo conoce, general-purpose) por línea, sin contarle nada más:\n\n"
    t += "\n".join(f"- {MODELO.get(j, 'Sonnet')}: «Sigue al pie de la letra `{d}/encargo-{j}.md`»" for j in jueces)
    t += f"\n\nCuando acaben todos: `python3 \"{AQUI / 'vuelta.py'}\" \"{c}\" --terminado`\n"
    (c / f"encargo-juez-final{n}.md").write_text(t, encoding="utf-8")
    print("\n" + t)


# --- cerrar una vuelta ---
def corregir_lector(c, d):
    """L1: la cita está en la página que da y esa página es una de las del autor."""
    r, pags = {x.get("n"): x for x in cargar(d / "parte-lector.json")}, cargar(c / f"paginas-final{d.name[1:]}.json")["textos"]
    for i, x in enumerate(cargar(c / "comprension.json"), 1):
        y = r.get(i, {})
        p, cita = y.get("pagina") or 0, set(re.findall(r"\w+", y.get("cita", "").lower()))
        esta = 0 < p <= len(pags) and len(cita & set(re.findall(r"\w+", pags[p - 1].lower()))) > len(cita) * 0.6  # rótulos dibujados
        if not (esta and p in x["paginas"]):
            yield {"casilla": "L1", "pregunta": i, "paginas": x["paginas"], "fallo": f"Un lector nuevo no contesta bien «{x['pregunta']}»: «{y.get('respuesta', 'sin respuesta')}» (pág. {p or '—'})",
                   "causa": "La respuesta no está donde el lector la busca o no se entiende", "arreglo": "Dila más clara en su página"}


def juntar(c, d, v):
    """Los partes de los jueces, comprobados: ({casilla: (veredicto, crítica)}, fallos, dudas, {página: qué se ve}, [lista comprobada])."""
    mal, casillas, F, dudas, paginas, lista = [], {}, [], [], {}, []
    for j, suyas in v["jueces"].items():
        f = d / f"parte-{j}.json"
        try:
            x = cargar(f)
        except (OSError, ValueError) as e:
            mal.append(f"{f.name}: {'falta' if isinstance(e, OSError) else 'no es JSON válido'}")
            continue
        if j == "lector":
            F += (L := list(corregir_lector(c, d)))
            casillas["L1"] = ("FALLA" if L else "PASA", f"{5 - len(L)} de 5 preguntas bien")
            continue
        fallos = x.get("fallos", [])
        mal += [f"{f.name}: a un fallo de {y.get('casilla')} le falta algo o su casilla no existe" for y in fallos
                if y.get("casilla") not in (suyas if j != "comprobacion" else aprender.casillas_de(c)) or not (y.get("paginas") and y.get("fallo") and y.get("causa") and y.get("arreglo"))]
        if j == "comprobacion":
            lista = x.get("lista", [])
            tiene = {y.get("id") for y in lista if isinstance(y.get("arreglado"), bool)}
        else:
            ver = {y["casilla"]: (y.get("veredicto"), y.get("critica", "")) for y in x.get("casillas", [])}
            tiene = {k for k, (a, _) in ver.items() if a in ("PASA", "FALLA", "NO LO SÉ")}
            con = {y.get("casilla") for y in fallos}
            mal += [f"{f.name}: {k} dice {a} y {'tiene' if k in con else 'no tiene'} fallos" for k, (a, _) in ver.items() if (a == "FALLA") != (k in con)]
            casillas.update(ver)
        if faltan := [k for k in suyas if k not in tiene]:
            mal.append(f"{f.name}: falta {', '.join(faltan)}")
        if j == "paginas":
            paginas = x.get("paginas", {})
            if faltan := [str(p) for p in range(1, v["paginas"] + 1) if not paginas.get(str(p))]:
                mal.append(f"{f.name}: sin describir las págs. {', '.join(faltan)}")
        F += fallos
        dudas += x.get("dudas", [])
    if mal:
        sys.exit("SIN CERRAR. Pídeselo al juez que toca (SendMessage) y repite:\n- " + "\n- ".join(mal))
    return casillas, F, dudas, paginas, lista


def terminar(c):
    n = max([int(re.search(r"final(\d+)", f.name)[1]) for f in c.glob("encargo-juez-final*.md")] + [0])
    d = expediente.sitio(c, n)
    if not (d / "vuelta.json").exists():
        sys.exit(f"No hay ninguna vuelta preparada en {d}.")
    v = cargar(d / "vuelta.json")
    casillas, F, dudas, paginas, lista = juntar(c, d, v)
    rojas, siguen = aprender.rojas(c), {x["id"] for x in lista if not x["arreglado"]}
    viejos = {x.get("pregunta"): aprender.clave(n - 1, x["id"]) for x in v["lista"] if x["casilla"] == "L1"}
    F = [{**x, "id": aprender.clave(n - 1, x["id"])} for x in v["lista"] if x["id"] in siguen] + [{"id": viejos.get(x.get("pregunta")) or f"V{n}-F{i}", **x, "rojo": x["casilla"] in rojas and not x.get("leve")} for i, x in enumerate(F, 1)]
    rojos = [x for x in F if x["rojo"]]
    ver = "ARREGLAR" if rojos else "ENTREGAR"
    fila = lambda x: f"- **{x['id']} · {x['casilla']} · págs. {', '.join(map(str, x['paginas']))}.** {x['fallo']}\n  - Arreglo: {x['arreglo']}"
    trozo = lambda t, filas: [f"\n## {t}", *(filas or ["- (nada)"])]
    doc = [f"# Juez · {c.name}, vuelta {n}", *trozo("🔴 Bloquean", [fila(x) for x in rojos]), *trozo("🟡 Avisos", [fila(x) for x in F if not x["rojo"]]), *trozo("❓ Dudas", [f"- {x}" for x in dudas])]
    if lista:
        doc += trozo("Lo que se pidió arreglar", [f"- {'✅' if x['arreglado'] else '❌'} {x['id']}: {x.get('veo', '')}" for x in lista])
    doc += trozo("Casillas", [f"- {({'PASA': '✅', 'FALLA': '❌'}).get(a, '❓')} **{k}** {t}" for k, (a, t) in sorted(casillas.items())])
    (c / f"juez-documento-final{n}.md").write_text("\n".join(doc) + f"\n\nVEREDICTO: {ver}\n", encoding="utf-8")
    (c / f"juez-paginas-final{n}.md").write_text("\n\n".join([f"# Páginas · {c.name}, vuelta {n}", *(f"## Página {p}\n{t}" for p, t in paginas.items())]) + "\n", encoding="utf-8")
    guardar(c / f"fallos-final{n}.json", {"manual": c.name, "vuelta": n, "veredicto": ver, "fallos": F})
    guardar(c / f"juez-terminado-final{n}.json", aprender.huellas(c, n))
    print(f"Vuelta {n} cerrada: {ver}. Bloquean {len(rojos)}, avisos {len(F) - len(rojos)}, dudas {len(dudas)}.\n" + "\n".join(fila(x) for x in rojos) + "".join(f"\n❓ {x}" for x in dudas))
    if (e := decidir(c))[0] in ("ENTREGAR", "PARAR"):
        print(f"\n{e[1]}\n{'Primero --exportar; después' if en_web(c) else 'Ahora'} se aprende, una vez: python3 \"{AQUI / 'aprender.py'}\" pendiente \"{c}\"")


def exportar(c):
    """El PDF sale una vez, de la misma fuente que la web juzgada. No gasta vuelta."""
    if not en_web(c):
        sys.exit("Este manual se juzga sobre su PDF: ya lo tiene.")
    sacar_web(c, "--sin-pdf")
    estado, frase, mejor = decidir(c)
    k = c / "versiones" / f"{doc(c).stem}-vuelta{mejor}.html"
    if estado not in ("ENTREGAR", "PARAR"):
        sys.exit(f"NO SE EXPORTA: {frase}")
    if estado == "PARAR" and k.exists() and firma(doc(c)) != firma(k):
        sys.exit(f"NO SE EXPORTA: {frase} Esta web no es la de la vuelta {mejor}: --restaurar {mejor} y repite.")
    pdf, html, n = c / cargar(c / "web.json")["pdf"], html_de(c), ultima(c)
    with tempfile.TemporaryDirectory() as t:  # a la carpeta del manual solo llega un PDF que pasa el guion
        b = Path(t) / pdf.name
        subprocess.run(["node", str(CREAR / "scripts/imprimir.js"), str(html), str(b)], check=True)
        subprocess.run([sys.executable, str(CREAR / "scripts/gemelo.py"), str(html), str(b.with_suffix(".md")), "--titulo", cargar(c / "web.json")["titulo"]], check=True)
        medir(c, html, b)
        for f in (b.with_suffix(".md"), b):
            shutil.copy2(f, c / f.name)
    sacar_web(c)  # comprueba que el PDF dice lo mismo, página a página, y firma la web con él
    (c / ".exportado").write_text(firma(doc(c)).decode(), encoding="utf-8")  # el panel sabe así de qué texto salió el PDF
    d = expediente.COPIAS / c.name / "exportado"
    shutil.rmtree(d, ignore_errors=True)
    d.mkdir(parents=True)
    subprocess.run(["pdftoppm", "-r", "100", "-png", str(pdf), str(d / "p")], check=True)
    print(f"Exportado {pdf.name}. Mira cada página en {d}. Si algo no cabe se arregla la maqueta, no el texto, y se repite --exportar.")


def main(a):
    if not a or a[0].startswith("-"):
        sys.exit(__doc__)
    c = Path(a[0]).resolve()
    if a[1:] == ["--vara"]:
        if ultima(c) or vara(c):
            sys.exit("Este manual ya tiene vara: se juzga siempre con la misma.")
        fijar_vara(c, 1)
        return print(f"Vara fijada en {c / 'vara'}.")
    if a[1:] == ["--terminado"]:
        return terminar(c)
    if a[1:2] == ["--restaurar"]:
        d = expediente.sitio(c, int(a[2])) / "copia"
        copias = list((c / "versiones").glob(f"*-vuelta{a[2]}.*"))
        if not d.exists() and not copias:
            sys.exit(f"No hay copia de la vuelta {a[2]}.")
        antes = expediente.COPIAS / c.name / f"antes-de-restaurar-{ahora().replace(':', '')}"
        expediente.clonar(c, antes)
        expediente.clonar(d, c) if d.exists() else [shutil.copy2(f, c / f.name.replace(f"-vuelta{a[2]}", "")) for f in copias]
        return print(f"Restaurada la vuelta {a[2]}. Lo que había está en {antes}.")
    if p := ultima(c) and aprender.sin_terminar(c, ultima(c)):
        sys.exit(f"SIN TERMINAR: {p}.")
    if a[1:] == ["--exportar"]:
        return exportar(c)
    if a[1:] == ["--decidir"]:
        e, frase, mejor = decidir(c)
        print(f"{e}\n{frase}")
        if e == "PARAR" and mejor and mejor != ciclo(c)[-1][0]:
            print(f"Deja la mejor: python3 \"{Path(__file__)}\" \"{c}\" --restaurar {mejor}")
        return
    if a[1:2] == ["--ronda-nueva"] and len(a) == 3:  # solo si el dueño la pide
        n = ultima(c) + 1
        if vara(c) and vara(c).get("ronda") != n:
            (c / "vara").rename(c / f"vara-hasta-vuelta{n - 1}")
        fijar_vara(c, n, ronda=n, tope=1, pedido=a[2])
    elif a[1:]:
        sys.exit(__doc__)
    preparar(c)


if __name__ == "__main__":
    main(sys.argv[1:])
