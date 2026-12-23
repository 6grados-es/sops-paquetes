#!/usr/bin/env node
// boca.mjs · la lista de quien ya te conoce: a quién toca hoy, qué le vas a decir y la cuenta.
// NO envía nada: solo prepara el texto y el enlace para que tú pulses enviar.
// Se lanza desde tu carpeta de trabajo. Todo queda en ./boca-a-boca/ (en tu ordenador).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "boca-a-boca", BASE = join(DIR, "gente.json");
const HOY = process.env.BOCA_HOY || new Date().toLocaleDateString("sv-SE");
const TIPOS = ["cliente", "antiguo", "conocido"];
const tipoDe = (t) => (t === "contacto" ? "conocido" : t); // «contacto» se sigue aceptando al entrar
const ESPERA = [3, 4]; // días hasta el 2.º aviso y, desde ahí, hasta el 3.º
const AYUDA = `Uso: node boca.mjs <orden>
  importar ARCHIVO [--tipo cliente|antiguo|conocido]   CSV (Google, CRM u hoja) o VCF (iPhone)
  buscar TEXTO                                          números por nombre
  marcar ID[,ID] [--tipo X] [--nota "..."] [--fuera]    ordenar la lista (--fuera: no se le escribe)
  hoy [--nuevos 5]                                      a quién toca hoy y boca-a-boca/hoy.html
  borradores ARCHIVO.json                               { "ID": "texto", ... } escritos para cada uno
  apuntar ID que [--nota "..."]                         que: enviado contesta pregunta presenta compra no baja
  presentado "Nombre" --por ID                          alguien que te han presentado
  pedir                                                 clientes a quienes toca pedir recomendación
  semana                                                la cuenta de los últimos 7 días
  resumen                                               cuántos hay de cada clase`;

const args = process.argv.slice(2), orden = args.shift();
const opcion = (n) => { const i = args.indexOf("--" + n); if (i < 0) return; const v = args[i + 1]; args.splice(i, 2); return v ?? ""; };
const bandera = (n) => { const i = args.indexOf("--" + n); if (i < 0) return false; args.splice(i, 1); return true; };
const fin = (m) => { console.error(m); process.exit(1); };

function cargar() {
  if (!existsSync(BASE)) return { sig: 1, gente: [], hoy: null };
  const d = JSON.parse(readFileSync(BASE, "utf8"));
  for (const p of d.gente) p.tipo = tipoDe(p.tipo); // listas guardadas con «contacto»
  return d;
}
function guardar(d) { mkdirSync(DIR, { recursive: true }); writeFileSync(BASE, JSON.stringify(d, null, 1)); }
const quien = (d, id) => d.gente.find((p) => p.id === Number(id)) || fin(`No hay nadie con el número ${id}.`);
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const simple = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function telefono(t) {
  let n = String(t || "").split(":::")[0].replace(/[^\d+]/g, "");
  if (!n) return "";
  if (n.startsWith("00")) n = "+" + n.slice(2);
  if (n.startsWith("+")) return n.slice(1).replace(/\D/g, "");
  n = n.replace(/\D/g, "");
  return n.length === 9 ? "34" + n : n; // nueve cifras sin prefijo: España
}

