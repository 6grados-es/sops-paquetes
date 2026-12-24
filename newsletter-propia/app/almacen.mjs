// Dónde viven tus datos. Sin conectar Google: en tu ordenador, con gente inventada y sin que salga ningún correo.
// Conectado: en tu hoja de Google, y este archivo solo le pregunta.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
export const Nucleo = new Function(readFileSync(join(AQUI, "nucleo.js"), "utf8") + "\nreturn Nucleo;")();
export const CASA = process.env.CARTA_DIR || join(homedir(), "mi-carta", "datos");
export const PUERTO = Number(process.env.CARTA_PUERTO || 4747);
const DATOS = join(CASA, "practica.json"), CONEXION = join(CASA, "conexion.json"), BUZON = join(CASA, "buzon-de-pruebas");

function escribir(ruta, o) {
  mkdirSync(CASA, { recursive: true });
  writeFileSync(ruta + ".tmp", JSON.stringify(o, null, 1), { mode: 0o600 });
  renameSync(ruta + ".tmp", ruta);
  try { chmodSync(ruta, 0o600); } catch { /* Windows */ }
}
export const conexion = () => (existsSync(CONEXION) ? JSON.parse(readFileSync(CONEXION, "utf8")) : null);
export const desconectar = () => { if (existsSync(CONEXION)) unlinkSync(CONEXION); };

