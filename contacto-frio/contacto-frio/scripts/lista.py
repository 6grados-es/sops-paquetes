#!/usr/bin/env python3
"""Tu lista de contacto en frío: a quién, por dónde y cuándo.

No envía nada, no llama a nadie y no busca datos por su cuenta: solo lee y escribe
tu archivo lista.csv y dice qué canal está permitido y a quién le toca hoy.

  lista.py nueva CARPETA
  lista.py anade CARPETA "Nombre del negocio" --tipo empresa|autonomo|particular [--donde X] [--visto X] [--regalo X] [--telefono X] [--nota X]
  lista.py nota CARPETA ID "de dónde salió el dato"
  lista.py robinson CARPETA ID no-esta|esta     (solo autónomos y particulares)
  lista.py canales CARPETA [ID]
  lista.py toca CARPETA [--hoy AAAA-MM-DD]
  lista.py apunta CARPETA ID RESULTADO [--canal visita|llamada|carta|whatsapp|correo] [--para whatsapp|correo|llamada] [--nota X] [--hoy AAAA-MM-DD]
  lista.py panel CARPETA [--hoy AAAA-MM-DD]

RESULTADO: no-estaba, sin-respuesta, hablamos, permiso, cita, cliente, no
"""
import argparse, csv, datetime as dt, html, os, sys

CAMPOS = ["id", "negocio", "tipo", "donde", "visto", "regalo", "telefono", "robinson", "permiso",
          "cliente_antes", "estado", "intentos", "ultimo", "proximo", "nota"]
TIPOS = ("empresa", "autonomo", "particular")
ESCRITOS = ("whatsapp", "correo")
PERMISOS = ESCRITOS + ("llamada",)  # el permiso vale para lo que autorizó, no para todo
RESULTADOS = ("no-estaba", "sin-respuesta", "hablamos", "permiso", "cita", "cliente", "no")
# Días de espera antes del intento siguiente (decisión nuestra, no la marca la ley).
ESPERA = {1: 3, 2: 7}
MAX_INTENTOS = 3
DESCANSO = 120  # días; Hormozi propone volver a la lista a los 3-6 meses


def ruta(carpeta):
    return os.path.join(os.path.expanduser(carpeta), "lista.csv")


def leer(carpeta):
    if not os.path.exists(ruta(carpeta)):
        sys.exit("No encuentro lista.csv en esa carpeta. Créala con: lista.py nueva CARPETA")
    with open(ruta(carpeta), newline="", encoding="utf-8-sig") as f:
        muestra = f.read(2000)
        f.seek(0)
        sep = ";" if muestra.split("\n")[0].count(";") > muestra.split("\n")[0].count(",") else ","
        filas = []
        for fila in csv.DictReader(f, delimiter=sep):
            filas.append({c: (fila.get(c) or "").strip() for c in CAMPOS})
    # Lo escrito a mano en una hoja de cálculo suele venir sin número: se le pone el siguiente libre.
    filas = [f for f in filas if f["negocio"]]
    usados = [int(f["id"]) for f in filas if f["id"].isdigit()]
    n = max(usados + [0])
    for f in filas:
        if not f["id"].isdigit():
            n += 1
            f["id"] = str(n)
    return filas


def guardar(carpeta, filas):
    tmp = ruta(carpeta) + ".nuevo"
    with open(tmp, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=CAMPOS)
        w.writeheader()
        w.writerows(filas)
    os.replace(tmp, ruta(carpeta))


def fecha(t):
    try:
        return dt.date.fromisoformat(t)
    except (ValueError, TypeError):
        return None


def permisos(f):
    """Los permisos apuntados, por canal: {"whatsapp": "whatsapp 2026-01-15 Marta, en la puerta"}.
    Un «sí» suelto no dice para qué canal es, así que no vale como permiso."""
    r = {}
    for t in (x.strip() for x in f["permiso"].split(" | ")):
        if t and t.split()[0].lower() in PERMISOS:
            r.setdefault(t.split()[0].lower(), t)
    return r


