// Pone el medidor de uso y su panel en una web de páginas .html o en una aplicación (Next, React, Vue, Astro, Svelte, Nuxt, Express…).
// Se puede lanzar dos veces: no duplica ni pisa el mapa.
// Uso: node poner.mjs <carpeta de la web> [--url http://localhost:3000] [--orden "npm run dev -- --port {puerto}"]
// En una aplicación la arranca un momento en este ordenador para ver la portada ya pintada y proponer el mapa. Con --url mira una que ya
// esté en marcha; con --orden se le dice cómo se arranca; con --sin-arrancar, ni lo intenta.
// Con --donde netlify (o vercel) se le dice dónde se publica, si no se ve en la carpeta.
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cierraMarco, nombres, paginasHtml, propone, portada, textoMapa, textoNombres } from "./comun.mjs";
import { aMano, carpeta, enciende, monta, orden, pintada, reconoce, rutasDe } from "./aplicacion.mjs";

const aqui = dirname(fileURLToPath(import.meta.url)), web = process.argv[2] && resolve(process.argv[2]);
const para = (m) => { console.error(m); process.exit(1); };
if (!web || !existsSync(web)) para("Uso: node poner.mjs <carpeta de la web> [--url http://localhost:3000]");
const lee = (f) => (existsSync(join(web, f)) ? readFileSync(join(web, f), "utf8") : null);
const json = (f) => { try { return JSON.parse(lee(f) || "{}"); } catch { return {}; } };

// ——— webs que este guion no toca ———
const NO = (que) => para(`${que}: esta medición es para webs de páginas .html y para aplicaciones de JavaScript cuyo código esté en esta carpeta. No he tocado nada.`);
if (lee("wp-config.php") !== null || existsSync(join(web, "wp-content"))) NO("Esto es WordPress");
if (existsSync(join(web, "layout", "theme.liquid")) || readdirSync(web).some((f) => f.endsWith(".liquid"))) NO("Esto es Shopify");
const op = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] || "" : ""; }, donde = op("--donde");
if (donde && !["vercel", "netlify"].includes(donde)) para("Después de --donde va vercel o netlify. En otro alojamiento no hace falta.");
const a = reconoce(web, donde), vercel = json("vercel.json");
if (!a) {
  for (const [f, n] of [["artisan", "Laravel"], ["manage.py", "Django"], ["config.ru", "Rails"], ["composer.json", "PHP"]]) if (lee(f) !== null) NO("Esto es " + n);
  if (vercel.outputDirectory || vercel.buildCommand) NO("La web se genera al publicar (vercel.json) y no sé con qué");
  if (lee("index.html") === null) NO("No veo index.html ni una aplicación que conozca en esa carpeta (¿es la de la web? Wix no deja descargarla)");
}

const cambios = [];
function escribe(f, texto, que) {
  if (lee(f) === texto) return;
  cambios.push((que || (lee(f) === null ? "Nuevo: " : "Puesto al día: ")) + f);
  mkdirSync(dirname(join(web, f)), { recursive: true });
  writeFileSync(join(web, f), texto);
}
// Lo que nunca se publica ni se sube.
function esconde(fichero, lineas) {
  const antes = lee(fichero) || "", hay = antes.split(/\r?\n/).map((l) => l.trim().replace(/^\/|\/$/g, "")), faltan = lineas.filter((l) => !hay.includes(l.replace(/\/$/, "")));
  if (faltan.length) escribe(fichero, antes + (antes && !antes.endsWith("\n") ? "\n" : "") + faltan.join("\n") + "\n");
}
// La llave es la misma que la de medir-mi-web: si ya existe, no se toca.
function llave() {
  if (lee(".medir-llave") !== null) return;
  writeFileSync(join(web, ".medir-llave"), randomBytes(24).toString("hex"), { mode: 0o600 });
  cambios.push("Nuevo: .medir-llave (no la enseñes ni la subas)");
}
if (a) { await enAplicacion(); process.exit(0); }
const html = paginasHtml(web);

// ——— que no haya ya un /uso de otra cosa ———
const marca = (f, m) => lee(f) === null || lee(f).includes(m);
if (lee("uso.html") !== null || !marca("uso/index.html", "/uso/panel.js") || !marca("api/uso.mjs", "uso:d:") || lee("api/uso.js") !== null || lee("api/uso.ts") !== null)
  para("La web ya tiene una página o una función que se llama «uso» y no es esta. No he tocado nada.");

for (const f of ["uso-medir.js", "api/uso.mjs", "uso/index.html", "uso/panel.js", "uso/panel.css", "uso/analisis.js", "uso/demo.js", "uso/ratones.js", "uso/mapa.js", "uso/mapa.css"])
  escribe(f, readFileSync(join(aqui, "web", f), "utf8"));

