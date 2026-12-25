#!/usr/bin/env python3
"""Diagramas con tu marca para los manuales, dibujados con tus datos.

  python3 diagramas.py                      lista los tipos y para qué vale cada uno
  python3 diagramas.py muestra <carpeta>    pinta todos con datos inventados (muestra.html)
  python3 diagramas.py <tipo> <datos.json>  escribe el <svg> por la salida, para pegarlo en la página

Desde construir.py:  from diagramas import curva;  html = curva(puntos=[...])

Cada función devuelve un <svg> suelto que usa las variables de marca.css. Coloca y centra sola, y se
niega (ValueError) si un texto no cabe: se acorta el texto, no la letra. Hay carretera y secuencia
para no contar todo en columnas 1-2-3-4.
"""
import html, json, sys
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

NEGRO, ROJO, GRIS = 'var(--tinta,#1c2430)', 'var(--acento,#0f6b6b)', 'var(--gris,#646b75)'
SUAVE, LINEA, PAPEL, ROSA = 'var(--suave,#eef4f3)', 'var(--linea,#d9e0e2)', 'var(--papel,#fff)', 'var(--suave,#eef4f3)'
TIT, TXT = "var(--f-tit,'Fraunces',serif)", "var(--f-txt,'Inter',sans-serif)"


def ancho(s, px, tit=True):
    """Ancho aproximado de un texto, un poco por arriba para que nunca se corte."""
    finos, gordos = set("iIljtfr.,:;'|!()[] "), set('mMwWÑ@%')
    return sum(.34 if c in finos else .9 if c in gordos else .68 if c.isupper() else .59 for c in s) * px * (1.02 if tit else .97)


def partir(s, w, px, tope=2, tit=True):
    if '\n' in s: lineas = s.split('\n')
    else:
        lineas = ['']
        for p in s.split():
            prueba = (lineas[-1] + ' ' + p).strip()
            if ancho(prueba, px, tit) <= w or not lineas[-1]: lineas[-1] = prueba
            else: lineas.append(p)
    if len(lineas) > tope or any(ancho(l, px, tit) > w for l in lineas):
        raise ValueError(f'No cabe «{s}»: {tope} línea(s) de {w:.0f} px a {px} px. Acórtalo.')
    return lineas


def t(x, y, s, px=13, color=NEGRO, peso=600, a='middle', w=None, tope=2, medio=True, cursiva=False):
    """Texto centrado en (x, y); si `medio` es False, y es la línea base de la primera línea."""
    tit = peso >= 600
    L = partir(s, w, px, tope, tit) if w else s.split('\n')
    alto = px * 1.2
    y0 = y - (len(L) - 1) * alto / 2 + px * .35 if medio else y
    est = f'font:{"italic " if cursiva else ""}{peso} {px}px {TIT if tit else TXT};fill:{color}'
    return ''.join(f'<text x="{x:.1f}" y="{y0 + i * alto:.1f}" text-anchor="{a}" style="{est}">{html.escape(l)}</text>' for i, l in enumerate(L))


def caja(x, y, w, h, tipo='', r=8):
    f, s, g, d = {'': (PAPEL, NEGRO, 1.4, ''), 'negra': (NEGRO, NEGRO, 1.4, ''), 'clave': (ROSA, ROJO, 1.6, ''),
                  'falta': (PAPEL, ROJO, 1.6, '5 4'), 'suave': (SUAVE, LINEA, 1.2, '')}[tipo]
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" style="fill:{f};stroke:{s};stroke-width:{g};stroke-dasharray:{d or "none"}"/>'


def linea(d, g=2.6, color=NEGRO, trazos=''):
    return f'<path d="{d}" style="fill:none;stroke:{color};stroke-width:{g};stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:{trazos or "none"}"/>'


def punto(x, y, r=6, fondo=NEGRO, borde=None):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" style="fill:{fondo};stroke:{borde or fondo};stroke-width:2"/>'


def flecha(x1, y1, x2, y2, color=NEGRO, g=2.2):
    import math
    a = math.atan2(y2 - y1, x2 - x1); p = lambda k, d: (x2 - 10 * math.cos(a) + k * d * math.sin(a), y2 - 10 * math.sin(a) - k * d * math.cos(a))
    (ax, ay), (bx, by) = p(1, 5.5), p(-1, 5.5)
    return linea(f'M{x1:.1f} {y1:.1f} L{x2 - 9 * math.cos(a):.1f} {y2 - 9 * math.sin(a):.1f}', g, color) + \
        f'<polygon points="{x2:.1f},{y2:.1f} {ax:.1f},{ay:.1f} {bx:.1f},{by:.1f}" style="fill:{color}"/>'


