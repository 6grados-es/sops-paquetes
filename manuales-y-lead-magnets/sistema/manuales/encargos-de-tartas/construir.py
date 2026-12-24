# construir.py: genera manual.html desde datos. Los diagramas salen de diagramas.py y la marca, de marca.css.
import base64, html, json, sys
from pathlib import Path
import sys
for _s in (sys.stdout, sys.stderr):  # en Windows la consola usa cp1252
    _s.reconfigure(encoding="utf-8")
AQUI = Path(__file__).parent
SK = Path.home() / '.claude/skills/manual-crear'
sys.dont_write_bytecode = True
sys.path.insert(0, str(SK / 'scripts'))
import diagramas as d

def pieza(nombre, **huecos):
    s = (SK / f'assets/piezas/{nombre}.html').read_text(encoding="utf-8")
    for k, v in huecos.items():
        s = s.replace('{{%s}}' % k, v)
    return s

PASOS = [('paso-1', 'pegar', 'Prepara tu hoja'), ('paso-2', 'boceto', 'Apúntalo'),
         ('paso-3', 'reloj', 'Mira lo de mañana'), ('paso-4', 'meta', 'Tacha lo entregado')]
ICONO = 'data:image/svg+xml;base64,' + base64.b64encode((SK / 'assets/iconos/claude.svg').read_text(encoding="utf-8").replace('height="1em"', 'height="40"').replace('width="1em"', 'width="40"').replace('currentColor', '#d97757').encode()).decode()

def captura(n, filas, marcas, pie):
    alto = 21 + 15 * filas
    m = ''.join(f'<i class="marco" style="top:{(11.5 + 15 * f) / alto * 100:.1f}%;height:{18 / alto * 100:.1f}%"></i><b class="letra" style="top:{(13 + 15 * f) / alto * 100:.1f}%">{l}</b>' for f, l in marcas)
    return f'<figure class="cap" data-pieza="captura"><div><span><img src="capturas/encargos-{n}.png" alt="encargos.csv abierto">{m}</span></div><figcaption>{pie}</figcaption></figure>'

def talon(n):
    ch = ''.join(f'<span class="{"aqui" if i == n else ""}">{i}</span>' for i in range(1, 5))
    return f'<div class="talon">Vas por el paso {ch}</div>'

def pag(n, cuerpo, ancla='', clase=''):
    a = f' data-ancla="{ancla}"' if ancla else ''
    return f'<div class="pag {clase}"{a}>{cuerpo}<div class="pie">Ejemplo inventado · tartas por encargo · {n}</div></div>'

def comanda(hora, nombre, que, extra, marcas=False, estado='apuntado', hecho=False):
    m = lambda l: f'<i class="m">{l}</i>' if marcas else ''
    return (f'<div class="comanda{" hecho" if hecho else ""}"><p class="cuando">{m("a")}Sábado 15 de mayo <b>{hora}</b></p><p class="quien">{m("b")}{nombre}</p>'
            f'<p>{m("c")}{que}</p><p class="extra">{extra}</p><p class="sello">{m("d")}{estado}</p></div>')

def ventana(filas):
    b = ''.join(f'<div class="{q}">{t}</div>' for q, t in filas)
    return f'<figure class="ventana" data-pieza="mockup"><div class="barra"><i></i><i></i><i></i><img src="{ICONO}" alt=""><span>Claude, pestaña Code, carpeta encargos</span></div>{b}<figcaption>Dibujo de lo que debes ver · datos inventados</figcaption></figure>'

def bien(a, b):
    return f'<div class="bien"><p><b>Hecho cuando</b> {a}</p><p><b>Si no sale</b>, {b}</p></div>'