const sinCerrar = [];
for (const f of html) {
  const texto = lee(f);
  if (/<script[^>]+uso-medir\.js/.test(texto)) continue;
  const i = texto.toLowerCase().lastIndexOf("</body>");
  if (i < 0) { sinCerrar.push(f); continue; }
  escribe(f, texto.slice(0, i) + '<script src="/uso-medir.js" defer></script>\n' + texto.slice(i), "Medición puesta en ");
}

escribe("api/_uso-nombres.mjs", textoNombres(web));
const mapaNuevo = lee("api/_uso-mapa.mjs") === null;
if (mapaNuevo) escribe("api/_uso-mapa.mjs", textoMapa(propone(web)));

esconde(".vercelignore", [".env*", "material/", ".medir-llave", "CLAUDE.md", "AGENTS.md", ".claude/", "cambios-de-la-web.md"]);
esconde(".gitignore", [".env*", "node_modules/", ".medir-llave"]);
llave();

console.log(cambios.length ? cambios.join("\n") : "Sin cambios: ya estaba puesto.");
if (sinCerrar.length) console.log("Sin </body>, ponlo a mano: " + sinCerrar.join(", "));
const { bloques } = portada(web);
const mapa = (await import("file://" + join(web, "api/_uso-mapa.mjs") + "?" + Date.now())).default;
console.log(`\n${mapaNuevo ? "Mapa propuesto (repásalo)" : "Mapa (no lo toco)"} en api/_uso-mapa.mjs`);
console.log("Partes de la portada: " + mapa.partes.bloques.map((b) => b[1]).join(" · "));
console.log("Botones: " + (mapa.botones.map((b) => b[0]).join(" · ") || "ninguno: añádelos en el mapa"));
if (cierraMarco(vercel)) console.log("OJO: vercel.json no deja abrir la web dentro de un marco y el mapa de calor saldría en blanco. En sus cabeceras pon X-Frame-Options: SAMEORIGIN (y, si hay Content-Security-Policy, frame-ancestors 'self'): solo la abre tu propia web.");
if (bloques.length < 3) console.log("OJO: la portada tiene menos de 3 partes. Mete cada sección en su propia <section id=\"…\"> dentro de <main>.");
const sobran = mapa.partes.bloques.filter((b) => !bloques.some((x) => x[0] === b[0])), faltanP = bloques.filter((b) => !mapa.partes.bloques.some((x) => x[0] === b[0]));
const enMapa = mapa.partes.bloques.map((b) => b[0]).filter((b) => bloques.some((x) => x[0] === b)), enWeb = bloques.map((b) => b[0]).filter((b) => enMapa.includes(b));
if (enMapa.join() !== enWeb.join()) console.log(`OJO: las partes van en otro orden en la portada. Ponlas así en el mapa: ${enWeb.join(", ")}`);
if (sobran.length || faltanP.length) console.log(`OJO: la portada ha cambiado y el mapa no. Faltan en el mapa: ${faltanP.map((b) => b[0]).join(", ") || "ninguna"} · sobran: ${sobran.map((b) => b[0]).join(", ") || "ninguna"}`);

