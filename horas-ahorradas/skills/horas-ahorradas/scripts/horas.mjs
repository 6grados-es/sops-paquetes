#!/usr/bin/env node
// horas.mjs: cuenta las horas que Claude te ahorra. Todo pasa en tu ordenador: no abre ninguna conexión.
// De los registros de Claude Code saca minutos, títulos, número de mensajes y, de lo que se escribió,
// nombres de archivo y su tamaño. Nunca imprime ni guarda el texto de tus chats ni de tus archivos.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { pagina } from './pagina.mjs';

export const REGLAS = 1;
const HUECO = 5, TOPE_YA_MIN = 45 * 60, VECES_SIN_RESULTADO = 20, SEMANAS_ATRAS = 5;
const TIPOS = ['ya', 'nuevo', 'construir', 'puesta'];
const CASA = os.homedir();

// ── fechas (siempre en la hora de este ordenador) ──
const dos = (n) => String(n).padStart(2, '0');
export const diaDe = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };
const sumaDias = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const lunesDe = (dia) => sumaDias(dia, -((new Date(dia + 'T12:00:00Z').getUTCDay() + 6) % 7));
const esDia = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || '') && !Number.isNaN(Date.parse(x + 'T12:00:00Z')) && sumaDias(x, 0) === x; // el 31 de febrero no vale

// ── ficheros propios ──
let DIR = process.env.HORAS_DIR || path.join(CASA, 'mis-horas-ahorradas'); // otro nombre que la carpeta del ZIP: borrar la descarga no borra tus semanas
const lee = (f, si = null) => {
  let t;
  try { t = fs.readFileSync(f, 'utf8'); } catch { return si; }
  try { return JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { throw new Error(`${f} no es un JSON válido: ${e.message}`); }
};
const guarda = (f, x) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', typeof x === 'string' ? x : JSON.stringify(x, null, 1) + '\n'); fs.renameSync(f + '.tmp', f); };
const fSemana = (l) => path.join(DIR, 'semanas', `${l}.json`);
const fTrabajo = (l, n) => path.join(DIR, 'trabajo', l, n);
// Las semanas guardadas. Una que no se pueda leer no tapa a las demás: se avisa y no se toca.
export const rotas = [];
export const semanas = () => {
  let l = [];
  try { l = fs.readdirSync(path.join(DIR, 'semanas')).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort(); } catch { return []; }
  rotas.length = 0;
  return l.flatMap((f) => {
    try { const s = lee(path.join(DIR, 'semanas', f)); if (s?.semana && Array.isArray(s.filas) && Array.isArray(s.dias)) return [s]; } catch { /* rota */ }
    rotas.push(f.slice(0, -5));
    return [];
  });
};
const semanaSiSeLee = (l) => { try { return lee(fSemana(l)); } catch { return null; } };
// Antes de pisar una semana se guarda cómo estaba, para poder deshacer.
const dirCopias = (l) => path.join(DIR, 'copias', l);
const copiasDe = (l) => { try { return fs.readdirSync(dirCopias(l)).filter((f) => /^\d{4}\.json$/.test(f)).sort(); } catch { return []; } };
function guardaSemana(l, s) {
  if (fs.existsSync(fSemana(l)) && fs.readFileSync(fSemana(l), 'utf8') !== JSON.stringify(s, null, 1) + '\n') {
    const n = Number(copiasDe(l).at(-1)?.slice(0, 4) || 0) + 1;
    fs.mkdirSync(dirCopias(l), { recursive: true });
    fs.copyFileSync(fSemana(l), path.join(dirCopias(l), String(n).padStart(4, '0') + '.json'));
  }
  guarda(fSemana(l), s);
}

// Un título puede llevar un correo, un número largo o una clave: se tapan.
const tapar = (x, max = 90) => String(x ?? '').replace(/\s+/g, ' ').trim()
  .replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu, '[correo]')
  .replace(/\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]{4}){3,8}(?:[ -]?[A-Z0-9]{1,4})?\b/g, '[cuenta]')
  .replace(/(?:sk|pk|rk|gh[pousr]|sbp|xox[abp]|eyJ|AKIA|AIza)[-_A-Za-z0-9.]{8,}/g, '[clave]')
  .replace(/\b\d{8}[- ]?[A-Z]\b|(?:\+?\d[ .-]?){9,}/g, '[número]')
  .slice(0, max);

