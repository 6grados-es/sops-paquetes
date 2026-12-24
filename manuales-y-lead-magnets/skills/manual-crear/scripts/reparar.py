#!/usr/bin/env python3
"""reparar.py · escribe el encargo del que repara un manual tras un ARREGLAR del juez.

  reparar.py <carpeta>
  reparar.py <carpeta> --sin-juez              el manual está en PARAR y el dueño quiere lo que queda arreglado sin otra vuelta
  reparar.py <carpeta> --ademas <fichero.md>   añade un texto ya escrito, que se copia tal cual. Se arregla solo lo que
bloquea: reescribir lo que ya pasaba trae fallos nuevos."""
import json, sys
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

CREAR = Path(__file__).resolve().parent.parent
JUEZ = CREAR.parent / "manual-juez"
sys.path.insert(0, str(JUEZ / "scripts")); sys.dont_write_bytecode = True
import aprender, vuelta

a = sys.argv[1:]
sin_juez, ademas = "--sin-juez" in a, ""
if sin_juez:
    a.remove("--sin-juez")
if "--ademas" in a:
    i = a.index("--ademas")
    ademas = Path(a[i + 1]).read_text(encoding="utf-8").strip()
    del a[i:i + 2]
if len(a) != 1 or a[0].startswith("-"):
    sys.exit(__doc__)
c = Path(a[0]).resolve()
n = max([int(f.stem.split("final")[1]) for f in c.glob("fallos-final*.json")] + [0])
if not n:
    sys.exit("Este manual no tiene ninguna vuelta del juez: no hay nada que reparar.")
if p := aprender.sin_terminar(c, n):
    sys.exit(f"NO SE REPARA: {p}.")
estado, frase, _ = vuelta.decidir(c)
if estado == "ENTREGAR" or (estado == "PARAR") != sin_juez:
    sys.exit(f"NO SE REPARA: {frase}" + (" --sin-juez es solo para un manual parado." if sin_juez else ""))
F = aprender.fallos(c / f"fallos-final{n}.json")
lista = aprender.bloquean(c, F)
if not lista:
    sys.exit(f"La vuelta {n} no tiene nada que bloquee con su vara: pásale otra vuelta al juez.")
avisos = ", ".join(sorted({x["casilla"] for x in F if x not in lista})) or "ninguno"
filas = "\n".join(f"{i}. **{x['id']} · {x['casilla']} · págs. {', '.join(map(str, x['paginas']))}.** {x['fallo']}\n   - Causa: {x.get('causa', '')}\n   - Arreglo del juez: {x.get('arreglo', '')}"
                  for i, x in enumerate(lista, 1))
v, m, pdf, web = c / "vara", n + 1, c / json.loads((c / "web.json").read_text(encoding="utf-8"))["pdf"], vuelta.en_web(c)
medir = f" y `node {vuelta.guion(c, 'medir.js')} {vuelta.html_de(c)} {pdf} {c}/juez-guion.json` hasta «PASA EL GUION»"
rehacer, repasar, que = (
    (f"saca la web (`python3 \"{CREAR}/scripts/web.py\" \"{c}\" --sin-pdf`) y su gemelo `.md`. No imprimas: el PDF sale al final", "", "Compara el gemelo nuevo con el de `versiones/` y mira en la web, en ordenador y en móvil, cada lámina (la «página» de la lista) que ha cambiado") if web
    else ("vuelve a sacar el PDF y su gemelo `.md`", medir, "Compara el texto nuevo con el de `versiones/` (`pdftotext`) y mira impresa cada página que ha cambiado"))
final = ("Aquí no hay juez detrás: el dueño ha decidido publicarlo «Sin aprobar». Lo que no puedas arreglar con algo que hayas comprobado se queda «SIN ARREGLAR» con su motivo, y ninguna página cambia de número."
         if sin_juez else "Después lo mira un juez nuevo: comprueba esta lista y busca fallos en las páginas que hayas cambiado.")

t = f"""# Reparar {c.name} tras la vuelta {n} del juez

Escribe en español de España. Arreglas esta lista de un manual que no has escrito, y nada más. {final}

Carpeta: `{c}`
Léelo antes, en uno o dos mensajes: `juez-documento-final{n}.md` de esa carpeta, las casillas de este manual (`{v}/paginas.md` y `documento.md`), sus reglas (`{v}/reglas.md`) y `{CREAR}/references/construir.md`.

## Lo que bloquea
{filas}

Parte cada fallo en sus frases y arréglalas todas: si queda una, el fallo sigue abierto.

## Cómo se arregla
- **La causa, en todo el manual.** Busca lo mismo en las demás páginas, en los textos de los dibujos y en el encargo. Un nombre, una cifra o un orden que cambias tiene que dar 0 en su forma vieja.
- **El arreglo más pequeño.** Si basta con recortar lo que se promete, se recorta. No abras una página, una herramienta ni una ruta nuevas, y no quites Mac ni Windows.
- **Lo que añades cumple lo mismo que el resto**, y es donde nacen los fallos nuevos: una orden nueva se prueba en una carpeta vacía y dice qué debe salir; una «pág. N» se abre para ver que esa página lo cuenta; un dato nuevo lleva su fuente en `afirmaciones.json`; lo no probado va a `notas-para-el-dueno.md`, no al manual.
- **Lo demás se queda como está**, también estos avisos: {avisos}. Tu arreglo no puede empeorar una página: si añades texto a una cargada, quita otro tanto.
- El encargo del PDF es el de `encargo.txt`, su único original: si hay que cambiarlo, se cambia ahí y en la página.
- Las dudas del juez para el dueño, los enlaces y las descargas no los decides tú: apúntalo como «espera al dueño».
{f'''
## Además, este añadido
Copia el texto tal cual; en `arreglos-v{m}.md` va con el id A1.

{ademas}
''' if ademas else ''}
## Antes de acabar
1. Cambia la fuente del manual y {rehacer}. Trabaja solo en esa carpeta y en una temporal (`mktemp -d "$TMPDIR/manXXXXXX"`).
2. `python3 \"{vuelta.guion(c, 'ordenes.py')}\" \"{c}\"{' --probar' if (c / 'afirmaciones.json').exists() else ''}` sin ❌{repasar}.
3. {que}, como si te llegara suelta.
4. `arreglos-v{m}.md`: una línea por fallo, empezando por su id, con la página y la frase nueva copiada («SIN ARREGLAR» y por qué, si no se puede). Al final, `Páginas tocadas:` con **todas** las que han cambiado y el motivo de cada una (`pág. 5: …`): una página cambiada que no esté ahí frena la vuelta.

No publiques, no hagas commit y no llames al juez. Nada de nombres de clientes, claves ni teléfonos.
En tu respuesta, una línea por fallo: id, página y qué dice ahora.
"""
out = c / f"encargo-reparar-v{m}.md"
out.write_text(t, encoding="utf-8")
print(f"{len(lista)} fallos que bloquean; avisos sin tocar: {avisos}.\nLanza un subagente nuevo (general-purpose, Sonnet) con: «Sigue al pie de la letra `{out}`»")
