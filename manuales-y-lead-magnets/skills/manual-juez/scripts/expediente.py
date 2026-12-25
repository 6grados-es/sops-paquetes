"""expediente.py · lo que mira cada juez, ya preparado, para que no lo busque ni lo mida él. Lo usa vuelta.py.

Queda en ~/Manuales/expedientes/<manual>/vN/ (o en $MANUALES_COPIAS): copia entera del manual, páginas en imagen, texto, avisos y datos con su fuente."""
import hashlib, json, os, re, shutil, subprocess, sys
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

JUEZ = Path(__file__).resolve().parent.parent
CREAR = JUEZ.parent / "manual-crear"
COPIAS = Path(os.environ.get("MANUALES_COPIAS") or Path(os.environ.get("MANUALES_CASA") or Path.home() / "Manuales") / "expedientes")
INFORMES = re.compile(r"^(versiones|vara.*|fallos-final.*|juez-.*|arreglos-v.*|encargo-.*|paginas-final.*)$")
leer = lambda f: f.read_text(encoding="utf-8") if f.exists() else ""


def sitio(c, n):
    return COPIAS / c.name / f"v{n}"


def clonar(de, a):
    """Copia el manual sin los informes del juez."""
    a.mkdir(parents=True, exist_ok=True)
    for f in de.iterdir():
        if INFORMES.match(f.name):
            continue
        if f.is_dir():
            shutil.copytree(f, a / f.name, dirs_exist_ok=True)
        else:
            shutil.copy2(f, a / f.name)


def textos(pdf):
    return subprocess.run(["pdftotext", "-enc", "UTF-8", "-layout", str(pdf), "-"], check=True, text=True, capture_output=True, encoding="utf-8").stdout.split("\f")[:-1]


def plano(t):
    """Solo letras y cifras, para casar una frase aunque cambien los saltos de línea, las comillas o los guiones."""
    return re.sub(r"[\W_]+", "", t.lower())


def titulos(md, pags):
    """El título de cada página: el del gemelo y, si no lo trae, la primera línea que se lee en ella."""
    r = {i: next((x.strip() for x in t.splitlines() if x.strip()), "(sin texto)") for i, t in enumerate(pags, 1)}
    for p, t in re.findall(r"^## Página (\d+)(.*?)(?=^## Página |\Z)", md, re.S | re.M):
        m = re.match(r"\s*·\s*(.+)", t) or re.search(r"^#{1,5} (.+)", t, re.M)
        r[int(p)] = m.group(1).strip() if m else r.get(int(p), "")
    return r


def comun(c, html, pags, tit):
    w, g = json.loads(leer(c / "web.json")), json.loads(leer(c / "juez-guion.json") or "{}")
    lleva = [f"- pág. {i}: «{m[0].strip()}» lleva a «{tit.get(int(m[1]), 'NO EXISTE')}»" for i, t in enumerate(pags, 1) for m in re.finditer(r"p[áa]g\.\s*(\d+)", t)]
    p = subprocess.run([sys.executable, str(CREAR / "scripts/piezas.py"), "iguales", str(html)], capture_output=True, text=True, encoding="utf-8").stdout
    piezas = [f"- pág. {x['pagina']}: pieza:{x['pieza']}" for x in json.loads(p or "[]") if x["igual"]]
    return "\n".join([f"# {w.get('titulo', c.name)}", w.get("frase", ""), "\n## Título de cada página", *(f"- pág. {k}: {t}" for k, t in tit.items()),
                      "\n## Adónde lleva cada «pág. N»", *(lleva or ["- (ninguna)"]), "\n## Avisos del guion", *(f"- {x}" for x in g.get("amarillos") or ["(ninguno)"]),
                      "\n## Páginas hechas con una pieza de la skill, sin cambios", *(piezas or ["- (ninguna)"])]) + "\n"