def svg(w, h, que, cuerpo, pieza, y=0):
    return f'<svg viewBox="-12 {y - 6:.0f} {w + 24} {h - y + 12:.0f}" width="100%" data-pieza="{pieza}" role="img" aria-label="{html.escape(que, quote=True)}" xmlns="http://www.w3.org/2000/svg">{cuerpo}</svg>'


def rotulo(x, y, s, color=NEGRO, a='start'):
    return f'<text x="{x}" y="{y}" text-anchor="{a}" style="font:700 10.5px {TXT};letter-spacing:.1em;fill:{color}">{html.escape(s.upper())}</text>'


# ---------- Del recorrido del cliente ----------

def caminos(entradas, centro, sub='', paradas=(), que='Muchos caminos llegan a un solo sitio'):
    """Varias entradas confluyen en un centro y de ahí sale una sola línea con paradas.
    entradas: [[título, debajo]] (2 a 4) · paradas: [[número o letra, rótulo, 'clave'|'falta'|'']] (hasta 4)"""
    W, n = 720, len(entradas); paso = 76; H = max(n * paso + 10, 190); yc = H / 2; ys = [yc + (i - (n - 1) / 2) * paso for i in range(n)]
    cx, cw = 238, 150; o = ''
    for y in ys: o += linea(f'M140 {y:.1f} C 195 {y:.1f}, 190 {yc:.1f}, {cx} {yc:.1f}')
    for (a, b), y in zip(entradas, ys): o += caja(2, y - 27, 138, 54) + t(71, y - 8, a, 13.5, w=126, tope=1) + t(71, y + 11, b, 11, GRIS, 400, w=128, tope=1)
    fin = 700 if paradas else cx + cw
    if paradas: o += linea(f'M{cx + cw} {yc} H{fin}')
    o += caja(cx, yc - 48, cw, 96, 'negra', 12) + t(cx + cw / 2, yc - (10 if sub else 0), centro, 18, PAPEL, w=cw - 14) + (t(cx + cw / 2, yc + 27, sub, 11.5, PAPEL, 400, w=cw - 14, tope=1) if sub else '')
    k = len(paradas); sep = (700 - 24 - (cx + cw + 52)) / max(k - 1, 1)
    for i, (num, rot, tipo) in enumerate(paradas):
        x = cx + cw + 52 + i * sep; f = {'clave': ROJO, 'falta': PAPEL}.get(tipo, NEGRO)
        o += punto(x, yc, 16, f, ROJO if tipo else NEGRO) + t(x, yc, str(num), 12.5, ROJO if tipo == 'falta' else PAPEL) + t(x, yc + (43 if i % 2 else -43), rot, 12, w=min(sep * 2 - 14, 120) if k > 1 else 120)
    return svg(W, H, que, o, 'arquitectura')


def curva(puntos, eje='neutro', que='Cómo cambia, momento a momento'):
    """Una línea que sube y baja, con la frase de cada momento.
    puntos: [[momento, altura de -1 a 1, frase, 'mal'|'supuesto'|'']] (4 a 7)"""
    W, L, R, y0 = 720, 62, 658, 150; n = len(puntos); sep = (R - L) / (n - 1)
    P = [(L + i * sep, y0 - p[1] * 78) for i, p in enumerate(puntos)]
    o = linea(f'M{L - 40} {y0} H{R + 40}', 1, GRIS, '4 4') + f'<text x="{L - 40}" y="{y0 - 6}" style="font:400 10.5px {TXT};fill:{GRIS}">{html.escape(eje)}</text>'
    for i in range(n - 1):
        sup = puntos[i + 1][3] == 'supuesto'; o += linea(f'M{P[i][0]:.1f} {P[i][1]:.1f} L{P[i+1][0]:.1f} {P[i+1][1]:.1f}', 2.8, GRIS if sup else NEGRO, '6 6' if sup else '')
    arr, aba = y0, y0
    for (m, v, fr, tipo), (x, y) in zip(puntos, P):
        arr, aba = min(arr, y - 10), max(aba, y + 10)
        o += punto(x, y, 6.5, ROJO if tipo == 'mal' else PAPEL if tipo == 'supuesto' else NEGRO, GRIS if tipo == 'supuesto' else None)
        if fr:
            LL = partir(fr, sep * 1.02, 12, 3); arriba = v >= 0
            yy = y - 16 - (len(LL) - 1) * 14.4 if arriba else y + 24
            o += t(x, yy, '\n'.join(LL), 12, ROJO if tipo == 'mal' else NEGRO, 600, medio=False)
            arr, aba = min(arr, yy - 12), max(aba, yy + (len(LL) - 1) * 14.4)
    o += linea(f'M{L - 40} {aba + 20:.1f} H{R + 40}', 1, LINEA)
    for (m, *_), (x, y) in zip(puntos, P): o += t(x, aba + 42, m, 12, NEGRO, w=sep - 8)
    return svg(W, aba + 58, que, o, 'linea-tiempo', arr)


