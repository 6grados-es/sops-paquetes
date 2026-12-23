#!/usr/bin/env python3
"""Mira en el BOE si el artículo 21 de la LSSI sigue como el día que se hizo este paquete."""
import hashlib, html, json, os, re, sys, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))


def articulo():
    url = "https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758"
    pagina = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "comprobar-ley"}), timeout=30).read().decode("utf-8")
    ini, fin = pagina.find('id="a21"'), pagina.find('id="a22"')
    if ini < 0 or fin < ini:
        sys.exit("No encuentro el artículo 21 en la página del BOE: míralo a mano. " + url)
    texto = " ".join(html.unescape(re.sub("<[^>]+>", " ", pagina[pagina.find(">", ini) + 1:pagina.rfind("<", ini, fin)])).split())
    return hashlib.sha256(texto.encode()).hexdigest()


def main():
    ruta = os.path.join(AQUI, "ley.json")
    with open(ruta, encoding="utf-8") as f:
        origen = json.load(f)
    try:
        ahora = articulo()
    except OSError as e:
        sys.exit(f"No he podido abrir el BOE ({e}). Prueba otra vez con internet.")
    if "--fijar" in sys.argv:
        origen["ley"]["sha256"] = ahora
        with open(ruta, "w", encoding="utf-8") as f:
            json.dump(origen, f, ensure_ascii=False, indent=2)
        print("Guardado.")
    elif ahora == origen["ley"]["sha256"]:
        print("El artículo 21 sigue igual que el", origen["fecha"] + ".")
    else:
        sys.exit("El artículo 21 ha CAMBIADO desde el " + origen["fecha"] + ". No mandes nada hasta leerlo.")


if __name__ == "__main__":
    main()