def afirmaciones(c):
    """Cada dato con su fuente. ✅ si el guion encuentra la frase en el fichero; lo demás lo abre el juez."""
    filas = []
    for x in json.loads(leer(c / "afirmaciones.json") or "[]"):
        f = next((g for g in (Path(x["fuente"]).expanduser(), c / x["fuente"]) if len(x["fuente"]) < 250 and g.is_file()), None)
        esta = f and plano(x["literal"]) in plano(f.read_text(encoding="utf-8", errors="ignore"))
        filas.append(f"- {'✅' if esta else '❌ no está en ese fichero' if f else '❓ ábrela'} · pág. {x['pagina']} · {x['clase']} · «{x['texto']}» ← «{x['literal']}» · {x['fuente']} ({x.get('fecha', 'sin fecha')})")
    return "\n".join(filas) or "(este manual no trae lista de datos: sácalos tú del texto)"


def preparar(c, n, pdf, html):
    """Deja el expediente y devuelve (texto, huella) de cada página impresa o, si pdf es la web, de cada lámina."""
    d = sitio(c, n)
    if list(d.glob("parte-*.json")):
        sys.exit(f"La vuelta {n} ya tiene partes de los jueces en {d}: ciérrala con --terminado.")
    shutil.rmtree(d, ignore_errors=True)
    clonar(c, d / "copia")
    if pdf.suffix == ".html":
        laminas = json.loads(subprocess.run(["node", str(CREAR / "assets/web/capturar.js"), str(pdf), str(d)], check=True, text=True, capture_output=True, encoding="utf-8").stdout)
        pags, ver = [t for t, _ in laminas], [h.encode() for _, h in laminas]  # las capturas bailan un píxel: el aspecto se compara por el código
        if len(pags) != (m := len(re.findall(r'<div[^>]*class="(?:[^"]* )?pag[ "]', leer(html)))):
            sys.exit(f"La web tiene {len(pags)} láminas y el HTML {m} páginas: los números no casarían.")
    else:
        pags = textos(pdf)
        (d / "paginas").mkdir()
        subprocess.run(["pdftoppm", "-r", "100", "-png", str(pdf), str(d / "paginas/p")], check=True, stderr=subprocess.DEVNULL)
        ver = [f.read_bytes() for f in sorted((d / "paginas").iterdir())]
    ficha = re.findall(r"^## [^\n]*(?:Tamaño|Escalera|Investigaci|Sin captura|paquete|[Ii]nventario).*?(?=^## |\Z)", leer(c / "ficha.md"), re.S | re.M)
    for k, t in {"texto.md": "\n".join(f"## Página {i}\n{t}" for i, t in enumerate(pags, 1)), "comun.md": comun(c, html, pags, titulos(leer(c / (json.loads(leer(c / "web.json"))["pdf"][:-4] + ".md")), pags)),
                 "afirmaciones.md": afirmaciones(c), "ficha.md": "\n".join(ficha), "notas-para-el-dueno.md": leer(c / "notas-para-el-dueno.md"), "prueba-ordenes.md": leer(c / "prueba-ordenes.md"),
                 "decisiones.md": "\n\n".join(filter(None, (leer(c.parent / "para-el-juez.md"), leer(c / "para-el-juez.md"))))}.items():
        (d / k).write_text(t or "(no hay)\n", encoding="utf-8")
    for f in [*c.glob("encargo.txt"), *(JUEZ / "assets").glob("ejemplo.webp")]:
        shutil.copy2(f, d)
    return pags, [hashlib.md5(x).hexdigest() for x in ver]


def encargo(juez, valores, *mas):
    """La plantilla para un juez: se queda con lo de todos y con los trozos «para» que lo nombran."""
    t = leer(JUEZ / "references" / ("comprension.md" if juez == "lector" else "encargo.md"))
    t = re.sub(r"<!-- para:([\w ]+) -->\n(.*?)<!-- /para -->\n", lambda m: m[2] if {juez, *mas} & set(m[1].split()) else "", t, flags=re.S)
    for k, v in valores.items():
        t = t.replace("{{" + k + "}}", str(v))
    return t
