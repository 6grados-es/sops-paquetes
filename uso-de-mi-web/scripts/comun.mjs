// Leer una web sin instalar nada: qué páginas hay, qué nombres usa su código y qué trozos tiene la portada.
// «app» es lo que añade aplicacion.mjs cuando la web es una aplicación: { html de la portada ya pintada, paginas, rutas, base }.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FUERA_DE = new Set(["node_modules", "material", "api", "uso"]);
const FUERA_APP = new Set([...FUERA_DE, "medidor-uso", "dist", "build", "out", "coverage", "public", "static", "test", "tests", "e2e"]);
const NUESTROS = /(^|\/)(uso-medir|medir|aviso)\.js$/;
// qué clases sirven de nombre lo decide uso-medir.js: aquí se usa su misma función, para que los dos digan lo mismo
const claseBuena = new Function(/function claseBuena\(c\) \{[\s\S]*?\n  \}/.exec(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "web/uso-medir.js"), "utf8"))[0] + "\nreturn claseBuena;")();
const NOMBRE = /^[A-Za-z][\w-]{0,40}$/, RUTA = /^[a-z0-9][a-z0-9_/-]{0,80}$/;

export function archivos(web, patron, dir = "", fuera = FUERA_DE) {
  return readdirSync(join(web, dir), { withFileTypes: true }).flatMap((e) => {
    const r = dir ? dir + "/" + e.name : e.name;
    if (e.name.startsWith(".")) return [];
    if (e.isDirectory()) return ((!dir || fuera === FUERA_APP) && fuera.has(e.name)) || e.name === "node_modules" ? [] : archivos(web, patron, r, fuera);
    return patron.test(e.name) ? [r] : [];
  }).sort();
}
export const paginasHtml = (web) => archivos(web, /\.html?$/i);
// el mismo nombre de página que calcula uso-medir.js en el navegador
export const ruta = (f) => f.toLowerCase().replace(/\.html?$/, "").replace(/(^|\/)index$/, "").replace(/\/$/, "") || "inicio";

// ——— el código de una aplicación: .jsx, .vue, .svelte… ———
export const codigo = (web, patron = /\.([cm]?[jt]sx?|vue|svelte|astro|html?|ejs|hbs|css|scss)$/i) =>
  [...archivos(web, patron, "", FUERA_APP), ...(existsSync(join(web, "public")) ? archivos(web, /\.html?$/i, "public").filter((f) => patron.test(f)) : [])].filter((f) => !NUESTROS.test(f) && !/\.(test|spec|d)\.[a-z]+$/i.test(f) && statSync(join(web, f)).size < 6e5);