const PILAS = ["Carmen", "Jorge", "Nuria", "Rubén", "Irene", "Sergio", "Clara", "Hugo", "Elsa", "Mario", "Paula", "Iván", "Rosa", "Tomás", "Vera", "Diego", "Noa", "Bruno", "Celia", "Gael", "Aitana", "Leo"];
const APES = ["Ruiz", "Vega", "Soto", "Lara", "Mora", "Gil", "Rey", "Paz", "Nieto", "Cano", "Bravo"];
const hace = (dias) => new Date(Date.now() - dias * 864e5).toISOString();
export function ejemplo() {
  const e = Nucleo.vacio();
  Object.assign(e.ajustes, { remite: "Marta (ejemplo)", servicios: "fisioterapia", prueba: "marta@ejemplo.com", url: `http://127.0.0.1:${PUERTO}/`,
    privacidad: "Texto de ejemplo. Escribe aquí quién eres, para qué usas el correo, cuánto lo guardas y cómo pedir que lo borres." });
  Object.assign(e.ajustes.bienvenida, { texto: "Hola {nombre},\n\nYa estás dentro. Cada martes te mando un ejercicio corto.\n\n¿Qué es lo que más te cuesta ahora? Contéstame a este correo." });
  const poner = (nombre, email, estado, prueba, dias) => e.personas.push({ email, nombre, estado, origen: estado === "suscrito" ? "formulario" : "", prueba, fecha_permiso: prueba ? hace(dias) : "", baja_en: estado === "baja" ? hace(2) : "", alta: hace(dias), token: randomBytes(32).toString("hex") });
  poner("Ana Ruiz", "ana@ejemplo.com", "suscrito", "Marcó la casilla del formulario", 12);
  poner("Luis Vega", "luis@ejemplo.com", "sin_permiso", "", 20);
  PILAS.forEach((n, i) => {
    const estado = i === 6 || i === 15 ? "baja" : i % 3 === 0 ? "sin_permiso" : "suscrito";
    poner(`${n} ${APES[i % APES.length]}`, `${n.normalize("NFD").replace(/[^a-zA-Z]/g, "").toLowerCase()}@ejemplo.com`, estado, estado === "suscrito" ? "Marcó la casilla del formulario" : "", 3 + i * 2);
  });
  e.cartas.push({ id: 1, asunto: "La silla te está pasando factura", estado: "borrador", texto:
    "Hola {nombre},\n\nEsta semana vino a la consulta una persona con dolor en la zona baja de la espalda. No había hecho ningún esfuerzo raro: llevaba meses trabajando en una silla de cocina, con la pantalla baja y sin levantarse en toda la mañana. Cambió dos cosas y notó alivio.\n\nPrueba esto hoy:\n\n1. Pon el borde de arriba de la pantalla a la altura de los ojos.\n2. Apoya los dos pies enteros en el suelo.\n3. Lleva la cadera hasta el fondo del asiento.\n4. Cada cuarenta minutos, ponte en pie y camina un minuto.\n5. Al volver, mueve los hombros hacia atrás cinco veces.\n\nSi el dolor baja por la pierna o no se va en unos días, no esperes: que te lo miren.\n\nSolo te pido una cosa: contéstame contando en qué silla trabajas." });
  return e;
}
function leerPractica() {
  if (!existsSync(DATOS)) { const e = ejemplo(); escribir(DATOS, e); return e; }
  // La dirección de práctica sigue al puerto de ahora: si se abre en otro, alta y baja no se rompen.
  const e = JSON.parse(readFileSync(DATOS, "utf8")); e.ajustes.url = `http://127.0.0.1:${PUERTO}/`; return e;
}
export function vaciarPractica() {
  let copia = "";
  if (existsSync(DATOS)) {
    mkdirSync(join(CASA, "anteriores"), { recursive: true });
    copia = join(CASA, "anteriores", `practica-${Date.now()}.json`);
    copyFileSync(DATOS, copia);
  }
  escribir(DATOS, ejemplo());
  return copia;
}
// En práctica, «enviar» es dejar el correo en una carpeta para que lo abras. No hay ninguna conexión con el correo.
function dejarEnBuzon(m, tipo) {
  mkdirSync(BUZON, { recursive: true });
  const ruta = join(BUZON, `${Date.now()}-${randomBytes(3).toString("hex")}-${tipo}.html`);
  writeFileSync(ruta, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${tipo}</title><body style="margin:20px;font-family:Arial,sans-serif"><p style="color:#666;font-size:13px">PRÁCTICA, no ha salido. Para: ${m.para.replace(/</g, "&lt;")} · Asunto: ${m.asunto.replace(/</g, "&lt;")}</p>${m.html}`);
}
export function entorno(e) {
  return { ahora: () => new Date().toISOString(), token: () => randomBytes(32).toString("hex"), guardar: () => escribir(DATOS, e), cupo: () => 100,
    enviar: (m) => dejarEnBuzon(m, "enviado") };
}

async function aGoogle(c, accion, datos) {
  let r, t;
  try {
    r = await fetch(c.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave: c.clave, url: c.url, accion, datos }), signal: AbortSignal.timeout(120000) });
    t = await r.text();
  } catch { throw Object.assign(new Error("No llego a tu Google. Mira la conexión a internet."), { aviso: true }); }
  let j;
  try { j = JSON.parse(t); } catch { throw Object.assign(new Error("Tu Google no contesta como espero. ¿Está publicada la app web con acceso para cualquiera?"), { aviso: true }); }
  if (j.error) throw Object.assign(new Error(j.error), { aviso: true });
  return j.r;
}
/** La única puerta: el panel y las órdenes de terminal pasan por aquí. */
export async function hacer(accion, datos = {}) {
  await copiarAntes(accion, datos);
  return pedir(accion, datos);
}
// Antes de pisar una carta, la bienvenida o tus datos, lo que había se guarda en «anteriores».
async function copiarAntes(accion, datos) {
  const pisa = (accion === "carta_guardar" && datos.id) || (accion === "bienvenida" && ("texto" in datos || "asunto" in datos)) || accion === "ajustes";
  if (!pisa) return;
  const p = await pedir("panel");
  const v = accion === "carta_guardar" ? p.cartas.find((x) => x.id === Number(datos.id)) : accion === "bienvenida" ? p.ajustes.bienvenida : p.ajustes;
  if (!v || Object.keys(datos).every((k) => k === "id" || !(k in v) || String(datos[k]).replace(/\r\n/g, "\n").trim() === String(v[k]))) return;
  const nombre = accion === "carta_guardar" ? `carta-${v.id}` : accion;
  if (accion !== "ajustes" && !v.texto) return;
  mkdirSync(join(CASA, "anteriores"), { recursive: true });
  writeFileSync(join(CASA, "anteriores", `${nombre}-${Date.now()}.${accion === "ajustes" ? "json" : "txt"}`), accion === "ajustes"
    ? JSON.stringify(Object.fromEntries(["remite", "servicios", "prueba", "privacidad", "pie", "tope_dia"].map((k) => [k, v[k]])), null, 1)
    : `${v.asunto}\n${v.texto}\n`, { mode: 0o600 });
}
async function pedir(accion, datos = {}) {
  const c = conexion();
  if (c) return aGoogle(c, accion, datos);
  const e = leerPractica();
  const r = Nucleo.accion(e, accion, datos, entorno(e));
  // En tu ordenador no hay reloj que siga mandando: el lote sale en el momento.
  if (accion === "envio_empezar" || (accion === "dudoso" && datos.llego === false)) Nucleo.accion(e, "tanda", { max: 1000 }, entorno(e));
  return r;
}
export function publico(f, d) {
  const e = leerPractica();
  const cual = f === "publicoAlta" ? "alta" : f === "publicoBaja" ? "baja" : null;
  if (!cual) throw new Error("No sé hacer eso.");
  return Nucleo.publico[cual](e, d || {}, entorno(e));
}
export const pagina = (que, t) => Nucleo.pagina(leerPractica(), que, t, "local");
export async function conectar(url, clave) {
  url = String(url || "").trim(); clave = String(clave || "").trim();
  if (!/^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|a\/[^/]+\/macros|macros)\/s\/[\w-]+\/exec$/.test(url)) throw Object.assign(new Error("La dirección tiene que ser la de tu app web: empieza por https://script.google.com/ y acaba en /exec."), { aviso: true });
  await aGoogle({ url, clave }, "panel", {});
  escribir(CONEXION, { url, clave });
}