// ── leer los registros ──
const NO_ES_TUYO = ['<command-', '<local-command', '<task-notification', '<system-reminder', '<bash-', '<scheduled-task', '<user-prompt-submit-hook', '<side-', '<ci-monitor', '[Request interrupted', 'Caveat:', 'This session is being continued'];
const textoDe = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.filter((b) => b && b.type === 'text').map((b) => b.text).join(' ') : '');
// La terminal y el editor no siempre marcan quién escribe; la app de escritorio sí.
const SIN_MARCA = ['cli', 'claude-vscode', 'claude-jetbrains'];
// ¿Este renglón es un mensaje escrito por la persona? 'si', 'quizá' (sin marca) o no. El texto no sale de aquí.
function esTuyo(e, sub) {
  if (e.type === 'attachment') return !sub && e.attachment?.commandMode === 'prompt' && e.attachment?.origin?.kind === 'human' && 'si';
  if (e.type !== 'user' || sub || e.isSidechain || e.isMeta || e.isCompactSummary) return false;
  const c = e.message?.content;
  if (Array.isArray(c) && c.some((b) => b?.type === 'tool_result')) return false;
  if (e.origin) return e.origin.kind === 'human' && 'si';
  if (!SIN_MARCA.includes(e.entrypoint)) return false;
  const t = textoDe(c).trimStart();
  return ((t !== '' && !NO_ES_TUYO.some((x) => t.startsWith(x))) || (Array.isArray(c) && c.some((b) => b?.type === 'image'))) && 'quizá';
}

// El título que le puso la app de escritorio, para los chats que no lo llevan en su registro.
function titulosDeLaApp(desde) {
  const base = process.platform === 'darwin' ? path.join(CASA, 'Library', 'Application Support', 'Claude')
    : process.platform === 'win32' ? path.join(process.env.APPDATA || path.join(CASA, 'AppData', 'Roaming'), 'Claude') : path.join(CASA, '.config', 'Claude');
  const out = new Map();
  const mirar = (dir, n) => {
    let l = [];
    try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const d of l) {
      const p = path.join(dir, d.name);
      if (d.isDirectory() && n < 2) mirar(p, n + 1);
      else if (/^local_.*\.json$/.test(d.name) && fs.statSync(p).mtimeMs >= desde) { // son miles: solo las del periodo
        try { const j = JSON.parse(fs.readFileSync(p, 'utf8')); if (j.title) for (const id of [j.cliSessionId, ...(j.priorCliSessionIds || [])]) if (id) out.set(id, tapar(j.title)); } catch { /* otro formato: sin título */ }
      }
    }
  };
  mirar(path.join(base, 'claude-code-sessions'), 0);
  return out;
}

function jsonls(dir, desde, out = []) {
  let l = [];
  try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const d of l.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) jsonls(p, desde, out);
    else if (d.name.endsWith('.jsonl') && fs.statSync(p).mtimeMs >= desde) out.push(p);
  }
  return out;
}

export async function leerRegistros(raiz, desdeMs) {
  const base = path.join(raiz, 'projects');
  const S = new Map(), vistos = new Set();
  for (const f of jsonls(base, desdeMs)) {
    const rel = path.relative(base, f).split(path.sep);
    const sub = rel.length > 2; // un subchat: su trabajo cuenta dentro del chat que lo lanzó
    const id = sub ? rel[1] : path.basename(f, '.jsonl');
    let s = S.get(id);
    if (!s) S.set(id, (s = { id, titulo: '', puesto: false, ev: [], mios: [], sinMarca: [], marcado: false, entrada: '', escritos: [], commits: [] }));
    for await (const linea of readline.createInterface({ input: fs.createReadStream(f, 'utf8'), crlfDelay: Infinity })) {
      // Los renglones que no son mensajes ni títulos (y suelen ser enormes) no se abren.
      if (linea.startsWith('{"type":"') && !/^\{"type":"(custom-title|ai-title|user|assistant|system|attachment)"/.test(linea)) continue;
      let e;
      try { e = JSON.parse(linea); } catch { continue; }
      if (!e || typeof e !== 'object') continue;
      if (e.type === 'custom-title' || e.type === 'ai-title') {
        const t = e.customTitle || e.aiTitle || e.title;
        if (t && !sub && (e.type === 'custom-title' || !s.puesto)) { s.titulo = tapar(t); s.puesto = e.type === 'custom-title'; }
        continue;
      }
      if (!['user', 'assistant', 'system', 'attachment'].includes(e.type)) continue;
      const t = Date.parse(e.timestamp);
      if (!t || t < desdeMs) continue;
      const tuyo = esTuyo(e, sub);
      if (e.type === 'attachment' && !tuyo) continue;
      if (e.uuid) { if (vistos.has(e.uuid)) continue; vistos.add(e.uuid); } // un chat retomado repite renglones
      s.ev.push(t);
      if (e.origin || e.attachment?.origin) s.marcado = true;
      if (tuyo === 'si') s.mios.push(t);
      else if (tuyo) s.sinMarca.push(t);
      if (e.type !== 'assistant' || !Array.isArray(e.message?.content)) continue;
      for (const b of e.message.content) {
        if (b?.type !== 'tool_use') continue;
        const i = b.input || {};
        const ruta = i.file_path || i.notebook_path;
        if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(b.name) && ruta) {
          const texto = i.content ?? i.new_string ?? i.new_source ?? (i.edits || []).map((x) => x.new_string).join('\n');
          s.escritos.push([t, String(ruta), String(texto || '').split('\n').length]);
        } else if (/^(Bash|PowerShell)$/.test(b.name) && /\bgit\b[^|;&\n]*\bcommit\b/.test(i.command || '')) s.commits.push(t);
      }
    }
  }
  const titulos = [...S.values()].some((s) => !s.titulo && (s.mios.length || s.sinMarca.length)) ? titulosDeLaApp(desdeMs) : new Map();
  for (const s of S.values()) {
    if (!s.mios.length && !s.marcado) s.mios = s.sinMarca; // en un chat con marcas, lo sin marca no es tuyo
    if (!s.titulo) s.titulo = titulos.get(s.id) || '';
  }
  return [...S.values()];
}