def plano(etapas, filas, corte=None, que='Qué pasa en cada etapa, delante y por detrás'):
    """Etapas en columnas y quién hace qué en filas; una raya roja separa lo que se ve de lo que no.
    etapas: [título] (3 a 6), con '*' delante la etapa que manda · filas: [[rótulo, [texto por etapa]]] · corte: [tras qué fila, letrero]"""
    W, izq = 720, 92; n = len(etapas); g = 8; cw = (W - izq - g * (n - 1)) / n; X = [izq + i * (cw + g) for i in range(n)]
    o, y = '', 4
    for i, e in enumerate(etapas):
        neg = e.startswith('*'); e = e.lstrip('*')
        o += caja(X[i], y, cw, 72, 'negra' if neg else '') + punto(X[i] + cw / 2, y + 18, 10, PAPEL if neg else NEGRO) + t(X[i] + cw / 2, y + 18, str(i + 1), 11.5, NEGRO if neg else PAPEL) + t(X[i] + cw / 2, y + 49, e, 13, PAPEL if neg else NEGRO, w=cw - 10)
        if i < n - 1: o += flecha(X[i] + cw - 1, y + 36, X[i] + cw + g + 1, y + 36, g=1.4) if g > 14 else ''
    y = 96; y1 = y
    for k, (r, cel) in enumerate(filas):
        PX = 12; LL = [partir(c, cw - 8, PX, 3, False) if c else [] for c in cel]; alto = max([len(l) for l in LL] + [1]) * PX * 1.2 + 24
        o += t(0, y + alto / 2, r, 11.5, NEGRO, 700, 'start', w=izq - 10)
        o += ''.join(t(X[i] + cw / 2, y + alto / 2, '\n'.join(l), PX, GRIS if corte and k >= corte[0] else NEGRO, 400) for i, l in enumerate(LL) if l)
        y += alto
        if corte and k + 1 == corte[0]:
            o += linea(f'M0 {y + 14} H{W}', 1.4, ROJO, '6 5') + f'<text x="{W}" y="{y + 8}" text-anchor="end" style="font:600 11px {TXT};fill:{ROJO}">↑ {html.escape(corte[1])}</text>'; y += 24
    o += ''.join(linea(f'M{X[i] - g / 2:.1f} {y1} V{y}', 1, LINEA) for i in range(1, n))
    return svg(W, y + 6, que, o, 'carriles')


def paralelo(arriba, abajo, pasos, mientras, une=(), que='Dos personas trabajando a la vez'):
    """Dos líneas a la vez: lo que hace uno y, mientras, lo que hace el otro.
    arriba/abajo: nombres · pasos: [rótulo] · mientras: [[texto, desde qué paso, hasta cuál]] · une: [números de paso que bajan al otro]"""
    W, izq = 720, 104; yA, yB, H = 62, 176, 226; n = len(pasos); sep = (W - izq - 110) / (n - 1); X = [izq + 55 + i * sep for i in range(n)]
    o = t(0, yA, arriba, 13, NEGRO, 700, 'start', w=izq - 14) + t(0, yB, abajo, 13, ROJO, 700, 'start', w=izq - 14)
    o += linea(f'M{X[0]} {yA} H{X[-1]}') + linea(f'M{X[0] - 30} {yB} H{W - 5}', 1.6, GRIS, '6 5')
    for i in une: o += linea(f'M{X[i - 1]:.1f} {yA + 16} V{yB - 30}', 1.4, GRIS, '4 4')
    for i, p in enumerate(pasos): o += punto(X[i], yA, 14) + t(X[i], yA, str(i + 1), 12.5, PAPEL) + t(X[i], yA - 38, p, 12.5, w=min(sep - 10, 122))
    for s, a, b in mientras:
        x1, x2 = X[a - 1] - 34, X[b - 1] + 34; o += caja(x1, yB - 30, x2 - x1, 60, 'clave') + t((x1 + x2) / 2, yB, s, 12.5, w=x2 - x1 - 14)
    return svg(W, H, que, o, 'carriles')


