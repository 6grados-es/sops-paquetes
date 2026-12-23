// Pone el medidor de uso y su panel en una web de páginas .html. Se puede lanzar dos veces: no duplica ni pisa el mapa.
// Uso: node poner.mjs <carpeta de la web>
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cierraMarco, paginasHtml, propone, portada, textoMapa, textoNombres } from "./comun.mjs";

const aqui = dirname(fileURLToPath(import.meta.url)), web = process.argv[2] && resolve(process.argv[2]);
const para = (m) => { console.error(m); process.exit(1); };
if (!web || !existsSync(web)) para("Uso: node poner.mjs <carpeta de la web>");
const lee = (f) => (existsSync(join(web, f)) ? readFileSync(join(web, f), "utf8") : null);
const json = (f) => { try { return JSON.parse(lee(f) || "{}"); } catch { return {}; } };

// ——— webs que este guion no toca ———
const NO = (que) => para(`${que}: esta medición es para webs de páginas .html publicadas en Vercel. No he tocado nada.`);
if (lee("wp-config.php") !== null || existsSync(join(web, "wp-content"))) NO("Esto es WordPress");
if (existsSync(join(web, "layout", "theme.liquid")) || readdirSync(web).some((f) => f.endsWith(".liquid"))) NO("Esto es Shopify");
const paquete = json("package.json"), deps = { ...paquete.dependencies, ...paquete.devDependencies };
for (const [d, n] of [["next", "Next.js"], ["astro", "Astro"], ["gatsby", "Gatsby"], ["nuxt", "Nuxt"], ["vite", "Vite"], ["react-scripts", "React"], ["@sveltejs/kit", "SvelteKit"]])
  if (deps[d]) NO("Esta web es de " + n);
const vercel = json("vercel.json");
if (vercel.outputDirectory || vercel.buildCommand) NO("La web se genera al publicar (vercel.json)");
if (lee("index.html") === null) NO("No veo index.html en esa carpeta (¿es la de la web? Wix no deja descargarla)");
const html = paginasHtml(web);

// ——— que no haya ya un /uso de otra cosa ———
const marca = (f, m) => lee(f) === null || lee(f).includes(m);
if (lee("uso.html") !== null || !marca("uso/index.html", "/uso/panel.js") || !marca("api/uso.mjs", "uso:d:") || lee("api/uso.js") !== null || lee("api/uso.ts") !== null)
  para("La web ya tiene una página o una función que se llama «uso» y no es esta. No he tocado nada.");

const cambios = [];
function escribe(f, texto, que) {
  if (lee(f) === texto) return;
  cambios.push((que || (lee(f) === null ? "Nuevo: " : "Puesto al día: ")) + f);
  mkdirSync(dirname(join(web, f)), { recursive: true });
  writeFileSync(join(web, f), texto);
}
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

// Lo que nunca se publica ni se sube.
for (const [fichero, lineas] of [[".vercelignore", [".env*", "material/", ".medir-llave", "CLAUDE.md", "AGENTS.md", ".claude/", "cambios-de-la-web.md"]],
  [".gitignore", [".env*", "node_modules/", ".medir-llave"]]]) {
  const antes = lee(fichero) || "";
  const faltan = lineas.filter((l) => !antes.split(/\r?\n/).includes(l));
  if (faltan.length) escribe(fichero, antes + (antes && !antes.endsWith("\n") ? "\n" : "") + faltan.join("\n") + "\n");
}
// La llave es la misma que la de medir-mi-web: si ya existe, no se toca.
if (lee(".medir-llave") === null) {
  writeFileSync(join(web, ".medir-llave"), randomBytes(24).toString("hex"), { mode: 0o600 });
  cambios.push("Nuevo: .medir-llave (no la enseñes ni la subas)");
}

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
