// Prueba la medición en este ordenador, con un almacén de mentira. No toca internet.
// Uso: node probar.mjs <carpeta de la web> [--abierta]   (--abierta deja la web servida para mirarla)
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const web = resolve(process.argv[2] || "."), abierta = process.argv.includes("--abierta");
if (!existsSync(join(web, "api/medir.mjs"))) { console.error("Antes lanza poner.mjs en esa carpeta."); process.exit(1); }

export function almacenFalso() {
  const datos = new Map();
  const haz = ([orden, clave, campo, n]) => {
    if (orden === "HINCRBY") { const h = datos.get(clave) || new Map(); h.set(campo, (h.get(campo) || 0) + n); datos.set(clave, h); return { result: h.get(campo) }; }
    if (orden === "HGETALL") return { result: [...(datos.get(clave) || [])].flat().map(String) };
    return { result: 1 };
  };
  const s = createServer(async (q, r) => {
    let cuerpo = ""; for await (const t of q) cuerpo += t;
    r.end(JSON.stringify(JSON.parse(cuerpo).map(haz)));
  });
  return new Promise((ok) => s.listen(0, "127.0.0.1", () => ok({ s, datos, url: `http://127.0.0.1:${s.address().port}` })));
}
const falso = await almacenFalso();
process.env.KV_REST_API_URL = falso.url;
process.env.KV_REST_API_TOKEN = "prueba";
process.env.LLAVE_INFORME = readFileSync(join(web, ".medir-llave"), "utf8");
const carga = async (n) => (await import(pathToFileURL(join(web, "api", n + ".mjs")).href)).default;
const api = { "/api/medir": await carga("medir"), "/api/informe": await carga("informe") };
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };

const servidor = createServer(async (q, r) => {
  const u = new URL(q.url, "http://" + q.headers.host);
  if (api[u.pathname]) {
    const trozos = []; for await (const t of q) trozos.push(t);
    const res = await api[u.pathname].fetch(new Request(u, { method: q.method, headers: q.headers, body: trozos.length ? Buffer.concat(trozos) : undefined }));
    r.writeHead(res.status, Object.fromEntries(res.headers));
    return r.end(Buffer.from(await res.arrayBuffer()));
  }
  let ruta = join(web, decodeURIComponent(u.pathname));
  if (existsSync(ruta) && statSync(ruta).isDirectory()) ruta = join(ruta, "index.html");
  if (!existsSync(ruta) && existsSync(ruta + ".html")) ruta += ".html";
  const oculto = ruta.slice(web.length).split(sep).some((p) => p.startsWith("."));
  if (!ruta.startsWith(web) || oculto || !existsSync(ruta)) { r.writeHead(404); return r.end("No está"); }
  r.writeHead(200, { "content-type": TIPOS[extname(ruta)] || "application/octet-stream" });
  r.end(readFileSync(ruta));
});
// Si el puerto 8765 está ocupado, usa otro libre.
const escucha = (puerto) => new Promise((ok, mal) => servidor.once("error", mal).listen(puerto, "127.0.0.1", ok));
await escucha(abierta ? Number(process.env.PUERTO) || 8765 : 0).catch(() => escucha(0));
const base = `http://127.0.0.1:${servidor.address().port}`;

if (abierta) {
  console.log(`Web de prueba en ${base} (Ctrl+C para cerrar). Lo que pulses no sale de este ordenador.`);
} else {
  const persona = { origin: base, "user-agent": "Mozilla/5.0 (iPhone) Safari" };
  const manda = (dato, cabeceras = persona) => fetch(base + "/api/medir", { method: "POST", headers: cabeceras, body: JSON.stringify(dato) });
  await manda({ t: "v", p: "/", e: true, o: "www.google.es" });
  await manda({ t: "v", p: "/", e: false });
  await manda({ t: "c", p: "/", c: "whatsapp" });
  await manda({ t: "v", p: "/", e: true, o: "google" }, { ...persona, "user-agent": "Googlebot/2.1" });
  await manda({ t: "v", p: "/", e: true, o: "google" }, { ...persona, origin: "https://otra-web.example" });
  const informe = await (await fetch(base + "/api/informe?dias=1", { headers: { "x-llave": process.env.LLAVE_INFORME.trim() } })).json();
  const d = Object.values(informe)[0];
  const sinLlave = (await fetch(base + "/api/informe")).status;
  const portada = await (await fetch(base + "/")).text();
  const pruebas = [["una visita de Google cuenta", d["e|/"] === 1 && d["o|/|google"] === 1],
    ["la segunda página no es otra visita", d["v|/"] === 2], ["el clic de WhatsApp cuenta", d["c|/|whatsapp"] === 1],
    ["un robot y otra web no cuentan", d["e|/"] === 1], ["sin la llave no se ve el informe", sinLlave === 401],
    ["la portada carga la medición", portada.includes("/medir.js")],
    ["la llave no se puede descargar", (await fetch(base + "/.medir-llave")).status === 404]];
  for (const [nombre, bien] of pruebas) console.log(`${bien ? "BIEN" : "FALLA"}: ${nombre}`);
  process.exitCode = pruebas.every((p) => p[1]) ? 0 : 1;
  servidor.close(); falso.s.close();
}