def horas(desde, hasta, bloques, pie='', que='El día en bloques'):
    """Una línea de horas con bloques. bloques: [[hora inicio, hora fin, texto, 'clave'|'']]"""
    W, L, R = 720, 30, 690; hx = lambda h: L + (h - desde) / (hasta - desde) * (R - L); fila = []
    o = linea(f'M{L} 30 H{R}', 1.4, NEGRO)
    paso = max(1, round((hasta - desde) / 6)); k = desde
    while k <= hasta: o += linea(f'M{hx(k):.1f} 25 V35', 1.4) + t(hx(k), 12, f'{int(k)}:00', 11.5, GRIS, 400); k += paso
    for a, b, s, tipo in bloques:
        f = next((i for i, fin in enumerate(fila) if fin <= a), len(fila))
        if f == len(fila): fila.append(b)
        else: fila[f] = b
        x, w = hx(a), hx(b) - hx(a) - 4; y = 52 + f * 50
        o += caja(x, y, w, 40, tipo or 'negra', 6) + t(x + w / 2, y + 20, s, 12, NEGRO if tipo else PAPEL, w=w - 10)
    y = 52 + len(fila) * 50 + 6
    if pie: o += caja(L, y, R - L, 40, 'clave') + t(W / 2, y + 20, pie, 13, w=R - L - 20, tope=1); y += 50
    return svg(W, y, que, o, 'linea-tiempo')


def roturas(pasos, malas, que='Dónde se rompe'):
    """Un camino de pasos y, colgando en rojo, por dónde se rompe. pasos: [texto] (3 a 6) · malas: [[número de paso, qué falla]]"""
    W = 720; n = len(pasos); g = 26; cw = (W - 4 - g * (n - 1)) / n; X = [2 + i * (cw + g) for i in range(n)]; o = ''; cuelga = {}
    for i, p in enumerate(pasos):
        o += caja(X[i], 4, cw, 62) + t(X[i] + cw / 2, 35, p, 13, w=cw - 12, tope=3) + (flecha(X[i] + cw + 3, 35, X[i] + cw + g - 3, 35) if i < n - 1 else '')
    for k, s in malas:
        j = cuelga.get(k, 0); cuelga[k] = j + 1; x = X[k - 1]; y = 96 + j * 58
        o += linea(f'M{x + cw / 2:.1f} {y - (30 if not j else 12)} V{y}', 1.6, ROJO, '4 4') + caja(x - 8, y, cw + 16, 46, 'falta') + t(x + cw / 2, y + 23, s, 12, ROJO, w=cw + 4)
    return svg(W, 96 + max(cuelga.values()) * 58, que, o, 'flujo')


# ---------- Al estilo de Napkin ----------

def iceberg(arriba, abajo, letrero='lo que se ve', debajo='lo que hay debajo', que='Lo que se ve y lo que no'):
    """arriba: [1 o 2 textos] · abajo: [3 a 5 textos]"""
    W, agua = 720, 128; H = agua + len(abajo) * 40 + 46
    o = f'<path d="M0 {agua} H720 V{H} H0 Z" style="fill:{SUAVE}"/>'
    o += f'<path d="M360 10 L418 58 L446 {agua} H262 L300 62 Z" style="fill:{PAPEL};stroke:{NEGRO};stroke-width:2.2;stroke-linejoin:round"/>' + linea(f'M360 10 L350 70 L372 {agua} M350 70 L300 62', 1.2, GRIS)
    o += f'<path d="M262 {agua} H446 L520 {agua + 48} L486 {H - 66} L372 {H - 8} L262 {H - 44} L204 {agua + 66} Z" style="fill:{NEGRO};stroke:{NEGRO};stroke-width:2.2;stroke-linejoin:round"/>'
    o += linea(f'M0 {agua} q 15 -7 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 22 0', 2, ROJO) + linea(f'M446 {agua} q 15 -7 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 34 0', 2, ROJO)
    o += rotulo(8, agua - 16, letrero, ROJO) + rotulo(8, agua + 24, debajo, GRIS)
    for i, s in enumerate(arriba): y = 44 + i * 40; o += linea(f'M{398 + i * 26} {y} H486', 1.4, GRIS) + t(496, y, s, 13.5, a='start', w=216)
    for i, s in enumerate(abajo): o += t(362, agua + 34 + i * 40, s, 13, PAPEL, w=[226, 262, 250, 226, 190][i] if len(abajo) > 3 else 226, tope=1)
    return svg(W, H, que, o, 'dibujo')


