#!/usr/bin/env python3
"""La versión web de un manual: un solo .web.html, sin internet y sin nada al lado, sacado del mismo HTML que su PDF.

  python3 web.py <carpeta-del-manual> [--sin-pdf] [--html <fichero>] [--salida <fichero>]

No reescribe nada. Con --sin-pdf no imprime ni mira el PDF (las vueltas, antes de exportar). Sin él comprueba que el
HTML dice lo mismo que el PDF, página a página, y firma la web con ese PDF. Antes de guardar pasa cada regla de privado.txt por el código fuente entero. Si algo no cuadra, no escribe el archivo.
Chrome no arranca dentro del sandbox.
"""
import argparse
import ast, base64, hashlib, html, json, re, shutil, subprocess, sys, tempfile, unicodedata, urllib.parse
from collections import Counter
from pathlib import Path

import marca
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

AQUI = Path(__file__).resolve().parent
WEB = AQUI.parent / "assets" / "web"


def parar(motivo):
    sys.exit(f"NO SE ESCRIBE LA WEB: {motivo}")


# ---------- privacidad ----------
def reglas(carpeta):
    listas = [p for p in (carpeta / "privado.txt", carpeta.parent / "privado.txt") if p.exists()]
    if not listas:
        parar("falta privado.txt (vale vacío si el manual no sale de un cliente)")
    lineas = [l.strip() for p in listas for l in p.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
    return [re.compile(r[3:]) if r.startswith("Aa:") else re.compile(r, re.I) for r in lineas]


def fuente_a_mirar(doc):
    """El código fuente entero, con lo binario en base64 quitado (casaría al azar) y lo que sea texto, descodificado."""
    extra = []

    def saca(m):
        if "svg" in m.group(1) or "text" in m.group(1):
            try:
                extra.append(base64.b64decode(m.group(2)).decode("utf-8", "replace"))
            except ValueError:
                pass
        return f"data:{m.group(1)};base64,"

    limpio = re.sub(r"data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)", saca, doc)
    # la geometría de un dibujo (d y points hechos solo de cifras y letras de trazo) es un chorro de números: casaría al azar
    geometria = lambda t: re.sub(r"""(?<![\w:-])(d|points)=(["'])[-+0-9\s,.eMmLlHhVvCcSsQqTtAaZz]*\2""", r"\1=\2\2", t)
    limpio, extra = geometria(limpio), [geometria(t) for t in extra]
    return "\n".join([limpio, html.unescape(limpio), urllib.parse.unquote(limpio), *extra])


# ---------- nada que la web vaya a perder ----------
def sin_canvas(f):
    """La web quita los <script> y un <canvas> sale en blanco: lo que se escriba o dibuje ahí no llega al lector."""
    t = re.sub(r"<!--.*?-->", "", f.read_text(encoding="utf-8"), flags=re.S)
    hay = [x for x, patron in (("<canvas>", r"<canvas\b"), ("<script>", r"<script\b(?![^>]*application/(?:ld\+)?json)")) if re.search(patron, t, re.I)]
    if hay:
        parar(f"\033[31m{f.name} lleva {' y '.join(hay)}: el texto o el dibujo de ahí se perdería en la web. "
              "Pásalo a HTML o SVG normal (el título, con <h2>; el dibujo, con <svg>) y vuelve a lanzar.\033[0m")


# ---------- el HTML y el PDF dicen lo mismo ----------
def paginas_pdf(pdf):
    t = subprocess.run(["pdftotext", "-enc", "UTF-8", str(pdf), "-"], check=True, capture_output=True, text=True, encoding="utf-8", errors="replace").stdout
    p = t.split("\f")
    return p[:-1] if p and not p[-1].strip() else p


EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u2300-\u23FF\uFE0F\u200D\u20E3]")


def palabras(t):
    t = unicodedata.normalize("NFKC", t).replace("\u00ad", "")
    t = re.sub(r"(\w)-\n\s*(\w)", r"\1\2", t)
    return Counter(t.split())


