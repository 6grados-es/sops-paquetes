// Repaso de skills. Mac y Windows, Node 18 o más, sin dependencias.
// No tiene ninguna orden que borre: lo que cambia se copia antes y se puede deshacer.
import { chmodSync, copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { createInterface } from "node:readline";

const AYUDA = `Uso: node repasar.mjs <orden> [--proyecto CARPETA]
  copia                          copia de tus skills y ajustes
  inventario [--json]            cuántas tienes, dónde están y cuánto pesan
                                 (--con-copias: con las descripciones de las copias de trabajo)
  usos                           cuántas veces se ha usado cada una (solo nombres y fechas)
  llamadas                       quién nombra a cada skill (otras skills, ganchos, tareas, CLAUDE.md)
  apagar NOMBRE[=ESTADO] ...     estados: off, name-only, user-invocable-only, on
                                 sin --si solo enseña lo que cambiaría
  preparar NOMBRE ... [--de-nuevo]  copia de trabajo para recortar (--de-nuevo aparta la anterior y empieza otra)
  frenos NOMBRE ...              antes y después de la descripción, palabras que se caen
                                 y frases de "no / nunca / antes de" que faltan en la copia
  aplicar NOMBRE ...             pasa las copias de trabajo a las skills (con --si)
  deshacer                       deshace el último cambio (apagar o aplicar);
                                 si la skill cambió después, pide --si
  tope [fijar [NOMBRE]] [--maximo N]   tope de tamaño de cada skill`;

const args = process.argv.slice(2);
const opcion = (n) => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v ?? ""; };
const marca = (n) => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const morir = (t) => { console.error(t); process.exit(1); };

const proyectoPedido = opcion("--proyecto");
const maximo = opcion("--maximo");
const SI = marca("--si"), JSONSALIDA = marca("--json"), AUNQUE = marca("--aunque-la-llamen"), DENUEVO = marca("--de-nuevo"), CONCOPIAS = marca("--con-copias");
const [orden, ...resto] = args;

const CASA = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const PROYECTO = resolve(proyectoPedido || process.cwd());
const DATOS = join(CASA, "repaso-skills");
const esProyecto = resolve(PROYECTO, ".claude") !== resolve(CASA);
const RAICES = [["tuya", join(CASA, "skills")], ...(esProyecto ? [["proyecto", join(PROYECTO, ".claude", "skills")]] : [])];
const AJUSTES = [join(CASA, "settings.json"), ...(esProyecto ? [join(PROYECTO, ".claude", "settings.json"), join(PROYECTO, ".claude", "settings.local.json")] : [])];
const ESTADOS = ["off", "name-only", "user-invocable-only", "on"];
const NOESTA = new Set([".git", "node_modules", ".venv", "__pycache__", ".DS_Store"]);
const corta = (p) => p.startsWith(homedir()) ? "~" + p.slice(homedir().length) : p;
const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const sello = () => new Date().toISOString().replace(/[:.]/g, "-");

const leerJson = (f) => {
  if (!existsSync(f)) return {};
  try { return JSON.parse(readFileSync(f, "utf8").replace(/^\uFEFF/, "") || "{}"); }
  catch (e) { return morir(`No puedo leer ${corta(f)}: no es un JSON válido. No toco nada hasta que se arregle.\nLo que dice el lector de JSON: ${e.message}`); }
};
// Se escribe al lado y se cambia de golpe: si se corta, queda el archivo de antes, entero.
function escribir(f, datos) {
  mkdirSync(dirname(f), { recursive: true });
  const real = existsSync(f) ? realpathSync(f) : f, nuevo = `${real}.nuevo-${process.pid}`;
  writeFileSync(nuevo, datos);
  if (existsSync(real)) chmodSync(nuevo, statSync(real).mode & 0o777);
  renameSync(nuevo, real);
}
const comoJson = (o) => JSON.stringify(o, null, 2) + "\n";
const escribirJson = (f, o) => escribir(f, comoJson(o));

function ficheros(dir, vistos = new Set()) {
  if (!existsSync(dir)) return [];
  const real = realpathSync(dir);
  if (vistos.has(real)) return [];
  vistos.add(real);
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (NOESTA.has(e.name)) return [];
    const p = join(dir, e.name);
    let s; try { s = statSync(p); } catch { return []; } // enlace roto
    return s.isDirectory() ? ficheros(p, vistos) : [p];
  });
}