// ── tu rato ──
// Un minuto es tuyo si Claude estaba en marcha (menos de 5 min entre un paso y el siguiente) y queda a menos
// de 5 min de un mensaje tuyo en ese chat. Si ese minuto lo tienen varios chats, se reparte entre ellos.
export function minutosPorChat(sesiones) {
  const porMinuto = new Map();
  for (const s of sesiones) {
    if (!s.mios.length) continue;
    const ev = [...s.ev].sort((a, b) => a - b);
    const marcha = new Set();
    for (let i = 1; i < ev.length; i++) if (ev[i] - ev[i - 1] < HUECO * 6e4) for (let m = Math.floor(ev[i - 1] / 6e4); m < Math.floor(ev[i] / 6e4); m++) marcha.add(m);
    const cerca = new Set();
    for (const t of s.mios) { const x = Math.floor(t / 6e4); for (let m = x - HUECO; m < x + HUECO; m++) cerca.add(m); }
    for (const m of marcha) if (cerca.has(m)) (porMinuto.get(m) || porMinuto.set(m, []).get(m)).push(s.id);
  }
  const out = new Map(); // id → { día → minutos }
  for (const [m, ids] of porMinuto) {
    const dia = diaDe(m * 6e4);
    for (const id of ids) { const d = out.get(id) || out.set(id, {}).get(id); d[dia] = (d[dia] || 0) + 1 / ids.length; }
  }
  return out;
}