P = []
P.append(pag(1, '''<h1>La hoja que hace que no se te pase un encargo</h1>
<p class="entradilla">Tú lo cuentas como te llega. <b>Claude lo apunta</b>. La tarde de antes escribes «mañana» y te dice qué preparar.</p>
<div class="pincho" data-pieza="dibujo"><!--SVG:pincho--></div>
<p class="atajo"><b>Atajo:</b> ve directo a la pág. <a data-pag="encargo"></a>, copia el encargo y pégaselo a Claude. Antes: su app con plan de pago y la carpeta «encargos» abierta en la pestaña Code (pág. 5).</p>''', clase='portada'))
P.append(pag(2, '<h2>Un encargo que se pierde es un cliente sin tarta</h2><p class="lead">Si vendes por encargo, junta mensajes, llamadas y mostrador en <b>una hoja</b>.</p>'
    + d.caminos([['Mensaje', 'en el chat'], ['Llamada', 'en un papelito'], ['En persona', 'de memoria']], 'Tu hoja', '', [[1, 'Apuntado', ''], [2, 'A la vista', ''], [3, 'Entregado', 'clave']])
    + '<div class="antesdespues" data-pieza="antes-despues"><div><b>Antes</b><p>Lo de Rosa, en un audio perdido.</p></div><span>→</span><div><b>Después</b><p>Rosa sale en la lista.</p></div></div><div class="rosa" data-pieza="dibujo"><!--SVG:rosa--></div>'))
P.append(pag(3, '<h2>Esto es lo que vas a tener cada tarde</h2><p class="lead">Una línea por encargo en <b>encargos.csv</b>, una hoja de texto de tu ordenador que también abre Excel. Al escribir «mañana», Claude te las enseña por hora. Aquí cada línea se dibuja como una comanda.</p>'
    + '<div class="rail" data-pieza="mockup">' + comanda('10:00', 'Luis', '24 magdalenas', 'Precio: 18 €<br>Pagado: no', True) + comanda('12:00', 'Marta', 'Tarta de queso grande', 'Precio: 28 €<br>Pagado: no') + comanda('17:30', 'Rosa', 'Tarta de zanahoria', 'Precio: 25 €<br>Pagado: 10 €') + '</div>'
    + '<ol class="leyenda"><li><i class="m">a</i>Cuándo lo entregas</li><li><i class="m">b</i>Quién viene</li><li><i class="m">c</i>Qué lleva</li><li><i class="m">d</i>Cómo va: apuntado o entregado</li></ol>'
    + '<div class="total"><p>La tarde de antes lees</p><p class="cifra">61 €</p><p>es lo que te falta por cobrar mañana, de <b>3</b> encargos</p></div>'))
P.append(pag(4, '<h2>Cuatro pasos, sin saber de informática</h2><p class="lead">El primero se hace una vez. Los otros, cada vez que toca.</p>'
    + d.carretera([[i, t, f'pág. {5 + k}'] for k, (_, i, t) in enumerate(PASOS)], alto=88)
    + '<p class="idea">La regla de la casa: <u>encargo que no está en la hoja, no existe</u>.</p>'))
P.append(pag(5, talon(1) + f'<h2>{PASOS[0][2]}</h2><p class="lead">Claude trabaja dentro de una carpeta. Crea en Documentos una llamada <b>encargos</b>.</p>'
    + pieza('antes-del-encargo', CARPETA='la carpeta «encargos»', PROGRAMAS='la app de Claude (code.claude.com/docs/en/desktop-quickstart); Pro cuesta 20 $ al mes', CUENTAS='la de Claude', A_MANO='qué vendes y dónde entregas; para pegar, ⌘ Command y V en Mac, Ctrl y V en Windows')
    + f'<p class="pasa">Copia el encargo (pág. <a data-pag="encargo"></a>) y <b>cambia lo que va entre corchetes</b>: [QUÉ VENDES] por «tartas por encargo» y [DÓNDE ENTREGAS] por «recogida en mi casa».</p>'
    + '<div class="dentro" data-pieza="arquitectura"><p><b>encargos</b> (tu carpeta)</p><ul><li><b>encargos.csv</b> la hoja</li><li><b>CLAUDE.md</b> la nota con tus reglas</li></ul></div>'
    + bien('en la carpeta ves encargos.csv y CLAUDE.md.', 'escribe: «crea los dos archivos en la carpeta abierta».'), ancla='paso-1'))