function nombresApp(web, { paginas, rutas }) {
  const nom = new Set(), fuera = new Set();
  const mete = (t, buena) => { for (const n of t.split(/[^\w-]+/)) { const k = buena ? claseBuena(n) : n; if (NOMBRE.test(k)) nom.add(k); } };
  for (const f of codigo(web)) {
    const t = readFileSync(join(web, f), "utf8");
    if (/\.s?css$/i.test(f)) { if (/\.module\./i.test(f)) for (const m of t.matchAll(/\.([A-Za-z][\w-]*)/g)) mete(m[1], true); continue; }
    for (const m of t.matchAll(/(?:\bid|data-uso)\s*=\s*\{?\s*["'`]([\w-]+)["'`]/g)) mete(m[1]);
    for (const m of t.matchAll(/\bid\s*:\s*["'`]([\w-]+)["'`]/g)) mete(m[1]);
    for (const m of t.matchAll(/\bclass(?:Name|:list)?\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([\s\S]{0,400}?)\}(?=[\s/>]))/g))
      if (m[3] === undefined) mete(m[1] ?? m[2], true);
      else for (const c of m[3].matchAll(/["'`]([^"'`]*)["'`]|\.([A-Za-z][\w-]*)/g)) mete(c[1] ?? c[2], true);
    for (const m of t.matchAll(/(?:href|to|url|link|enlace)\s*[=:]\s*\{?\s*["'`]https?:\/\/(?:www\.)?([A-Za-z0-9.-]+)/gi)) fuera.add(m[1].toLowerCase());
  }
  return { paginas: [...paginas].sort(), rutas, nombres: [...nom].sort(), fuera: [...fuera].sort() };
}
export const casaRuta = (r, p) => { if (r === "cualquiera") return true; const a = r.split("/"), b = p.split("/"); return (a.at(-1) === "*" ? b.length >= a.length : b.length === a.length) && a.every((x, i) => x === "*" || x === b[i]); };

export function nombres(web, app) {
  if (app) return nombresApp(web, app);
  const paginas = [], nom = new Set(), fuera = new Set();
  for (const f of archivos(web, /\.(html?|js|mjs)$/i)) {
    if (NUESTROS.test(f)) continue;
    const t = readFileSync(join(web, f), "utf8"), html = /\.html?$/i.test(f);
    if (html && RUTA.test(ruta(f))) paginas.push(ruta(f));
    if (html) for (const m of t.matchAll(/<a\b[^>]*?\shref=["']https?:\/\/(?:www\.)?([A-Za-z0-9.-]+)/g)) fuera.add(m[1].toLowerCase());
    for (const m of t.matchAll(/(?:\bid|\bclass|className|data-uso)\s*=\s*\\?["']([^"'\\<>]+)/g))
      for (const n of m[1].trim().split(/\s+/)) if (NOMBRE.test(n)) nom.add(n);
  }
  return { paginas: [...new Set(paginas)].sort(), nombres: [...nom].sort(), fuera: [...fuera].sort() };
}
export const textoNombres = (web, app) => "// Lo escribe poner.mjs: los nombres que hay en el código de la web. Lo que no esté aquí se cuenta como «otra» u «otro».\n" +
  "export default " + JSON.stringify(nombres(web, app)).replace(/,/g, ",\n") + ";\n";

// ¿la web prohíbe que la abran dentro de un marco, también a ella misma? Entonces el mapa de calor no se vería
export const cierraMarco = (vercel) => (Array.isArray(vercel.headers) ? vercel.headers : []).flatMap((h) => h.headers || []).some(({ key, value }) =>
  (/^x-frame-options$/i.test(key) && !/sameorigin/i.test(value)) || (/^content-security-policy$/i.test(key) && /frame-ancestors(?![^;]*('self'|\*))/i.test(value)));

// ——— un árbol de la página, lo justo para saber sus trozos ———
const SOLAS = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const CIERRA_P = new Set("address article aside blockquote div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p section table ul".split(" "));
export function arbol(html) {
  const limpio = html.replace(/<!--[\s\S]*?-->/g, "").replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2\s*>)/gi, "$1$3");
  const raiz = { tag: "#", at: {}, hijos: [], padre: null };
  let aqui = raiz, fin = 0;
  const re = /<(\/?)([A-Za-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^"'<>])*)>/g;
  for (let m; (m = re.exec(limpio)); ) {
    const antes = limpio.slice(fin, m.index);
    if (antes) aqui.hijos.push(antes);
    fin = re.lastIndex;
    const tag = m[2].toLowerCase();
    if (m[1]) { let n = aqui; while (n !== raiz && n.tag !== tag) n = n.padre; if (n !== raiz) aqui = n.padre; continue; }
    if (aqui.tag === "p" && CIERRA_P.has(tag)) aqui = aqui.padre;
    const at = {};
    for (const a of m[3].matchAll(/([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g)) at[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? "";
    const nodo = { tag, at, hijos: [], padre: aqui };
    aqui.hijos.push(nodo);
    if (!SOLAS.has(tag) && !/\/\s*$/.test(m[3])) aqui = nodo;
  }
  return raiz;
}
export const busca = (n, f, out = []) => { for (const h of n.hijos) if (typeof h !== "string") { if (f(h)) out.push(h); busca(h, f, out); } return out; };
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", iquest: "¿", iexcl: "¡", middot: "·" };
export const textoDe = (n) => n.hijos.map((h) => (typeof h === "string" ? h : h.tag === "br" ? " " : h.tag === "svg" ? "" : textoDe(h))).join("")
  .replace(/&(#\d+|\w+);/g, (t, e) => (e[0] === "#" ? String.fromCodePoint(+e.slice(1)) : ENT[e] ?? t)).replace(/\s+/g, " ").trim();
const corta = (t, max = 42) => (t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t);
const nombreApp = (n) => n.at["data-uso"] || (n.at.id && !/^[^A-Za-z]|^(radix|headlessui|react-aria|mui|reka|astro)-|\d{3}/.test(n.at.id) && n.at.id) || (n.at.class || "").trim().split(/\s+/).map(claseBuena).find(Boolean) || n.tag;
const nombreWeb = (n) => n.at.id || n.at["data-uso"] || (n.at.class || "").trim().split(/\s+/)[0] || n.tag;
const APARTE = new Set(["script", "style", "template", "link", "noscript", "next-route-announcer"]);
const hijosDe = (n, app) => n.hijos.filter((h) => typeof h !== "string" && !APARTE.has(h.tag) && !(app && h.at["aria-live"]));

export function portada(web, app) {
  const nombreNodo = app ? nombreApp : nombreWeb, doc = arbol(app ? app.html || "" : readFileSync(join(web, "index.html"), "utf8"));
  const body = busca(doc, (n) => n.tag === "body")[0] || doc;
  let main = (app && busca(body, (n) => "data-uso-partes" in n.at)[0]) || busca(body, (n) => n.tag === "main")[0] || (app && busca(body, (n) => /^(__next|__nuxt|root|app|svelte)$/.test(n.at.id))[0]) || body;
  // en una aplicación se baja por las cajas que solo tienen otra caja, igual que hace uso-medir.js
  if (app && !("data-uso-partes" in main.at)) for (let h; (h = hijosDe(main, app)).length === 1 && hijosDe(h[0]).length && !h[0].at["data-uso"] && !/^(section|article|header|footer|nav|form)$/.test(h[0].tag); ) main = h[0];
  const llamados = [], bloques = [];
  const COMUN = { header: "La cabecera", nav: "El menú", footer: "El pie" };
  const titulo = (b) => { const h = busca(b, (n) => /^h[1-3]$/.test(n.tag))[0]; return (h && corta(textoDe(h))) || COMUN[b.tag] || "Parte " + (llamados.length); };
  for (const b of hijosDe(main, app)) {
    let k = nombreNodo(b), i = 2;
    while (llamados.includes(k)) k = nombreNodo(b) + "-" + i++;
    llamados.push(k);
    bloques.push([k, titulo(b)]);
  }
  const comunes = {};
  // lo de fuera: hermanos de las cajas que envuelven el contenido (en una web de páginas, los hijos de <body>)
  const dentro = (b) => b === main || busca(b, (n) => n === main).length;
  for (let n = body; n && main !== body && n !== main; n = app && hijosDe(n, app).find(dentro)) for (const b of hijosDe(n, app)) if (!dentro(b)) comunes[nombreNodo(b)] = COMUN[b.tag] || "Fuera del contenido";
  return { doc, body, main, bloques, comunes };
}

// El mapa que se propone la primera vez. Después lo corrige una persona (o Claude) y no se vuelve a tocar.
export function propone(web, app) {
  const p = portada(web, app), lista = app ? [...new Set([...app.paginas, ...app.rutas])] : nombres(web).paginas, inicio = lista.includes("inicio") || !lista.includes("cualquiera") ? "inicio" : "cualquiera";
  const rotulo = (r) => { if (r === "cualquiera") return "Las demás"; const t = r.split("/").filter((x) => x !== "*").pop() || r, s = t.replace(/[-_]+/g, " "); return corta(s[0].toUpperCase() + s.slice(1) + (r.endsWith("*") ? " (cada una)" : ""), 28); };
  const titulo = (doc, etiqueta) => { const h = busca(doc, (n) => n.tag === etiqueta)[0]; return h ? textoDe(h) : ""; };
  const nombreWeb = corta(titulo(p.doc, "title").split(/\s+[·|–—-]\s+/)[0] || "Mi web", 40);
  const LEGAL = /privac|legal|cookies|condiciones/, GRACIAS = /gracias/;
  const paginas = [[inicio, "Portada"]];
  if (app) for (const r of lista) if (r !== inicio) paginas.push([r, rotulo(r)]);
  if (!app) for (const f of paginasHtml(web)) {
    const r = ruta(f);
    if (r === "inicio" || !lista.includes(r) || paginas.some((x) => x[0] === r)) continue;
    const doc = arbol(readFileSync(join(web, f), "utf8"));
    paginas.push([r, corta(titulo(doc, "title").split(/\s+[·|–—-]\s+/)[0] || titulo(doc, "h1") || r, 28)]);
  }
  const botones = [];
  const pon = (nombre, a) => { if (nombre && !botones.some((b) => b[1] === a)) botones.push([corta(nombre, 30), a]); };
  const PARECE = /reserv|pide|presupuesto|cita|compra|contact|escr[ií]b|llama|apunta|ver /i;
  for (const n of busca(p.body, (x) => x.tag === "a" || x.tag === "button")) {
    const t = textoDe(n) || n.at["aria-label"] || "", h = n.at.href || "", resalta = /bot|btn|cta|accion/i.test(n.at.class || "");
    if (/wa\.me\/|api\.whatsapp\.com|^whatsapp:/i.test(h)) pon("WhatsApp", ">wa.me");
    else if (/^tel:/i.test(h)) pon("Llamar", ">tel:");
    else if (/^mailto:/i.test(h)) pon("Correo", ">mail:");
    else if (n.tag === "button") { const k = app ? n.at["data-uso"] || (nombreApp(n) === n.at.id && n.at.id) : n.at.type === "button" && n.at.id; if (k) pon(t, "#" + k); }
    else if (/^https?:/i.test(h)) { if (resalta || PARECE.test(t)) pon(t, ">" + new URL(h).hostname.replace(/^www\./, "")); }
    else if (h && !h.startsWith("#") && (resalta || PARECE.test(t))) {
      const sinBase = app?.base && h.startsWith(app.base) ? h.slice(app.base.length) : h, d = ruta(sinBase.split(/[?#]/)[0].replace(/^\.?\//, "")), r = (app && app.rutas.find((x) => casaRuta(x, d))) || d;
      if (r !== inicio && lista.includes(r)) pon(t, ">" + r);
    }
  }
  const otras = paginas.map((x) => x[0]).filter((r) => r !== inicio && !LEGAL.test(r) && !GRACIAS.test(r));
  return {
    web: nombreWeb, zona: "Europe/Madrid", color: "#1f56d8", quieto: 30, para: 3, paginas,
    partes: { pagina: inicio, titulo: "La portada, parte a parte", bloques: p.bloques },
    comunes: p.comunes, botones: botones.slice(0, 6),
    palabras: { uno: "Contacto", varios: "Contactos", verbo: "escriben o reservan" },
    pasos: [["Entran", "visita"], ["Pulsan algo o ven otra página", "grupo", "mira"], ["Pulsan para escribir o reservar", "grupo", "final"]],
    grupos: { mira: [...otras.map((r) => "vista:" + r), "destino:*", "hecho:*"], final: ["destino:>wa.me", "destino:>tel:", "destino:>mail:", "hecho:formulario"] },
    final: "final", hechos: ["formulario"], sinVisita: lista.filter((r) => GRACIAS.test(r)),
    origenes: { directo: "Directo o sin decirlo", google: "Google", "otros-buscadores": "Otros buscadores", ia: "Una IA", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", whatsapp: "WhatsApp", youtube: "YouTube", correo: "Un correo", cartel: "Un cartel o QR", "otra-web": "Otra web" },
    tiempos: otras.slice(0, 8), sobre: { abre: (app?.base || "") + "/" },
  };
}

const EXPLICA = {
  web: "el nombre que sale arriba en el panel", zona: "la hora con la que se cuenta", color: "el color de acento del panel",
  quieto: "segundos sin tocar nada hasta que el reloj se para", para: "segundos en una parte para decir que alguien se ha parado",
  paginas: "[página, nombre]; «carpeta/*» son todas las de esa carpeta; lo que no esté sale como «Otras páginas»",
  partes: "la portada, en su orden: [nombre en el código, cómo se llama en el panel]", comunes: "trozos que salen en todas las páginas",
  botones: "[nombre, a dónde lleva]: «>pagina», «>wa.me», «>tel:», «>mail:» o «#id-del-boton»", palabras: "cómo se llama lo que cuenta de verdad",
  pasos: "el camino: cada paso tiene que caber dentro del anterior", grupos: "visitas que han hecho AL MENOS UNA de la lista. Se decide al medir: cambiarlo no rehace lo ya contado",
  final: "el grupo que importa: de él se cuenta además de dónde venía la gente", hechos: "lo que la web puede avisar con (window.uso = window.uso || []).push('algo')",
  sinVisita: "páginas a las que llegar no es una visita nueva (volver de un pago)", origenes: "nombres de los sitios de los que llegan", tiempos: "páginas de las que se enseña cuánto se quedan",
  sobre: "el mapa de calor: la página por la que se abre. Si en una parte hay enlaces que abren algo sin cambiar de página y otros que sí, «paran» dice cuáles son los primeros (un selector de CSS)",
};
export const textoMapa = (mapa) => "// EL MAPA DE ESTA WEB: qué significa cada nombre del dato crudo. Es lo único que se cambia a mano; poner.mjs no lo pisa.\n" +
  "// Cambiar un nombre no toca lo guardado: las cifras de antes se vuelven a leer con el mapa nuevo.\nexport default {\n" +
  Object.entries(mapa).map(([k, v]) => {
    let s = JSON.stringify(v);
    if (s.length > 100) s = s.replace(/\],\[/g, "],\n    [").replace(/\],"/g, '],\n    "').replace(/,"(?=[\w-]+":)/g, ',\n    "');
    return (EXPLICA[k] ? "  // " + EXPLICA[k] + "\n" : "") + "  " + k + ": " + s + ",";
  }).join("\n") + "\n};\n";