// ——— en una aplicación ———
async function enAplicacion() {
  let url = op("--url");
  if (url && !/^https?:\/\//.test(url)) para("Después de --url va la dirección entera: http://localhost:3000");
  const m = monta(web, a);
  // si antes se montó para el otro alojamiento, su puerta sobra
  const otra = donde && (donde === "netlify" ? "api/uso.mjs" : "netlify/functions/uso.mjs");
  if (otra && lee(otra) !== null && /medidor-uso\/servidor/.test(lee(otra))) { rmSync(join(web, otra)); cambios.push("Quitado: " + otra); }
  // que no haya ya un /api/uso de otra cosa
  for (const [f, t] of Object.entries(m.nuevos)) if (t && lee(f) !== null && !/medidor-uso\/|Medidor de uso/.test(lee(f))) para(`La aplicación ya tiene ${f} y no es de esta medición. No he tocado nada.`);
  if (lee("medidor-uso/mapa.mjs") === null && lee("medidor-uso/nombres.mjs") === null && existsSync(join(web, "medidor-uso"))) para("Ya hay una carpeta «medidor-uso» que no es de esta medición. No he tocado nada.");
  for (const [f, t] of Object.entries(carpeta(aqui, a))) escribe(f, t);
  for (const [f, t] of Object.entries(m.nuevos)) escribe(f, t ?? readFileSync(join(aqui, "web", "uso-medir.js"), "utf8"));
  for (const [f, t] of m.cambios) escribe(f, t, /medidor-uso\//.test(t) ? "Puerta /api/uso puesta en " : "Medición puesta en ");
  const app = { ...rutasDe(web, a), base: a.base || "", html: "" }, f = "medidor-uso/mapa.mjs", carga = async () => (await import("file://" + join(web, f) + "?" + Date.now() + Math.random())).default;
  escribe("medidor-uso/nombres.mjs", textoNombres(web, app));
  const habia = lee(f) !== null, vacio = habia && !(await carga()).partes.bloques.length;
  if (!habia) escribe(f, textoMapa(propone(web, app)));   // sin partes todavía: la aplicación lo necesita para arrancar
  let vista = null, encendida = null;
  // un servidor propio (Express…) puede hacer más cosas al arrancar: solo se arranca si se le dice
  if (!url && (a.id !== "otra" || aMano(web).lista) && !process.argv.includes("--sin-arrancar") && (!["express", "otra"].includes(a.id) || op("--orden") || process.argv.includes("--arranca")) && existsSync(join(web, "node_modules"))) {
    encendida = await enciende(web, a, { comando: op("--orden") });
    if (encendida.base) url = encendida.base + (a.base || "") + "/";
  }
  if (url) {
    vista = await pintada(url);
    if (encendida) encendida.apaga();
    if (!vista) para(`No he podido abrir ${url}. ¿Está arrancada la aplicación? Lo demás ya está puesto: vuelve a lanzarlo con ella en marcha.`);
    app.html = vista.html;
  }
  const nuevo = !habia || (vacio && url);
  if (vista && nuevo) writeFileSync(join(web, f), textoMapa(propone(web, app)));
  esconde(".gitignore", [".env*", "node_modules/", ".medir-llave"]);
  for (const x of [".vercelignore", ".dockerignore"]) if (lee(x) !== null) esconde(x, [".medir-llave"]);
  llave();

  const mapa = await carga(), OJO = (t) => console.log("OJO: " + t);
  console.log(`Es una aplicación de ${a.nombre}.\n` + (cambios.length ? cambios.join("\n") : "Sin cambios: ya estaba puesto."));
  console.log(`\n${nuevo ? "Mapa propuesto (repásalo)" : "Mapa (no lo toco)"} en ${f}`);
  console.log("Pantallas: " + mapa.paginas.map((p) => p[0]).join(" · "));
  console.log("Partes de la portada: " + (mapa.partes.bloques.map((b) => b[1]).join(" · ") || "ninguna todavía"));
  console.log("Botones: " + (mapa.botones.map((b) => b[0]).join(" · ") || "ninguno: añádelos en el mapa"));
  console.log(`Panel: ${a.base || ""}/api/uso?panel (con cifras inventadas: ${a.base || ""}/api/uso?panel&ejemplo)`);
  for (const t of m.avisos) OJO(t);
  if (encendida?.error) OJO(encendida.error);
  if (!mapa.partes.bloques.length) OJO(`falta saber qué partes tiene la portada. ${existsSync(join(web, "node_modules")) ? "" : "Instala antes sus piezas (npm install). "}Arranca la aplicación (${orden(web, a, 3000) || "como siempre"}) y vuelve a lanzar esto con --url y su dirección`);
  for (const [n] of nuevo ? mapa.botones : []) if (/\d/.test(n)) OJO(`el botón «${n}» lleva un número: si es de los que cambian, ponle en el mapa un nombre sin él`);
  if (vista) {
    const hay = portada(web, app).bloques, codigos = new Set(nombres(web, app).nombres), k = (l) => l.map((b) => b[0]);
    const faltan = hay.filter((b) => !k(mapa.partes.bloques).includes(b[0])), sobran = mapa.partes.bloques.filter((b) => !k(hay).includes(b[0]));
    if (faltan.length || sobran.length) OJO(`la portada ha cambiado y el mapa no. Faltan en el mapa: ${k(faltan).join(", ") || "ninguna"} · sobran: ${k(sobran).join(", ") || "ninguna"}`);
    if (hay.length < 3) OJO("la portada tiene menos de 3 partes. Mete cada sección en su propia <section> dentro de <main>, o pon data-uso-partes en la caja que las contiene");
    const flojas = hay.filter((b) => !codigos.has(b[0])).map((b) => `${b[0]} (${b[1]})`);
    if (flojas.length) OJO(`estas partes no tienen nombre propio y se cuentan por su etiqueta: ${flojas.join(", ")}. Ponles data-uso="precios" (el nombre que quieras) y vuelve a lanzar esto borrando antes ${f}`);
  }
}
