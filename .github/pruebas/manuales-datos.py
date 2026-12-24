# Datos inventados para probar la cadena del juez sin juez. Uso: python manuales-datos.py copia|partes|choques ...
import json, shutil, sys, re
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]
que = sys.argv[1]
if que == "copia":  # el ejemplo, como si fuera un manual recién hecho (sin vueltas)
    de, a = Path(sys.argv[2]), Path(sys.argv[3])
    shutil.copytree(de, a, ignore=shutil.ignore_patterns("fallos-final*", "paginas-final*", "juez-*", "encargo-juez*", "arreglos-v*", "versiones", "vara*", ".exportado", ".marca-huella", "prueba-ordenes*.md", "*.web.html"))
    w = json.loads((a / "web.json").read_text(encoding="utf-8"))
    viejo = w["pdf"][:-4]
    w.update(id=a.name, numero=7, pdf=a.name + ".pdf", titulo="Señales y pedidos de Iñaki, año a año")
    (a / "web.json").write_text(json.dumps(w, ensure_ascii=False, indent=1), encoding="utf-8")
    for ext in (".pdf", ".md"):
        if (a / (viejo + ext)).exists():
            (a / (viejo + ext)).rename(a / (a.name + ext))
    print("copiado", a)
elif que == "ficha":  # lo que la skill manual-crear deja escrito en ficha.md y la copia del ejemplo no trae
    c = Path(sys.argv[2])
    sys.path.insert(0, str(Path.home() / ".claude/skills/manual-juez/scripts")); sys.dont_write_bytecode = True
    import aprender
    f = c / "ficha.md"; antes = f.read_text(encoding="utf-8") if f.exists() else ""
    antes = re.sub(r"(?ms)^## Tamaño.*?(?=^## |\Z)", "", antes)
    t = "\n\n## Casillas del juez\n" + "".join(f"- {k}: pág. 1\n" for k in sorted(aprender.rojas(c) - {"L1"}))
    t += "\n## Tamaño\na) decisiones: una\nb) pantallas: una\nc) no sabe: una cosa\nd) tropiezos: uno\nSalen 10 páginas porque el ejemplo las tiene.\n"
    f.write_text(antes + t, encoding="utf-8"); print("ficha completada")
elif que == "partes":  # lo que escribirían los jueces si todo pasara
    c = Path(sys.argv[2]); n = int(sys.argv[3])
    d = Path.home() / "Manuales" / "expedientes" / c.name / f"v{n}"
    v = json.loads((d / "vuelta.json").read_text(encoding="utf-8"))
    pags = json.loads((c / f"paginas-final{n}.json").read_text(encoding="utf-8"))["textos"]
    for j, suyas in v["jueces"].items():
        if j == "lector":
            x = []
            for i, q in enumerate(json.loads((c / "comprension.json").read_text(encoding="utf-8")), 1):
                p = q["paginas"][0]
                x.append({"n": i, "pagina": p, "cita": " ".join(re.findall(r"\w+", pags[p - 1])[:5]), "respuesta": "está ahí"})
        else:
            x = {"casillas": [{"casilla": k, "veredicto": "PASA", "critica": "bien"} for k in suyas], "fallos": [], "dudas": [], "paginas": {str(p): "página leída" for p in range(1, v["paginas"] + 1)}}
        (d / f"parte-{j}.json").write_text(json.dumps(x, ensure_ascii=False), encoding="utf-8")
        print("parte", j, len(suyas))