def canales(f):
    """Devuelve {canal: (permitido, motivo)} según references/ley.md."""
    tipo = f["tipo"].lower()
    if f["estado"] == "no":
        return {c: (False, "dijo que no: no se le vuelve a contactar") for c in
                ("visita", "llamada", "carta", "whatsapp", "correo")}
    dados = permisos(f)
    llama = "llamada" in dados
    antes = f["cliente_antes"].lower() in ("si", "sí")
    r = {}
    for c in ESCRITOS:
        if c in dados:
            r[c] = (True, "te dio permiso: " + dados[c])
        elif antes:
            r[c] = (True, "ya es cliente: solo cosas parecidas a las que compró, y con forma de darse de baja")
        else:
            r[c] = (False, "sin permiso no (art. 21 LSSI), tampoco para pedirlo")
    if tipo == "particular":
        r["llamada"] = (llama, "a un particular, solo si te dio permiso para llamarle; di de dónde sacaste el teléfono")
        r["visita"] = (False, "esta guía no va de ir a casas de particulares")
        mirada = f["robinson"].lower() in ("no-esta", "no esta")
        r["carta"] = (mirada, "dile de dónde sacaste su dirección y cómo decirte que no" +
                      ("" if mirada else " (está en la Lista Robinson)" if f["robinson"].lower() == "esta" else " (antes, mira la Lista Robinson y apúntalo)"))
        return r
    if tipo == "autonomo" and f["robinson"].lower() in ("", "sin mirar"):
        aviso = " (antes, mira la Lista Robinson y apúntalo)"
        listo = False
    elif tipo == "autonomo" and f["robinson"].lower() == "esta":
        aviso = " (está en la Lista Robinson)"
        listo = False
    else:
        aviso, listo = "", True
    r["visita"] = (True, "ve en horario de trabajo y vete si te lo piden")
    if llama:
        aviso_llamada, puede = " (te dio permiso: " + dados["llamada"] + ")", True
    else:
        aviso_llamada, puede = aviso, listo
    r["llamada"] = (puede, "número del negocio, di quién eres, de dónde sacaste el teléfono y cómo decirte que no" + aviso_llamada)
    r["carta"] = (listo, "di quién eres, de dónde sacaste el dato y cómo decirte que no" + aviso)
    return r


def por_id(filas, ident):
    for f in filas:
        if f["id"] == str(ident):
            return f
    sys.exit(f"No hay ninguna fila con el número {ident}.")


def toca(filas, hoy):
    orden = []
    for f in filas:
        if f["estado"] in ("no", "cliente", "cita"):
            continue
        p = fecha(f["proximo"])
        if p and p > hoy:
            continue
        c = canales(f)
        hechos = int(f["intentos"]) if f["intentos"].isdigit() else 0
        dados = permisos(f)
        if dados:
            via = next(iter(dados))
        elif hechos == 1 and c["llamada"][0]:
            via = "llamada"
        elif hechos == 2 and c["carta"][0]:
            via = "carta"
        elif c["visita"][0]:
            via = "visita"
        else:
            via = "carta"
        orden.append((f, via, c[via]))
    return orden


def cmd_nueva(a):
    d = os.path.expanduser(a.carpeta)
    os.makedirs(d, exist_ok=True)
    if os.path.exists(ruta(a.carpeta)):
        print("Ya había una lista.csv: no la toco.")
        return
    guardar(a.carpeta, [])
    print("Lista creada en", ruta(a.carpeta))


def cmd_anade(a):
    filas = leer(a.carpeta)
    if any(f["negocio"].lower() == a.negocio.lower() and f["donde"].lower() == a.donde.lower() for f in filas):
        sys.exit("Ese negocio ya está en la lista.")
    n = max([int(f["id"] or 0) for f in filas] + [0]) + 1
    filas.append(dict({c: "" for c in CAMPOS}, id=str(n), negocio=a.negocio, tipo=a.tipo,
                      donde=a.donde, visto=a.visto, regalo=a.regalo, telefono=a.telefono, nota=a.nota,
                      estado="nuevo", intentos="0"))
    guardar(a.carpeta, filas)
    print(f"Añadido con el número {n}.")


def junta(antes, nueva):
    """Las notas se suman: así no se pierde de dónde salió el dato."""
    return antes if not nueva or nueva in antes else " · ".join(x for x in (antes, nueva) if x)