def embudo(tramos, que='De muchos a pocos'):
    """tramos: [[cifra o nombre, qué es]] (3 a 5), de más a menos; el último sale en rojo"""
    W, n, h = 720, len(tramos), 58; o = ''; a = lambda i: 330 - i * (330 - 110) / n
    for i, (c, s) in enumerate(tramos):
        y = 4 + i * (h + 6); w1, w2 = a(i), a(i + 1); u = i == n - 1
        o += f'<path d="M{190 - w1 / 2:.1f} {y} H{190 + w1 / 2:.1f} L{190 + w2 / 2:.1f} {y + h} H{190 - w2 / 2:.1f} Z" style="fill:{ROJO if u else SUAVE if i % 2 else PAPEL};stroke:{ROJO if u else NEGRO};stroke-width:1.8;stroke-linejoin:round"/>'
        o += t(190, y + h / 2, c, 17, PAPEL if u else NEGRO, w=w2 - 12, tope=1) + linea(f'M{190 + (w1 + w2) / 4 + 6:.1f} {y + h / 2} H380', 1.2, GRIS, '3 4') + punto(384, y + h / 2, 3.5, ROJO if u else NEGRO) + t(398, y + h / 2, s, 13.5, peso=600 if u else 400, a='start', w=314)
    return svg(W, n * (h + 6) + 4, que, o, 'dibujo')


def puente(antes, despues, tablas, que='Cómo se pasa de un lado al otro'):
    """antes/despues: [título, detalle] · tablas: [paso] (2 a 5), los pasos que cruzan"""
    W, H, y = 720, 236, 110; o = ''; n = len(tablas)
    for x, (a, b), neg in ((0, antes, False), (540, despues, True)):
        o += f'<path d="M{x} {y} H{x + 180} L{x + (164 if x == 0 else 180)} {H - 8} H{x if x == 0 else x + 16} Z" style="fill:{NEGRO if neg else SUAVE};stroke:{NEGRO};stroke-width:2;stroke-linejoin:round"/>'
        o += t(x + 90, y + 34, a, 15, PAPEL if neg else NEGRO, w=150) + t(x + 90, y + 80, b, 12, PAPEL if neg else GRIS, 400, w=142, tope=3)
    w = 360 / n; o += linea(f'M180 {y - 62} Q360 {y + 6} 540 {y - 62}', 2, ROJO) + linea(f'M180 {y} V{y - 66} M540 {y} V{y - 66}', 3.4, NEGRO)
    for i, s in enumerate(tablas):
        x = 180 + i * w; m = x + w / 2; u = (m - 180) / 360; yc = y - 62 + 2 * u * (1 - u) * 68
        o += linea(f'M{m:.1f} {yc:.1f} V{y - 6}', 1.4, ROJO) + f'<rect x="{x + 2:.1f}" y="{y - 6}" width="{w - 4:.1f}" height="14" rx="3" style="fill:{ROJO}"/>'
        o += punto(m, y + 34, 12, PAPEL, ROJO) + t(m, y + 34, str(i + 1), 12, ROJO) + t(m, y + 74, s, 12.5, w=w - 8, tope=3)
    return svg(W, H, que, o, 'antes-despues')


def escalera(peldanos, que='Un escalón encima de otro'):
    """peldanos: [[título, detalle]] (3 a 5), de abajo arriba; el último en rojo"""
    W, n = 720, len(peldanos); w = W / n; sube = 44; H = 96 + n * sube; o = ''
    for i, (a, b) in enumerate(peldanos):
        x, y = i * w, H - 60 - (i + 1) * sube + 20; u = i == n - 1
        o += f'<rect x="{x + 1.5:.1f}" y="{y}" width="{w - 3:.1f}" height="{H - y - 2}" style="fill:{ROJO if u else SUAVE};stroke:{ROJO if u else NEGRO};stroke-width:1.6"/>'
        o += punto(x + w / 2, y - 20, 13, ROJO if u else NEGRO) + t(x + w / 2, y - 20, str(i + 1), 12.5, PAPEL) + t(x + w / 2, y + 24, a, 13.5, PAPEL if u else NEGRO, w=w - 14) + t(x + w / 2, y + 60, b, 11.5, PAPEL if u else GRIS, 400, w=w - 16)
    return svg(W, H, que, o, 'dibujo')


