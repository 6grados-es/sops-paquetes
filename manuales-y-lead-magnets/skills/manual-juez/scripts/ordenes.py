#!/usr/bin/env python3
"""ordenes.py · comprueba las órdenes del manual, también las del encargo, antes del juez (casilla E2).

  python3 ordenes.py <carpeta-manual>            no ejecuta el manual; sale con 1 si hay algún ❌
  python3 ordenes.py <carpeta-manual> --probar   ejecuta en limpio, escribe prueba-ordenes.md; sale con 1 si una falla sin aviso
Solo ejecuta lo de la lista blanca (no sale de la carpeta temporal ni de la máquina); de vercel, gh, npm, curl… solo --help.
Lee el gemelo en texto del PDF (el .md con su nombre, con «## Página N»).
"""
import json, os, re, shlex, shutil, signal, socket, subprocess, sys, tempfile
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

ORDEN = re.compile(r"^\s*(sudo\s+)?(cd|git|npm|npx|node|brew|curl|wget|vercel|gh|supabase|stripe|python3?|pip3?|pipx|mkdir|ls|cat|echo|printf|export|open|chmod|xcode-select|claude|pnpm|yarn|bun|deno|dig|nslookup|ssh|scp|rsync|unzip|zip|tar|cp|mv|touch|psql|docker|ffmpeg|magick|convert|jq|sed|grep|find|code|cursor|rm|source|make)\b")
POWERSHELL = re.compile(r"^\s*(curl\.exe|irm|iwr|iex|winget|choco|scoop|Invoke-|Get-|Set-|New-|Remove-|Start-|\$env:|powershell)", re.I)
FABRICA = "/usr/bin:/bin:/usr/sbin:/sbin"
# git log/diff/show paginan (less) si hay muchas versiones y se tragan la orden pegada detrás
PAGINA = re.compile(r"^\s*(?:\$\s+)?git\s+(?:-C\s+\S+\s+)?(log|diff|show|reflog|blame|shortlog)\b")
SIN_PAGINA = re.compile(r"--no-pager|core\.pager|\|\s*(cat|head|tail)\b|--max-count=(\d|1\d|20)\b|(?<![\w-])-n\s*(\d|1\d|20)\b|\s-(\d|1\d|20)\b")
# programa → lo que, dicho antes en el manual, cuenta como instalarlo
NODE = r"brew install node|nodejs\.org|nvm install|instala Node"
INSTALA = {"brew": r"Homebrew/install|brew\.sh", "claude": r"claude\.ai/install|cask claude-code|@anthropic-ai/claude-code", "node": NODE, "npm": NODE, "npx": NODE,
           "magick": r"imagemagick", "convert": r"imagemagick", "ffmpeg": r"install ffmpeg|ffmpeg\.org", "gh": r"install gh\b|cli\.github\.com",
           "vercel": r"(npm i(nstall)? -g|npx) vercel|vercel\.com/setup\.sh", "supabase": r"install supabase|npx supabase"}
# Lanzadores de Xcode: /usr/bin/git existe en un Mac nuevo, pero solo abre el instalador
LANZADORES = {"git", "python3", "pip3", "make", "gcc", "g++", "clang", "swift", "svn", "lldb"}
XCODE = r"xcode-select --install|brew install (git|python)|git-scm\.com/downloads?|python\.org/downloads|Command Line Tools|herramientas de (l[ií]nea de comandos|desarrollador)"
# órdenes sueltas en la prosa del encargo: se prueban, pero nunca dan ❌
MENCION = re.compile(r"curl -\S+ https?://[^\s),;]+(?: \| (?:ba|z)?sh\b)?|\b(?:node|npm|git|vercel|gh|claude|python3) (?:--version|whoami|login)\b|\bnode [\w./-]+\.m?js\b|\bvercel (?:deploy|link)(?: --[\w-]+)*|\bgit branch --show-current")
PUBLICA = re.compile(r"\bvercel\b[^\n]*--prod\b|\bvercel deploy\b|\bpubl[ií]c\w*\b[^\n]{0,60}\bVercel\b|\bs[uú]b\w*\b[^\n]{0,40}\ba Vercel\b|\bVercel\b[^\n]{0,40}\bpubl[ií]c\w*", re.I)
# lista blanca de --probar: lo que no está aquí no se ejecuta
AYUDA = {"vercel", "gh", "supabase", "stripe", "brew", "npm", "npx", "winget", "claude", "adb", "curl"}
SEGURAS = set("cd pwd echo printf mkdir ls cat touch cp mv grep head tail wc sort uniq diff chmod test true which".split())
CON_SUB = {"vercel", "gh", "supabase", "stripe", "npm", "brew"}   # solo en estas «suborden --help» es ayuda seguro (adb la ejecutaría)
GIT = set("init add commit status diff log show branch checkout switch ls-files rev-parse restore stash tag mv rm check-ignore merge reset config reflog blame shortlog".split())
MARCA = "<!-- escrito por ordenes.py --probar -->"