def cmd_nota(a):
    filas = leer(a.carpeta)
    f = por_id(filas, a.id)
    f["nota"] = junta(f["nota"], a.texto)
    guardar(a.carpeta, filas)
    print("Apuntado.")


def cmd_robinson(a):
    filas = leer(a.carpeta)
    f = por_id(filas, a.id)
    f["robinson"] = a.resultado
    guardar(a.carpeta, filas)
    print("Apuntado." if a.resultado == "no-esta" else "Apuntado. Sin su permiso, ni llamada ni carta: solo en persona.")


def cmd_canales(a):
    filas = leer(a.carpeta)
    for f in ([por_id(filas, a.id)] if a.id else filas):
        print(f"{f['id']}. {f['negocio']} ({f['tipo']})")
        for c, (ok, m) in canales(f).items():
            print(f"   {'SÍ' if ok else 'NO'}  {c:9} {m}")


def cmd_toca(a):
    lista = toca(leer(a.carpeta), fecha(a.hoy) or dt.date.today())
    if not lista:
        print("Hoy no le toca a nadie. Añade negocios nuevos a la lista.")
    for f, via, (ok, m) in lista:
        print(f"{f['id']}. {f['negocio']}: {via if ok else 'ESPERA'} · {m}")
        if f["permiso"] and not permisos(f):
            print(f"   Pone permiso, pero no para qué: pregúntalo y apúntalo con: lista.py apunta CARPETA {f['id']} permiso --para whatsapp --nota \"quién y dónde\"")
        if ok and via == "llamada" and not f["nota"]:
            print(f"   Antes de llamar, apunta de dónde salió el teléfono: lista.py nota CARPETA {f['id']} \"de su web\"")


def cmd_apunta(a):
    filas = leer(a.carpeta)
    f = por_id(filas, a.id)
    hoy = fecha(a.hoy) or dt.date.today()
    if f["estado"] == "no":
        sys.exit("Esta persona dijo que no. No se apunta nada más ni se le vuelve a contactar.")
    if a.canal:
        ok, m = canales(f)[a.canal]
        if not ok:
            print(f"AVISO: {a.canal} no estaba permitido ({m}). Lo apunto para que quede constancia.")
    n = (int(f["intentos"]) if f["intentos"].isdigit() else 0) + 1
    f["intentos"], f["ultimo"] = str(n), hoy.isoformat()
    if a.nota:
        f["nota"] = junta(f["nota"], a.nota)
    r = a.resultado
    if r == "no":
        f["estado"], f["proximo"], f["permiso"] = "no", "", ""
        print("Apuntado. Sale de la lista para siempre.")
    elif r == "permiso":
        if not a.nota or not a.para:
            sys.exit("Para apuntar un permiso di por dónde y quién te lo dio: --para whatsapp --nota \"Marta, en la puerta\"")
        dados = permisos(f)
        dados.pop(a.para, None)  # el nuevo va delante y los de otros canales se quedan
        nuevo = f"{a.para} {hoy.isoformat()} {a.nota.replace('|', '/')}"
        f["estado"], f["permiso"], f["proximo"] = "permiso", " | ".join([nuevo] + list(dados.values())), hoy.isoformat()
        print("Permiso apuntado. Hoy mismo le mandas lo prometido.")
    elif r in ("cita", "cliente"):
        f["estado"], f["proximo"] = r, ""
        print("Apuntado. Bien.")
    else:
        f["estado"] = "en marcha"
        if n >= MAX_INTENTOS:
            f["proximo"], f["intentos"] = (hoy + dt.timedelta(days=DESCANSO)).isoformat(), "0"
            print(f"Tercer intento: a descansar. Vuelve el {f['proximo']}.")
        else:
            f["proximo"] = (hoy + dt.timedelta(days=ESPERA.get(n, 7))).isoformat()
            print(f"Apuntado. Siguiente intento el {f['proximo']}.")
    guardar(a.carpeta, filas)