function descripcion(texto) {
  const cab = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(texto);
  if (!cab) return "";
  const lineas = cab[1].split(/\r?\n/);
  let todo = [];
  for (let i = 0; i < lineas.length; i++) {
    const m = /^(description|when_to_use):\s*(.*)$/.exec(lineas[i]);
    if (!m) continue;
    const trozos = [/^[>|][-+]?$/.test(m[2]) ? "" : m[2]];
    while (i + 1 < lineas.length && /^(\s+|$)/.test(lineas[i + 1])) trozos.push(lineas[++i].trim());
    todo.push(trozos.join(" ").replace(/\s+/g, " ").trim().replace(/^["']|["']$/g, ""));
  }
  return todo.join(" ");
}

function inventario() {
  const cambios = {};
  for (const f of AJUSTES) Object.assign(cambios, leerJson(f).skillOverrides || {});
  const lista = [];
  for (const [donde, raiz] of RAICES) {
    if (!existsSync(raiz)) continue;
    for (const carpeta of readdirSync(raiz).sort()) {
      const dir = join(raiz, carpeta), md = join(dir, "SKILL.md");
      if (carpeta.toLowerCase() === "synced" || carpeta === "repasar-skills" || carpeta.startsWith(".") || !existsSync(md)) continue;
      const texto = readFileSync(md, "utf8");
      const cab = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(texto)?.[1] || "";
      const nombre = carpeta;
      if (lista.some((s) => s.nombre === nombre)) continue; // la tuya manda sobre la del proyecto
      const apoyo = ficheros(dir).filter((p) => p !== md);
      lista.push({
        nombre, alias: /^name:\s*["']?([\w-]+)/m.exec(cab)?.[1] || nombre, donde, dir, enlazada: realpathSync(dir) !== join(realpathSync(raiz), carpeta),
        caracteres: texto.length, descripcion: descripcion(texto),
        apoyo: apoyo.reduce((t, p) => t + statSync(p).size, 0), archivos: apoyo.length,
        estado: cambios[nombre] || "on", soloATuMano: /^disable-model-invocation:\s*true/m.test(cab),
      });
    }
  }
  return lista;
}

const buscar = (nombre) => inventario().find((s) => s.nombre === nombre) || morir(`No tengo ninguna skill que se llame "${nombre}". Mira "inventario". Las de complementos se apagan con /plugin y las de claude.ai, en claude.ai.`);

// ---------- copias: nada se borra ----------
function copiarArbol(origen, destino) {
  for (const p of ficheros(origen)) {
    const d = join(destino, relative(origen, p));
    mkdirSync(dirname(d), { recursive: true });
    copyFileSync(p, d);
  }
}
// Deja "destino" igual que "origen". Lo que sobra no se borra: se aparta.
function igualar(origen, destino, aparte) {
  const deben = new Set(ficheros(origen).map((p) => relative(origen, p)));
  for (const p of ficheros(destino)) {
    const r = relative(destino, p);
    if (deben.has(r)) continue;
    const a = join(aparte, r);
    mkdirSync(dirname(a), { recursive: true });
    try { renameSync(p, a); }
    catch (e) { // la skill está en otro disco: se aparta a su lado, sin borrarla
      if (e.code !== "EXDEV") throw e;
      renameSync(p, `${p}.apartado-${sello()}`);
    }
  }
  copiarArbol(origen, destino);
}
const libro = () => join(DATOS, "cambios.json");
const cambiosHechos = () => (existsSync(libro()) ? JSON.parse(readFileSync(libro(), "utf8")) : []);
const apuntar = (c) => escribirJson(libro(), [...cambiosHechos(), c]);

function copia() {
  const destino = join(DATOS, "copias", sello());
  const hechas = inventario();
  for (const s of hechas) copiarArbol(s.dir, join(destino, "skills-" + s.donde, s.nombre));
  let n = 0;
  for (const f of AJUSTES) if (existsSync(f)) {
    const d = join(destino, "ajustes", `${++n}-${basename(f)}`);
    mkdirSync(dirname(d), { recursive: true });
    copyFileSync(f, d);
    chmodSync(d, 0o600);
  }
  mkdirSync(destino, { recursive: true });
  console.log(`Copia de ${hechas.length} skills y ${n} ${n === 1 ? "archivo" : "archivos"} de ajustes en ${corta(destino)}`);
}

// ---------- inventario ----------
function verInventario() {
  const l = inventario();
  // Para probar las descripciones nuevas antes de aplicarlas.
  if (CONCOPIAS) for (const s of l) { const md = join(trabajo(s), "SKILL.md"); if (existsSync(md)) s.descripcion = descripcion(readFileSync(md, "utf8")); }
  if (JSONSALIDA) return console.log(JSON.stringify(l.map(({ dir, ...s }) => ({ ...s, carpeta: corta(dir) })), null, 2));
  if (!l.length) return console.log(`No encuentro skills en ${RAICES.map((r) => corta(r[1])).join(" ni en ")}. Si las tienes en un proyecto, repite con --proyecto CARPETA.`);
  const suma = (k) => l.reduce((t, s) => t + k(s), 0);
  console.log(`${l.length} skills · ${num(suma((s) => s.caracteres))} caracteres de instrucciones · ${num(suma((s) => s.descripcion.length))} de descripciones`);
  // Las apagadas y las de solo nombre suman arriba, pero su descripción ya no se lee.
  const enCadaChat = suma((s) => (s.estado === "on" && !s.soloATuMano ? s.descripcion.length : 0));
  const leidas = enCadaChat === suma((s) => s.descripcion.length) ? "" : ` Ahora se leen ${num(enCadaChat)} caracteres de descripciones.`;
  console.log(`La descripción se lee en cada chat; el resto, solo cuando la skill se usa.${leidas}\n`);
  [...l].sort((a, b) => b.caracteres - a.caracteres).forEach((s, i) => {
    const notas = [s.donde, s.estado !== "on" ? "ya en " + s.estado : "", s.enlazada ? "enlazada" : "", s.soloATuMano ? "solo la llamas tú" : "", s.archivos ? `${s.archivos} de apoyo` : ""].filter(Boolean);
    console.log(`${String(i + 1).padStart(3)}. ${s.nombre}  ·  ${num(s.caracteres)} car.  ·  descripción ${num(s.descripcion.length)}  ·  ${notas.join(", ")}`);
  });
  if (existsSync(join(CASA, "skills", "synced"))) console.log("\nTienes además skills bajadas de claude.ai: se apagan en claude.ai, no aquí.");
  console.log("Las de complementos (nombre:skill) no salen: se apagan con /plugin.");
}

// ---------- usos ----------
async function usos() {
  const l = inventario();
  const cuenta = new Map(l.map((s) => [s.nombre, { n: 0, primera: "", ultima: "" }]));
  const registros = join(CASA, "projects");
  const fs = ficheros(registros).filter((p) => p.endsWith(".jsonl"));
  const vistos = new Set();
  let inicio = "";
  const sumar = (nombre, id, fecha) => {
    const c = cuenta.get(nombre) || cuenta.get(l.find((s) => s.alias === nombre)?.nombre);
    nombre = l.find((s) => s.nombre === nombre || s.alias === nombre)?.nombre;
    if (!c || vistos.has(id + nombre)) return;
    vistos.add(id + nombre);
    c.n++;
    const d = fecha.slice(0, 10);
    if (d && (!c.primera || d < c.primera)) c.primera = d;
    if (d > c.ultima) c.ultima = d;
  };
  for (const f of fs) {
    for await (const linea of createInterface({ input: createReadStream(f, "utf8"), crlfDelay: Infinity })) {
      const t = /"timestamp":"(\d{4}-\d\d-\d\d)/.exec(linea);
      if (t && (!inicio || t[1] < inicio)) inicio = t[1];
      if (!linea.includes('"name":"Skill"') && !linea.includes("<command-name>")) continue;
      let d; try { d = JSON.parse(linea); } catch { continue; }
      const c = d.message?.content, fecha = d.timestamp || "";
      if (d.type === "assistant" && Array.isArray(c)) {
        for (const x of c) if (x.type === "tool_use" && x.name === "Skill") sumar(String(x.input?.skill || ""), x.id, fecha);
      } else if (d.type === "user") {
        const s = typeof c === "string" ? c : (c || []).map((x) => x?.text || "").join("\n");
        // Solo una orden de verdad (el registro empieza así), no un texto pegado que la nombre.
        if (!/^\s*<command-(name|message)>/.test(s)) continue;
        const m = /<command-name>\/?([^<\s]+)<\/command-name>/.exec(s);
        if (m) sumar(m[1], d.uuid, fecha);
      }
    }
  }
  if (!inicio) return console.log(`No hay registros de chats en ${corta(registros)}. Sin registros no se quita ninguna por falta de uso.`);
  const dias = Math.floor((Date.now() - Date.parse(inicio)) / 864e5);
  console.log(`Registros desde el ${inicio} (${dias} días, ${fs.length} ${fs.length === 1 ? "archivo" : "archivos"}). Solo se miran nombres y fechas.`);
  if (dias <= 45) console.log(`OJO: es poco tiempo. "0 usos" significa "no en ${dias} días": ninguna se quita solo por eso; quedan como dudosas.\nClaude Code borra los de la terminal a los 30 días (ajuste cleanupPeriodDays); los de la app de escritorio los guarda más.`);
  console.log("Lo que usas en claude.ai o en otro ordenador no aparece aquí.\n");
  [...cuenta].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])).forEach(([nombre, c], i) =>
    console.log(`${String(i + 1).padStart(3)}. ${nombre}  ·  ${c.n} ${c.n === 1 ? "uso" : "usos"}${c.n ? `  ·  última ${c.ultima}` : ""}`));
}

// ---------- quién llama a quién ----------
function quienLlama() {
  const l = inventario();
  const fuentes = [];
  const anadir = (f, etiqueta = corta(f), dueño = "") => {
    try { if (statSync(f).size < 1e6) fuentes.push({ etiqueta, dueño, texto: readFileSync(f, "utf8") }); } catch { /* no está */ }
  };
  for (const s of l) for (const p of ficheros(s.dir)) if (/\.(md|txt|m?js|py|sh|ps1|json)$/i.test(p)) anadir(p, "la skill " + s.nombre, s.nombre);
  const bases = [CASA, ...(esProyecto ? [join(PROYECTO, ".claude")] : [])];
  for (const b of bases) {
    anadir(join(b, "CLAUDE.md"));
    for (const sub of ["scheduled-tasks", "commands", "agents", "hooks", "rules"]) for (const p of ficheros(join(b, sub))) anadir(p);
  }
  anadir(join(PROYECTO, "CLAUDE.md"));
  for (const f of AJUSTES) {
    const h = leerJson(f).hooks;
    if (h) fuentes.push({ etiqueta: "un gancho en " + corta(f), dueño: "", texto: JSON.stringify(h) });
  }
  const mapa = new Map();
  for (const s of l) {
    const n = s.nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Un nombre de una sola palabra ("informe") solo cuenta si va como /informe, `informe`, "skill informe" o "usa informe".
    const re = /[-_]/.test(s.nombre) ? new RegExp(`(?<![\\w-])${n}(?![\\w-])`) : new RegExp(`(\`|(?<![\\w.])/|(?:skill|usa|usar|llama a|lanza|invoca)(?: antes| después)?(?: la| el| a)? [«\"]?)${n}(?![\\w/-])`, "i");
    mapa.set(s.nombre, [...new Set(fuentes.filter((f) => f.dueño !== s.nombre && re.test(f.texto)).map((f) => f.etiqueta))]);
  }
  return mapa;
}
function verLlamadas() {
  console.log("Quién nombra a cada skill. Antes de apagar una nombrada, abre ese sitio y mira si la necesita.\n");
  for (const [n, q] of quienLlama()) console.log(`- ${n}: ${q.length ? q.join("; ") : "nadie"}`);
  console.log("\nNo veo lo que esté fuera de estas carpetas (tareas de claude.ai, otros ordenadores, otros proyectos).");
}

// ---------- apagar ----------
function apagar() {
  if (!resto.length) morir("Dime qué skills: apagar nombre otra=name-only");
  const llamadas = quienLlama();
  const porArchivo = new Map(), lineas = [];
  for (const pedido of resto) {
    const [nombre, estado = "off"] = pedido.split("=");
    if (!ESTADOS.includes(estado)) morir(`Estado desconocido: ${estado}. Valen ${ESTADOS.join(", ")}.`);
    const s = buscar(nombre);
    const quien = llamadas.get(nombre) || [];
    if (quien.length && (estado === "off" || estado === "user-invocable-only") && !AUNQUE)
      morir(`${nombre} la nombra: ${quien.join("; ")}. Mira si la necesita. Si aun así quieres, repite con --aunque-la-llamen. No he cambiado nada.`);
    if (s.estado === estado) { lineas.push(`- ${nombre}: ya estaba en ${estado}`); continue; }
    // Las tuyas, en tus ajustes; las del proyecto, en el ajuste local (no se sube). Si otro ajuste del proyecto ya la nombra, manda ese.
    const yaEn = AJUSTES.slice(1).reverse().find((f) => leerJson(f).skillOverrides?.[nombre] !== undefined);
    const f = yaEn || (s.donde === "tuya" ? AJUSTES[0] : join(PROYECTO, ".claude", "settings.local.json"));
    porArchivo.set(f, [...(porArchivo.get(f) || []), { nombre, estado }]);
    lineas.push(`- ${nombre}: ${s.estado} → ${estado}  (en ${corta(f)})`);
  }
  console.log(lineas.join("\n"));
  if (!porArchivo.size) return console.log("Nada que cambiar.");
  if (!SI) return console.log("\nNo he cambiado nada. Con el sí de la persona, repite la orden añadiendo --si.");
  const cambio = { tipo: "apagar", cuando: sello(), archivos: [] };
  const nuevos = [...porArchivo].map(([f, lista]) => ({ f, lista, ajustes: leerJson(f) })); // si uno está roto, no se escribe ninguno
  for (const { f, lista, ajustes } of nuevos) {
    const antes = existsSync(f) ? readFileSync(f, "utf8") : null;
    const guardado = join(DATOS, "copias", cambio.cuando, "ajustes", `${cambio.archivos.length + 1}-${basename(f)}`);
    mkdirSync(dirname(guardado), { recursive: true });
    if (antes !== null) writeFileSync(guardado, antes, { mode: 0o600 }); // los ajustes pueden llevar claves
    const claves = lista.map(({ nombre, estado }) => ({ nombre, antes: ajustes.skillOverrides?.[nombre] ?? null, despues: estado === "on" ? null : estado }));
    ajustes.skillOverrides ||= {};
    for (const { nombre, estado } of lista) {
      // "on" en un ajuste del proyecto se escribe, para ganar a uno de más abajo.
      if (estado === "on" && f === AJUSTES[0]) delete ajustes.skillOverrides[nombre];
      else ajustes.skillOverrides[nombre] = estado;
    }
    cambio.archivos.push({ f, existia: antes !== null, guardado, escrito: comoJson(ajustes), claves });
  }
  apuntar(cambio); // antes de escribir los ajustes: si se corta, se puede deshacer
  for (const { f, ajustes } of nuevos) escribirJson(f, ajustes);
  console.log('\nHecho. Se nota en un chat nuevo. Para volver atrás: "deshacer".');
}

// ---------- recorte ----------
const huella = (dir) => {
  const h = createHash("sha256");
  for (const p of ficheros(dir).sort()) h.update(relative(dir, p).replace(/\\/g, "/") + "\0").update(readFileSync(p)).update("\0");
  return h.digest("hex");
};
// Cada proyecto tiene su copia de trabajo, aunque dos skills se llamen igual.
const trabajo = (s) => join(DATOS, "prueba", s.donde === "tuya" ? s.nombre : `${s.nombre}-${createHash("sha256").update(s.dir).digest("hex").slice(0, 6)}`);
// Los nombres pedidos, sin repetir; se buscan todos antes de tocar nada.
const pedidas = () => (resto.length ? [...new Set(resto)] : [""]).map(buscar);
function preparar() { pedidas().forEach(prepararUna); }
function prepararUna(s) {
  const t = trabajo(s), aparte = join(DATOS, "copias", sello());
  if (existsSync(t) && !DENUEVO) return console.log(`Ya hay una copia de trabajo en ${corta(t)}; sigue en ella.`);
  const aMedias = `${t}.a-medias`;
  for (const [vieja, como] of [[t, "copia-de-trabajo-anterior"], [aMedias, "copia-a-medias"]])
    if (existsSync(vieja)) { mkdirSync(aparte, { recursive: true }); renameSync(vieja, join(aparte, `${como}-${basename(t)}`)); }
  copiarArbol(s.dir, aMedias);
  escribir(`${t}.origen`, huella(s.dir));
  renameSync(aMedias, t);
  console.log(`Copia de trabajo en ${corta(t)}\nRecorta ahí. La skill de verdad no se toca hasta "aplicar ${s.nombre} --si".`);
}
const FRENO = /(?<![\p{L}])(no|nunca|jamás|sin|antes de|solo si|solo con|prohibido|pide|pregunta|confirma|solo|salvo|primero|con (?:el |tu |su |mi )?(?:ok|sí|permiso)|never|don'?t|do not|ask|confirm|before|only)(?![\p{L}])/iu;
const plano = (t) => t.toLowerCase().replace(/[`*_#>|-]/g, " ").replace(/\s+/g, " ").trim();
const CABECERA = /^\uFEFF?---\r?\n[\s\S]*?\r?\n---/;
// Si una línea lleva algo con pinta de clave, no sale en pantalla.
const tapar = (x) => x.replace(/(?<![\w-])(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{24,}/g, "[clave oculta]");
const frases = (t) => t.split(/\r?\n|(?<=[.;])\s+/).map((x) => x.trim()).filter((x) => FRENO.test(x));
const esta = (frase, donde) => plano(donde).includes(plano(frase).replace(/[.;:]$/, ""));
// Palabras sueltas, sin mayúsculas ni tildes, para ver cuáles se caen al acortar. Las muy comunes no cuentan.
const COMUNES = new Set("que con los las una uno unos unas del por para sus como cuando este esta estos estas esto ese esa eso pero sin sobre entre tambien aunque diga digan dice usala usalo usar skill sirve cada todo toda todos todas the and for with use when this that".split(" "));
const palabras = (t) => new Map((t.match(/[\p{L}\p{N}]+/gu) || []).map((p) => [p.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""), p]).filter(([k, p]) => (k.length > 2 || /^(\p{Lu}{2}|ok|sí)$/u.test(p)) && !COMUNES.has(k)));
// Lo que va entre comillas en una descripción suele ser la frase con la que la piden.
const citas = (t) => [...t.matchAll(/«([^»]+)»|“([^”]+)”|"([^"]+)"/g)].map((m) => m[1] || m[2] || m[3]);

function frenos() {
  pedidas().forEach((s, i) => { if (i) console.log(""); frenosDe(s); });
}
function frenosDe(s) {
  if (!existsSync(trabajo(s))) morir(`Primero: preparar ${s.nombre}`);
  // El texto sin la cabecera: la descripción se compara aparte.
  const cuerpo = (d) => ficheros(d).filter((p) => p.endsWith(".md")).map((p) => { const t = readFileSync(p, "utf8"); return p === join(d, "SKILL.md") ? t.replace(CABECERA, "") : t; }).join("\n\n");
  const nuevo = cuerpo(trabajo(s));
  console.log(`== ${s.nombre} ==`);
  const antes = s.descripcion, md = join(trabajo(s), "SKILL.md"), despues = existsSync(md) ? descripcion(readFileSync(md, "utf8")) : "";
  if (nuevo !== cuerpo(s.dir) || huellaSinSkill(s.dir) !== huellaSinSkill(trabajo(s))) console.log("OJO: en esta copia también cambia el texto de la skill o sus archivos, no solo la descripción.");
  if (antes !== despues) {
    console.log(`Descripción: ${num(antes.length)} → ${num(despues.length)} caracteres\n  ANTES:   ${tapar(antes)}\n  DESPUÉS: ${tapar(despues) || "(vacía)"}`);
    const caidos = frases(antes).filter((x) => !esta(x, despues));
    if (caidos.length) console.log(`Frenos de la descripción que ya no están tal cual: ${caidos.length}\n` + caidos.map((x, i) => `${i + 1}. ${tapar(x)}${esta(x, nuevo) ? "  (sigue en el texto de la skill)" : ""}`).join("\n"));
    const quedan = palabras(despues), caidas = [...palabras(antes)].filter(([k]) => !quedan.has(k)).map(([, p]) => p);
    const perdidas = citas(antes).filter((x) => !plano(despues).includes(plano(x)));
    if (perdidas.length) console.log(`Frases con las que la pide que ya no están enteras: ${tapar(perdidas.map((x) => `«${x}»`).join(", "))}`);
    if (caidas.length) console.log(`Palabras que ya no están en la descripción: ${tapar(caidas.join(", "))}`);
  }
  const faltan = [...new Set(frases(cuerpo(s.dir)))].filter((x) => !esta(x, nuevo));
  if (!faltan.length) return console.log("En el texto de la skill, todas las frases con freno siguen tal cual.");
  console.log(`En el texto de la skill, frases con freno que ya no están tal cual: ${faltan.length}. Revisa una a una: o está dicha de otra forma, o la devuelves.\n`);
  faltan.forEach((x, i) => console.log(`${i + 1}. ${tapar(x)}`));
}
// Los archivos de apoyo, sin SKILL.md, para saber si la copia cambia algo más.
const huellaSinSkill = (dir) => ficheros(dir).filter((p) => p !== join(dir, "SKILL.md")).sort().map((p) => relative(dir, p).replace(/\\/g, "/") + createHash("sha256").update(readFileSync(p)).digest("hex")).join();
// Separa la cabecera en los valores que se pueden cambiar (descripción) y lo demás.
function partirCabecera(cab) {
  const otras = [], valores = [];
  let actual = null;
  for (const l of cab.replace(/^\uFEFF/, "").split(/\r?\n/).slice(1, -1)) {
    const m = /^(description|when_to_use):(?:[ \t]+(.*))?$/.exec(l);
    if (m) valores.push((actual = { primera: (m[2] || "").trim(), resto: [] }));
    else if (actual && /^(\s|$)/.test(l)) actual.resto.push(l.trim());
    else { actual = null; otras.push(l.trimEnd()); }
  }
  return { otras: otras.join("\n"), valores };
}
// Sin lector de YAML: solo se admiten las formas que seguro que Claude Code entiende.
function valorRoto({ primera, resto }) {
  if (/^[>|][-+]?$/.test(primera)) return false;
  const v = [primera, ...resto].join(" ").trim();
  if (v.startsWith('"')) return !/^"(?:[^"\\]|\\["\\])*"$/.test(v);
  if (v.startsWith("'")) return !/^'(?:[^']|'')*'$/.test(v);
  return /^[\[\]{}&*!%@`#,|>]|^[-?:](\s|$)|:(\s|$)|\s#/.test(v);
}
// Una cabecera mal escrita deja la skill sin verse.
function cabeceraRota(viejo, texto) {
  const cab = CABECERA.exec(texto)?.[0];
  if (!cab) return "no tiene cabecera (las líneas entre ---)";
  if (!descripcion(texto)) return "se ha quedado sin descripción";
  const antes = partirCabecera(CABECERA.exec(viejo)[0]), ahora = partirCabecera(cab);
  if (antes.otras !== ahora.otras) return "cambia otras líneas de la cabecera (nombre u otros ajustes); deja como estaban todas menos la descripción";
  if (ahora.valores.some(valorRoto)) return 'tiene una descripción que rompe la cabecera (": ", " #", comillas sin cerrar o un signo al principio); escríbela en una línea sin ellos';
  return "";
}
function aplicar() {
  // Primero se miran todas; si una no puede, no se cambia ninguna.
  const lista = pedidas().map((s) => {
    const t = trabajo(s), md = join(t, "SKILL.md");
    if (!existsSync(md)) morir(`No hay copia de trabajo con SKILL.md. Primero: preparar ${s.nombre}`);
    if (existsSync(`${t}.origen`) && readFileSync(`${t}.origen`, "utf8") !== huella(s.dir))
      morir(`${s.nombre} ha cambiado desde que preparaste la copia: no aplico, se perdería el cambio. Repite "preparar ${s.nombre} --de-nuevo" (la copia vieja se guarda) y recorta otra vez. No he cambiado nada.`);
    const viejo = readFileSync(join(s.dir, "SKILL.md"), "utf8"), texto = readFileSync(md, "utf8");
    const mal = CABECERA.test(viejo) && CABECERA.exec(viejo)[0] !== CABECERA.exec(texto)?.[0] && cabeceraRota(viejo, texto);
    if (mal) morir(`${s.nombre}: la copia ${mal}. No he cambiado nada.`);
    const cambia = [descripcion(viejo) !== descripcion(texto) && "la descripción", (viejo.replace(CABECERA, "") !== texto.replace(CABECERA, "") || huellaSinSkill(s.dir) !== huellaSinSkill(t)) && "el texto o los archivos de la skill"].filter(Boolean);
    console.log(`${s.nombre}: ${num(viejo.length)} → ${num(texto.length)} caracteres en SKILL.md · cambia ${cambia.join(" y ") || "nada"}`);
    if (s.enlazada) console.log(`Ojo: es un enlace; se cambia la carpeta real (${corta(realpathSync(s.dir))}), que quizá compartas.`);
    return { s, t };
  });
  if (!SI) return console.log("No he cambiado nada. Con el sí de la persona, repite añadiendo --si.");
  const cuando = sello(), base = join(DATOS, "copias", cuando);
  for (const { s } of lista) copiarArbol(s.dir, join(base, "antes", s.nombre));
  // Un solo cambio para todas: un "deshacer" las devuelve juntas. Se apunta antes de tocar: si se corta, se puede deshacer.
  apuntar({ tipo: "aplicar", cuando, skills: lista.map(({ s, t }) => ({ nombre: s.nombre, dir: s.dir, despues: huella(t) })) });
  for (const { s, t } of lista) {
    igualar(t, s.dir, join(base, "apartado", s.nombre));
    renameSync(t, join(base, `copia-de-trabajo-${s.nombre}`)); // la próxima vez se parte de la skill de entonces
  }
  console.log('Hecho. Para volver atrás: "deshacer".');
}

// ---------- deshacer ----------
function deshacer() {
  const todos = cambiosHechos();
  const c = todos.pop();
  if (!c) return console.log("No hay nada que deshacer.");
  const base = join(DATOS, "copias", c.cuando);
  if (c.tipo === "aplicar") {
    const skills = c.skills || [c];
    const tocadas = skills.filter((k) => k.despues && huella(k.dir) !== k.despues).map((k) => k.nombre);
    if (tocadas.length && !SI)
      return console.log(`Han cambiado después del repaso (o el cambio se quedó a medias): ${tocadas.join(", ")}. Deshacer las devuelve a como estaban antes; lo de ahora se guarda en ${corta(join(base, "justo-antes-de-deshacer"))}.\nNo he cambiado nada. Con el sí de la persona, repite: deshacer --si.`);
    for (const k of skills) {
      copiarArbol(k.dir, join(base, "justo-antes-de-deshacer", k.nombre)); // por si la tocó después
      igualar(join(base, "antes", k.nombre), k.dir, join(base, "deshecho", k.nombre));
      console.log(`La skill ${k.nombre} vuelve a como estaba antes.`);
    }
  } else for (const a of c.archivos) {
    const ahora = existsSync(a.f) ? readFileSync(a.f, "utf8") : null;
    if (ahora === null) continue; // el cambio no llegó a escribirse, o el archivo ya no está
    if (ahora === a.escrito && a.existia) escribir(a.f, readFileSync(a.guardado));
    else if (ahora === a.escrito) renameSync(a.f, join(base, "ajustes", "deshecho-" + basename(a.f)));
    else { // alguien ha cambiado otra cosa después: solo se devuelven nuestras claves
      const o = leerJson(a.f);
      o.skillOverrides ||= {};
      for (const k of a.claves) if (k.antes === null) delete o.skillOverrides[k.nombre]; else o.skillOverrides[k.nombre] = k.antes;
      escribirJson(a.f, o);
    }
    console.log(`Devueltas a como estaban: ${a.claves.map((k) => k.nombre).join(", ")}  (${corta(a.f)})`);
  }
  escribirJson(libro(), todos);
}

// ---------- tope ----------
function tope() {
  const f = join(DATOS, "topes.json");
  const topes = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
  const l = inventario();
  if (resto[0] === "fijar") {
    const elegidas = resto[1] ? [buscar(resto[1])] : l;
    if (maximo !== null && !(Number(maximo) > 0)) morir("--maximo pide un número de caracteres.");
    for (const s of elegidas) topes[s.nombre] = maximo !== null ? Number(maximo) : s.caracteres;
    escribirJson(f, topes);
    const t = join(DATOS, "tropiezos.md");
    if (!existsSync(t)) writeFileSync(t, "# Tropiezos\nUna línea por fallo: fecha · skill · qué pasó · salida (se edita, se quita, nace o se descarta).\n\n");
    return console.log(`Tope fijado para ${elegidas.length} skills. Tropiezos en ${corta(t)}`);
  }
  if (!Object.keys(topes).length) return console.log('Aún no hay topes. Fíjalos con "tope fijar".');
  const pasadas = l.filter((s) => s.caracteres > (topes[s.nombre] ?? Infinity));
  const sin = l.filter((s) => !(s.nombre in topes));
  for (const s of pasadas) console.log(`PASADA  ${s.nombre}: ${num(s.caracteres)} de ${num(topes[s.nombre])}. Para meter algo, saca o junta algo.`);
  for (const s of sin) console.log(`SIN TOPE  ${s.nombre}`);
  if (!pasadas.length) console.log(`Ninguna pasa su tope (${l.length - sin.length} con tope).`);
  process.exit(pasadas.length ? 1 : 0);
}

const ORDENES = { copia, inventario: verInventario, usos, llamadas: verLlamadas, apagar, preparar, frenos, aplicar, deshacer, tope };
if (!Object.hasOwn(ORDENES, orden ?? "")) { console.log(AYUDA); process.exit(orden ? 1 : 0); }
if (["copia", "apagar", "preparar", "aplicar", "tope"].includes(orden)) mkdirSync(DATOS, { recursive: true, mode: 0o700 });
await ORDENES[orden]();
