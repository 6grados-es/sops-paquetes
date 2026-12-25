// pagina.mjs: tu página, en un solo archivo y sin internet.
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fecha = (d) => `${Number(d.slice(8))} ${MES[Number(d.slice(5, 7)) - 1]}`;
const TIPO = { ya: 'lo que ya hacías', nuevo: 'lo nuevo', construir: 'construir un sistema', sistema: 'el sistema sin ti', puesta: 'poner a punto' };

const CSS = `
:root{--tinta:#141214;--gris:#635d60;--linea:#dcd6d7;--rojo:#c4121a;--celeste:#cfeaf6;--azul:#0b6285;--papel:#fff}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--papel);color:var(--tinta);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:24px 16px 56px}
main{max-width:860px;margin:0 auto;display:grid;gap:36px}
h1{font-size:1.5rem;line-height:1.2}h2{font-size:1.05rem;margin-bottom:12px}
.sub,.mini{color:var(--gris)}.mini{font-size:.82rem}
.aviso{border:2px dashed var(--rojo);color:var(--rojo);padding:8px 12px;font-weight:700;text-align:center}
.tarjeta{border:2px solid var(--tinta);border-radius:14px;overflow:hidden}
.dias{display:grid;grid-template-columns:repeat(7,1fr);border-bottom:2px solid var(--tinta)}
.dias div{padding:10px 2px;text-align:center;border-left:1px solid var(--linea);min-width:0}.dias div:first-child{border:0}
.dias b{display:block;font-size:.8rem}.dias span{font:600 .75rem ui-monospace,Menlo,Consolas,monospace;color:var(--azul)}
.relojes{display:grid;grid-template-columns:1fr 1fr auto;gap:16px;padding:20px;align-items:center}
.reloj small{display:block;color:var(--gris)}.reloj strong{font:700 1.7rem ui-monospace,Menlo,Consolas,monospace;white-space:nowrap}
.sello{border:4px double var(--rojo);color:var(--rojo);border-radius:12px;padding:10px 16px;text-align:center;transform:rotate(-3deg)}
.sello strong{display:block;font-size:2rem;line-height:1.1;white-space:nowrap}
ol.tareas{list-style:none;display:grid;gap:18px}
.tareas li{border-top:1px solid var(--linea);padding-top:12px;min-width:0;overflow-wrap:anywhere}
.cab{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.cab b:last-child{color:var(--rojo);white-space:nowrap}
.barra{display:grid;grid-template-columns:52px 1fr 104px;gap:8px;align-items:center;margin-top:6px;font-size:.82rem}
.barra i{display:block;height:14px;border-radius:3px;min-width:2px}.barra .sin{background:var(--celeste);border:1px solid var(--azul)}.barra .tu{background:var(--rojo)}
.barra span:last-child{text-align:right;white-space:nowrap}
.et{display:inline-block;border:1px solid var(--linea);border-radius:99px;padding:0 8px;font-size:.75rem;margin-right:4px}
.et.r{border-color:var(--rojo);color:var(--rojo)}
.historia{display:grid;gap:6px}
.historia .barra{grid-template-columns:104px 1fr 104px}.historia i{background:var(--azul)}
table{width:100%;border-collapse:collapse;font-size:.85rem;table-layout:fixed}td,th{border-top:1px solid var(--linea);padding:6px 4px;text-align:left;overflow-wrap:anywhere}td+td,th+th{text-align:right;width:76px}
summary{cursor:pointer;font-weight:700}
@media(max-width:720px){.relojes{grid-template-columns:minmax(0,1fr);gap:12px}.sello{margin:4px 6px 0}.dias span{font-size:.62rem}}
`;

