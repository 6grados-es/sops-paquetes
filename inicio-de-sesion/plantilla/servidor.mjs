// Para probar en tu ordenador (o publicar en un servidor con Node): la puerta delante de una carpeta.
//   node servidor.mjs <carpeta de la web> [puerto]
// Las claves se leen de las variables de entorno. Sin Supabase apunta en entrada/.datos-locales.json.
import http from "node:http";
import fs from "node:fs";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { crearEntrada } from "./entrada/nucleo.mjs";
import { almacenLocal, almacenSupabase } from "./entrada/almacen.mjs";

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon" };

export function servir({ entrada, carpeta, origen }) {
  const raiz = resolve(carpeta);
  return http.createServer(async (req, res) => {
    try {
      const trozos = []; let n = 0;
      for await (const t of req) { if ((n += t.length) > 100000) { res.writeHead(413).end(); return; } trozos.push(t); }
      const cab = new Headers();
      for (const [k, v] of Object.entries(req.headers)) cab.set(k, Array.isArray(v) ? v.join(", ") : v);
      const conCuerpo = !["GET", "HEAD"].includes(req.method);
      const peticion = new Request(origen + (req.url.startsWith("/") ? req.url : "/"), { method: req.method, headers: cab, body: conCuerpo ? Buffer.concat(trozos) : undefined });
      const r = await entrada.puerta(peticion, req.socket.remoteAddress);
      if (r) {
        const h = {};
        r.headers.forEach((v, k) => { if (k !== "set-cookie") h[k] = v; });
        const g = r.headers.getSetCookie();
        if (g.length) h["set-cookie"] = g;
        res.writeHead(r.status, h).end(Buffer.from(await r.arrayBuffer()));
        return;
      }
      let ruta = decodeURIComponent(new URL(peticion.url).pathname);
      if (ruta.endsWith("/")) ruta += "index.html";
      const archivo = join(raiz, ruta);
      const oculto = ruta.split("/").some((p) => p.startsWith(".")) || ruta.startsWith("/entrada/");
      if (oculto || !archivo.startsWith(raiz + sep) || !fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) { res.writeHead(404).end("No existe."); return; }
      res.writeHead(200, { "content-type": TIPOS[extname(archivo)] || "application/octet-stream", "cache-control": "private, no-store" }).end(fs.readFileSync(archivo));
    } catch (e) { console.error(e.message); if (!res.headersSent) res.writeHead(500); res.end(); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const aqui = dirname(fileURLToPath(import.meta.url));
  const config = (await import("./entrada/entrada.config.mjs")).default;
  const env = process.env;
  const almacen = env.SUPABASE_URL && env.CLAVE_SECRETA ? almacenSupabase(env.SUPABASE_URL, env.CLAVE_SECRETA) : almacenLocal(join(aqui, "entrada", ".datos-locales.json"), fs);
  const puerto = Number(process.argv[3]) || Number(new URL(config.url).port) || 3000;
  const entrada = crearEntrada({ config, env, almacen });
  servir({ entrada, carpeta: process.argv[2] || "public", origen: new URL(config.url).origin }).listen(puerto, () => {
    console.log(`Puerta abierta en ${config.url}. Formas encendidas: ${Object.keys(entrada.activas).filter((f) => entrada.activas[f]).join(", ") || "ninguna (nadie puede pasar)"}`);
  });
}