def balanza(poco, mucho, que='Qué pesa más'):
    """poco/mucho: [título, [2 o 3 cosas]]; `mucho` es el lado que pesa"""
    W, H = 720, 280; o = linea('M360 40 V268', 4) + linea('M296 272 H424', 5) + linea('M170 44 L550 84', 4) + punto(360, 64, 9, ROJO)
    for x, y, (a, cosas), neg in ((170, 44, poco, False), (550, 84, mucho, True)):
        yb = y + 140; o += linea(f'M{x} {y} L{x - 104} {yb} M{x} {y} L{x + 104} {yb}', 1.5) + f'<path d="M{x - 112} {yb} H{x + 112} Q{x + 92} {yb + 44} {x} {yb + 44} Q{x - 92} {yb + 44} {x - 112} {yb} Z" style="fill:{NEGRO if neg else SUAVE};stroke:{NEGRO};stroke-width:2"/>'
        o += t(x, yb + 20, a, 14.5, PAPEL if neg else NEGRO, w=170, tope=1)
        for i, s in enumerate(cosas): o += t(x, yb - 16 - i * 21, s, 12.5, NEGRO, 400, w=[160, 128, 96][i], tope=1)
    return svg(W, H, que, o, 'dibujo')


def rueda(pasos, centro, que='Un ciclo que se repite'):
    """pasos: [texto] (3 a 6), en el sentido del reloj · centro: lo que mejora en cada vuelta"""
    import math
    W, H, cx, cy, R = 720, 330, 360, 165, 104; n = len(pasos); o = ''; hueco = 17 / R + .09
    for i, s in enumerate(pasos):
        a = -math.pi / 2 + i * 2 * math.pi / n; b = a + 2 * math.pi / n; x, y = cx + R * math.cos(a), cy + R * math.sin(a)
        p1 = (cx + R * math.cos(a + hueco), cy + R * math.sin(a + hueco)); p2 = (cx + R * math.cos(b - hueco - .07), cy + R * math.sin(b - hueco - .07)); f = (cx + R * math.cos(b - hueco), cy + R * math.sin(b - hueco))
        o += linea(f'M{p1[0]:.1f} {p1[1]:.1f} A{R} {R} 0 0 1 {p2[0]:.1f} {p2[1]:.1f}', 2.6) + flecha(p2[0], p2[1], f[0], f[1])
        o += punto(x, y, 17, ROJO if i == 0 else NEGRO) + t(x, y, str(i + 1), 14, PAPEL)
        c = math.cos(a); lado = 'middle' if abs(c) < .2 else 'start' if c > 0 else 'end'
        if lado == 'middle': o += t(x, y + (34 if y > cy else -34), s, 13.5, w=300, tope=1)
        else: o += t(x + (28 if c > 0 else -28), y, s, 13.5, a=lado, w=196)
    return svg(W, H, que, o + t(cx, cy, centro, 15, ROJO, w=130, tope=3), 'dibujo')


# ---------- Iconos de línea: un dibujito por elemento, de una tinta y con un acento rojo ----------
_R = 'stroke="var(--acento,#0f6b6b)"'
ICONO = json.loads((Path(__file__).parent.parent / 'assets/diagramas-iconos.json').read_text(encoding='utf-8'))


def icono(nombre, lado=40, x=None, y=None):
    """El icono suelto (para el HTML) o, con x e y, colocado dentro de otro <svg>."""
    sitio = f'x="{x}" y="{y}" ' if x is not None else ''
    return f'<svg class="linea-ico" {sitio}viewBox="0 0 40 40" width="{lado}" height="{lado}" aria-hidden="true" style="fill:none;stroke:var(--tinta,#1c2430);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round">{ICONO[nombre]}</svg>'


RUTA_CSS = """<style>
.carretera{list-style:none;margin:0;padding:0;position:relative}
.carretera>svg.via{position:absolute;inset:0;width:100%;height:100%}
.carretera>li{position:absolute;width:37%;font-size:11.5pt;line-height:1.28}
.carretera>li .pin{position:absolute;left:0;top:0;width:12mm;height:12mm;border-radius:50%;background:#fff;border:.7mm solid var(--tinta,#1c2430);display:grid;place-items:center}
.carretera>li .pin svg{width:7.2mm;height:7.2mm}
.carretera>li:last-of-type .pin{border-color:var(--acento,#0f6b6b)}
.carretera>li p{margin:13.5mm 0 0}.carretera>li p b{font-family:var(--f-tit);font-size:13pt;color:var(--acento,#0f6b6b);margin-right:1.4mm}
.carretera>li em{font-style:normal;color:var(--gris,#646b75);font-size:10pt;white-space:nowrap}
</style>"""