export function pagina(semanas, { totales, ahorroDe, hm, demo, rotas = [] }) {
  const aviso = rotas.length ? `<p class="aviso">No se puede leer la semana ${rotas.map(esc).join(', ')}: aquí no sale. Pide a Claude que la recupere.</p>` : '';
  const contadas = semanas.filter((s) => s.cerrada || s.filas.length);
  const s = [...contadas].reverse().find((x) => x.cerrada) || contadas.at(-1);
  const cab = (cuerpo) => `<!doctype html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mis horas ahorradas</title><style>${CSS}</style></head><body><main>\n${cuerpo}\n</main></body></html>\n`;
  if (!s) return cab(aviso + '<h1>Todavía no hay ninguna semana contada</h1><p>Se cuentan semanas completas, de lunes a domingo.</p>');
  const t = totales(s);
  const maxDia = s.dias;
  const tareas = s.filas.map((f, i) => [f, i]).filter(([f]) => f.tipo !== 'puesta');
  const max = Math.max(1, ...tareas.map(([f]) => Math.max(f.sin_ia, f.rato)));
  const barra = (n, v, cls) => `<div class="barra"><span>${n}</span><span><i class="${cls}" style="width:${((100 * v) / max).toFixed(1)}%"></i></span><span>${hm(v)}</span></div>`;
  const fila = ([f, i]) => `<li><div class="cab"><b>${i + 1}. ${esc(f.tarea)}</b><b>+ ${hm(ahorroDe(f))}</b></div>
<div class="mini"><span class="et">${TIPO[f.tipo]}</span><span class="et">tu rato ${f.rato_origen}</span>${f.corregida ? `<span class="et r">corregida por ti (antes ${hm(f.calculado)})</span>` : ''}${f.a_mano ? '<span class="et r">añadida a mano</span>' : ''}</div>
${barra('sin IA', f.sin_ia, 'sin')}${barra('tú', f.rato, 'tu')}
<div class="mini">${esc(f.cuenta)}${f.notas?.length ? ' · ' + esc(f.notas.join(' · ')) : ''}</div></li>`;
  const hist = contadas.filter((x) => x.cerrada);
  const maxH = Math.max(1, ...hist.map((x) => totales(x).ahorro));
  const puesta = s.filas.filter((f) => f.tipo === 'puesta');
  const enCurso = contadas.filter((x) => !x.cerrada && x !== s);
  return cab(`${aviso}${demo ? '<p class="aviso">EJEMPLO INVENTADO: estos datos no son de nadie</p>' : ''}
<header><h1>Claude te ha ahorrado ${hm(t.ahorro)}</h1><p class="sub">Semana del ${fecha(s.semana)} al ${fecha(s.hasta)}${s.cerrada ? '' : ' (sin cerrar)'}</p></header>
<section class="tarjeta" aria-label="Tarjeta de la semana">
<div class="dias">${['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map((d, i) => `<div><b>${d}</b><span>${maxDia[i] ? maxDia[i] + "'" : '·'}</span></div>`).join('')}</div>
<div class="relojes"><div class="reloj"><small>sin IA habrías tardado</small><strong>${hm(t.sin_ia)}</strong></div><div class="reloj"><small>tú has estado</small><strong>${hm(t.rato)}</strong></div><div class="sello">ahorro<strong>${hm(t.ahorro)}</strong></div></div>
</section>
<p class="mini">En cada día, los minutos que estuviste tú con Claude (incluido ponerlo a punto, que no suma). «Sin IA» es una estimación, no una medida.${t.ahorro > t.sin_ia - t.rato ? ` La resta no da justa: ${hm(t.ahorro - (t.sin_ia - t.rato))} de tu rato en tareas que no ahorraron no restan.` : ''}</p>
<section><h2>Tarea por tarea</h2><ol class="tareas">${tareas.map(fila).join('\n') || '<li>No hay tareas.</li>'}</ol>
${puesta.length ? `<p class="mini" style="margin-top:14px">Aparte, sin sumar: ${puesta.map((f) => `${esc(f.tarea)}, ${hm(f.rato)}`).join(' · ')} (poner a punto Claude).</p>` : ''}</section>
<section><h2>Semana a semana (ahorro)</h2><div class="historia">${hist.map((x) => `<div class="barra"><span>${fecha(x.semana)}${x.reglas !== s.reglas ? ' *' : ''}</span><span><i style="width:${((100 * totales(x).ahorro) / maxH).toFixed(1)}%"></i></span><span>${hm(totales(x).ahorro)}</span></div>`).join('')}</div>
${hist.some((x) => x.reglas !== s.reglas) ? '<p class="mini">* Contada con otras reglas: no se compara.</p>' : ''}
${enCurso.length ? `<p class="mini">Con filas a mano y aún sin cerrar: ${enCurso.map((x) => fecha(x.semana)).join(', ')}.</p>` : ''}</section>
${s.chats.length ? `<details><summary>Tu rato, chat por chat</summary><table><tr><th>Chat</th><th>Mensajes</th><th>Tu rato</th></tr>${s.chats.map((c) => `<tr><td>${esc(c.titulo)}</td><td>${c.mensajes}</td><td>${hm(c.min)}</td></tr>`).join('')}</table></details>` : ''}
<footer class="mini"><p>Ahorro = lo que habrías tardado menos tu rato; una tarea nunca resta. ${s.medido ? 'El rato medido sale de los chats de Claude Code de este ordenador; la web, el móvil y otras IA no salen solos.' : 'Sin registros medidos.'} ${s.cerrada && !s.segunda_estimacion ? 'Esta semana va sin segunda estimación. ' : ''}Reglas, versión ${s.reglas}.</p></footer>`);
}