def gemelo(c):
    w = json.loads((c / "web.json").read_text(encoding="utf-8"))
    md = c / (Path(w["pdf"]).stem + ".md")
    return md.read_text(encoding="utf-8") if md.exists() else sys.exit(f"Falta el gemelo en texto: {md.name}")

def paginas(t):
    """[(n, texto)] partiendo por «## Página N»."""
    partes = re.split(r"^## P[áa]gina (\d+)\b.*$", t, flags=re.M)
    return [(int(partes[i]), partes[i + 1]) for i in range(1, len(partes) - 1, 2)] or [(1, t)]

def bloques(texto):
    """[(líneas, órdenes)] por bloque de código. Si menos de la mitad son órdenes, es un prompt: órdenes = None."""
    for b in re.findall(r"^[ \t]*```[^\n]*\n(.*?)^[ \t]*```", texto, re.M | re.S):
        lin = [x for x in b.split("\n") if x.strip()]
        es = [x.rstrip() for x in lin if ORDEN.match(x) or POWERSHELL.match(x) or x.lstrip().startswith("$ ")]
        yield lin, es if len(es) * 2 >= len(lin) else None

def ordenes(texto):
    """[(orden, origen)]: «guía»; «encargo» (línea entera o entrecomillada del prompt); «mención» (suelta en el prompt)."""
    r = []
    for lin, es in bloques(texto):
        r += [(l, "guía") for l in es or []]
        for l in lin if es is None else []:
            if ORDEN.match(l) and re.fullmatch(r"[\w./~-]+", programa(l)) and not re.search(r"[áéíóúñ¿¡]|[a-z]{2}\.$|:$", l):
                r.append((re.sub(r"\s*(&&|\|\|?|\\)\s*$", "", l.strip()), "encargo"))  # orden partida
                continue
            citas = [x for x in re.findall(r"[«`]([^»`]{4,120})[»`]", l) if ORDEN.match(x)]
            r += [(x, "encargo") for x in citas]
            r += [(m.group(0).rstrip(".,"), "mención") for m in MENCION.finditer(l) if not any(m.group(0) in x for x in citas)]
    return r

def bash():
    """El bash con el que se mira la sintaxis. En Windows, «bash» a secas es el de System32 (WSL), que sin Linux instalado
    da por rota cualquier orden: vale el que trae Git y, si no está, no se comprueba."""
    if os.name != "nt":
        return "bash"
    git = shutil.which("git")
    return next((str(f) for p in (Path(git).parents if git else []) if (f := p / "bin" / "bash.exe").is_file()), None)

def psintaxis(l):
    """Sintaxis de PowerShell, sin ejecutar: «» bien, el error si está rota, None si no hay pwsh."""
    pw = shutil.which("pwsh")
    if not pw:
        return None
    s = "$e=$null;[void][System.Management.Automation.Language.Parser]::ParseInput($env:L,[ref]$null,[ref]$e);if($e){$e[0].Message;exit 1}"
    with tempfile.TemporaryDirectory() as casa:
        env = {"L": l, "HOME": casa, "POWERSHELL_TELEMETRY_OPTOUT": "1", "POWERSHELL_UPDATECHECK": "Off"}
        r = subprocess.run([pw, "-NoProfile", "-NonInteractive", "-Command", s], capture_output=True, text=True, timeout=60, env=env, encoding="utf-8", errors="replace")
    return r.stdout.strip() if r.returncode else ""

def programa(l):
    g = re.sub(r"^\s*(\$\s+)?(sudo\s+)?", "", l).split()
    return g[0] if g else ""

def instalado(p, antes):
    pista = INSTALA.get(p, rf"(brew|npm i(nstall)?( -g)?|pipx?3? install)[^\n]*\b{re.escape(p)}\b|instala[^\n]{{0,80}}\b{re.escape(p)}\b")
    return bool(re.search(pista + ("|" + XCODE if p in LANZADORES else ""), antes, re.I))

