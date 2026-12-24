// Pone la puerta en una web. Solo copia archivos y escribe tu elección: no pide ni toca ninguna clave.
//   node montar.mjs <carpeta de la web> --formas usuario,google --url https://mi-app.example --nombre "Mi app"
//        --dueno tu@correo --personas ana@correo,luis@correo
import { appendFileSync, existsSync, readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Copia a mano: cpSync se cae en Windows con Node 22 si la ruta lleva tildes o ñ.
function copiar(de, a, vale = () => true) {
  if (!vale(de)) return;
  if (!statSync(de).isDirectory()) { mkdirSync(dirname(a), { recursive: true }); copyFileSync(de, a); return; }
  mkdirSync(a, { recursive: true });
  for (const x of readdirSync(de)) copiar(join(de, x), join(a, x), vale);
}

const plantilla = join(dirname(fileURLToPath(import.meta.url)), "..", "plantilla");
const [carpeta, ...resto] = process.argv.slice(2);
const o = {};
for (let i = 0; i < resto.length; i += 2) o[resto[i].replace(/^--/, "")] = resto[i + 1] ?? "";
const fin = (t) => { console.log(t); process.exit(1); };
const TODAS = ["equipo", "usuario", "google", "huella"];
const formas = String(o.formas || "").split(",").map((x) => x.trim()).filter(Boolean);
if (!carpeta || !existsSync(carpeta)) fin("Dime la carpeta de la web.");
if (!formas.length || formas.some((f) => !TODAS.includes(f))) fin("--formas: una o varias de " + TODAS.join(", ") + ". Pregunta antes cuáles quiere.");
if (!o.url) fin("Falta --url (la dirección con la que se abre la app).");
const personas = String(o.personas || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
if (formas.some((f) => f !== "equipo") && !o.dueno) fin("Con esas formas hace falta --dueno (el correo de quien manda).");

const destino = resolve(carpeta);
// Montada dentro de la carpeta que se publica, la web quedaría abierta.
if (["public", "dist", "out", "build", "www", "static"].includes(basename(destino))) fin("Esa es la carpeta que se enseña. Dame la raíz del proyecto (la de arriba).");
if (existsSync(join(destino, "entrada"))) fin("Ya hay una carpeta «entrada»: la puerta ya está puesta. Cambia entrada/entrada.config.mjs.");
let next = 0;
try { const p = JSON.parse(readFileSync(join(destino, "package.json"), "utf8")); const v = p.dependencies?.next || p.devDependencies?.next; if (v) next = Number(String(v).match(/\d+/)?.[0]) || 16; } catch {}
if (next && existsSync(join(destino, "src"))) fin("Es un Next.js con carpeta src/: móntalo a mano (referencias/montar.md).");
const chocan = ["middleware.js", "middleware.ts", "proxy.js", "proxy.ts", "servidor.mjs", "src/middleware.js", "src/middleware.ts", "src/proxy.ts"].filter((a) => existsSync(join(destino, a)));
if (chocan.length) fin("Ya existe " + chocan.join(", ") + ". No lo piso: hay que juntar a mano la puerta con lo que hace ese archivo (ver referencias/montar.md).");

copiar(join(plantilla, "entrada"), join(destino, "entrada"), (f) => !f.endsWith(".datos-locales.json"));
// En Next.js el archivo no lleva «runtime», y desde la versión 16 se llama proxy.js.
let puerta = readFileSync(join(plantilla, "middleware.js"), "utf8");
if (next) puerta = puerta.replace(', runtime: "nodejs"', "");
writeFileSync(join(destino, next >= 16 ? "proxy.js" : "middleware.js"), puerta);
copiar(join(plantilla, "servidor.mjs"), join(destino, "servidor.mjs"));

const conf = join(destino, "entrada", "entrada.config.mjs");
let t = readFileSync(conf, "utf8");
const cambiar = (patron, valor) => { if (!patron.test(t)) fin("La plantilla de configuración ha cambiado: " + patron); t = t.replace(patron, (_, a, b) => a + valor + b); };
cambiar(/^(  nombre: ).*(,)$/m, JSON.stringify(o.nombre || "Mi app"));
cambiar(/^(  url: ).*(,)$/m, JSON.stringify(o.url.replace(/\/+$/, "")));
for (const f of TODAS) cambiar(new RegExp(`^(    ${f}: )(?:true|false)(,)`, "m"), String(formas.includes(f)));
cambiar(/^(  dueno: ).*(,)$/m, JSON.stringify((o.dueno || "").toLowerCase()));
cambiar(/^(  personas: ).*(,)$/m, JSON.stringify(personas));
writeFileSync(conf, t);

for (const nombre of [".gitignore", ".vercelignore"]) {
  const a = join(destino, nombre);
  const tiene = existsSync(a) ? readFileSync(a, "utf8").split(/\r?\n/) : [];
  // Las notas para Claude no son parte de la web: se guardan en git, pero no se publican.
  const deClaude = nombre === ".vercelignore" ? ["CLAUDE.md", "AGENTS.md", ".claude/"] : [];
  const nuevas = ["entrada.secretos.env", "entrada/.datos-locales.json", ".env*", ...deClaude].filter((l) => !tiene.includes(l));
  if (nuevas.length) appendFileSync(a, (tiene.length && tiene.at(-1) !== "" ? "\n" : "") + nuevas.join("\n") + "\n");
}
console.log("Puesta en " + destino + " con: " + formas.join(", ") + ".");
if (next) console.log("Es Next.js " + next + ": la puerta es " + (next >= 16 ? "proxy.js" : "middleware.js") + ". Comprueba que la web compila.");