def paginas_distintas(a, b, sin_emoji=None):
    """Números de página cuyo texto no casa. Se toleran espacios y guiones de corte, no letras de más o de menos.
    Algunos manuales cambian cada emoji por su imagen antes de imprimir: si una hoja solo casa sin ellos, se apunta en sin_emoji."""
    letras = lambda c: Counter("".join(k * v for k, v in c.items()).replace("-", ""))

    def casa(x, y):
        px, py = palabras(x), palabras(y)
        return px == py or letras(px) == letras(py)

    malas = []
    for i, (x, y) in enumerate(zip(a, b), 1):
        if casa(x, y):
            continue
        if casa(EMOJI.sub(" ", x), EMOJI.sub(" ", y)):
            if sin_emoji is not None:
                sin_emoji.append(i)
        else:
            malas.append(i)
    return malas


# ---------- incrustar ----------
def data(mime, cuerpo):
    return f"data:{mime};base64,{base64.b64encode(cuerpo).decode()}"


class Recursos:
    def __init__(s, tmp):
        s.tmp, s.hechos, s.peso = tmp, {}, Counter()

    def uri(s, ref, base):
        """La referencia de un src o url() convertida en data:. ref puede ser relativa a base o un data: ya hecho."""
        ref = html.unescape(ref).strip()
        if ref.startswith("#"):
            return ref
        if ref.startswith("data:"):
            m = re.match(r"data:(image/(?:png|jpe?g));base64,(.*)", ref, re.S)
            if not m:
                return ref
            f = s.tmp / f"d{len(s.hechos)}-{hashlib.sha1(ref.encode()).hexdigest()[:10]}.{'png' if 'png' in m.group(1) else 'jpg'}"
            f.write_bytes(base64.b64decode(m.group(2)))
        elif re.match(r"(https?:)?//", ref):
            parar("el HTML pide algo a internet: no abriría sin conexión")
        else:
            f = (base / urllib.parse.unquote(ref.split("?")[0].split("#")[0].removeprefix("file://"))).resolve()
        if f not in s.hechos:
            if not f.is_file():
                parar(f"falta un archivo que el manual enlaza ({f.name})")
            s.hechos[f] = s._convierte(f)
        return s.hechos[f]

    def _convierte(s, f):
        ext = f.suffix.lower()
        if ext in (".png", ".jpg", ".jpeg"):
            cuerpo, mime = f.read_bytes(), "image/png" if ext == ".png" else "image/jpeg"
            if shutil.which("cwebp"):
                sal = s.tmp / f"w{len(s.hechos)}.webp"
                ancho = int.from_bytes(cuerpo[16:20], "big") if ext == ".png" else 0
                orden = ["cwebp", "-quiet", "-metadata", "none", "-q", "86" if ext == ".png" else "80", "-sharp_yuv"]
                if ancho > 1800:
                    orden += ["-resize", "1800", "0"]
                subprocess.run([*orden, str(f), "-o", str(sal)], check=True, capture_output=True)
                cuerpo, mime = sal.read_bytes(), "image/webp"
            s.peso["imágenes"] += len(cuerpo)
            return data(mime, cuerpo)
        if ext == ".svg":
            t = f.read_text(encoding="utf-8")
            t = re.sub(r"<!--.*?-->|<(metadata|title|desc)\b.*?</\1>|<\?xml.*?\?>|<sodipodi:namedview\b.*?(/>|</sodipodi:namedview>)", "", t, flags=re.S)
            t = re.sub(r'\s(?:inkscape|sodipodi):[\w-]+="[^"]*"', "", t)
            s.peso["imágenes"] += len(t)
            return data("image/svg+xml", t.encode())
        mime = {".webp": "image/webp", ".gif": "image/gif", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf"}.get(ext)
        if not mime:
            parar(f"no sé incrustar un {ext}")
        s.peso["imágenes"] += f.stat().st_size
        return data(mime, f.read_bytes())

    def urls(s, css, base):
        return re.sub(r"url\(\s*(['\"]?)(.*?)\1\s*\)", lambda m: f'url("{s.uri(m.group(2), base)}")' if not m.group(2).startswith("#") else m.group(0), css)


def estilos(fuente, base):
    """El CSS del manual (enlazado y en la página), en orden, separando los @font-face."""
    css, caras = [], []
    for m in re.finditer(r"<link\b[^>]*>|<style\b[^>]*>(.*?)</style>", fuente, re.S | re.I):
        if m.group(0).lower().startswith("<link"):
            if not re.search(r"rel=[\"']?stylesheet", m.group(0), re.I):
                continue
            href = re.search(r"href=[\"']([^\"']+)", m.group(0)).group(1)
            f = (base / urllib.parse.unquote(href)).resolve()
            if not f.is_file():
                parar(f"falta la hoja de estilos {f.name}")
            css.append((f.read_text(encoding="utf-8"), f.parent))
        else:
            css.append((m.group(1), base))
    hojas = []
    for t, d in css:
        t = re.sub(r"/\*.*?\*/", "", t, flags=re.S)
        for cara in re.findall(r"@font-face\s*\{[^}]*\}", t):
            caras.append((cara, d))
        t = re.sub(r"@font-face\s*\{[^}]*\}", "", t)
        hojas.append((re.sub(r"\n\s*\n+", "\n", t), d))
    return hojas, caras


def letras_css(caras, texto, usado, rec):
    """Solo las familias que se usan, recortadas a los caracteres del documento."""
    sub = shutil.which("pyftsubset")
    car = "".join(sorted(set(texto) | set(map(chr, range(32, 127))) | set("áéíóúüñÁÉÍÓÚÜÑ¿¡«»“”‘’·…—–→←↓↑✓✔✕€º ª×≈")))
    (rec.tmp / "car.txt").write_text(car, encoding="utf-8")
    salida, avisos = [], []
    for n, (cara, base) in enumerate(caras):
        fam = re.search(r"font-family\s*:\s*[\"']?([^;\"'}]+)", cara).group(1).strip()
        ref = re.search(r"url\(\s*[\"']?([^\"')]+)", cara)
        if not ref or usado.count(fam) == 0:
            continue
        f = (base / urllib.parse.unquote(ref.group(1))).resolve()
        if not f.is_file():
            parar(f"falta la letra {f.name}")
        cuerpo, mime = f.read_bytes(), "font/ttf"
        if sub:
            for sabor, m in (("woff2", "font/woff2"), ("woff", "font/woff"), (None, "font/ttf")):
                sal = rec.tmp / f"f{n}.{sabor or 'ttf'}"
                orden = [sub, str(f), f"--text-file={rec.tmp / 'car.txt'}", f"--output-file={sal}", "--layout-features=*"]
                if sabor:
                    orden.append(f"--flavor={sabor}")
                if subprocess.run(orden, capture_output=True).returncode == 0:
                    cuerpo, mime = sal.read_bytes(), m
                    break
        else:
            avisos.append("sin pyftsubset: las letras van enteras")
        rec.peso["letras"] += len(cuerpo)
        cara = re.sub(r"src\s*:[^;}]+", lambda _: f'src:url("{data(mime, cuerpo)}")', cara)
        salida.append(cara)
    return "\n".join(salida), avisos


def limpiar(cuerpo, css, rec, base):
    """Fuera comentarios y todo atributo que el PDF no enseña; dentro, las imágenes."""
    cuerpo = re.sub(r"<!--.*?-->", "", cuerpo, flags=re.S)
    cuerpo = re.sub(r"<(title|desc|metadata|script|noscript|template)\b[^>]*>.*?</\1>", "", cuerpo, flags=re.S | re.I)
    en_css = set(re.findall(r"\[\s*(data-[\w-]+)", css))
    propios = {"data-k", "data-w", "data-m", "data-pieza", "data-ir"}

    def etiqueta(m):
        tag = m.group(0)

        def atributo(a):
            nombre, valor = a.group(1).lower(), a.group(2)
            if nombre.startswith("data-"):
                return a.group(0) if nombre in en_css or nombre in propios else ""
            if nombre == "aria-label":  # solo se quedan los nuestros
                return a.group(0) if re.match(r'"(Casilla \d+|Ampliar|Ir a «)', valor) else ""
            if nombre in ("title", "srcset", "sizes", "loading", "longdesc", "aria-describedby") or nombre.startswith(("inkscape:", "sodipodi:", "on")):
                return ""
            if nombre == "alt":
                return ' alt=""'
            if nombre == "src" or (nombre in ("href", "xlink:href") and tag.startswith(("<image", "<use"))):
                return f' {a.group(1)}="{rec.uri(valor[1:-1], base)}"'
            if nombre == "style" and "url(" in valor:
                v = rec.urls(html.unescape(valor[1:-1]), base).replace('"', "'")
                return f' style="{html.escape(v, quote=False)}"'
            return a.group(0)

        return re.sub(r'\s([^\s"\'<>/=]+)=("[^"]*")', atributo, tag)

    return re.sub(r"<[a-zA-Z][^\s/>]*(?:\s+[^\s\"'<>/=]+(?:=\"[^\"]*\")?)*\s*/?>", etiqueta, cuerpo)


def textos_de_imagen(carpeta, elegido):
    """El texto de las cabeceras que la hoja pinta como imagen, tal como está en su fuente (nada se transcribe)."""
    donde = [carpeta, carpeta / "generadores", carpeta / "dibujos"]
    fuentes, mapas = [], {}
    for d in donde:
        for f in sorted(d.glob("*")) if d.is_dir() else []:
            if not f.is_file() or f == elegido or f.name.endswith(".web.html") or f.name.startswith("manual"):
                continue
            if f.suffix in (".html", ".js", ".mjs"):
                t = f.read_text(encoding="utf-8", errors="replace")
                fuentes.append(t)
                m = re.search(r"\bCABS\s*=\s*(\[\s*\[.*?\],?\s*\]);", t, re.S)
                if m:
                    for k, a, b in literal(m.group(1)) or []:
                        mapas[f"cab-{k}"] = [["p", a], ["p", b]]
            elif f.suffix == ".py":
                m = re.search(r"^IMG_TEXTO\s*=\s*(\{.*?^\})", f.read_text(encoding="utf-8", errors="replace"), re.S | re.M)
                if m:
                    mapas.update({Path(k).stem: [list(x) for x in v] for k, v in (literal(m.group(1)) or {}).items() if v})
            elif f.name == "cabezas.json":
                for k, v in json.loads(f.read_text(encoding="utf-8")).items():
                    if isinstance(v, dict) and v.get("h"):
                        mapas[f"cabeza-{k}"] = [["h", v["h"]], ["p", v.get("p", "")]] + [["p", paso[1]] for paso in v.get("tira", v.get("cadena", [])) if len(paso) > 1]
    return {"fuentes": fuentes, "mapas": mapas}


def literal(texto):
    try:
        return ast.literal_eval(texto)
    except (ValueError, SyntaxError):
        return None


def indice_html(d, partes):
    """El índice por partes ([["Paso 1 · Descompón", "alias"], …]); sin partes, una lista con todas las secciones."""
    enlace = lambda i, t: f'<a href="#{i}">{html.escape(t)}</a>'
    if not partes:
        return "".join(f'<li>{enlace(x["id"], x["t"])}</li>' for x in d["indice"])
    faltan = [a for _, a in partes if a not in d["alias"]]
    if faltan:
        parar(f"el índice de web-textos.json nombra páginas que no están: {', '.join(faltan)}")
    ini = [d["seccion"][d["alias"][a]] for _, a in partes]
    if ini != sorted(set(ini)) or ini[0] != 0:
        parar("el índice de web-textos.json no va en orden, repite una sección o no empieza en la portada")
    sal = ""
    for k, (t, _) in enumerate(partes):
        dentro = [x for x in d["indice"] if ini[k] <= x["n"] < (ini[k + 1] if k + 1 < len(ini) else 10 ** 6)]
        subs = "".join(f'<li>{enlace(x["id"], x["t"])}</li>' for x in dentro) if len(dentro) > 1 else ""
        sal += f'<li class="w-parte" data-ids="{" ".join(x["id"] for x in dentro)}">{enlace(dentro[0]["id"], t)}{f"<ol>{subs}</ol>" if subs else ""}</li>'
    return sal


def recursos_html(enlaces):
    """Lo que se descarga con el manual, sacado de «enlaces» de web.json ({"url", "texto"}). Un repositorio público de GitHub lleva además su ZIP."""
    icono = lambda d: f'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="{d}"/></svg>'
    sal = ""
    for e in enlaces or []:
        u = e.get("url", "")
        if not u.startswith("https://"):
            continue
        nombre = e.get("texto") or u.rstrip("/").split("/")[-1]
        sal += f'<a class="w-skill" href="{html.escape(u)}" target="_blank" rel="noopener">{icono("M10 2.5 17 6v8l-7 3.5L3 14V6zM3 6l7 3.5L17 6M10 9.5v8")}{html.escape(nombre)}</a>'
        if m := re.fullmatch(r"https://github\.com/([\w.-]+/[\w.-]+)/?", u):
            sal += f'<a class="w-btn" href="https://github.com/{html.escape(m.group(1))}/archive/refs/heads/main.zip">{icono("M10 3v9M6 8.5l4 4 4-4M4 16.5h12")}Descargar ZIP</a>'
    return f'<section class="w-recursos"><h2>Recursos</h2>{sal}</section>' if sal else ""


def candidatos(carpeta, a_mano):
    if a_mano:
        f = Path(a_mano)
        return [(f if f.is_absolute() else carpeta / f if (carpeta / f).exists() else f).resolve()]
    todos = [f for f in carpeta.glob("manual*.html") if not f.name.endswith(".web.html")]
    return sorted(todos, key=lambda f: (f.name != "manual.final.html", f.name != "manual.html", ".final." not in f.name, f.name))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("carpeta"); ap.add_argument("--html"); ap.add_argument("--salida")
    ap.add_argument("--sin-pdf", action="store_true")
    ap.add_argument("--medir", action="store_true", help="mete la estadística de lectura y su aviso (solo cuando haya dónde guardarla)")
    a = ap.parse_args()
    carpeta = Path(a.carpeta).resolve()
    ficha = json.loads((carpeta / "web.json").read_text(encoding="utf-8"))
    if "web" not in ficha.get("formatos", ["pdf", "web"]):
        print('Este manual pide solo PDF («formatos» en web.json): no se crea la web.')
        return
    pdf = carpeta / ficha["pdf"]
    if not a.sin_pdf and not pdf.is_file():
        parar(f"todavía no está el PDF {pdf.name}")
    huella = "" if a.sin_pdf else hashlib.sha256(pdf.read_bytes()).hexdigest()
    privados = reglas(carpeta)
    salida = Path(a.salida).resolve() if a.salida else carpeta / f"{pdf.stem}.web.html"
    del_pdf = [] if a.sin_pdf else paginas_pdf(pdf)
    # lo que solo cambia en la web: frases de papel, el encargo en un bloque y el índice por partes
    f = carpeta / "web-textos.json"
    propios = json.loads(f.read_text(encoding="utf-8")) if f.is_file() else {}
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        lista = candidatos(carpeta, a.html)
        if not lista:
            parar("no encuentro el HTML del manual: pásalo con --html")
        elegido, fallos = None, []
        for f in lista:
            sin_canvas(f)
            (tmp / "textos.json").write_text(json.dumps({**textos_de_imagen(carpeta, f), "web": propios, "prompts": []}), encoding="utf-8")
            r = subprocess.run(["node", str(WEB / "dom.js"), str(f), str(tmp / "dom.json"), "" if a.sin_pdf else str(tmp / "re.pdf"), str(tmp / "textos.json")], capture_output=True, text=True, encoding="utf-8", errors="replace")
            if r.returncode:
                parar(f"Chrome no ha podido con {f.name}:\n{r.stderr[-1500:]}")
            d = json.loads((tmp / "dom.json").read_text(encoding="utf-8"))
            otro = [x for f2 in d["reimpresos"] for x in paginas_pdf(f2)]
            if len(otro) != len(del_pdf):
                fallos.append(f"{f.name}: {len(otro)} páginas y el PDF tiene {len(del_pdf)}")
                continue
            sin_emoji = []
            malas = paginas_distintas(del_pdf, otro, sin_emoji)
            if malas:
                fallos.append(f"{f.name}: el texto no casa en las páginas {', '.join(map(str, malas))}")
                continue
            elegido = f
            break
        if not elegido:
            parar("el HTML no dice lo mismo que el PDF. " + "; ".join(fallos))
        inf = d["informe"]
        if inf["errores"]:
            parar("; ".join(inf["errores"]))
        if any(d["despues"][k] != d["antes"][k] - d["fuera"][k] for k in ("svg", "img")):
            parar(f"se han perdido dibujos o imágenes al convertir ({d['antes']} → {d['despues']}, en pies y adornos {d['fuera']})")

        if inf["restos"]:
            parar("quedan frases que solo valen en papel (cámbialas en web-textos.json, o apúntalas en «vale»):\n  " + "\n  ".join(inf["restos"]))
        f = carpeta / "encargo.txt"
        if inf.get("encargo") and f.is_file() and inf["encargo"].strip() != f.read_text(encoding="utf-8").strip():
            parar("el encargo de la web no es idéntico a encargo.txt")

        rec = Recursos(tmp)
        base = elegido.parent
        hojas, caras = estilos(elegido.read_text(encoding="utf-8"), base)
        css = "\n".join(rec.urls(c, dd) for c, dd in hojas)
        cuerpo = limpiar(d["cuerpo"], css, rec, base)
        visible = html.unescape(re.sub(r"<[^>]+>", " ", cuerpo))
        # qué dice y qué enseña, sin la maqueta: es lo que aprueba el juez y lo que no puede cambiar al exportar
        m = marca.leer()
        logo = marca.CASA / m.get("logo", "logo.svg")
        mime = "image/svg+xml" if logo.suffix.lower() == ".svg" else "image/png"
        del_logo = data(mime, logo.read_bytes()) if logo.is_file() else ""  # el logo de la marca no es lo que se juzga
        fuente = hashlib.sha256("".join([*visible.split(), *(x for x in re.findall(r"data:image/[^\"')]+", cuerpo) if x != del_logo)]).encode()).hexdigest()
        usado = css + cuerpo
        # una familia cuenta como usada si se nombra fuera de su @font-face (en el CSS, en una variable o en un dibujo)
        letras, avisos = letras_css(caras, visible + visible.upper() + visible.lower(), usado, rec)
        fondo = "".join(f"#{m}{{--w-fondo:{v}}}" for m, v in [])
        titulo = ficha.get("titulo", pdf.stem)
        indice = indice_html(d, propios.get("indice"))
        del_enc = next((x["id"] for x in d["indice"] if d["encargo"] and re.search(rf'id="{re.escape(x["id"])}"', cuerpo) and "w-enc" in cuerpo.split(f'id="{x["id"]}"', 1)[1].split('w-sec', 1)[0]), None)
        boton = f'<a class="w-btn w-fuerte w-encargo" href="#{del_enc}">Que lo haga tu IA</a>' if del_enc else ""
        css_web = (WEB / "web.css").read_text(encoding="utf-8")
        sello = f'<img class="w-logo" src="{del_logo}" alt="{html.escape(m.get("nombre", ""))}">' if del_logo else ""
        doc = (
            '<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="robots" content="noindex,nofollow">\n'
            f'<meta name="manual-pdf-sha256" content="{huella}">\n<meta name="manual-fuente" content="{fuente}">\n'
            f"<title>{html.escape(titulo)} · {html.escape(m.get('nombre', 'manual'))}</title>\n"
            f"<style>{letras}\n{css}</style>\n<style>{css_web}{fondo}.w-logo{{height:22px;max-width:120px;object-fit:contain;flex:none}}.pag::after{{display:none!important}}</style>\n</head>\n"
            f'<body class="{html.escape((d["claseBody"] + (" w-con-encargo" if boton else "")).strip())}" data-manual="{html.escape(ficha.get("id", pdf.stem))}">\n'
            f'<header class="w-arriba">{sello}<button type="button" class="w-btn w-btn-indice" aria-expanded="false">Índice</button>'
            f'<span class="w-nombre">{html.escape(titulo)}</span>{boton}</header>\n'
            f'<div class="w-marco"><nav class="w-indice" aria-label="Índice"><ol>{indice}</ol>{recursos_html(ficha.get("enlaces"))}</nav>\n<main class="w-columna">\n{cuerpo}\n</main></div>\n'
            '<div class="w-aviso" role="status" hidden></div>\n'
            '<dialog class="w-lupa"><div class="w-lupa-barra"><b class="w-lupa-tit"></b><span class="w-lupa-nota" hidden>Arrástralo para verlo entero</span><button type="button" class="w-btn w-cerrar" aria-label="Cerrar">✕</button></div><div class="w-lupa-hoja"></div></dialog>\n'
            f"<script>{(WEB / 'web.js').read_text(encoding='utf-8')}</script>\n</body></html>\n"
        )
        mirar = fuente_a_mirar(doc)
        casan = sum(1 for r in privados if r.search(mirar))
        if casan:
            parar(f"{casan} regla(s) de privado.txt casan en el código fuente")
        # un manual puede enseñar una ruta de ejemplo: solo vale si ya se lee en su PDF
        rutas = set(re.findall(r"(?:file://|/[U]sers/)[\w.-]*", mirar)) - set(re.findall(r"(?:file://|/[U]sers/)[\w.-]*", "\n".join(del_pdf) if del_pdf else visible))
        if rutas or str(Path.home()) in mirar:
            parar("queda una ruta del ordenador en el código fuente")
        salida.write_text(doc, encoding="utf-8")

    kb = lambda n: f"{n / 1024:.0f} KB"
    tam = salida.stat().st_size
    print(f"{salida}: {tam / 1048576:.2f} MB (imágenes {kb(rec.peso['imágenes'])}, letras {kb(rec.peso['letras'])}) · de {elegido.name}")
    print(f"  {d['paginas']} páginas · {len(d['indice'])} entradas de índice · {d['despues']['svg']} SVG y {d['despues']['img']} imágenes (más {d['fuera']['svg']} y {d['fuera']['img']} en pies y adornos, fuera)")
    print(f"  remisiones convertidas {inf['remisiones']} · enlaces dentro de dibujos {inf['enDibujo']} · casillas {inf['casillas']} · pasos enlazados {inf['pasos']} · bloques de encargo {d['encargo']} · capturas tapadas rehechas {d['tapadas']}")
    if sin_emoji:
        print(f"  {len(sin_emoji)} página(s) solo casan con el PDF sin contar los emojis (el PDF los lleva como imagen): {', '.join(map(str, sin_emoji))}")
    if inf["cabeceras"] or inf["sinTexto"]:
        print(f"  cabeceras-imagen puestas como texto: {inf['cabeceras']}" + (f" · SIN fuente literal, siguen como imagen: {', '.join(inf['sinTexto'])}" if inf['sinTexto'] else ""))
    for x in inf["sinRemision"]:
        print(f"  AVISO remisión sin convertir, {x}")
    for x in inf["quitado"] + avisos:
        print(f"  quitado o aviso: {x}")
    for x in inf["escala"]:
        print(f"  A ESCALA pág. {x['pag']}: {x['que']}")
    if tam > 4 * 1048576:
        print("  AVISO pesa más de 4 MB")


if __name__ == "__main__":
    main()