def errores_citados(c, pags):
    """R02: cada error que cita un «Si no sale» sale, letra a letra, en prueba-ordenes*.md (copiado de zsh)."""
    t = "\n".join(f.read_text(encoding="utf-8") for f in c.glob("prueba-ordenes*.md"))
    return [f"pág. {n}: el error citado «{m}» no sale en prueba-ordenes.md: cópialo de ejecutar la orden en zsh (R02)"
            for n, txt in pags for linea in re.findall(r"Si no sale[^\n]*", txt) for m in re.findall(r"«([^»]{6,80})»", linea)
            if re.search(r"not found|no such|denied|cannot|not in pwd|no matches|not recognized|\berror\b|failed|EACCES", m, re.I) and m not in t]

def privados(pags):
    """.gitignore no aparta nada al publicar en Vercel desde la carpeta; .vercelignore, sí."""
    sitio = [n for n, t in pags if PUBLICA.search(t)]
    if sitio and not any(".vercelignore" in t for _, t in pags):
        return [f"pág. {sitio[0]}: publica en Vercel y el manual no crea un .vercelignore: suben también las claves y los archivos privados (.gitignore no los aparta)"]
    return []

def windows(texto):
    r = ["dice «esta guía es para Mac»: el mismo manual sirve para Mac y para Windows"] if re.search(r"esta gu[ií]a es (solo )?para Mac", texto, re.I) else []
    guia = [l for _, es in bloques(texto) for l in es or []]
    if guia and re.search(r"\b(Windows|PowerShell)\b", texto) and not any(map(POWERSHELL.match, guia)) and not re.search(r"Si es Windows[^.]*\bpara\b", texto):
        r.append("nombra Windows y no trae sus órdenes (ningún bloque de PowerShell)")
    return r

def revisar(c):
    texto = gemelo(c)
    pags = paginas(texto)
    malos, avisos, vistos = [], [], []
    nuevos = malos if (c / "afirmaciones.json").exists() else avisos   # los manuales sin ese fichero no se reabren
    nuevos += windows(texto)
    for n, txt in pags:
        for l, origen in ordenes(txt):
            if origen == "mención":
                continue
            donde = f"pág. {n}" if origen == "guía" else "encargo"
            rojo = malos if origen == "guía" else nuevos   # lo mismo con el encargo
            if l.lstrip().startswith("$ "):
                malos.append(f"{donde}: «$ » delante de una orden: falla al pegarla → «{l.strip()[:50]}»")
                l = l.lstrip()[2:]
            if POWERSHELL.match(l):
                e = psintaxis(l)
                if e != "":
                    (avisos if e is None else rojo).append(f"{donde}: {'sin pwsh no se comprueba' if e is None else 'sintaxis de PowerShell rota →'} «{l.strip()[:50]}»")
                vistos.append(l)
                continue
            sh = bash()
            if sh and subprocess.run([sh, "-n", "-c", re.sub(r"<[^>]*>|\[[^\]]*\]", "X", l)], capture_output=True).returncode:
                rojo.append(f"{donde}: sintaxis rota → «{l.strip()[:50]}»")
            if PAGINA.match(l) and not SIN_PAGINA.search(l):
                malos.append(f"{donde}: «{l.strip()[:50]}» abre el paginador (less) y se traga la orden pegada detrás: git --no-pager … o un tope (-n 10), y di «si ves «:» abajo, pulsa q» (R02)")
            p = programa(l)
            antes = "\n".join([t for k, t in pags if k < n] + vistos + [txt.split(l)[0] if origen == "guía" else txt])
            comprueba = re.fullmatch(r"\S+\s+(-v|--version|-V|version)\b.*", re.sub(r"^\s*(sudo\s+)?", "", l).strip())
            fabrica = p not in LANZADORES and (shutil.which(p, path=FABRICA) or p in {"cd", "export", "echo", "printf", "source"}
                                               or os.name == "nt" and p in {"mkdir", "ls", "cat", "cp", "mv", "rm", "pwd", "curl", "tar"})   # ya vienen en PowerShell
            if p and not fabrica and not comprueba and not instalado(p, antes) and not re.search(rf"[Ss]i no existe la orden «?{re.escape(p)}\b", txt):
                que = " (en un Mac nuevo solo abre el instalador de Xcode)" if p in LANZADORES else ""
                (nuevos if que else rojo).append(f"{donde}: usa «{p}»{que} y nada anterior lo instala → «{l.strip()[:50]}»")
            avisos += [f"{donde}: hueco {h} sin explicar en su página" for h in re.findall(r"<[^>]+>|\[[A-ZÁÉÍÓÚÑ0-9 _-]{3,}\]", l) if txt.count(h) < 2]
            vistos.append(l)
    return malos + privados(pags), avisos + errores_citados(c, pags), len(vistos)