def cmd_panel(a):
    filas = leer(a.carpeta)
    hoy = fecha(a.hoy) or dt.date.today()
    hoy_ids = {f["id"]: via for f, via, (ok, _) in toca(filas, hoy) if ok}
    cols = [("Hoy", lambda f: f["id"] in hoy_ids),
            ("Esperando", lambda f: f["id"] not in hoy_ids and f["estado"] in ("nuevo", "en marcha", "permiso", "")),
            ("Conversación", lambda f: f["estado"] in ("cita", "cliente")),
            ("Dijo que no", lambda f: f["estado"] == "no")]
    e = html.escape
    bloques = ""
    for titulo, cond in cols:
        dentro = [f for f in filas if cond(f)]
        cartas = ""
        for f in dentro:
            if titulo == "Hoy":
                sub = "toca " + hoy_ids[f["id"]]
            elif f["proximo"]:
                sub = "vuelve el " + "/".join(reversed(f["proximo"].split("-")[1:]))
            elif f["estado"] == "nuevo":
                sub = "mira la Lista Robinson"
            else:
                sub = f["estado"]
            cartas += (f"<div class='c'><b>{e(f['negocio'])}</b><span>{e(f['visto'])}</span>"
                       f"<i>{e(sub)}</i></div>")
        bloques += f"<section><h2>{titulo} <em>{len(dentro)}</em></h2>{cartas}</section>"
    pag = ("<!doctype html><meta charset='utf-8'><title>Mi lista</title><style>"
           "body{font-family:system-ui,sans-serif;margin:24px;color:#121012}h1{margin:0 0 16px}"
           "main{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}h2{font-size:17px;border-bottom:3px solid #121012}"
           "section:first-child h2{border-color:#d8121b}em{float:right;font-style:normal;color:#d8121b}"
           ".c{border:1.5px solid #121012;border-radius:10px;padding:10px;margin-bottom:10px}"
           ".c span{display:block;font-size:13px;color:#6e6668}.c i{display:block;font-size:13px;margin-top:6px;"
           "color:#d8121b;font-style:normal;font-weight:600}</style>"
           f"<h1>Mi lista · {hoy.strftime('%d/%m')}</h1><main>{bloques}</main>")
    destino = os.path.join(os.path.expanduser(a.carpeta), "panel.html")
    with open(destino, "w", encoding="utf-8") as fh:
        fh.write(pag)
    print("Panel escrito en", destino)


def main():
    p = argparse.ArgumentParser(description="Tu lista de contacto en frío. No envía nada.")
    s = p.add_subparsers(dest="orden", required=True)
    x = s.add_parser("nueva"); x.add_argument("carpeta"); x.set_defaults(f=cmd_nueva)
    x = s.add_parser("anade"); x.add_argument("carpeta"); x.add_argument("negocio")
    x.add_argument("--tipo", required=True, choices=TIPOS)
    for o in ("donde", "visto", "regalo", "telefono", "nota"):
        x.add_argument("--" + o, default="")
    x.set_defaults(f=cmd_anade)
    x = s.add_parser("nota"); x.add_argument("carpeta"); x.add_argument("id"); x.add_argument("texto"); x.set_defaults(f=cmd_nota)
    x = s.add_parser("robinson"); x.add_argument("carpeta"); x.add_argument("id")
    x.add_argument("resultado", choices=("no-esta", "esta")); x.set_defaults(f=cmd_robinson)
    x = s.add_parser("canales"); x.add_argument("carpeta"); x.add_argument("id", nargs="?"); x.set_defaults(f=cmd_canales)
    x = s.add_parser("toca"); x.add_argument("carpeta"); x.add_argument("--hoy", default=""); x.set_defaults(f=cmd_toca)
    x = s.add_parser("apunta"); x.add_argument("carpeta"); x.add_argument("id")
    x.add_argument("resultado", choices=RESULTADOS)
    x.add_argument("--canal", choices=("visita", "llamada", "carta", "whatsapp", "correo"))
    x.add_argument("--para", choices=PERMISOS); x.add_argument("--nota", default=""); x.add_argument("--hoy", default=""); x.set_defaults(f=cmd_apunta)
    x = s.add_parser("panel"); x.add_argument("carpeta"); x.add_argument("--hoy", default=""); x.set_defaults(f=cmd_panel)
    a = p.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