P.append(pag(6, talon(2) + f'<h2>{PASOS[1][2]}</h2><p class="lead">Cuéntalo con tus palabras o pega el mensaje. Si falta el día, la hora, el nombre o qué lleva, <b>Claude te lo pregunta</b>.</p>'
    + d.secuencia([['Luis', 'persona'], ['Tú', 'portatil'], ['Claude', f'<image href="{ICONO}" width="40" height="40"/>'], ['La hoja', 'lista']], [[0, 1, 'Quiero magdalenas'], [1, 2, 'Se lo cuentas'], [2, 1, '¿A qué hora?', 'vuelta'], [1, 2, 'Luis, a las 10'], [2, 3, 'Apunta la línea', 'clave'], [2, 1, 'Mensaje para confirmar', 'vuelta'], [1, 0, 'Lo envías tú']])
    + captura(1, 3, [(2, 'a')], 'Captura de encargos.csv, prueba con datos inventados. Mira <b>a</b>: la línea de Luis, con estado apuntado.')
    + bien('Claude te enseña la línea apuntada.', 'escribe: «apúntalo en encargos.csv y enséñame la línea».'), ancla='paso-2'))
P.append(pag(7, talon(3) + f'<h2>{PASOS[2][2]}</h2><p class="lead">En la carpeta encargos, escribe a Claude una sola palabra: <b>mañana</b>.</p>'
    + ventana([('yo', 'mañana'), ('el', '<b>Mañana, sábado 15 de mayo: 3 encargos</b>'), ('linea cab', '<span>Hora</span><span>Encargo</span><span>Falta cobrar</span>'), ('linea', '<span>10:00</span><span>Luis, 24 magdalenas</span><span>18 €</span>'), ('linea', '<span>12:00</span><span>Marta, tarta de queso grande</span><span>28 €</span>'), ('linea', '<span>17:30</span><span>Rosa, tarta de zanahoria</span><span>15 €</span>'), ('el', 'Falta por cobrar: <b>61 €</b><br>A preparar: 24 magdalenas, 1 tarta de queso grande y 1 tarta de zanahoria.')])
    + '<div class="horas" data-pieza="linea-tiempo"><div><b>La tarde de antes</b><p>Escribes «mañana» y ves qué preparar.</p></div><div><b>Por la mañana</b><p>La lista va por hora de recogida.</p></div><div><b>Al entregar</b><p>Ves lo que falta por cobrar.</p></div></div>'
    + bien('la lista sale ordenada por hora.', 'falta apuntar ese encargo: cuéntaselo ahora.'), ancla='paso-3'))
P.append(pag(8, talon(4) + f'<h2>{PASOS[3][2]}</h2><p class="lead">Escribe <b>entregado</b> y el nombre. La línea cambia de estado y sigue guardada.</p>'
    + captura(2, 4, [(1, 'a')], 'Antes. Mira <b>a</b>: Marta está apuntado.') + captura(3, 4, [(1, 'b')], 'Después de «entregado Marta». Mira <b>b</b>: ahora pone entregado. Capturas de una prueba con datos inventados.')
    + bien('la línea de Marta dice «entregado».', 'escribe: «enséñame la línea de Marta y cambia su estado».')
    + '<p class="idea">La regla de la casa: <u>encargo que no está en la hoja, no existe</u>.</p><h3>Antes de darlo por montado, marca cada casilla</h3><ul class="casillas" data-lista="comprobar"></ul>', ancla='paso-4'))