def clasificar(l, jaula, c):
    """(motivo para NO ejecutar, o «»; [órdenes a mirar con --help])."""
    if re.search(r"<[^<>]+>|\[[A-ZÁÉÍÓÚÑ0-9 _-]{3,}\]|…", l):
        return "tiene un hueco por rellenar", []
    if re.search(r"`|\$(?!(\{(HOME|PATH|TMPDIR|PWD)\}|(HOME|PATH|TMPDIR|PWD)\b|[\"')|\s]|$))|~[^/\s\"']", l):
        return "sustitución o variable que no se puede seguir", []
    lex = shlex.shlex(l, posix=True, punctuation_chars=True)
    lex.whitespace_split, lex.commenters = True, ""   # zsh -c no trata «a#b» como comentario
    try:
        partes = list(lex)
    except ValueError:
        return "comillas sin cerrar", []
    segmentos, destino, motivos = [[]], False, []
    for t in partes:
        if t in ("|", "||", "&&", ";"):
            segmentos.append([])
        elif t in (">", ">>", "<", ">&"):
            destino = True
        elif t and set(t) <= set("();<>|&"):
            motivos.append(f"operador «{t}»")
        else:
            v = re.sub(r"^(--?[\w-]+=|-[A-Za-z](?=[/~]))", "", t)
            if (v.startswith("/") and v != "/dev/null") or ".." in v.split("/"):
                motivos.append("ruta fuera de la carpeta temporal")
            if re.search(r"\.git/|\.local/bin/", t) and (destino or segmentos[-1][:1] in (["cp"], ["mv"])):
                motivos.append("escribe donde se guardan programas o ganchos")
            segmentos[-1] += [] if destino else [t]
            destino = False
    ayudas = [s for s in segmentos if s and s[0] in AYUDA]
    for p, *a in filter(None, segmentos):
        if p in AYUDA:
            motivos.append(f"«{p}» instala, se conecta o usa una cuenta")
        elif p == "git":
            while a[:1] in (["--no-pager"], ["-C"]):
                a = a[1 if a[0] == "--no-pager" else 2:]
            clave = [x for x in a[1:] if not x.startswith("-")][:1]
            if not a or a[0] not in GIT or (a[0] == "config" and clave not in ([], ["user.name"], ["user.email"], ["init.defaultBranch"])):
                motivos.append(f"«git {a[0] if a else ''}» no está en la lista (sale de la máquina o ejecuta otra cosa)")
        elif p in ("node", "python3"):
            if not (len(a) == 1 and a[0] in ("-v", "-V", "--version")):
                f = (c / a[0]).resolve() if a and not a[0].startswith("-") else None
                if not (f and f.is_file() and c in f.parents):
                    motivos.append("el fichero no está en el paquete del manual")
                elif not jaula:
                    motivos.append("sin sandbox-exec no se lanza código")
        elif p == "rm":
            if any(not x.startswith("-") and (x in (".", "./") or re.search(r"^[/~]|[$*?]|\.\.", x)) for x in a):
                motivos.append("rm de algo que no es un archivo de la carpeta temporal")
        elif p not in SEGURAS:
            motivos.append(f"«{p}» no está en la lista")
    return (motivos[0] if motivos else ""), ayudas

