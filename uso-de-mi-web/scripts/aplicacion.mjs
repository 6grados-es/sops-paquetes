// Pone el medidor en una aplicación: Next.js, React o Vue con Vite, Astro, SvelteKit, Nuxt, Express… Lo llama poner.mjs.
// Deja una carpeta, «medidor-uso», una puerta en /api/uso y una línea en la plantilla de la página. Nada más se toca.
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { archivos, casaRuta, codigo } from "./comun.mjs";

const lector = (web) => (f) => (existsSync(join(web, f)) ? readFileSync(join(web, f), "utf8") : null);
const primero = (web, lista) => lista.find((f) => existsSync(join(web, f)));
const COD = ["js", "mjs", "cjs", "ts", "mts", "jsx", "tsx"], con = (f) => COD.map((e) => f + "." + e);

// ——— qué es ———
export function reconoce(web, donde) {
  const lee = lector(web);
  let paquete = null; try { paquete = JSON.parse(lee("package.json")); } catch { /* sin package.json, o roto */ }
  if (!paquete) return null;
  const deps = { ...paquete.dependencies, ...paquete.devDependencies }, hay = (d) => d in deps;
  const conf = (f) => { const c = primero(web, con(f)); return c ? lee(c) : ""; };
  const servidor = hay("express") && codigo(web, /\.[cm]?[jt]s$/i).find((f) => /\b\w+(\s*:\s*[\w.]+)?\s*=\s*express\(\)/.test(lee(f)));
  const suya = ["netlify.toml", ".netlify", "public/_redirects", "netlify/functions"].some((f) => existsSync(join(web, f))), otraNube = ["vercel.json", ".vercel", "api/uso.mjs"].some((f) => existsSync(join(web, f)));
  const nube = donde || (suya ? "netlify" : "vercel"), supuesta = !donde && !suya && !otraNube;
  if (hay("next")) {
    const c = conf("next.config"), base = (/basePath\s*:\s*['"`]([^'"`]+)/.exec(c) || [])[1] || "";
    if (/output\s*:\s*['"`]export/.test(c)) return { id: "otra", nombre: "Next.js en modo «export»", por: "esa web se publica sin servidor, y /api/uso necesita uno", conf: c };
    const app = primero(web, ["src/app", "app"]), pages = primero(web, ["src/pages", "pages"]);
    if (app && archivos(web, /^layout\.[jt]sx?$/, app).length) return { id: "next-app", nombre: "Next.js", dir: app, pages, base, conf: c, version: parseInt(String(deps.next).replace(/\D+/, "")) || 99 };
    if (pages) return { id: "next-pages", nombre: "Next.js (carpeta pages)", dir: pages, base, conf: c };
    return { id: "otra", nombre: "Next.js", por: "no encuentro ni app/ ni pages/", conf: c };
  }
  if (hay("nuxt")) return { id: "nuxt", nombre: "Nuxt", dir: primero(web, ["app/pages", "pages"]), conf: conf("nuxt.config") };
  if (hay("@sveltejs/kit")) return { id: "svelte", nombre: "SvelteKit", dir: "src/routes", conf: conf("svelte.config") };
  if (hay("astro")) { const c = conf("astro.config"); return { id: /\badapter\s*:/.test(c) ? "astro" : "astro-estatica", nombre: "Astro", dir: "src/pages", nube, supuesta, conf: c }; }
  if (hay("@react-router/dev") || Object.keys(deps).some((d) => d.startsWith("@remix-run/")) || hay("@tanstack/react-start")) return { id: "otra", nombre: hay("@tanstack/react-start") ? "TanStack Start" : "React Router / Remix", conf: "" };
  if (servidor) return { id: "express", nombre: "Express", fichero: servidor, conf: lee(servidor) };
  const suelto = primero(web, ["index.html", "public/index.html", "src/index.html"]);
  if (suelto && ["vite", "react-scripts", "@vue/cli-service", "@angular/core", "parcel", "webpack"].some(hay)) return { id: "una-pagina", nombre: hay("@angular/core") ? "Angular" : hay("vue") ? "Vue" : hay("react") ? "React" : hay("svelte") ? "Svelte" : "Vite", fichero: suelto, nube, supuesta, conf: "" };
  for (const [d, n] of [["hono", "Hono"], ["fastify", "Fastify"], ["koa", "Koa"], ["express", "Express"], ["@nestjs/core", "NestJS"], ["gatsby", "Gatsby"], ["solid-start", "SolidStart"], ["@11ty/eleventy", "Eleventy"]]) if (hay(d)) return { id: "otra", nombre: n, conf: "" };
  return null;
}

// ——— las direcciones: qué páginas hay y cuáles llevan algo variable dentro ———
const trozo = (s) => (/^\[?\[\.\.\..+\]\]?$|^\*/.test(s) ? "*" : /^\[.+\]$|^[:$]/.test(s) ? "*" : s.toLowerCase());
const limpia = (l) => { const t = l.filter(Boolean).map(trozo); while (t.length > 1 && t.at(-1) === "*" && t.at(-2) === "*") t.pop(); return t.join("/").replace(/(^|\/)index$/, "") || "inicio"; };
function deCarpetas(web, dir, patron, segmentos) {
  if (!dir || !existsSync(join(web, dir))) return [];
  return archivos(web, patron, dir).flatMap((f) => {
    const s = segmentos(f.slice(dir.length + 1).split("/")); if (!s) return [];
    const opcional = /^\[\[.*\]\]$/.test(s.at(-1) || "");
    return opcional ? [limpia(s.slice(0, -1)), limpia(s)] : [limpia(s)];
  });
}
function deCodigo(web) {   // React Router, Vue Router, TanStack, Express…: lo que diga su código
  const out = ["inicio"];
  for (const f of codigo(web, /\.([cm]?[jt]sx?|vue|svelte)$/i)) {
    const t = readFileSync(join(web, f), "utf8");
    if (!/rout|createFileRoute|\.get\(/i.test(t)) continue;
    for (const re of [/<Route\b[^>]*?\bpath\s*=\s*\{?\s*["'`]([^"'`]*)["'`]/g, /\bpath\s*:\s*["'`]([^"'`]*)["'`]/g, /createFileRoute\(\s*["'`]([^"'`]*)["'`]/g, /\b(?:app|router|server)\.get\(\s*["'`](\/[^"'`]*)["'`]/g])
      for (const m of t.matchAll(re)) { const p = m[1].replace(/\?$/, "").split("/").filter((x) => !/^_|^\(.*\)$/.test(x)); if (!/^\/?(api|assets|static)\b/.test(m[1]) && !/^\/?\*/.test(m[1])) out.push(limpia(p)); }
  }
  return out;
}
const deHtml = (web) => archivos(web, /\.html?$/i).filter((f) => !/^(public|static|dist|build|out|coverage|medidor-uso|test|tests|e2e)\//.test(f));
export function rutasDe(web, a) {
  const sinGrupos = (l) => (l.some((x) => /^\(\.+\)|^_/.test(x)) ? null : l.filter((x) => !/^\(.*\)$|^@/.test(x)));
  const paginasNext = () => deCarpetas(web, a.id === "next-app" ? a.pages : a.dir, /\.[jt]sx?$/, (s) => (s[0] === "api" || s.some((x) => x.startsWith("_")) ? null : [...s.slice(0, -1), s.at(-1).replace(/\.[jt]sx?$/, "")]));
  const l = a.id === "next-app" ? [...deCarpetas(web, a.dir, /^page\.([jt]sx?|mdx?)$/, (s) => sinGrupos(s.slice(0, -1))), ...paginasNext()]
    : a.id === "next-pages" ? paginasNext()
    : a.id === "svelte" ? deCarpetas(web, a.dir, /^\+page\.(svelte|svx|md)$/, (s) => sinGrupos(s.slice(0, -1)))
    : a.id === "nuxt" ? (a.dir ? deCarpetas(web, a.dir, /\.vue$/, (s) => sinGrupos([...s.slice(0, -1), s.at(-1).replace(/\.vue$/, "")])) : ["inicio"])
    : a.id.startsWith("astro") ? deCarpetas(web, a.dir, /\.(astro|mdx?|html)$/, (s) => (s.some((x) => x.startsWith("_")) ? null : [...s.slice(0, -1), s.at(-1).replace(/\.\w+$/, "")]))
    : a.id === "express" ? [...deCodigo(web), ...(existsSync(join(web, "public")) ? archivos(web, /\.html?$/i, "public").map((f) => limpia(f.slice(7).replace(/\.html?$/i, "").split("/"))) : [])]
    : a.id === "una-pagina" ? [...deCodigo(web), ...(a.fichero === "index.html" ? deHtml(web).map((f) => limpia(f.replace(/\.html?$/i, "").split("/"))) : [])]
    : deCodigo(web);
  const todas = [...new Set(l.map((r) => (r === "*" ? "cualquiera" : r)))].filter((r) => /^[a-z0-9*][a-z0-9*_./-]{0,80}$/.test(r)), fijas = todas.filter((r) => !r.includes("*") && r !== "cualquiera").sort();
  // gana la primera que casa: las fijas que chocan con una variable, y después de la más concreta a la más general
  const esVariable = (r) => r.includes("*") || r === "cualquiera", peso = (r) => (r === "cualquiera" ? 0 : r.split("/").reduce((n, x, i, t) => n + 100 + (x === "*" ? (i === t.length - 1 ? -60 : -30) : 0), 0));
  const variables = todas.filter(esVariable).sort((x, y) => peso(y) - peso(x) || (x < y ? -1 : 1));
  return { paginas: fijas, rutas: variables.length ? [...fijas.filter((f) => variables.some((v) => casaRuta(v, f))), ...variables] : [] };
}

// ——— la portada ya pintada: con el Chrome de este ordenador, sin ventana; si no hay, lo que mande el servidor ———
const CHROMES = { darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", "/Applications/Chromium.app/Contents/MacOS/Chromium"],
  win32: ["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"].flatMap((v) => (process.env[v] ? [join(process.env[v], "Google/Chrome/Application/chrome.exe"), join(process.env[v], "Microsoft/Edge/Application/msedge.exe")] : [])),
  linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge"] };
const corre = (que, con) => new Promise((ok) => {
  const p = spawn(que, con, { stdio: ["ignore", "pipe", "ignore"] }), tope = setTimeout(() => p.kill("SIGKILL"), 60000), t = [];
  p.stdout.on("data", (x) => t.push(x)); p.on("error", () => ok("")); p.on("close", () => { clearTimeout(tope); ok(Buffer.concat(t).toString("utf8")); });
});
export async function pintada(url) {
  const chrome = (CHROMES[process.platform] || []).find((f) => existsSync(f));
  if (chrome) {
    const perfil = mkdtempSync(join(tmpdir(), "uso-"));
    // sin parar este guion: al probar, la página habla con el almacén de mentira que vive en él
    const r = await corre(chrome, ["--headless=new", "--disable-gpu", "--mute-audio", "--no-first-run", "--user-data-dir=" + perfil, "--window-size=1280,900", "--virtual-time-budget=8000", "--dump-dom", url]);
    try { rmSync(perfil, { recursive: true, force: true, maxRetries: 3 }); } catch { /* lo borra el sistema */ }
    if (/<body/i.test(r)) return { html: r, con: "navegador" };
  }
  try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (r.ok) return { html: await r.text(), con: "servidor" }; } catch { /* no contesta */ }
  return null;
}

// ——— los archivos ———
const FIRMA = "// Medidor de uso: lo pone poner.mjs.\n", PANEL = ["panel.js", "panel.css", "analisis.js", "demo.js", "ratones.js", "mapa.js", "mapa.css"];
// Al publicar, algunos montadores (el de Nuxt) cambian palabras como «typeof window» también dentro de un texto y lo rompen:
// su primera letra va escrita con su código, que al leerlo da lo mismo.
const textoSeguro = (o) => JSON.stringify(o, null, 1).replace(/\u2028|\u2029/g, " ").replace(/(?<![\w\\])(typeof|process|import|require|global\w*|__\w+)\b/g, (p) => "\\u" + p.charCodeAt(0).toString(16).padStart(4, "0") + p.slice(1));
export function carpeta(aqui, a) {
  const de = (f) => readFileSync(join(aqui, "web", f), "utf8"), cambia = (t, a, b) => { if (t.split(a).length !== 2) throw new Error("no encuentro: " + a); return t.replace(a, () => b); };
  let s = de("api/uso.mjs");
  s = cambia(s, "from './_uso-mapa.mjs'", "from './mapa.mjs'"); s = cambia(s, "from './_uso-nombres.mjs'", "from './nombres.mjs'");
  s = s.replace(/const ARCHIVOS = null;.*\n/, "import ARCHIVOS from './archivos.mjs';\n");
  const todo = { "uso-medir.js": de("uso-medir.js"), "index.html": de("uso/index.html").replace(/"\/uso\//g, '"?archivo=') };
  for (const f of PANEL) todo[f] = de("uso/" + f);
  const fuera = ["express", "next-pages", "otra"].includes(a.id) ? {} : { "medidor-uso/nodo.mjs": 1 };
  return Object.fromEntries(Object.entries({
    "medidor-uso/servidor.mjs": "/* eslint-disable */\n" + s,
    "medidor-uso/archivos.mjs": "/* eslint-disable */\n// El guion que mide y el panel, para servirlos desde /api/uso. Lo escribe poner.mjs: no se cambia a mano.\nexport default " + textoSeguro(todo) + ";\n",
    "medidor-uso/nodo.mjs": `/* eslint-disable */
// Para servidores de Node (Express, Connect, las páginas de Next…): pasa su petición al medidor y devuelve la respuesta.
import servidor from './servidor.mjs';
export default async function nodo(q, r) {
  let cuerpo;
  if (q.method !== 'GET' && q.method !== 'HEAD') {
    if (!q.readableEnded && !q.body) { const t = []; for await (const x of q) t.push(x); cuerpo = Buffer.concat(t); }
    else cuerpo = Buffer.isBuffer(q.body) || typeof q.body === 'string' ? q.body : JSON.stringify(q.body || {});
  }
  const cabeceras = new Headers();
  for (const [k, v] of Object.entries(q.headers)) if (v !== undefined && !/^(connection|content-length|transfer-encoding)$/.test(k) && k[0] !== ':') cabeceras.set(k, String(v));
  const s = await servidor.fetch(new Request('http://' + (q.headers.host || 'localhost') + (q.originalUrl || q.url), { method: q.method, headers: cabeceras, body: cuerpo }));
  r.statusCode = s.status;
  s.headers.forEach((v, k) => r.setHeader(k, v));
  r.end(Buffer.from(await s.arrayBuffer()));
}
`,
  }).filter(([f]) => !fuera[f]));
}
const desde = (f, a = "medidor-uso/servidor.mjs") => { const r = relative(dirname(f), a).replaceAll("\\", "/"); return r.startsWith(".") ? r : "./" + r; };

// Devuelve { nuevos: { fichero: texto }, cambios: [[fichero, texto]], avisos: [], linea }. No escribe nada.
// En las que se rematan a mano: ¿están ya la puerta y la línea?
export function aMano(web, linea) {
  const todo = [...codigo(web, /\.([cm]?[jt]sx?|html?|astro|vue|svelte|ejs|hbs|njk|liquid)$/i)].filter((f) => !/^(medidor-uso|dist|build)\//.test(f)).map(lector(web));
  return { lista: todo.some((t) => /medidor-uso\/(servidor|nodo)/.test(t || "")) && todo.some((t) => /uso\?medir/.test(t || "")) };
}
export function monta(web, a) {
  const lee = lector(web), nuevos = {}, cambios = [], avisos = [], base = a.base || "";
  const linea = { "next-app": `<script src="${base}/api/uso?medir" defer data-app="" />`, "next-pages": `<script src="${base}/api/uso?medir" defer data-app="" />`, astro: '<script is:inline src="/api/uso?medir" defer data-app></script>', "astro-estatica": '<script is:inline src="/uso-medir.js" defer data-app></script>', "una-pagina": '<script src="/uso-medir.js" defer data-app></script>' }[a.id] || '<script src="/api/uso?medir" defer data-app></script>';
  const pon = (f) => {   // la línea, justo antes de </body>
    const t = lee(f); if (/<script[^>]+(uso\?medir|uso-medir\.js)/.test(t)) return true;
    const i = t.toLowerCase().lastIndexOf("</body>"); if (i < 0) return false;
    const sangra = (/(^|\n)([ \t]*)$/.exec(t.slice(0, i)) || [])[2];
    cambios.push([f, t.slice(0, i) + (sangra === undefined ? linea : "  " + linea + "\n" + sangra) + t.slice(i)]); return true;
  };
  const enTodas = (lista, que) => { if (!lista.map(pon).some(Boolean)) avisos.push(`no encuentro </body> en ${que}: pon esta línea justo antes de donde acabe la página, en la plantilla común: ${linea}`); };
  const puertaNube = () => {
    if (a.nube === "netlify") nuevos["netlify/functions/uso.mjs"] = `${FIRMA}import servidor from '../../medidor-uso/servidor.mjs';\nexport default (peticion) => servidor.fetch(peticion);\nexport const config = { path: '/api/uso' };\n`;
    else nuevos["api/uso.mjs"] = `${FIRMA}export { default } from '../medidor-uso/servidor.mjs';\n`;
    nuevos["public/uso-medir.js"] = null;   // se copia tal cual
    if (a.supuesta) avisos.push("no veo dónde se publica esta web y he supuesto Vercel. Si es Netlify, vuelve a lanzar esto con --donde netlify");
  };
  if (a.id === "next-app") {
    const f = a.dir + "/api/uso/route.js";
    nuevos[f] = `${FIRMA}import servidor from '${desde(f)}';\n${a.version < 15 ? "export const dynamic = 'force-dynamic';\n" : ""}export const GET = (peticion) => servidor.fetch(peticion);\nexport const POST = (peticion) => servidor.fetch(peticion);\n`;
    enTodas(archivos(web, /^layout\.[jt]sx?$/, a.dir).filter((x) => /<\/body>/.test(lee(x))), "los layout de " + a.dir);
  } else if (a.id === "next-pages") {
    const f = a.dir + "/api/uso.js", d = primero(web, con(a.dir + "/_document"));
    nuevos[f] = `${FIRMA}import nodo from '${desde(f, "medidor-uso/nodo.mjs")}';\nexport const config = { api: { bodyParser: false } };\nexport default nodo;\n`;
    if (d) enTodas([d], d);
    else cambios.push([a.dir + "/_document.js", `import { Html, Head, Main, NextScript } from 'next/document';\n\nexport default function Document() {\n  return (\n    <Html lang="es">\n      <Head />\n      <body>\n        <Main />\n        <NextScript />\n        ${linea}\n      </body>\n    </Html>\n  );\n}\n`]);
  } else if (a.id === "nuxt") {
    nuevos["server/api/uso.js"] = `${FIRMA}import servidor from '~~/medidor-uso/servidor.mjs';\nexport default defineEventHandler((evento) => servidor.fetch(toWebRequest(evento)));\n`;
    nuevos["server/plugins/uso.js"] = `${FIRMA}export default defineNitroPlugin((nitro) => {\n  nitro.hooks.hook('render:html', (html) => { html.bodyAppend.push('${linea}'); });\n});\n`;
  } else if (a.id === "svelte") {
    nuevos["src/routes/api/uso/+server.js"] = `${FIRMA}import servidor from '../../../../medidor-uso/servidor.mjs';\nexport const GET = ({ request }) => servidor.fetch(request);\nexport const POST = ({ request }) => servidor.fetch(request);\n`;
    enTodas(["src/app.html"].filter((f) => lee(f) !== null), "src/app.html");
  } else if (a.id.startsWith("astro")) {
    if (a.id === "astro") nuevos["src/pages/api/uso.js"] = `${FIRMA}import servidor from '../../../medidor-uso/servidor.mjs';\nexport const prerender = false;\nexport const GET = ({ request }) => servidor.fetch(request);\nexport const POST = ({ request }) => servidor.fetch(request);\n`;
    else puertaNube();
    enTodas(archivos(web, /\.astro$/, "src").filter((f) => /<\/body>/i.test(lee(f))), "los .astro");
  } else if (a.id === "una-pagina") {
    puertaNube(); enTodas([a.fichero, ...(a.fichero === "index.html" ? deHtml(web).filter((f) => f !== a.fichero && /<\/body>/i.test(lee(f))) : [])], a.fichero);
  } else if (a.id === "express") {
    const t = a.conf, ts = /ts$/.test(a.fichero), m = /^([ \t]*)(?:export\s+)?(?:const|let|var)\s+(\w+)(?:\s*:\s*[\w.]+)?\s*=\s*express\(\)[^\n]*\n/m.exec(t);
    if (!/medidor-uso\//.test(t)) {
      const p = ts ? "(q: any, r: any, n: any)" : "(q, r, n)", mm = ts ? "(m: any)" : "(m)";
      const pone = (s, v) => `${s}${v}.use('/api/uso', ${p} => import('${desde(a.fichero, "medidor-uso/nodo.mjs")}').then(${mm} => m.default(q, r)).catch(n)); // medidor de uso: antes que lo demás\n`;
      if (m) cambios.push([a.fichero, t.slice(0, m.index + m[0].length) + pone(m[1], m[2]) + t.slice(m.index + m[0].length)]);
      else avisos.push(`pon esto en ${a.fichero}, justo después de crear la aplicación: ${pone("", "app").trim()}`);
    }
    if (ts) avisos.push("el servidor está en TypeScript: si al publicar se compila a otra carpeta, comprueba que «medidor-uso» llega con él y que la ruta del import sigue valiendo");
    enTodas([...archivos(web, /\.(html?|ejs|hbs|handlebars|njk|eta)$/i).filter((f) => /<\/body>/i.test(lee(f)) && !/^(dist|build|coverage|medidor-uso)\//.test(f)), ...codigo(web, /\.[cm]?[jt]sx?$/i).filter((f) => f !== a.fichero && /<\/body>/i.test(lee(f)))], "las plantillas");
    if (/<\/body>/i.test(t)) avisos.push(`${a.fichero} escribe páginas dentro del código: pon esta línea justo antes de cada </body>: ${linea}`);
  } else if (!aMano(web, linea).lista) {
    avisos.push(`${a.nombre}: he dejado la carpeta medidor-uso${a.por ? ", pero " + a.por : ""}. Faltan dos cosas a mano (referencias/aplicaciones.md trae el texto para cada caso): que /api/uso (GET y POST) llame a servidor.fetch(peticion) de medidor-uso/servidor.mjs, y esta línea antes de </body> en la plantilla común: ${linea}`);
  }
  // lo que puede tapar la medición o el mapa de calor
  const guardia = primero(web, [...con("middleware"), ...con("src/middleware"), ...con("proxy"), ...con("src/proxy"), "src/hooks.server.js", "src/hooks.server.ts", "server/middleware"]);
  if (guardia) avisos.push(`hay un ${guardia}: comprueba que deja pasar /api/uso sin iniciar sesión`);
  const cabeceras = [a.conf, guardia && !guardia.endsWith("server/middleware") ? lee(guardia) : "", lee("vercel.json") || "", lee("netlify.toml") || "", lee("public/_headers") || ""].join("\n");
  if (/x-frame-options["'\s:,=]+(value["'\s:]+)?["']?deny/i.test(cabeceras) || /frame-ancestors\s+'none'/i.test(cabeceras)) avisos.push("la web no deja abrirse dentro de un marco y el mapa de calor saldría en blanco: pon X-Frame-Options: SAMEORIGIN (o frame-ancestors 'self'). Solo la abre tu propia web");
  if (/strict-dynamic|'nonce-/i.test(cabeceras)) avisos.push("la web usa una política de contenido con «nonce»: añade ese mismo nonce a la línea del medidor");
  return { nuevos, cambios, avisos, linea };
}
// ——— arrancarla en este ordenador un momento, en un puerto libre, para ver la portada o para probar ———
const puertoLibre = () => new Promise((ok, mal) => { const s = createServer().once("error", mal).listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });
export function orden(web, a, puerto) {
  const s = (() => { try { return JSON.parse(lector(web)("package.json")).scripts || {}; } catch { return {}; } })();
  if (a.id === "express") return s.dev ? "npm run dev" : s.start ? "npm start" : "node " + a.fichero;
  const con = ["dev", "start", "serve"].find((x) => s[x]);
  // Astro, si lo arranca una IA, se va al fondo y no deja pasar el entorno: con --ignore-lock se queda delante
  return con ? `npm run ${con} -- --port ${puerto}${a.id.startsWith("astro") ? " --ignore-lock" : ""}` : null;
}
export async function enciende(web, a, { env = {}, comando, espera = 90 } = {}) {
  const puerto = await puertoLibre(), que = comando ? comando.replaceAll("{puerto}", puerto) : orden(web, a, puerto), win = process.platform === "win32";
  if (!que) return { error: "no sé con qué orden se arranca: dímela con --orden \"npm run dev -- --port {puerto}\"" };
  let dicho = "", salio = null, falla = "";
  const p = spawn(que, { cwd: web, shell: true, detached: !win, env: { ...process.env, PORT: String(puerto), BROWSER: "none", NUXT_IGNORE_LOCK: "1", ...env }, stdio: ["ignore", "pipe", "pipe"] });
  for (const s of [p.stdout, p.stderr]) s.on("data", (x) => { dicho = (dicho + x).slice(-4000); });
  p.on("exit", (c) => { salio = c ?? 1; });
  const apaga = () => { if (salio !== null) return; if (win) spawnSync("taskkill", ["/pid", String(p.pid), "/T", "/F"]); else try { process.kill(-p.pid, "SIGTERM"); } catch { /* ya se fue */ } };
  process.once("exit", apaga);
  const urls = [`http://localhost:${puerto}`, `http://127.0.0.1:${puerto}`];
  for (let i = 0; i < espera * 2 && salio === null; i++) {
    for (const u of urls) try { const r = await fetch(u + (a.base || "") + "/", { signal: AbortSignal.timeout(60000) }); if (r.status < 500) return { base: u, apaga, puerto, que }; falla = `arranca, pero la portada contesta ${r.status}: ${(await r.text()).replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400)}`; } catch { /* todavía no */ }
    await new Promise((ok) => setTimeout(ok, 500));
  }
  apaga();
  return { error: falla || `no arranca con «${que}»: ${dicho.replace(/\u001b\[[\d;]*m/g, "").trim().split("\n").slice(-4).join(" / ").slice(0, 500) || "no contesta"}` };
}