def carretera(paradas, alto=34, que='El camino, parada a parada'):
    """Un paso a paso como una carretera que va y vuelve, con un icono en cada parada. Sale en HTML, para que en la web se recoloque.
    paradas: [[icono, qué consigues, 'pág. 12'|'']] (4 a 10), en orden; van numeradas · alto: mm de cada curva"""
    n = len(paradas); filas = (n + 1) // 2; W = 720; P = alto / 172 * W; y0 = 26; r = P / 2; izq, der = r + 15, W - r - 15
    H = y0 * 2 + (filas - 1) * P + (P - 26); d = f'M14 {y0} H{der}'; puntas = ''
    for f in range(filas):
        y = y0 + f * P; va = f % 2 == 0
        if f: d += f' H{izq if not va else der}'
        if f < filas - 1: d += f' A{r:.1f} {r:.1f} 0 0 {1 if va else 0} {der if va else izq} {y + P:.1f}'
    ult = y0 + (filas - 1) * P; d = d if (filas - 1) % 2 == 0 else d[:d.rfind(' H')] + ' H14'
    for f in range(filas):
        s = 1 if f % 2 == 0 else -1
        for x in (352, 388): puntas += f'<path d="M{x - 5 * s} {y0 + f * P - 7:.1f} L{x + 5 * s} {y0 + f * P:.1f} L{x - 5 * s} {y0 + f * P + 7:.1f}" style="fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/>'
    via = f'<svg class="via" viewBox="0 0 {W} {H:.0f}" preserveAspectRatio="xMidYMin meet" aria-hidden="true">{linea(d, 26)}{linea(d, 1.6, "#fff", "10 12")}<g>{puntas}</g></svg>'
    li = ''
    for i, (ic, txt, pag) in enumerate(paradas):
        f = i // 2; col = i % 2 if f % 2 == 0 else 1 - i % 2; x = (92, 430)[col]
        li += f'<li style="left:{x / W * 100:.2f}%;top:{f * P / W * 172 + .2:.2f}mm"><span class="pin">{icono(ic)}</span><p><b>{i + 1}</b>{html.escape(txt)}' + (f' <em>{html.escape(pag)}</em>' if pag else '') + '</p></li>'
    return RUTA_CSS + f'<ol class="carretera" data-pieza="roadmap" aria-label="{html.escape(que, quote=True)}" style="height:{H / W * 172:.1f}mm">{via}{li}</ol>'