// Cuánto hay en un archivo, sin enseñar nada de él.
function tamano(ruta, escritas) {
  try {
    const st = fs.statSync(ruta);
    if (!st.isFile() || st.size > 6e6) throw 0;
    const t = fs.readFileSync(ruta, 'utf8');
    const sec = /\.html?$/i.test(ruta) ? (t.match(/<section\b/gi) || []).length : /\.md$/i.test(ruta) ? (t.match(/^#{1,3} /gm) || []).length : 0;
    return { lineas: t.split('\n').length, ...(sec > 1 ? { secciones: sec } : {}) };
  } catch { return { lineas: escritas }; }
}
const DE_PASO = /[\\/](?:scratchpad|node_modules|tool-results|memory)[\\/]|^(?:\/private)?\/(?:tmp|var\/folders)\/|[\\/]AppData[\\/]Local[\\/]Temp[\\/]|[\\/]mis-horas-ahorradas[\\/](?:ejemplo[\\/])?(?:trabajo|semanas|copias)[\\/]/i;
function archivosDe(s, lunes) {
  const m = new Map();
  for (const [t, ruta, lineas] of s.escritos) {
    if (lunesDe(diaDe(t)) !== lunes || DE_PASO.test(ruta.startsWith(CASA + path.sep) ? ruta.slice(CASA.length) : ruta)) continue;
    const a = m.get(ruta) || m.set(ruta, [0, 0]).get(ruta);
    a[0]++; a[1] += lineas;
  }
  return { n: m.size, lista: [...m].sort((a, b) => b[1][1] - a[1][1]).slice(0, 15).map(([ruta, [veces, l]]) => ({ nombre: tapar(ruta.split(/[\\/]/).slice(-2).join('/')), veces, ...tamano(ruta, l) })) };
}

export function medidaDeSemana(sesiones, minutos, lunes) {
  const fin = sumaDias(lunes, 6);
  const dentro = (d) => d >= lunes && d <= fin;
  const chats = [], sinTi = [];
  for (const s of sesiones) {
    const corto = s.id.slice(0, 8);
    const dias = Object.fromEntries(Object.entries(minutos.get(s.id) || {}).filter(([d]) => dentro(d)).sort());
    const mensajes = s.mios.filter((t) => dentro(diaDe(t))).length;
    const a = archivosDe(s, lunes);
    const commits = s.commits.filter((t) => dentro(diaDe(t))).length;
    const c = { id: corto, titulo: s.titulo || 'Chat sin título', dias, min: Math.round(Object.values(dias).reduce((x, y) => x + y, 0) * 100) / 100, mensajes, n_archivos: a.n, archivos: a.lista, commits };
    if (mensajes || c.min) chats.push(c);
    else if ((a.n || commits) && s.ev.some((t) => dentro(diaDe(t)))) sinTi.push({ id: corto, titulo: c.titulo, n_archivos: a.n, archivos: a.lista, commits });
  }
  const orden = (x, y) => (Object.keys(x.dias || {})[0] || '').localeCompare(Object.keys(y.dias || {})[0] || '') || x.id.localeCompare(y.id);
  return { semana: lunes, hasta: fin, chats: chats.sort(orden), trabajos_sin_ti: sinTi.sort((x, y) => x.id.localeCompare(y.id)) };
}

async function medir(op) {
  const hoy = op.hoy, raiz = op.registros || process.env.CLAUDE_CONFIG_DIR || path.join(CASA, '.claude');
  const n = op.semanas === undefined ? SEMANAS_ATRAS : Number(op.semanas);
  if (!Number.isInteger(n) || n < 1 || n > 260) throw new Error('--semanas pide un número de semanas, por ejemplo --semanas 20.');
  let lunes = Array.from({ length: n }, (_, i) => sumaDias(lunesDe(hoy), -7 * (n - i))); // solo semanas terminadas
  if (op.semana) {
    if (!esDia(op.semana)) throw new Error('--semana pide una fecha AAAA-MM-DD.');
    lunes = [lunesDe(op.semana)];
    if (sumaDias(lunes[0], 6) >= hoy) throw new Error('Esa semana aún no ha terminado: solo se cuentan semanas completas.');
  }
  // Una semana que no se puede leer no para la pasada: se avisa y se deja como está.
  const faltan = lunes.filter((l) => {
    if (op.rehacer) return true;
    try { return !lee(fSemana(l))?.cerrada; } catch { console.log(`Ojo: no puedo leer la semana ${l}. La dejo como está; para rehacerla, --semana ${l} --rehacer.`); return false; }
  });
  if (!faltan.length) { console.log('Al día: no falta ninguna semana por contar.'); return pintar(); }
  // Un día de margen por el cambio de hora y la medianoche.
  const sesiones = await leerRegistros(raiz, Date.parse(sumaDias(faltan[0], -1) + 'T00:00:00Z'));
  const minutos = minutosPorChat(sesiones);
  let antes = '';
  try { antes = fs.readFileSync(path.join(DIR, 'antes.md'), 'utf8').trim(); } catch { /* sin tabla */ }
  const listas = [];
  for (const l of faltan) {
    const m = medidaDeSemana(sesiones, minutos, l);
    if (!m.chats.length && !m.trabajos_sin_ti.length) continue;
    const vieja = semanaSiSeLee(l);
    const fijas = (vieja?.filas || []).filter((f) => f.corregida || f.a_mano).map((f) => ({ tarea: f.tarea, chats: f.chats }));
    guarda(fTrabajo(l, 'medida.json'), { ...m, ...(antes ? { antes } : {}), ...(fijas.length ? { ya_fijadas: fijas } : {}) });
    for (const x of ['estimacion.json', 'segunda.json', 'ciego.json']) if (op.rehacer && fs.existsSync(fTrabajo(l, x))) fs.renameSync(fTrabajo(l, x), fTrabajo(l, x + '.anterior'));
    listas.push(`${l}: ${m.chats.length} chats, ${Math.round(m.chats.reduce((a, c) => a + c.min, 0))} min tuyos, ${m.trabajos_sin_ti.length} trabajos sin ti → ${fTrabajo(l, 'medida.json')}`);
  }
  if (!listas.length) console.log(`No hay registros de Claude Code en las semanas que faltan (${faltan.join(', ')}) en ${path.join(raiz, 'projects')}.`);
  else console.log(`Semanas medidas (estima cada una):\n${listas.join('\n')}`);
}

// ── de la estimación a la semana cerrada ──
const norma = (x) => String(x).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
const num = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Number(x) : 0);
const primera = (t) => (num(t.unidades) + num(t.repetidas) / 3) * num(t.min_unidad);

function cargar(l) {
  const medida = lee(fTrabajo(l, 'medida.json'));
  if (!medida) throw new Error(`Falta medir la semana ${l} (orden «medir»).`);
  const est = lee(fTrabajo(l, 'estimacion.json'));
  if (!est) throw new Error(`Falta ${fTrabajo(l, 'estimacion.json')}.`);
  if (!Array.isArray(est.tareas) || est.tareas.some((t) => !t || (t.chats !== undefined && !Array.isArray(t.chats))) || (est.usos !== undefined && !Array.isArray(est.usos))) throw new Error(`${fTrabajo(l, 'estimacion.json')}: hace falta {"tareas": [...], "usos": [...]}, y «chats» es una lista.`);
  return { medida, est };
}

// Las diez tareas más grandes, sin la primera cifra ni el rato, para que otro las estime a ciegas.
function revisar(l) {
  const { medida, est } = cargar(l);
  const chats = new Map([...medida.chats, ...medida.trabajos_sin_ti].map((c) => [c.id, c]));
  const top = (est.tareas || []).filter((t) => t.tipo !== 'puesta' && primera(t) > 0).sort((a, b) => primera(b) - primera(a)).slice(0, 10);
  guarda(fTrabajo(l, 'ciego.json'), { tareas: top.map((t) => ({ tarea: t.tarea, chats: (t.chats || []).map((id) => { const c = chats.get(id) || {}; return { titulo: c.titulo, archivos: c.archivos, commits: c.commits }; }) })), antes: medida.antes });
  console.log(`${top.length} tareas para la segunda estimación: ${fTrabajo(l, 'ciego.json')}\nEl resultado va en ${fTrabajo(l, 'segunda.json')}: [{"tarea": "...", "min": 0}]`);
}

// Reparte minutos con decimales en enteros que suman lo mismo.
function redondear(l, total = Math.round(l.reduce((a, b) => a + b, 0))) {
  const out = l.map(Math.floor);
  const orden = l.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const resto = total - out.reduce((a, b) => a + b, 0);
  for (let k = 0; k < resto && k < orden.length; k++) out[orden[k][1]]++;
  for (let k = orden.length - 1, q = -resto; k >= 0 && q > 0; k--) if (out[orden[k][1]]) { out[orden[k][1]]--; q--; }
  return out;
}

export function calcular(medida, est, segunda, vieja, sinSegunda) {
  const fijas = (vieja?.filas || []).filter((f) => f.corregida || f.a_mano);
  const chats = new Map(medida.chats.map((c) => [c.id, c]));
  const todos = new Map([...medida.chats, ...medida.trabajos_sin_ti].map((c) => [c.id, c]));
  const tareas = est.tareas || [], fallos = [];
  const clave = (l) => [...(l || [])].sort().join(',');
  const nombres = new Set();
  for (const t of tareas) {
    if (!t.tarea || !TIPOS.includes(t.tipo)) fallos.push(`«${t.tarea || '?'}»: «tipo» tiene que ser ${TIPOS.join(', ')}.`);
    if (nombres.has(norma(t.tarea))) fallos.push(`«${t.tarea}» está dos veces: cada hora entra una sola vez.`);
    nombres.add(norma(t.tarea));
    if (!t.chats?.length || t.chats.some((id) => !todos.has(id))) fallos.push(`«${t.tarea}»: pon en «chats» los id de la medida.`);
    if (t.tipo !== 'puesta' && !String(t.cuenta || '').trim()) fallos.push(`«${t.tarea}»: falta «cuenta» (unidades × minutos).`);
  }
  const cubiertos = new Set([...tareas, ...fijas].flatMap((t) => t.chats || []));
  for (const c of medida.chats) if (!cubiertos.has(c.id)) fallos.push(`El chat ${c.id} («${c.titulo}») no tiene ninguna tarea. Si no salió nada, ponle unidades 0.`);
  // Lo corregido a mano manda: la tarea nueva que repite una fijada se cae.
  const caen = new Set();
  for (const f of fijas) {
    const mismo = tareas.filter((t) => norma(t.tarea) === norma(f.tarea));
    mismo.forEach((t) => caen.add(t));
    // Misma conversación y otro nombre: podría ser la misma contada dos veces. Que se diga.
    if (!mismo.length) for (const t of tareas) if (!t.otra && f.chats?.length && clave(t.chats) === clave(f.chats)) fallos.push(`«${t.tarea}» sale del mismo chat que «${f.tarea}», que ya está fijada: si es la misma, llámala igual; si es otra, ponle "otra": true.`);
  }
  if (fallos.length) throw new Error('No cierro la semana:\n- ' + fallos.join('\n- '));

  // Tu rato: el de cada chat se reparte entre sus tareas (según «partes», si las hay).
  // Lo que ya se llevan las filas corregidas no se vuelve a repartir.
  const rato = tareas.map(() => 0), deCada = tareas.map(() => ({}));
  for (const [id, c] of chats) {
    const suyas = tareas.map((t, i) => [t, i]).filter(([t]) => !caen.has(t) && t.chats.includes(id));
    const libre = Math.max(0, c.min - fijas.reduce((a, f) => a + (f.por_chat?.[id] || 0), 0));
    const pesos = suyas.map(([t]) => num(t.partes?.[t.chats.indexOf(id)]) || 1);
    const s = pesos.reduce((a, b) => a + b, 0);
    suyas.forEach(([, i], k) => { const x = (libre * pesos[k]) / s; rato[i] += x; deCada[i][id] = Math.round(x * 100) / 100; });
  }
  // El redondeo cuadra con el total medido, contando lo que ya tienen las filas corregidas.
  const medidas = fijas.filter((f) => f.por_chat), ya = medidas.reduce((a, f) => a + Object.entries(f.por_chat).reduce((b, [id, m]) => b + (chats.has(id) ? m : 0), 0), 0);
  const enteros = redondear(rato, Math.max(0, Math.round(rato.reduce((a, b) => a + b, 0) + ya) - medidas.reduce((a, f) => a + f.rato, 0)));
  const otra = new Map((segunda || []).map((x) => [norma(x.tarea), num(x.min)]));
  const primeras = tareas.map(primera);
  const grandes = new Set(tareas.map((t, i) => i).filter((i) => tareas[i].tipo !== 'puesta' && primeras[i] > 0).sort((a, b) => primeras[b] - primeras[a]).slice(0, 10));
  const sinCifra = [...grandes].filter((i) => !caen.has(tareas[i]) && !otra.has(norma(tareas[i].tarea)));
  if (sinCifra.length && !sinSegunda) throw new Error('No cierro la semana: en segunda.json faltan (con el nombre igual): ' + sinCifra.map((i) => `«${tareas[i].tarea}»`).join(', ') + '.');
  const filas = tareas.map((t, i) => {
    const r = enteros[i], a = primeras[i], b = otra.get(norma(t.tarea));
    let sin = t.tipo === 'puesta' ? 0 : a;
    const notas = [];
    if (t.tipo !== 'puesta' && grandes.has(i) && b !== undefined && Math.max(a, b) > 1.5 * Math.min(a, b)) { sin = (a + b) / 2; notas.push(`dos estimaciones lejanas (${Math.round(a)} y ${Math.round(b)} min): media`); }
    const visto = t.chats.some((id) => todos.get(id).n_archivos || todos.get(id).commits);
    // Un rato que se queda en 0 al redondear cuenta como 1 minuto: si no, la tarea se anularía entera.
    if (!visto && sin > VECES_SIN_RESULTADO * Math.max(1, r)) { sin = VECES_SIN_RESULTADO * Math.max(1, r); notas.push('sin resultado a la vista: tope de 20 veces tu rato'); }
    const dia = esDia(t.dia) && t.dia >= medida.semana && t.dia <= medida.hasta ? t.dia : t.chats.flatMap((id) => Object.keys(todos.get(id).dias || {})).sort()[0] || medida.hasta;
    return { tarea: tapar(t.tarea, 120), tipo: t.tipo, dia, chats: t.chats, cuenta: tapar(t.cuenta, 200), personal: !!t.personal, sin_ia: sin, rato: r, por_chat: deCada[i], notas, rato_origen: 'medido' };
  }).filter((f, i) => !caen.has(tareas[i]));
  // En «lo que ya hacías» (sin lo personal) no caben más de 45 h a la semana.
  const topable = filas.filter((f) => f.tipo === 'ya' && !f.personal);
  const suma = topable.reduce((a, f) => a + f.sin_ia, 0);
  if (suma > TOPE_YA_MIN) for (const f of topable) { f.sin_ia *= TOPE_YA_MIN / suma; f.notas.push('tope de 45 h a la semana: recortada en proporción'); }
  // El sistema que trabaja sin ti: (antes − después) × usos, y sin prueba, 0.
  const vistos = new Set();
  for (const u of est.usos || []) {
    if (!u.tarea || nombres.has(norma(u.tarea)) || vistos.has(norma(u.tarea))) continue;
    vistos.add(norma(u.tarea));
    const n = String(u.prueba || '').trim() ? Math.round(num(u.usos)) : 0;
    if (fijas.some((f) => norma(f.tarea) === norma(u.tarea))) continue;
    filas.push({ tarea: tapar(u.tarea, 120), tipo: 'sistema', dia: medida.hasta, chats: [], cuenta: n ? `(${num(u.antes_min)} − ${num(u.despues_min)}) min × ${n} usos; se ve en: ${tapar(u.prueba, 100)}` : 'sin prueba de uso: cuenta 0', sin_ia: num(u.antes_min) * n, rato: Math.round(num(u.despues_min) * n), notas: [], rato_origen: 'estimado', de_sistema: true });
  }
  for (const f of filas) f.sin_ia = Math.round(f.sin_ia);
  const dias = Array.from({ length: 7 }, (_, i) => Math.round(medida.chats.reduce((a, c) => a + (c.dias[sumaDias(medida.semana, i)] || 0), 0)));
  return { semana: medida.semana, hasta: medida.hasta, reglas: REGLAS, cerrada: true, medido: true, segunda_estimacion: otra.size > 0 && !sinCifra.length, dias,
    chats: medida.chats.map((c) => ({ id: c.id, titulo: c.titulo, min: Math.round(c.min), mensajes: c.mensajes, dias: Object.keys(c.dias) })),
    filas: [...filas, ...fijas].sort((a, b) => (a.tipo === 'puesta') - (b.tipo === 'puesta') || ahorroDe(b) - ahorroDe(a)) };
}

// Una tarea nunca resta: el ahorro de cada fila es como poco 0.
export const ahorroDe = (f) => (f.tipo === 'puesta' ? 0 : Math.max(0, f.sin_ia - f.rato));
export function totales(s) {
  const t = { sin_ia: 0, rato: 0, ahorro: 0, puesta: 0 };
  for (const f of s.filas) {
    if (f.tipo === 'puesta') t.puesta += f.rato;
    else { t.sin_ia += f.sin_ia; t.rato += f.rato; t.ahorro += ahorroDe(f); }
  }
  return t;
}
export const hm = (m) => { const x = Math.round(m); return x < 60 ? `${x} min` : `${Math.floor(x / 60)} h ${dos(x % 60)} min`; };

function pintar() {
  const todas = semanas();
  if (rotas.length) console.log(`Ojo: no puedo leer la semana ${rotas.join(', ')} (${path.join(DIR, 'semanas')}). No la toco; con «deshacer <semana>» vuelve la copia anterior, si la hay.`);
  const f = path.join(DIR, 'mis-horas.html');
  guarda(f, pagina(todas, { totales, ahorroDe, hm, rotas, demo: fs.existsSync(path.join(DIR, 'ES-UN-EJEMPLO')) }));
  console.log(`Tu página: ${f}`);
}
function contar(s) {
  const t = totales(s);
  console.log(`Semana ${s.semana} a ${s.hasta}: sin IA ${hm(t.sin_ia)} · tú ${hm(t.rato)} · ahorro ${hm(t.ahorro)}${t.puesta ? ` · aparte, ${hm(t.puesta)} de poner a punto (no suma)` : ''}`);
  s.filas.forEach((x, i) => console.log(`  ${i + 1}. ${x.tarea} [${x.tipo}] ${x.tipo === 'puesta' ? hm(x.rato) : `${hm(x.sin_ia)} − ${hm(x.rato)} = ${hm(ahorroDe(x))}`}${x.corregida ? ' (corregida)' : x.a_mano ? ' (a mano)' : ''}`));
}

function cerrar(l, op) {
  // Con --rehacer, una semana ilegible se vuelve a hacer; guardaSemana deja antes su copia.
  const vieja = op.rehacer ? semanaSiSeLee(l) : lee(fSemana(l));
  if (vieja?.cerrada && !op.rehacer) { console.log(`La semana ${l} ya estaba cerrada: no se toca.`); contar(vieja); return pintar(); }
  const { medida, est } = cargar(l);
  const seg = lee(fTrabajo(l, 'segunda.json'));
  if (!seg && !op['sin-segunda'] && (est.tareas || []).some((t) => t.tipo !== 'puesta')) throw new Error('Falta la segunda estimación (orden «revisar»). Si aquí no puedes lanzar un subagente, repite con --sin-segunda: la página lo dirá.');
  const s = calcular(medida, est, Array.isArray(seg) ? seg : seg?.tareas, vieja, op['sin-segunda']);
  guardaSemana(l, s);
  contar(s);
  pintar();
}

function semanaExistente(l) {
  if (!esDia(l)) throw new Error('Di la semana con una fecha suya, AAAA-MM-DD.');
  return lunesDe(l);
}
// Solo cifras escritas: «--horas» sin número o vacío no puede acabar valiendo 1 hora ni 0.
const cifra = (x) => (typeof x === 'string' && /^\d+([.,]\d+)?$/.test(x.trim()) ? Number(x.trim().replace(',', '.')) : NaN);
const minutosDe = (op, h, m) => (op[h] !== undefined ? cifra(op[h]) * 60 : cifra(op[m]));

function corregir(fecha, cual, op) {
  const l = semanaExistente(fecha), s = lee(fSemana(l));
  if (!s) throw new Error(`La semana ${l} no está contada.`);
  const porNumero = /^\d+$/.test(cual || '') ? s.filas[Number(cual) - 1] : null;
  const iguales = s.filas.filter((f) => norma(f.tarea) === norma(cual || ''));
  const parecidas = iguales.length ? iguales : s.filas.filter((f) => cual && norma(f.tarea).includes(norma(cual)));
  const f = porNumero || (parecidas.length === 1 ? parecidas[0] : null);
  if (!f) throw new Error(`No sé qué tarea es «${cual}». Están:\n${s.filas.map((x, i) => `${i + 1}. ${x.tarea}`).join('\n')}`);
  const nuevo = minutosDe(op, 'horas', 'minutos');
  if (!(nuevo >= 0)) throw new Error('Di cuánto habrías tardado: --horas 3 (o --minutos 45).');
  if (f.tipo === 'puesta') throw new Error('Poner a punto no suma, así que no lleva cifra sin IA.');
  if (f.calculado === undefined) f.calculado = f.sin_ia;
  Object.assign(f, { sin_ia: Math.round(nuevo), corregida: true });
  guardaSemana(l, s);
  console.log(`Corregida «${f.tarea}»: antes ${hm(f.calculado)}, ahora ${hm(f.sin_ia)}. Guardado en ${fSemana(l)}`);
  contar(s);
  pintar();
}

function anadir(fecha, tarea, op) {
  const l = semanaExistente(fecha);
  const sin = minutosDe(op, 'horas', 'minutos'), rato = cifra(op['mi-rato']);
  if (esDia(fecha) && fecha > op.hoy) throw new Error('Ese día aún no ha llegado.');
  if (!tarea || !(sin >= 0) || !(rato >= 0)) throw new Error('Uso: anadir AAAA-MM-DD "Tarea" --minutos <sin IA> (o --horas) --mi-rato <minutos>');
  const s = lee(fSemana(l)) || { semana: l, hasta: sumaDias(l, 6), reglas: REGLAS, cerrada: false, medido: false, dias: [0, 0, 0, 0, 0, 0, 0], chats: [], filas: [] };
  if (s.filas.some((f) => norma(f.tarea) === norma(tarea))) throw new Error('Esa tarea ya está en la semana: usa «corregir».');
  const tipo = ['ya', 'nuevo', 'construir'].includes(op.tipo) ? op.tipo : 'ya';
  s.filas.push({ tarea: tapar(tarea, 120), tipo, dia: fecha, chats: [], cuenta: 'añadida a mano', sin_ia: Math.round(sin), rato: Math.round(rato), notas: [], rato_origen: 'estimado', a_mano: true });
  guardaSemana(l, s);
  contar(s);
  pintar();
}

function deshacer(fecha) {
  const l = semanaExistente(fecha), ultima = copiasDe(l).at(-1);
  if (!ultima) throw new Error(`No hay nada que deshacer en la semana ${l}.`);
  if (fs.existsSync(fSemana(l))) fs.copyFileSync(fSemana(l), path.join(dirCopias(l), 'deshecha.json'));
  fs.renameSync(path.join(dirCopias(l), ultima), fSemana(l));
  console.log(`Semana ${l}: ha vuelto a como estaba antes del último cambio.`);
  const s = semanaSiSeLee(l);
  if (s?.filas) contar(s);
  pintar();
}

// ── el ejemplo inventado ──
async function demo() {
  DIR = path.join(DIR, 'ejemplo');
  // Solo se vacía una carpeta que este mismo guion marcó como ejemplo.
  if (fs.existsSync(path.join(DIR, 'ES-UN-EJEMPLO'))) fs.rmSync(DIR, { recursive: true, force: true });
  else if (fs.existsSync(DIR)) throw new Error(`Ya hay una carpeta ${DIR} que no es el ejemplo: no la toco.`);
  guarda(path.join(DIR, 'ES-UN-EJEMPLO'), 'Datos inventados.\n');
  const e = lee(path.join(path.dirname(fileURLToPath(import.meta.url)), 'ejemplo.json'));
  for (const a of e.anteriores) guarda(fSemana(a.semana), { semana: a.semana, hasta: sumaDias(a.semana, 6), reglas: REGLAS, cerrada: true, medido: true, segunda_estimacion: true, dias: [0, 0, 0, 0, 0, 0, 0], chats: [], filas: a.filas.map(([tarea, tipo, sin_ia, rato]) => ({ tarea, tipo, sin_ia, rato, dia: a.semana, chats: [], cuenta: 'ejemplo', notas: [], rato_origen: 'medido' })) });
  const l = e.medida.semana;
  guarda(fTrabajo(l, 'medida.json'), e.medida);
  guarda(fTrabajo(l, 'estimacion.json'), e.estimacion);
  guarda(fTrabajo(l, 'segunda.json'), e.segunda);
  console.log('EJEMPLO INVENTADO (no toca tus datos):');
  cerrar(l, {});
}

const USO = `Órdenes: medir [--semana AAAA-MM-DD] [--rehacer] [--semanas 5] · revisar <semana> · cerrar <semana> [--rehacer] [--sin-segunda]
  corregir <semana> <número o nombre> --horas N · anadir <día> "Tarea" --minutos N --mi-rato N · deshacer <semana> · pagina · demo`;

export async function principal(argv) {
  const op = {}, pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) pos.push(argv[i]);
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) op[argv[i].slice(2)] = argv[++i];
    else op[argv[i].slice(2)] = true;
  }
  op.hoy = esDia(op.hoy) ? op.hoy : diaDe(Date.now());
  const [que, a, b] = pos;
  if (que === 'medir') await medir(op);
  else if (que === 'revisar') revisar(semanaExistente(a));
  else if (que === 'cerrar') cerrar(semanaExistente(a), op);
  else if (que === 'corregir') corregir(a, b, op);
  else if (que === 'anadir') anadir(a, b, op);
  else if (que === 'deshacer') deshacer(a);
  else if (que === 'pagina') pintar();
  else if (que === 'demo') await demo();
  else { console.log(USO); return 2; }
  return 0;
}

let soyYo = false;
try { soyYo = fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { /* importado */ }
if (soyYo) principal(process.argv.slice(2)).then((c) => { process.exitCode = c; }, (e) => { console.error(e.message); process.exitCode = 1; });
