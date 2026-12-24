// Prueba la medición en este ordenador, con un almacén de mentira. No toca internet.
// Uso: node probar.mjs <carpeta de la web> [--abierta] [--orden "npm run dev -- --port {puerto}"]
//   --abierta deja la web en marcha para mirarla; con --ratones, además, enciende los ratones (solo en esta prueba).
//   Una aplicación la arranca este guion; con --orden se le dice cómo.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { almacenFalso } from "./almacen-falso.mjs";
import { runInNewContext } from "node:vm";
import { cierraMarco, paginasHtml, portada, textoNombres } from "./comun.mjs";
import { aMano, enciende, pintada, reconoce, rutasDe } from "./aplicacion.mjs";

const web = resolve(process.argv[2] || "."), abierta = process.argv.includes("--abierta");
const APP = existsSync(join(web, "medidor-uso/servidor.mjs")), a = APP ? reconoce(web) || { id: "otra", nombre: "aplicación", conf: "" } : null, DIR = APP ? "medidor-uso/" : "api/_uso-";
const PANEL = APP ? "/api/uso?panel" : "/uso", PIEZA = (f) => (APP ? "/api/uso?archivo=" : "/uso/") + f;
if (!APP && !existsSync(join(web, "api/uso.mjs"))) { console.error("Antes lanza poner.mjs en esa carpeta."); process.exit(1); }
const lee = (f) => (existsSync(join(web, f)) ? readFileSync(join(web, f), "utf8") : "");
const falso = await almacenFalso();
process.env.KV_REST_API_URL = falso.url;
process.env.KV_REST_API_TOKEN = "prueba";
process.env.LLAVE_INFORME = lee(".medir-llave");
process.env.USO_PRUEBA = "1";
if (abierta && process.argv.includes("--ratones")) process.env.USO_RATON = process.env.USO_RECORRIDO = "si";
if (!abierta) { delete process.env.USO_RATON; delete process.env.USO_RECORRIDO; }
delete process.env.VERCEL_ENV;
const carga = async (f) => (await import(pathToFileURL(join(web, f)).href)).default;
const api = { "/api/uso": await carga(APP ? "medidor-uso/servidor.mjs" : "api/uso.mjs") };
const conMedir = !APP && existsSync(join(web, "api/medir.mjs"));
if (conMedir) { api["/api/medir"] = await carga("api/medir.mjs"); api["/api/informe"] = await carga("api/informe.mjs"); }
const TIPOS = { ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };

const servidor = createServer(async (q, r) => {
  const u = new URL(q.url, "http://" + q.headers.host);
  if (api[u.pathname]) {
    const trozos = []; for await (const t of q) trozos.push(t);
    const res = await api[u.pathname].fetch(new Request(u, { method: q.method, headers: q.headers, body: trozos.length ? Buffer.concat(trozos) : undefined }));
    r.writeHead(res.status, Object.fromEntries(res.headers));
    return r.end(Buffer.from(await res.arrayBuffer()));
  }
  if (APP) {   // lo demás lo sirve la aplicación, que está arrancada al lado
    if (!viva?.base) { r.writeHead(404); return r.end("La aplicación no está en marcha"); }
    const { host, connection, "accept-encoding": _, ...cab } = q.headers, trozos = []; for await (const t of q) trozos.push(t);
    try {
      const res = await fetch(viva.base + q.url, { method: q.method, headers: cab, redirect: "manual", body: trozos.length ? Buffer.concat(trozos) : undefined });
      const de = Object.fromEntries(res.headers); delete de["content-encoding"]; delete de["content-length"]; delete de["transfer-encoding"];
      r.writeHead(res.status, de); return r.end(Buffer.from(await res.arrayBuffer()));
    } catch { r.writeHead(502); return r.end("La aplicación no contesta"); }
  }
  let ruta = join(web, decodeURIComponent(u.pathname));
  if (existsSync(ruta) && statSync(ruta).isDirectory()) ruta = join(ruta, "index.html");
  if (!existsSync(ruta) && existsSync(ruta + ".html")) ruta += ".html";
  const oculto = ruta.slice(web.length).split(sep).some((p) => p.startsWith("."));
  if (!ruta.startsWith(web + sep) || oculto || !existsSync(ruta)) { r.writeHead(404); return r.end("No está"); }
  r.writeHead(200, { "content-type": TIPOS[extname(ruta)] || "application/octet-stream" });
  r.end(readFileSync(ruta));
});
const escucha = (puerto) => new Promise((ok, mal) => servidor.once("error", mal).listen(puerto, "127.0.0.1", ok));
await escucha(abierta ? Number(process.env.PUERTO) || 8765 : 0).catch(() => escucha(0));
const base = `http://127.0.0.1:${servidor.address().port}`;
// la aplicación de verdad, con el almacén de mentira. Si es una web sin servidor, /api/uso lo pone este guion, como hará Vercel
const conServidor = APP && !["una-pagina", "astro-estatica"].includes(a.id), op = process.argv.indexOf("--orden");
var viva = APP && (a.id !== "otra" || aMano(web).lista) || op > 0 ? await enciende(web, a, { comando: op > 0 ? process.argv[op + 1] : "", env: { USO_RATON: "si", USO_RECORRIDO: "si" } }) : null;
const BASE = conServidor && viva?.base ? viva.base + (a.base || "") : base;