def secuencia(quien, mensajes, zonas=(), que='Quién le dice qué a quién'):
    """Diagrama de secuencia, como los de Mermaid: cada uno con su línea y los mensajes de arriba abajo.
    quien: [[nombre, icono o <svg>/<image> 40x40]] (3 a 6) · mensajes: [[de, a, texto, 'clave'|'vuelta'|'']], contando desde 0; de == a es algo que hace solo
    zonas: [[desde, hasta, rótulo]] para agrupar («tu ordenador», «internet»)"""
    W, n = 720, len(quien); sep = W / n; X = [sep * (i + .5) for i in range(n)]; px, paso, y = 15.5, 52, 128; cuerpo = ''; filas = []
    for m in mensajes:
        a, b, s = m[0], m[1], m[2]; x1, x2 = X[a], X[b]
        if a == b: caben = (W - x1 - 44, x1 - 44); lado = 'start' if caben[0] >= caben[1] else 'end'; w = max(caben)
        else: lado, w = 'middle', max(abs(x2 - x1) - 16, 2 * min((x1 + x2) / 2, W - (x1 + x2) / 2) - 8)
        L = partir(s, min(w, 330), px, 3, False); filas.append((L, lado))
    for m, (L, lado) in zip(mensajes, filas):
        a, b, tipo = m[0], m[1], (m[3] if len(m) > 3 else ''); x1, x2 = X[a], X[b]; col = ROJO if tipo == 'clave' else NEGRO
        halo = f'paint-order:stroke;stroke:{PAPEL};stroke-width:7px;stroke-linejoin:round;'
        tx = lambda x, y, l, anc: f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anc}" style="{halo}font:{600 if tipo == "clave" else 500} {px}px {TXT};fill:{NEGRO}">{html.escape(l)}</text>'
        if a == b:
            h = max(26, len(L) * 19); s1 = 1 if lado == 'start' else -1; y += 14
            cuerpo += linea(f'M{x1 + 5 * s1:.1f} {y} h{22 * s1} v{h - 8} h{-12 * s1}', 2.2, col) + f'<polygon points="{x1 + 5 * s1:.1f},{y + h - 8} {x1 + 16 * s1:.1f},{y + h - 14} {x1 + 16 * s1:.1f},{y + h - 2}" style="fill:{col}"/>'
            cuerpo += ''.join(tx(x1 + 36 * s1, y + 12 + i * 19, l, lado) for i, l in enumerate(L)); y += h + 22
        else:
            y += len(L) * 19; s1 = 1 if x2 > x1 else -1
            cuerpo += ''.join(tx((x1 + x2) / 2, y - 10 - (len(L) - 1 - i) * 19, l, 'middle') for i, l in enumerate(L))
            f = flecha(x1 + 5 * s1, y, x2 - 5 * s1, y, col)
            cuerpo += f.replace('stroke-dasharray:none', 'stroke-dasharray:7 6') if tipo == 'vuelta' else f
            y += 30
    fin = y + 2; o = ''
    for a, b, rot in zonas:
        o += f'<rect x="{X[a] - sep / 2 + 5:.1f}" y="0" width="{(b - a + 1) * sep - 10:.1f}" height="{fin:.0f}" rx="12" style="fill:none;stroke:{GRIS};stroke-width:1.4;stroke-dasharray:6 5"/>' + t((X[a] + X[b]) / 2, 15, rot, 13, GRIS, 600)
    for (nom, ic), x in zip(quien, X):
        o += linea(f'M{x:.1f} 104 V{fin:.0f}', 1.6, GRIS, '3 5')
        o += (icono(ic, 40, x - 20, 30) if ic in ICONO else f'<g transform="translate({x - 20:.1f} 30)">{ic}</g>') + t(x, 88, nom, 14, w=sep - 6, tope=2)
    return svg(W, fin, que, o + cuerpo, 'secuencia')


TIPOS = {f.__name__: f for f in (caminos, curva, plano, paralelo, horas, roturas, iceberg, embudo, puente, escalera, balanza, rueda, carretera, secuencia)}
PARA = {'caminos': 'Muchas entradas y un solo camino después', 'curva': 'Cómo se vive algo, con sus subidas y sus baches', 'plano': 'Quién hace qué en cada etapa y qué ve el cliente',
        'paralelo': 'Tú y tu Claude, a la vez', 'horas': 'Qué pasa a cada hora del día', 'roturas': 'Por dónde falla un camino que funciona',
        'iceberg': 'Lo que se ve y todo lo que lo sostiene', 'embudo': 'De muchos a pocos', 'puente': 'De dónde vienes, a dónde llegas y por qué pasos',
        'escalera': 'Un concepto encima de otro', 'balanza': 'Comparar dos opciones y decir cuál gana', 'rueda': 'Algo que se repite y mejora en cada vuelta',
        'carretera': 'Un paso a paso largo, sin la lista 1-2-3-4', 'secuencia': 'Quién le dice qué a quién, como en Mermaid'}

def main():
    a = sys.argv[1:]
    if not a: print(__doc__); [print(f'  {k:10} {PARA[k]}\n             {f.__doc__.strip()}') for k, f in TIPOS.items()]; return
    if a[0] == 'muestra':
        d = Path(a[1]); d.mkdir(parents=True, exist_ok=True)
        EJEMPLO = json.loads((Path(__file__).parent.parent / 'assets/diagramas-ejemplos.json').read_text(encoding='utf-8'))
        css = (Path(__file__).parent.parent / 'assets/marca.css').as_uri()
        (d / 'muestra.html').write_text(f'<!doctype html><meta charset="utf-8"><title>Diagramas</title><link rel="stylesheet" href="{css}"><style>body{{background:#fff}}figure{{width:720px;margin:26px auto 40px}}figcaption{{font:700 15px "Fraunces";margin-bottom:12px}}</style>' +
            ''.join(f'<figure id="{k}"><figcaption>{k} · {PARA[k]}</figcaption>{f(**EJEMPLO[k])}</figure>' for k, f in TIPOS.items()), encoding="utf-8")
        print(d / 'muestra.html'); return
    print(TIPOS[a[0]](**json.loads(Path(a[1]).read_text(encoding="utf-8"))))


if __name__ == '__main__': main()