function leerCSV(texto) {
  texto = texto.replace(/^\uFEFF/, "");
  const primera = texto.split(/\r?\n/)[0];
  const sep = (primera.match(/;/g) || []).length > (primera.match(/,/g) || []).length ? ";" : ",";
  const filas = []; let f = [], c = "", q = false;
  for (let i = 0; i < texto.length; i++) {
    const x = texto[i];
    if (q) { if (x === '"' && texto[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x; }
    else if (x === '"') q = true;
    else if (x === sep) { f.push(c); c = ""; }
    else if (x === "\n" || x === "\r") { if (x === "\r" && texto[i + 1] === "\n") i++; f.push(c); filas.push(f); f = []; c = ""; }
    else c += x;
  }
  if (c || f.length) { f.push(c); filas.push(f); }
  const cab = (filas.shift() || []).map(simple);
  return filas.filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(cab.map((k, i) => [k, (r[i] || "").trim()])));
}
const campo = (o, ...n) => { for (const k of n) if (o[k]) return o[k]; return ""; };
function deCSV(texto) {
  return leerCSV(texto).map((o) => ({
    nombre: campo(o, "nombre", "name", "nombre completo", "cliente") || [o["first name"], o["middle name"], o["last name"]].filter(Boolean).join(" ") || [o["given name"], o["family name"]].filter(Boolean).join(" "),
    tel: telefono(campo(o, "telefono", "movil", "phone", "phone 1 - value", "tel")),
    correo: campo(o, "correo", "email", "e-mail", "e-mail 1 - value", "email 1 - value"),
    tipo: TIPOS.includes(tipoDe(simple(o["tipo"]))) ? tipoDe(simple(o["tipo"])) : "",
    nota: campo(o, "nota", "notas", "comentario", "notes"),
  }));
}
function deVCF(texto) {
  texto = texto.replace(/\r/g, "").replace(/=\n/g, "").replace(/\n[ \t]/g, "");
  const dec = (v, cab) => /QUOTED-PRINTABLE/i.test(cab) ? Buffer.from(v.replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), "latin1").toString("utf8") : v.replace(/\\([,;])/g, "$1");
  return texto.split(/BEGIN:VCARD/i).slice(1).map((t) => {
    const p = { nombre: "", tel: "", correo: "", tipo: "", nota: "" };
    for (const l of t.split("\n")) {
      const i = l.indexOf(":"); if (i < 0) continue;
      const cab = l.slice(0, i), k = cab.split(";")[0].replace(/^item\d+\./i, "").toUpperCase(), v = dec(l.slice(i + 1), cab);
      if (k === "FN") p.nombre = v.trim();
      if (k === "TEL" && !p.tel) p.tel = telefono(v);
      if (k === "EMAIL" && !p.correo) p.correo = v.trim();
      if (k === "NOTE") p.nota = v.replace(/\\n/g, " ").trim();
    }
    return p;
  });
}
const clave = (p) => (p.tel ? "t" + p.tel.slice(-9) : p.correo ? "c" + simple(p.correo) : "n" + simple(p.nombre));
const ultimo = (p, que) => p.hechos.filter((h) => !que || que.includes(h.que)).at(-1);

// En qué punto está cada persona
function estado(p) {
  if (p.fuera || ultimo(p, ["baja"])) return "fuera";
  if (ultimo(p, ["no"])) return "no";
  if (ultimo(p, ["contesta", "pregunta", "presenta", "compra"])) return "conversando";
  const n = p.hechos.filter((h) => h.que === "enviado").length;
  if (!n) return p.por ? "presentado" : "nuevo"; // al presentado no se le escribe sin permiso: escribe él
  return n >= 3 ? "parado" : "esperando";
}
function toca(p) { // ¿toca avisar otra vez hoy?
  if (estado(p) !== "esperando") return false;
  const n = p.hechos.filter((h) => h.que === "enviado").length;
  return dias(ultimo(p, ["enviado"]).dia, HOY) >= ESPERA[n - 1];
}