if (abierta) {
  console.log(`Web de prueba en ${BASE} (Ctrl+C para cerrar). Panel: ${BASE}${PANEL} y ${BASE}${PANEL}${APP ? "&" : "?"}ejemplo. Lo que pulses no sale de este ordenador.`);
  if (viva?.error) console.log("OJO: " + viva.error);
  for (const s of ["SIGINT", "SIGTERM"]) process.once(s, () => process.exit(0));
} else {
  const pruebas = [], mira = (bien, nombre, por) => pruebas.push([!!bien, nombre, por]);
  const html = APP ? [] : paginasHtml(web), medir = APP ? await (await fetch(base + "/api/uso?medir")).text() : lee("uso-medir.js");
  if (APP) {
    mira(viva?.base, "la aplicación arranca en este ordenador", viva?.error || "faltan la puerta /api/uso o la línea de la plantilla: referencias/aplicaciones.md");
    if (viva?.base) await comoEnLaCalle(mira);
  }
  const sin = html.filter((f) => (lee(f).match(/<script[^>]+uso-medir\.js/g) || []).length !== 1);
  if (!APP) mira(!sin.length, `las ${html.length} páginas cargan la medición una vez`, sin.join(", "));
  mira(/requestAnimationFrame\(function \(\) \{ setTimeout/.test(medir), "la medición empieza cuando la página ya está pintada");
  const panel = await (await fetch(base + PANEL)).text();
  mira(panel.includes(PIEZA("panel.js").replace("/api/uso", "")) && /name="robots" content="noindex/.test(panel) && !/<script[^>]+(uso-medir|medir|aviso)\.js/.test(panel), `el panel está en ${PANEL}, escondido a los buscadores y sin medirse`);
  // el mapa de calor abre la web en un marco: ahí la medición solo dice los nombres, ni escucha ni manda nada
  const enMarco = (mapa) => {
    const hace = [], el = { children: [], classList: [], tagName: "BODY", querySelector: () => null, querySelectorAll: () => [], addEventListener: (e) => hace.push(e) }, d = { ...el, body: el, documentElement: el, referrer: "" };
    const w = { document: d, location: new URL("https://web.example/"), navigator: { userAgent: "x", sendBeacon: () => hace.push("manda") }, performance, URL, URLSearchParams, localStorage: { getItem: () => "1" }, sessionStorage: { getItem: () => null }, matchMedia: () => ({ matches: true }), fetch: () => { hace.push("pide"); return new Promise(() => {}); }, IntersectionObserver: function () { hace.push("mira"); }, addEventListener: (e) => hace.push(e), requestAnimationFrame: (g) => g(), setTimeout: (g) => g(), setInterval: () => hace.push("reloj") };
    let dado = null; w.window = w; w.parent = mapa ? { USO_MAPA: (_, n) => { dado = n; } } : {};
    runInNewContext(medir, w);
    return { hace, dado };
  };
  const con = enMarco(true), sinMapa = enMarco(false);
  mira(con.dado?.pagina === "inicio" && ["bloqueDe", "aDonde", "nombre"].every((k) => typeof con.dado[k] === "function") && !con.hace.length && !sinMapa.dado && !sinMapa.hace.length, "con el mapa de calor abierto no se cuenta ni se manda nada", [...con.hace, ...sinMapa.hace].join(", "));
  mira(panel.indexOf("mapa.js") > 0 && panel.indexOf("mapa.js") < panel.indexOf("panel.js") && (await fetch(base + PIEZA("mapa.css"))).ok && !html.some((f) => /uso\/mapa/.test(lee(f))), "el mapa de calor está en el panel y en ninguna página de la web");
  let vercel = {}; try { vercel = JSON.parse(lee("vercel.json") || "{}"); } catch { /* roto: lo dirá Vercel */ }
  mira(!cierraMarco(vercel), "la web se deja abrir dentro de su propio panel", "en vercel.json pon X-Frame-Options: SAMEORIGIN");

  mira(lee(DIR + "nombres.mjs") === textoNombres(web, APP ? rutasDe(web, a) : undefined), "la lista de nombres está al día", "vuelve a lanzar poner.mjs");

  const mapa = await (await fetch(base + "/api/uso?mapa")).json(), vista = APP && viva?.base ? await pintada(viva.base + mapa.sobre.abre) : null, partes = APP && !vista ? mapa.partes.bloques.map((b) => b[0]) : portada(web, APP ? { html: vista.html, paginas: [], rutas: [] } : undefined).bloques.map((b) => b[0]), INICIO = mapa.partes.pagina;
  const fuera = mapa.partes.bloques.map((b) => b[0]).filter((b) => !partes.includes(b));
  const enMapa = mapa.partes.bloques.map((b) => b[0]).filter((b) => partes.includes(b)), enWeb = partes.filter((b) => enMapa.includes(b));
  if (APP && viva?.base && !vista) mira(false, "la portada se deja mirar", "no he podido pintarla: ¿hay Chrome o Edge en este ordenador?");
  if (!APP || vista) mira(enMapa.length && !fuera.length && enMapa.join() === enWeb.join(), "las partes del mapa existen en la portada, en su orden", fuera.length ? "no están: " + fuera.join(", ") : !enMapa.length ? "el mapa no tiene ninguna: lanza poner.mjs con la aplicación en marcha" : "ponlas en el mapa así: " + enWeb.join(", "));
  mira(mapa.grupos[mapa.final] && mapa.pasos.every((p) => p[1] !== "grupo" || mapa.grupos[p[2]]) && !Object.keys(mapa.grupos).some((k) => /\s/.test(k)), "los pasos del camino casan con los grupos");

  const persona = { origin: base, "user-agent": "Mozilla/5.0 (iPhone) Safari" };
  const manda = (dato, cabeceras = persona) => fetch(base + "/api/uso", { method: "POST", headers: cabeceras, body: JSON.stringify(dato) });
  const trozo = partes[0] || "main", visita = { p: INICIO, m: 1, f: [[INICIO, "visita", "", 1], ["*", "hora", "", 1], ["*", "origen", "www.google.es", 1, 1], ["inicio", "vista", "", 1, 1, 45], ["inicio", "bloque", trozo, 1, 0, 45], ["inicio", "bloque", trozo, 0, 1], ["inicio", "clic", trozo + "|>wa.me", 1, 1], ["*", "destino", ">wa.me", 1, 1], ["*", "grupo", "mira", 1], ["*", "grupo", "final", 1]] };
  await manda(visita);
  const antes = falso.cuenta.ordenes;
  await manda({ p: INICIO, m: 1, f: [[INICIO, "vista", "", 1, 0, 5]] });
  const coste = falso.cuenta.ordenes - antes;
  await manda(visita, { ...persona, "user-agent": "Googlebot/2.1" });
  await manda(visita, { ...persona, origin: "https://otra-web.example" });
  await manda({ p: "ana@correo.example", m: 0, f: [[INICIO, "bloque", "Ana Pérez", 1]] });
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: mapa.zona }).format(new Date());
  const pide = (llave) => fetch(`${base}/api/uso?desde=${hoy}&hasta=${hoy}`, { headers: llave ? { "x-llave": llave } : {} });
  const { datos } = await (await pide(process.env.LLAVE_INFORME.trim())).json();
  const de = (q, k) => datos.filas.filter((f) => f.q === q && (k == null || f.k === k)).reduce((a, f) => [a[0] + f.n, a[1] + f.v, a[2] + f.t], [0, 0, 0]);
  mira(de("visita")[0] === 1 && de("vista")[0] === 2 && de("vista")[2] === 50, "una visita con dos vistas suma 1 visita, 2 vistas y 5 segundos");
  mira(de("bloque", trozo)[0] === 1 && de("bloque", trozo)[1] === 1 && de("destino", ">wa.me")[0] === 1, "la parte vista y el clic de WhatsApp cuentan");
  mira(de("origen", "google")[0] === 1 && de("origen", "google")[1] === 1, "de Google llega y acaba escribiendo");
  mira(de("visita")[0] === 1, "un robot y otra web no cuentan");
  mira(!/Ana|correo\.example/.test(JSON.stringify([...falso.datos].map(([k, v]) => [k, [...v]]))), "ningún texto suelto llega al almacén");
  mira((await pide()).status === 401 && (await pide("no-es")).status === 401, "sin la llave no se ven las cifras");
  const U = { exports: {} };
  new Function("module", APP ? await (await fetch(base + PIEZA("analisis.js"))).text() : lee("uso/analisis.js"))(U);
  U.exports.rutas(mapa.rutas);
  const A = U.exports.analiza({ datos, sitio: mapa, desde: hoy, hasta: hoy });
  mira(A.visitas === 1 && A.final === 1, "el panel calcularía 1 visita y 1 contacto");
  const R = U.exports.unaPagina(datos, true, INICIO), otro = U.exports.unaPagina(datos, false, INICIO);
  mira(R.vista.v === 1 && R.clics[trozo + "|>wa.me"]?.n === 1 && R.bloques[trozo]?.s === 4.5 && !otro.vista.n, "el mapa de calor enseñaría ese clic y esos segundos, solo en móvil");
  mira(coste <= 3, `un envío cuesta ${coste} órdenes del almacén (cada visita hace varios)`);
  // los ratones: apagados de serie, con dos interruptores, y solo lo que se ha dicho que se guarda
  const camino = (mas = {}, fuera = {}) => ({ p: mapa.partes.pagina, m: 0, f: [], ...fuera, r: { i: "abcd1234efgh", n: 0, h: 60000, d: 50, b: [trozo, "Ana Pérez"], q: [[0, 0, 500, 5000, 400], [2, 0, 510, 5100, 410], [9, 1, 1, 2, 3, 1]], ...mas } });
  const listas = () => [...falso.datos].filter(([k]) => k.startsWith("uso:r:")), hayCamino = () => listas().reduce((a, [, l]) => a + l.length, 0);
  const pideRatones = (llave) => fetch(`${base}/api/uso?ratones&desde=${ayer}&hasta=${hoy}`, { headers: llave ? { "x-llave": llave } : {} }), ayer = new Intl.DateTimeFormat("en-CA", { timeZone: mapa.zona }).format(new Date(Date.now() - 86400000));
  await manda(camino()); process.env.USO_RATON = "si"; await manda(camino()); delete process.env.USO_RATON; process.env.USO_RECORRIDO = "si"; await manda(camino());
  const estado = async () => (await (await fetch(base + "/api/uso?estado")).json()).recorrido, conUno = await estado();
  mira(!hayCamino() && conUno === false && /!E\.recorrido \|\| pagina/.test(medir) && !/'si:/.test(medir), "los ratones vienen apagados: sin los dos interruptores ni se pregunta ni se guarda");
  process.env.USO_RATON = "si";
  for (const [dato, cab] of [[camino({}, { m: 2 })], [camino({ q: [[0, 0, 1, 1, 1, 2]] })], [camino({}, { p: "privacidad" })], [camino(), { ...persona, origin: "https://otra-web.example" }], [camino(), { ...persona, "user-agent": "Googlebot/2.1" }], [camino({ i: "Ana Pérez" })], [camino({ n: 61 })], [camino({ q: [[5, 0, 1, 1, 1], [2, 0, 1, 1, 1]] })], [camino({ q: [[1, 7, 1, 1, 1]] })], [camino({ q: [[1, 0, 1, 1, 1, "x"]] })], [camino({ q: Array(401).fill([1, 0, 1, 1, 1]) })]]) await manda(dato, cab);
  mira(!hayCamino() && await estado() === true, "con los dos, no entra el camino de otra página, de un robot ni nada roto");
  await manda(camino()); await manda(camino({ n: 1, h: 61000, d: 70, q: [[60, 0, 1, 1, 1]] }));
  const { visitas = [] } = await (await pideRatones(process.env.LLAVE_INFORME.trim())).json(), v = visitas[0] || { trozos: [] }, crudo = JSON.stringify(listas());
  mira(visitas.length === 1 && /^\d\d:\d\d$/.test(v.h) && v.s === 70 && v.trozos.length === 2 && !/Ana/.test(crudo) && !JSON.stringify(visitas).includes("abcd1234efgh") && (await pideRatones()).status === 401, "el ratón de una visita sale con su hora, sin nombres, y solo con la llave");
  await manda(camino({ i: "movil1234567", q: [[0, 0, 500, 5000, 400, 2], [4, 0, 500, 5600, 400, 2], [6, 0, 500, 5600, 400]] }, { m: 1 }));
  const pideDedos = async (mas) => (await (await fetch(`${base}/api/uso?ratones${mas}&desde=${ayer}&hasta=${hoy}`, { headers: { "x-llave": process.env.LLAVE_INFORME.trim() } })).json()).visitas, dedos = await pideDedos("&movil"), solos = await pideDedos("");
  mira(dedos.length === 1 && dedos[0].trozos[0].q[1][5] === 2 && solos.length === 1 && solos[0].trozos.length === 2, "en el móvil se guarda el dedo, y va aparte de los ratones");
  mira(listas().length && listas().every(([k]) => { const dias = falso.plazos.get(k) / 86400 - Date.parse(k.slice(6) + "T00:00:00Z") / 86400000; return dias > 29 && dias <= 31; }), "los ratones se borran solos a los 30 días");
  delete process.env.USO_RATON; delete process.env.USO_RECORRIDO;
  if (APP) mira(/^\.medir-llave$/m.test(lee(".gitignore")) && [".vercelignore", ".dockerignore"].every((f) => !lee(f) || /^\.medir-llave$/m.test(lee(f))), "la llave no se sube al repositorio ni se publica");
  else mira((await fetch(base + "/.medir-llave")).status === 404 && /^\.medir-llave$/m.test(lee(".vercelignore")), "la llave no se publica ni se puede descargar");
  if (conMedir) {
    await fetch(base + "/api/medir", { method: "POST", headers: persona, body: JSON.stringify({ t: "v", p: "/", e: true, o: "google" }) });
    const inf = await (await fetch(base + "/api/informe?dias=1", { headers: { "x-llave": process.env.LLAVE_INFORME.trim() } })).json();
    mira(Object.values(inf)[0]["e|/"] === 1 && html.every((f) => /<script[^>]+\/medir\.js/.test(lee(f))), "medir-mi-web sigue funcionando al lado, con la misma llave");
  }
  for (const [bien, nombre, por] of pruebas) console.log(`${bien ? "BIEN" : "MAL "}: ${nombre}${!bien && por ? " (" + por + ")" : ""}`);
  process.exitCode = pruebas.every((p) => p[0]) ? 0 : 1;
  servidor.close(); falso.s.close(); viva?.apaga?.();
  if (APP) process.exit();
}

// ——— lo mismo que hará quien entre: contra la aplicación en marcha, no contra el código ———
async function comoEnLaCalle(mira) {
  const pide = async (r, o) => { try { return await fetch(BASE + r, { redirect: "manual", ...o }); } catch (e) { return new Response(String(e), { status: 599 }); } };
  const mapa = (await carga("medidor-uso/mapa.mjs")), llave = process.env.LLAVE_INFORME.trim(), hoy = new Intl.DateTimeFormat("en-CA", { timeZone: mapa.zona }).format(new Date());
  const abre = mapa.sobre.abre.slice((a.base || "").length), casa = await fetch(BASE + abre).then((r) => (r.ok ? r : pide(abre))), texto = await casa.text();
  const lineas = texto.match(/<script\b[^>]*(uso\?medir|uso-medir\.js)[^>]*>/g) || [];
  mira(lineas.length === 1 && /data-app/.test(lineas[0]), "la portada carga la medición una vez", lineas.length ? "sale " + lineas.length + " veces o sin data-app" : "no está la línea del medidor");
  const src = (/src="([^"]+)"/.exec(lineas[0] || "") || [])[1], guion = src ? await fetch(new URL(src.replaceAll("&amp;", "&"), BASE + "/")) : new Response("", { status: 404 });
  mira(guion.ok && /javascript/.test(guion.headers.get("content-type")) && /requestAnimationFrame/.test(await guion.text()), "el guion que mide se descarga de la propia aplicación", "contesta " + guion.status);
  const estado = await pide("/api/uso?estado"), e = estado.ok ? await estado.json().catch(() => ({})) : {};
  mira(e.mide === true, "/api/uso contesta y mide", estado.status >= 300 && estado.status < 400 ? "algo la manda a otra página: ¿un middleware que pide iniciar sesión?" : "contesta " + estado.status);
  const h = casa.headers, marco = (h.get("x-frame-options") || "").toLowerCase(), csp = h.get("content-security-policy") || "";
  mira(marco !== "deny" && !/frame-ancestors(?![^;]*('self'|\*))/i.test(csp), "la aplicación se deja abrir dentro de su propio panel", "pon X-Frame-Options: SAMEORIGIN o frame-ancestors 'self'");
  const cifras = async (k) => { const r = await pide(`/api/uso?desde=${hoy}&hasta=${hoy}`, { headers: k ? { "x-llave": k } : {} }); return r.ok ? (await r.json()).datos.filas : r.status; };
  const host = new URL(BASE).origin, m = await pide("/api/uso", { method: "POST", headers: { origin: host, "user-agent": "Mozilla/5.0 (iPhone) Safari", "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ p: mapa.partes.pagina, m: 1, f: [[mapa.partes.pagina, "visita", "", 1], [mapa.partes.pagina, "vista", "", 1, 1, 50]] }) });
  const filas = await cifras(llave);
  mira(Array.isArray(filas) && filas.some((f) => f.q === "visita" && f.n === 1), "una visita a la aplicación llega al almacén y sale en el panel", "el envío contesta " + m.status);
  mira(await cifras() === 401, "en la aplicación, sin la llave no se ven las cifras");
  falso.datos.clear();   // lo de aquí no se mezcla con las cuentas de abajo
}