def lanzar(orden, cwd, env, tope=20):
    """Único sitio que ejecuta algo con --probar. Devuelve (código, salida)."""
    q = subprocess.Popen(orden, cwd=cwd, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace", start_new_session=True, encoding="utf-8")
    try:
        out = q.communicate(timeout=tope)[0]
        return q.returncode, out
    except subprocess.TimeoutExpired:
        os.killpg(q.pid, signal.SIGKILL)
        return "tiempo", q.communicate()[0]

def ayuda(s, cwd, env, jaula):
    """¿Existen la suborden y las opciones? Solo «programa [suborden] --help»; nunca los argumentos de la guía."""
    prog = shutil.which(s[0])
    if not prog:
        return f"{s[0]}: no se puede comprobar aquí (no está instalado)"
    sub = []
    for x in s[1:3] if s[0] in CON_SUB else []:
        if not re.fullmatch(r"[a-z][a-z-]*", x):
            break
        sub.append(x)
    env = dict(env, PATH=":".join([os.path.dirname(prog), os.path.dirname(shutil.which("node") or prog), FABRICA]))
    texto = lanzar(jaula + [prog, *sub, "--help"] + (["all"] if s[0] == "curl" else []), cwd, env, 90)[1]   # vercel sin red tarda ~45 s
    opciones = [o for x in s[1 + len(sub):] if re.match(r"--?[A-Za-z]", x) for o in ([x.split("=")[0]] if x[1] == "-" else ["-" + k for k in x[1:] if k.isalpha()])]
    faltan = [o for o in sub[:1] + opciones if not re.search(rf"(?<![\w-]){o}(?![\w-])", texto)]
    return f"🟡 {s[0]}: --help no nombra {', '.join(faltan)}" if faltan else f"--help: existe «{' '.join([s[0], *sub, *opciones])}»"

def probar(c):
    pags = paginas(gemelo(c))
    raiz = Path(tempfile.mkdtemp(prefix="ordenes-")).resolve()
    jaula = ["/usr/bin/sandbox-exec", "-p", f'(version 1)(allow default)(deny network*)(deny file-read* (subpath "{Path.home()}"))(deny file-write*)(allow file-write* (subpath "{raiz}") (literal "/dev/null"))']
    if subprocess.run(jaula + ["/usr/bin/true"], capture_output=True).returncode:
        jaula = []   # no se anida en otro sandbox: queda la lista blanca y no se lanza código
    lista = {}
    for n, t in pags:
        for l, origen in ordenes(t):
            l = re.sub(r"^\s*(\$\s+)?", "", l).strip()
            lista.setdefault((l, origen == "guía"), (n, t, l, origen, "\n".join(x for k, x in pags if k <= n)))
    filas, fallos, dudas = [], [], []
    def anota(l, donde, partida, rc, out):
        dos = " ⏎ ".join([x.strip() for x in out.split("\n") if x.strip()][:2])[:220]
        for a, b in ((str(raiz), "<tmp>"), (str(Path.home()), "~"), (socket.gethostname(), "<equipo>")):   # solo la salida: la orden va letra a letra
            dos = dos.replace(a, b)
        dos = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "<correo>", dos)
        filas.append("| `" + l.replace("|", "\\|") + f"` | {donde} | {partida} | {rc} | " + dos.replace("|", "\\|") + " |")
    partidas = ("vacía", "con git", "con cambios")
    for partida in partidas:
        base = raiz / partida
        casa, cwd, bin_ = base / "casa", base / "carpeta", base / "bin"
        for d in (casa, cwd, bin_, base / "tmp"):
            d.mkdir(parents=True)
        (casa / "testigo.txt").write_text("sigue aquí", encoding="utf-8")
        env = {"HOME": str(casa), "TMPDIR": str(base / "tmp"), "PATH": f"{bin_}:{FABRICA}", "LANG": "en_US.UTF-8", "CI": "1", "GIT_CONFIG_NOSYSTEM": "1", "GIT_TERMINAL_PROMPT": "0",
               "GIT_PAGER": "cat", "PAGER": "cat", "GIT_EDITOR": "false", "GIT_CEILING_DIRECTORIES": str(base), "HTTP_PROXY": "http://127.0.0.1:9", "HTTPS_PROXY": "http://127.0.0.1:9",
               "HOMEBREW_NO_AUTO_UPDATE": "1", "HOMEBREW_NO_ANALYTICS": "1", "NO_UPDATE_NOTIFIER": "1", "VERCEL_TELEMETRY_DISABLED": "1", "DISABLE_AUTOUPDATER": "1"}
        if partida != "vacía":
            (cwd / "leeme.txt").write_text("uno\n", encoding="utf-8")
            for a in (["init", "-q"], ["add", "."], ["commit", "-qm", "inicio"]):
                subprocess.run(["/usr/bin/git", "-c", "user.name=Prueba", "-c", "user.email=prueba@example.com", "-c", "init.defaultBranch=main", *a], cwd=cwd, env=env, capture_output=True, check=True)
        if partida == "con cambios":
            (cwd / "leeme.txt").write_text("dos\n", encoding="utf-8")
            (cwd / "nuevo.txt").write_text("sin guardar\n", encoding="utf-8")
        for n, t, l, origen, antes in lista.values():
            donde = f"pág. {n}" if origen == "guía" else origen
            win = POWERSHELL.match(l)
            motivo, ayudas = ("de Windows", []) if win else clasificar(l, jaula, c)
            if motivo:
                if partida == "vacía":
                    e = psintaxis(l) if win else None
                    notas = ["no hay pwsh" if e is None else e or "sintaxis correcta"] if win else [ayuda(s, base / "tmp", env, jaula) for s in ayudas]
                    dudas += [f"{donde}: «{l[:50]}» · {x}" for x in notas if x.startswith("🟡")]
                    anota(l, donde, "—", "no ejecutada", "\n".join([motivo, " · ".join(notas)]))
                continue
            for p in ("node", "npm", "git", "python3"):
                if instalado(p, antes) and shutil.which(p) and not (bin_ / p).exists():
                    (bin_ / p).symlink_to(shutil.which(p))
            for a in shlex.split(l)[1:] if programa(l) in ("node", "python3") else []:
                f = (c / a).resolve()
                if f.is_file() and c in f.parents:
                    (cwd / a).parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy(f, cwd / a)
            marca = base / "donde"
            marca.unlink(missing_ok=True)
            rc, out = lanzar(jaula + ["/bin/zsh", "-f", "-c", f"{l}\nrc=$?; pwd > {shlex.quote(str(marca))}; exit $rc"], cwd, env)
            cwd = Path(marca.read_text(encoding="utf-8").strip()) if marca.exists() else cwd
            anota(l, donde, partida, rc, out)
            vacio = rc == 1 and not out.strip() and re.search(r"(^|\|)\s*grep\b[^|]*$", re.sub(r"\"[^\"]*\"|'[^']*'", "X", l))   # grep sin nada que enseñar
            prosa = re.sub(r"(?ms)^[ \t]*```.*?^[ \t]*```", "", t)   # el aviso cuenta si está escrito, no en la propia orden
            avisado = re.search(r"Si no( sale|:|\*\*)", prosa) or any(len(x) >= 10 and x in prosa for y in out.split("\n")[:2] for x in y.split(": "))
            if rc != 0 and not vacio and not avisado:
                (dudas if origen == "mención" or origen == "encargo" and "not a git" in out else fallos).append(f"{donde} · {partida}: «{l[:50]}» sale con {rc}: {out.strip().split(chr(10))[0][:90]}")
    testigos = all((raiz / d / "casa" / "testigo.txt").exists() for d in partidas)
    md = "\n".join([MARCA, "# Prueba de las órdenes", "", "`env -i`, HOME y carpeta temporales, PATH de fábrica más lo que la guía instala antes; las órdenes van seguidas en cada punto de partida. "
                    + ("Además, sandbox-exec sin red." if jaula else "Sin sandbox-exec: no se ha lanzado código de node ni de python.") + f" Testigos en el HOME temporal: {'intactos' if testigos else 'FALTA ALGUNO'}.",
                    "", "| Orden | Dónde sale | Partida | Código | Dos primeras líneas |", "|---|---|---|---|---|", *filas, ""])
    hoja = c / "prueba-ordenes.md"
    if hoja.exists() and not hoja.read_text(encoding="utf-8").startswith(MARCA):
        k, guardada = 2, c / "prueba-ordenes-a-mano.md"
        while guardada.exists():
            k, guardada = k + 1, c / f"prueba-ordenes-a-mano-{k}.md"
        hoja.rename(guardada)
    hoja.write_text(md, encoding="utf-8")
    shutil.rmtree(raiz)
    return fallos + ([] if testigos else ["ha desaparecido un testigo del HOME temporal"]), dudas, len(lista)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    c, p = Path(sys.argv[1]).resolve(), "--probar" in sys.argv[2:]
    if p and not os.path.exists("/bin/zsh"):
        print("🟡 E2 · sin zsh (Windows): las órdenes se revisan, no se ejecutan.")
        p = False
    malos, avisos, total = (probar if p else revisar)(c)
    for marca_, lista_ in (("❌", malos), ("🟡", avisos)):
        for x in lista_:
            print(marca_, "E2 ·", x)
    print(f"{total} órdenes {'probadas o apuntadas' if p else 'revisadas'}: {len(malos)} ❌, {len(avisos)} 🟡")
    sys.exit(1 if malos else 0)