function pagina(d, sel) {
  const e = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const nombres = { cliente: "cliente", antiguo: "cliente antiguo", conocido: "conocido" };
  const tarjetas = sel.map((s) => {
    const p = quien(d, s.id), t = p.borrador || "";
    const wa = p.tel && t ? `<a class="b r" target="_blank" rel="noopener" href="https://wa.me/${p.tel}?text=${encodeURIComponent(t)}">Abrir en WhatsApp</a>` : "";
    const mail = !p.tel && p.correo && t ? `<a class="b r" href="mailto:${encodeURI(p.correo)}?body=${encodeURIComponent(t)}">Abrir el correo</a>` : "";
    return `<section><header><i>${p.id}</i><h2>${e(p.nombre)}</h2><span>${nombres[p.tipo]}</span><em>${s.aviso ? `${s.aviso}.º aviso` : "nuevo"}</em></header>
${p.nota ? `<p class="n">Lo que sabes: ${e(p.nota)}</p>` : ""}<textarea rows="3">${e(t)}</textarea>${t ? "" : '<p class="n">Sin borrador todavía.</p>'}
<div><button class="b">Copiar</button>${wa}${mail}</div></section>`;
  }).join("\n");
  writeFileSync(join(DIR, "hoy.html"), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hoy toca escribir</title>
<style>body{font:16px/1.45 system-ui,sans-serif;max-width:640px;margin:0 auto;padding:18px;color:#141214;background:#fff}h1{margin:0 0 4px}section{border:2px solid #141214;border-radius:14px;padding:14px;margin:14px 0}header{display:flex;gap:10px;align-items:center;flex-wrap:wrap}h2{font-size:18px;margin:0}i{font-style:normal;background:#141214;color:#fff;border-radius:8px;padding:1px 9px}span{background:#f3efef;border-radius:20px;padding:2px 10px;font-size:13px}em{margin-left:auto;color:#d8121b;font-style:normal;font-weight:700}textarea{width:100%;box-sizing:border-box;font:inherit;border:1px solid #dcd6d7;border-radius:10px;padding:10px;margin-top:8px}.n{color:#6e6668;font-size:14px;margin:8px 0 0}.b{display:inline-block;margin:8px 8px 0 0;padding:8px 16px;border-radius:30px;border:2px solid #141214;background:#fff;font:inherit;font-weight:700;color:#141214;text-decoration:none;cursor:pointer}.r{background:#d8121b;border-color:#d8121b;color:#fff}</style>
<h1>Hoy toca escribir a ${sel.length}</h1><p class="n">Lee cada texto, cámbialo a tu manera y envíalo tú. Esta página no envía nada.</p>
${tarjetas}
<script>for(const s of document.querySelectorAll("section")){const t=s.querySelector("textarea"),a=s.querySelector("a.r"),b=s.querySelector("button");b.onclick=()=>{t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.resolve(document.execCommand("copy")));b.textContent="Copiado"};if(a)t.oninput=()=>{a.href=a.href.replace(/([?&](text|body)=).*$/,"$1"+encodeURIComponent(t.value))}}</script></html>`);
}

const d = cargar();
if (orden === "importar") {
  const tipo = tipoDe(opcion("tipo") || "conocido"), archivo = args[0];
  if (!TIPOS.includes(tipo)) fin("El tipo es cliente, antiguo o conocido.");
  if (!archivo || !existsSync(archivo)) fin("No encuentro el archivo. Escribe su ruta entera, entre comillas.");
  const texto = readFileSync(archivo, "utf8");
  const filas = (/BEGIN:VCARD/i.test(texto) ? deVCF(texto) : deCSV(texto)).filter((p) => p.nombre && (p.tel || p.correo));
  if (!filas.length) fin("No he sacado a nadie con nombre y teléfono o correo. ¿Es un CSV o un VCF?");
  const porClave = new Map(d.gente.map((p) => [clave(p), p]));
  let nuevos = 0, ya = 0;
  for (const f of filas) {
    const p = porClave.get(clave(f));
    if (p) { ya++; p.correo ||= f.correo; p.nota ||= f.nota; if (TIPOS.indexOf(f.tipo || tipo) < TIPOS.indexOf(p.tipo)) p.tipo = f.tipo || tipo; continue; }
    const n = { id: d.sig++, nombre: f.nombre, tel: f.tel, correo: f.correo, tipo: f.tipo || tipo, nota: f.nota, hechos: [] };
    d.gente.push(n); porClave.set(clave(n), n); nuevos++;
  }
  guardar(d); console.log(`Nuevos: ${nuevos} · ya estaban: ${ya} · total: ${d.gente.length}`);
} else if (orden === "buscar") {
  const q = simple(args.join(" "));
  for (const p of d.gente.filter((p) => simple(p.nombre).includes(q)).slice(0, 30)) console.log(`${p.id} · ${p.nombre} · ${p.tipo} · ${estado(p)}`);
} else if (orden === "marcar") {
  const tipo = tipoDe(opcion("tipo")), nota = opcion("nota"), fuera = bandera("fuera");
  if (tipo !== undefined && !TIPOS.includes(tipo)) fin("El tipo es cliente, antiguo o conocido.");
  if (!args[0]) fin("Di a quién: marcar 3,7 --tipo cliente");
  for (const id of args[0].split(",")) { const p = quien(d, id); if (tipo) p.tipo = tipo; if (nota !== undefined) p.nota = nota; if (fuera) p.fuera = true; console.log(`${p.id} · ${p.nombre} · ${p.tipo}${p.fuera ? " · fuera" : ""}`); }
  guardar(d);
} else if (orden === "hoy") {
  const max = Number(opcion("nuevos") ?? 5);
  if (!d.gente.length) fin("La lista está vacía. Empieza con: importar ARCHIVO");
  if (d.hoy?.dia !== HOY) {
    const avisos = d.gente.filter(toca).map((p) => ({ id: p.id, aviso: p.hechos.filter((h) => h.que === "enviado").length + 1 }));
    const nuevos = d.gente.filter((p) => estado(p) === "nuevo")
      .sort((a, b) => TIPOS.indexOf(a.tipo) - TIPOS.indexOf(b.tipo) || (b.nota ? 1 : 0) - (a.nota ? 1 : 0) || a.id - b.id)
      .slice(0, max).map((p) => ({ id: p.id }));
    for (const s of avisos) delete quien(d, s.id).borrador;
    d.hoy = { dia: HOY, sel: [...avisos, ...nuevos] };
  }
  d.hoy.sel = d.hoy.sel.filter((s) => estado(quien(d, s.id)) !== "fuera");
  guardar(d); pagina(d, d.hoy.sel);
  for (const s of d.hoy.sel) { const p = quien(d, s.id); console.log(`${p.id} · ${p.nombre} · ${p.tipo} · ${s.aviso ? s.aviso + ".º aviso" : "nuevo"}${p.nota ? " · " + p.nota : " · (sin nota)"}${p.borrador ? " · con borrador" : ""}`); }
  console.log(`\n${d.hoy.sel.length} para hoy. Página: ${join(DIR, "hoy.html")}`);
} else if (orden === "borradores") {
  if (!args[0] || !existsSync(args[0])) fin("No encuentro el archivo de borradores.");
  const b = JSON.parse(readFileSync(args[0], "utf8"));
  for (const [id, t] of Object.entries(b)) if (/\[[^\]]*\]/.test(t)) fin(`El texto de ${id} tiene un hueco sin rellenar: ${t.match(/\[[^\]]*\]/)[0]}`);
  for (const [id, t] of Object.entries(b)) quien(d, id).borrador = t;
  guardar(d); if (d.hoy) pagina(d, d.hoy.sel); console.log(`Borradores guardados: ${Object.keys(b).length}. Nada se ha enviado.`);
} else if (orden === "apuntar") {
  const nota = opcion("nota"), [id, que] = args;
  const vale = ["enviado", "contesta", "pregunta", "presenta", "compra", "no", "baja"];
  if (!vale.includes(que)) fin(`Qué ha pasado: ${vale.join(" ")}`);
  const p = quien(d, id); p.hechos.push({ dia: HOY, que, ...(nota ? { nota } : {}) });
  guardar(d); console.log(`Apuntado: ${p.nombre} · ${que} · ${HOY}`);
} else if (orden === "presentado") {
  const por = opcion("por"), nombre = args[0];
  if (!nombre || !por) fin('Uso: presentado "Nombre" --por ID');
  const origen = quien(d, por);
  d.gente.push({ id: d.sig++, nombre, tel: "", correo: "", tipo: "conocido", nota: `presentado por ${origen.nombre}`, por: origen.id, hechos: [] });
  origen.hechos.push({ dia: HOY, que: "presenta" }); guardar(d);
  console.log(`Apuntado: ${nombre}, presentado por ${origen.nombre}. Acuérdate de darle las gracias.`);
} else if (orden === "pedir") {
  const l = d.gente.filter((p) => p.tipo === "cliente" && !["fuera", "no"].includes(estado(p)) && !ultimo(p, ["presenta"]));
  for (const p of l) console.log(`${p.id} · ${p.nombre}${ultimo(p, ["compra"]) ? " · compró el " + ultimo(p, ["compra"]).dia : ""}${p.nota ? " · " + p.nota : ""}`);
  console.log(`\nClientes que aún no te han presentado a nadie: ${l.length}. Pídelo solo a quien esté contento.`);
} else if (orden === "semana") {
  const h = d.gente.flatMap((p) => p.hechos.filter((x) => dias(x.dia, HOY) < 7 && dias(x.dia, HOY) >= 0).map((x) => ({ ...x, id: p.id })));
  const c = (q) => new Set(h.filter((x) => x.que === q).map((x) => x.id)).size;
  const t = `Semana que acaba el ${HOY}
Personas a las que has escrito: ${c("enviado")}
Han contestado: ${c("contesta")}
Les has hecho la pregunta: ${c("pregunta")}
Te han presentado a alguien: ${c("presenta")}
Han comprado: ${c("compra")}
Te han dicho que no: ${c("no") + c("baja")}
Sin estrenar en la lista: ${d.gente.filter((p) => estado(p) === "nuevo").length}`;
  mkdirSync(DIR, { recursive: true }); writeFileSync(join(DIR, "semana.txt"), t + "\n"); console.log(t);
} else if (orden === "resumen") {
  for (const t of TIPOS) console.log(`${t}: ${d.gente.filter((p) => p.tipo === t && !p.fuera).length}`);
  console.log(`fuera: ${d.gente.filter((p) => p.fuera).length}`);
} else { console.log(AYUDA); process.exitCode = orden ? 1 : 0; }
