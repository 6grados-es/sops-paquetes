// Leer una web de páginas .html sin instalar nada: qué páginas hay, qué nombres usa su código y qué trozos tiene la portada.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const FUERA_DE = new Set(["node_modules", "material", "api", "uso"]);
const NUESTROS = /(^|\/)(uso-medir|medir|aviso)\.js$/;
const NOMBRE = /^[A-Za-z][\w-]{0,40}$/, RUTA = /^[a-z0-9][a-z0-9_/-]{0,80}$/;

export function archivos(web, patron, dir = "") {
  return readdirSync(join(web, dir), { withFileTypes: true }).flatMap((e) => {
    const r = dir ? dir + "/" + e.name : e.name;
    if (e.name.startsWith(".")) return [];
    if (e.isDirectory()) return (!dir && FUERA_DE.has(e.name)) || e.name === "node_modules" ? [] : archivos(web, patron, r);
    return patron.test(e.name) ? [r] : [];
  }).sort();
}
export const paginasHtml = (web) => archivos(web, /\.html?$/i);
// el mismo nombre de página que calcula uso-medir.js en el navegador
export const ruta = (f) => f.toLowerCase().replace(/\.html?$/, "").replace(/(^|\/)index$/, "").replace(/\/$/, "") || "inicio";

export function nombres(web) {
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
export const textoNombres = (web) => "// Lo escribe poner.mjs: los nombres que hay en el código de la web. Lo que no esté aquí se cuenta como «otra» u «otro».\n" +
  "export default " + JSON.stringify(nombres(web)).replace(/,/g, ",\n") + ";\n";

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
const nombreNodo = (n) => n.at.id || n.at["data-uso"] || (n.at.class || "").trim().split(/\s+/)[0] || n.tag;
const APARTE = new Set(["script", "style", "template", "link", "noscript"]);
const hijosDe = (n) => n.hijos.filter((h) => typeof h !== "string" && !APARTE.has(h.tag));

export function portada(web) {
  const doc = arbol(readFileSync(join(web, "index.html"), "utf8"));
  const body = busca(doc, (n) => n.tag === "body")[0] || doc;
  const main = busca(body, (n) => n.tag === "main")[0] || body;
  const llamados = [], bloques = [];
  const COMUN = { header: "La cabecera", nav: "El menú", footer: "El pie" };
  const titulo = (b) => { const h = busca(b, (n) => /^h[1-3]$/.test(n.tag))[0]; return (h && corta(textoDe(h))) || COMUN[b.tag] || "Parte " + (llamados.length); };
  for (const b of hijosDe(main)) {
    let k = nombreNodo(b), i = 2;
    while (llamados.includes(k)) k = nombreNodo(b) + "-" + i++;
    llamados.push(k);
    bloques.push([k, titulo(b)]);
  }
  const comunes = {};
  if (main !== body) for (const b of hijosDe(body)) if (b !== main && !busca(b, (n) => n === main).length) comunes[nombreNodo(b)] = COMUN[b.tag] || "Fuera del contenido";
  return { doc, body, main, bloques, comunes };
}

// El mapa que se propone la primera vez. Después lo corrige una persona (o Claude) y no se vuelve a tocar.
export function propone(web) {
  const p = portada(web), lista = nombres(web).paginas;
  const titulo = (doc, etiqueta) => { const h = busca(doc, (n) => n.tag === etiqueta)[0]; return h ? textoDe(h) : ""; };
  const nombreWeb = corta(titulo(p.doc, "title").split(/\s+[·|–—-]\s+/)[0] || "Mi web", 40);
  const LEGAL = /privac|legal|cookies|condiciones/, GRACIAS = /gracias/;
  const paginas = [["inicio", "Portada"]];
  for (const f of paginasHtml(web)) {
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
    else if (n.tag === "button") { if (n.at.id && n.at.type === "button") pon(t, "#" + n.at.id); }
    else if (/^https?:/i.test(h)) { if (resalta || PARECE.test(t)) pon(t, ">" + new URL(h).hostname.replace(/^www\./, "")); }
    else if (h && !h.startsWith("#") && (resalta || PARECE.test(t))) {
      const r = ruta(h.split(/[?#]/)[0].replace(/^\.?\//, ""));
      if (r !== "inicio" && lista.includes(r)) pon(t, ">" + r);
    }
  }
  const otras = paginas.map((x) => x[0]).filter((r) => r !== "inicio" && !LEGAL.test(r) && !GRACIAS.test(r));
  return {
    web: nombreWeb, zona: "Europe/Madrid", color: "#1f56d8", quieto: 30, para: 3, paginas,
    partes: { pagina: "inicio", titulo: "La portada, parte a parte", bloques: p.bloques },
    comunes: p.comunes, botones: botones.slice(0, 6),
    palabras: { uno: "Contacto", varios: "Contactos", verbo: "escriben o reservan" },
    pasos: [["Entran", "visita"], ["Pulsan algo o ven otra página", "grupo", "mira"], ["Pulsan para escribir o reservar", "grupo", "final"]],
    grupos: { mira: [...otras.map((r) => "vista:" + r), "destino:*", "hecho:*"], final: ["destino:>wa.me", "destino:>tel:", "destino:>mail:", "hecho:formulario"] },
    final: "final", hechos: ["formulario"], sinVisita: lista.filter((r) => GRACIAS.test(r)),
    origenes: { directo: "Directo o sin decirlo", google: "Google", "otros-buscadores": "Otros buscadores", ia: "Una IA", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", whatsapp: "WhatsApp", youtube: "YouTube", correo: "Un correo", cartel: "Un cartel o QR", "otra-web": "Otra web" },
    tiempos: otras.slice(0, 8), sobre: { abre: "/" },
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