P.append(pag(9, '<h2>Dónde se rompe la hoja y cómo lo arreglas</h2><p class="lead">Tres sitios donde un encargo <b>se puede perder</b>.</p>'
    + d.roturas(['Te lo piden', 'Lo apuntas', 'Lo ves mañana', 'Lo entregas'], [[1, 'Queda para luego'], [2, 'Sin día ni hora'], [4, 'No lo tachas']])
    + '<p class="pasa">Antes de pegar el encargo de la pág. <a data-pag="encargo"></a>, cambia lo que va entre corchetes.</p>'
    + pieza('si-algo-falla', FALLO_1='Te pide iniciar sesión en internet', HAZ_1='Complétalo y reinicia la app.', FALLO_2='Claude pregunta «¿qué día?»', HAZ_2='Dile la fecha entera: «sábado 15 de mayo».')
    + ventana([('yo', 'Apunta a Nico, quiere una tarta de limón.'), ('el', '<b>¿Qué día y a qué hora la recoge?</b> Cuando lo sepa, la apunto.')]), ancla='falla'))
ENC = (AQUI / 'encargo.txt').read_text(encoding="utf-8").rstrip('\n')
P.append('<div class="pag" data-ancla="encargo"><canvas id="cab" width="1760" height="330"></canvas><div class="pz-prompt" data-pieza="codigo"><pre class="prompt">' + html.escape(ENC, quote=False) + '</pre></div>'
    + '<canvas id="despues" data-pieza="dibujo" width="1760" height="520"></canvas><div class="pie"><canvas id="pieb" width="1760" height="60"></canvas></div></div>')
CABECERA = '''<script>
const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
Promise.all([document.fonts.load('800 80px Fraunces'), document.fonts.load('400 36px Inter'), document.fonts.load('700 36px Inter')]).then(() => {
  const c = document.getElementById('cab').getContext('2d'), p = document.getElementById('pieb').getContext('2d');
  const t = (x, s, f, col, y, x0 = 0) => { x.font = f + ' ' + v(f.startsWith('800') ? '--f-tit' : '--f-txt'); x.fillStyle = v(col); x.fillText(s, x0, y); };
  t(c, 'Copia este encargo y pégaselo a Claude', '800 76px', '--tinta', 92);
  t(c, 'En la app de Claude (plan de pago), pestaña Code, sesión nueva,', '700 42px', '--tinta', 180);\n  t(c, 'carpeta «encargos» abierta. Antes, cambia solo lo que va', '700 42px', '--tinta', 236);
  t(c, '700 42px', '--tinta', 236);
  t(c, 'entre corchetes. Ejemplo: [QUÉ VENDES] → «tartas por encargo».', '700 42px', '--acento', 292);
  const d = document.getElementById('despues').getContext('2d'); d.textAlign = 'center';
  const P = [[290, 270, 1, 'Tú cuentas', '«Rosa, sábado, 17:30»'], [880, 190, 2, 'Claude apunta', 'y te enseña la línea'], [1470, 110, 3, 'Tú envías', 'el mensaje al cliente']];
  d.strokeStyle = v('--acento'); d.lineWidth = 8; d.setLineDash([24, 18]); d.beginPath(); P.forEach(([x, y], i) => i ? d.lineTo(x, y) : d.moveTo(x, y)); d.stroke(); d.setLineDash([]);
  P.forEach(([x, y, n, a, b]) => { d.beginPath(); d.arc(x, y, 64, 0, 7); d.fillStyle = v('--papel'); d.fill(); d.stroke(); t(d, String(n), '800 60px', '--acento', y + 21, x); t(d, a, '800 58px', '--tinta', y + 150, x); t(d, b, '400 40px', '--gris', y + 215, x); });
  p.textAlign = 'right'; t(p, 'Ejemplo inventado · tartas por encargo · 10', '400 30px', '--gris', 44, 1760);
});
</script>'''

