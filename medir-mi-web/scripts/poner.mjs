// Copia la medición a una web de páginas .html. Se puede lanzar dos veces: no duplica nada.
// Uso: node poner.mjs <carpeta de la web> [--ga G-XXXXXXX] [--privacidad /privacidad]
import { randomBytes } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcion = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const web = args[0] && !args[0].startsWith("--") ? resolve(args[0]) : null;
const ga = opcion("--ga"), privacidad = opcion("--privacidad") || "/privacidad";
const para = (m) => { console.error(m); process.exit(1); };

if (!web || !existsSync(web)) para("Uso: node poner.mjs <carpeta de la web> [--ga G-XXXXXXX]");
if (ga && !/^G-[A-Z0-9]{4,}$/.test(ga)) para("El identificador de Google Analytics empieza por G- (cópialo de Analytics).");
const paquete = existsSync(join(web, "package.json")) ? JSON.parse(readFileSync(join(web, "package.json"), "utf8")) : {};
if ({ ...paquete.dependencies, ...paquete.devDependencies }.next)
  para("Esta web es de Next.js: este guion no la toca. Sigue «Si la web es de Next.js» en SKILL.md.");

const FUERA = new Set(["node_modules", "material", ".git", ".vercel", "api"]);
function paginas(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (FUERA.has(e.name) || e.name.startsWith(".") ? [] : paginas(join(dir, e.name)))
      : /\.html?$/i.test(e.name) ? [join(dir, e.name)] : []);
}
const html = paginas(web);
if (!html.length) para("No veo páginas .html ni .htm en esa carpeta. ¿Es la carpeta de la web?");

mkdirSync(join(web, "api"), { recursive: true });
for (const [de, a] of [["api-medir.mjs", "api/medir.mjs"], ["api-informe.mjs", "api/informe.mjs"], ["medir.js", "medir.js"],
  ...(ga ? [["aviso.js", "aviso.js"]] : [])])
  copyFileSync(join(aqui, "web", de), join(web, a));

const etiquetas = ['<script src="/medir.js" defer></script>',
  ...(ga ? [`<script src="/aviso.js" data-ga="${ga}" data-privacidad="${privacidad}" defer></script>`] : [])];
const sinCerrar = [];
for (const archivo of html) {
  let texto = readFileSync(archivo, "utf8");
  for (const e of etiquetas) {
    if (texto.includes(e.split('"')[1])) continue;
    const i = texto.toLowerCase().lastIndexOf("</body>");
    if (i < 0) { sinCerrar.push(relative(web, archivo)); break; }
    texto = texto.slice(0, i) + e + "\n" + texto.slice(i);
  }
  writeFileSync(archivo, texto);
}

// Lo que nunca se publica ni se sube.
for (const [fichero, lineas] of [[".vercelignore", [".env*", "material/", ".medir-llave", "CLAUDE.md", "AGENTS.md", ".claude/"]],
  [".gitignore", [".env*", "node_modules/", ".medir-llave"]]]) {
  const ruta = join(web, fichero);
  const antes = existsSync(ruta) ? readFileSync(ruta, "utf8") : "";
  const faltan = lineas.filter((l) => !antes.split(/\r?\n/).includes(l));
  if (faltan.length) writeFileSync(ruta, antes + (antes && !antes.endsWith("\n") ? "\n" : "") + faltan.join("\n") + "\n");
}
const llave = join(web, ".medir-llave");
if (!existsSync(llave)) writeFileSync(llave, randomBytes(24).toString("hex"), { mode: 0o600 });

console.log(`Puesto en ${html.length - sinCerrar.length} página(s).`);
if (sinCerrar.length) console.log("Sin </body>, ponlo a mano: " + sinCerrar.join(", "));
console.log(ga ? "Con aviso de cookies para Google Analytics." : "Sin cookies.");
console.log("La llave del informe está en .medir-llave (no la enseñes ni la subas).");