CSS = '''
.pag{padding:21mm 17mm 18mm}
.pie{position:absolute;left:17mm;right:17mm;bottom:8mm;border-top:1.5px dashed var(--linea);padding-top:2mm;font-size:8pt;color:var(--gris);text-align:right}
h1{font:800 40pt/1.04 var(--f-tit);text-wrap:balance}
h2{font:800 24pt/1.1 var(--f-tit);margin-bottom:4mm;text-wrap:balance}
h3{font:700 14pt var(--f-tit);margin:7mm 0 2mm}
.lead{font-size:13pt;margin-bottom:5mm}
.pag>svg{display:block;width:100%;height:auto;margin:5mm 0}
.entradilla{font-size:15pt;margin-top:8mm;max-width:150mm}
.pincho svg{display:block;width:100%;height:auto;margin-top:10mm}
.atajo{position:absolute;left:17mm;right:17mm;bottom:22mm;border:2px solid var(--acento);border-radius:7mm;padding:4mm 7mm;font-size:13pt}
.cap{margin:5mm 0}.cap>div{position:relative;border:1.5px solid var(--tinta);border-radius:3mm;padding:2mm 0;margin-left:9mm}.cap span{display:block;position:relative}.cap img{display:block;width:100%}
.cap .marco{position:absolute;left:1mm;right:1mm;border:1.5px solid var(--acento);border-radius:2mm}.cap .letra{position:absolute;left:-9mm;margin-top:-.6mm;width:6mm;height:6mm;border-radius:50%;background:var(--acento);color:var(--papel);font-size:10.5pt;display:grid;place-items:center}
.cap figcaption{font-size:10.5pt;margin-top:2mm}.ventana .barra img{width:4mm;height:4mm}.ventana .linea.cab{font-weight:700}
.pag .carretera>li{width:31%}.dentro{margin:6mm 0;font-size:12pt}.dentro>p{display:inline-block;border:2px solid var(--acento);border-radius:2mm 6mm 0 0;padding:2mm 6mm}.dentro ul{list-style:none;margin-left:8mm;border-left:2px solid var(--acento)}.dentro li{padding:3mm 0 0 8mm;position:relative}.dentro li::before{content:'';position:absolute;left:0;top:6mm;width:6mm;border-top:2px solid var(--acento)}.talon{font-size:9pt;color:var(--gris);margin-bottom:5mm;display:flex;gap:2mm;align-items:center}
.talon span{width:8mm;height:8mm;border:1.5px dashed var(--gris);border-radius:2mm;display:grid;place-items:center}
.talon span.aqui{border:2px solid var(--acento);color:var(--acento);font-weight:800}
.antesdespues{display:flex;gap:4mm;align-items:stretch;margin-top:10mm}.antesdespues div{flex:1;border:1.5px dashed var(--gris);border-radius:3mm;padding:6mm;font-size:13pt}
.antesdespues div:last-child{border:2px solid var(--acento)}.antesdespues>span{align-self:center;color:var(--acento);font-size:22pt}
.rail{display:flex;gap:5mm;border-top:3px solid var(--tinta);padding-top:5mm;margin:6mm 0}
.comanda:nth-child(2){margin-top:8mm}.comanda:nth-child(3){margin-top:16mm}.comanda{flex:1;border:1.5px solid var(--tinta);border-bottom:3px dashed var(--tinta);padding:4mm;background:var(--papel)}
.comanda .cuando{font-size:9pt;color:var(--gris)}.comanda .cuando b{display:block;font:800 22pt var(--f-tit);color:var(--tinta)}
.comanda .quien{font:700 22pt var(--f-mano)}.comanda .extra{font-size:9.5pt;color:var(--gris);margin-top:3mm}
.comanda .sello{display:inline-block;margin-top:3mm;border:2px solid var(--acento);color:var(--acento);border-radius:2mm;padding:0 3mm;font-weight:700}
.comanda.hecho .quien{text-decoration:line-through}
.m{display:inline-grid;place-items:center;width:6mm;height:6mm;border-radius:50%;background:var(--acento);color:var(--papel);font:700 9pt var(--f-txt);margin-right:2mm;vertical-align:middle}
.leyenda{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:4mm;font-size:12pt;margin-top:6mm}
.total{margin-top:30mm;text-align:center;font-size:14pt}.total .cifra{font:800 60pt/1.1 var(--f-tit);color:var(--acento)}
.idea{margin-top:8mm;font:700 18pt/1.3 var(--f-tit);text-align:center}
.pasa{margin:6mm 0;font-size:13pt}
.bien{display:grid;gap:2mm;border-left:4px solid var(--acento);padding:2mm 5mm;margin-top:6mm;font-size:12pt}
.ventana{border:1.5px solid var(--tinta);border-radius:4mm;overflow:hidden;margin:4mm 0}
.ventana .barra{display:flex;gap:2mm;align-items:center;border-bottom:1.5px solid var(--tinta);padding:2mm 4mm;font-size:9pt;color:var(--gris)}.ventana .barra i{width:3mm;height:3mm;border-radius:50%;border:1.5px solid var(--gris)}
.ventana .yo{margin:4mm 4mm 0 30mm;background:var(--suave);border-radius:4mm;padding:3mm 5mm;font-size:11.5pt}.ventana .el{margin:4mm 20mm 0 4mm;padding:0 2mm;font-size:11.5pt}
.ventana .linea{display:grid;grid-template-columns:20mm 1fr 30mm;margin:4mm 6mm 0;padding-bottom:2mm;border-bottom:1px solid var(--linea);font-size:11.5pt}
.ventana figcaption{margin:4mm 4mm 3mm;font-size:9pt;color:var(--gris);text-align:right}
.horas{display:flex;margin-top:24mm}.horas div{flex:1;border-top:3px solid var(--acento);padding:3mm 4mm 0 0;font-size:11pt}
.rail.dos{align-items:center}.rail.dos .comanda{margin-top:0}.flecha{font-size:28pt;color:var(--acento);text-align:center}.flecha small{display:block;font-size:10pt}
.casillas{list-style:none;font-size:12pt}.casillas li{display:flex;gap:4mm;padding:2.8mm 0;border-bottom:1px solid var(--linea)}.casillas li::before{content:"";flex:none;width:5mm;height:5mm;border:2px solid var(--acento);border-radius:1mm}
.rosa svg{display:block;width:100%;height:auto;margin-top:12mm}
.ventana .caja{margin:5mm 6mm 3mm;border:1.5px solid var(--gris);border-radius:4mm;padding:4mm 5mm 9mm;color:var(--gris);font-size:11pt}
.ventana .fila{display:flex;gap:4mm;margin:0 6mm;font-size:11pt}.ventana .fila span{border:1px solid var(--linea);border-radius:2mm;padding:1.5mm 3mm}.ventana .fila .marcado{border:2px solid var(--acento);color:var(--acento);font-weight:700}
#despues{display:block;width:168mm;height:49.6mm;margin:3mm auto 0}#cab,#pieb{display:block;width:176mm;height:33mm}#pieb{width:100%;height:5mm}
.pz-prompt{border:2px solid var(--tinta);border-radius:3mm;margin:4mm 0}.pz-prompt pre{font:9pt/1.5 var(--f-cod);padding:5mm 6mm;white-space:pre-wrap}
.despues svg{display:block;width:100%;height:auto;margin-top:6mm}
'''
(AQUI / 'manual.html').write_text(f'<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><title>La hoja de encargos</title><link rel="stylesheet" href="marca.css"><style>{CSS}</style></head><body>\n' + '\n'.join(P) + CABECERA + '\n</body></html>\n', encoding="utf-8")
(AQUI / 'comprobar.json').write_text(json.dumps(['La carpeta «encargos» tiene encargos.csv y CLAUDE.md (pág. 5)', 'Has apuntado un encargo de prueba y Claude te ha enseñado la línea (pág. 6)', 'Al escribir «mañana», la lista sale por hora y con lo que falta por cobrar (pág. 7)', 'Al escribir «entregado» y el nombre, el estado cambia (pág. 8)', 'El mensaje al cliente lo envías tú'], ensure_ascii=False, indent=1), encoding="utf-8")
print('manual.html')
