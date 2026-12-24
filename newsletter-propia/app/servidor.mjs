// El panel, en tu ordenador. Solo escucha a este ordenador.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CASA, PUERTO, conectar, conexion, desconectar, hacer, pagina, publico } from "./almacen.mjs";

const PANEL = join(dirname(fileURLToPath(import.meta.url)), "panel");
const TIPOS = { "/": ["index.html", "text/html"], "/panel.js": ["panel.js", "text/javascript"], "/panel.css": ["panel.css", "text/css"] };

export function arrancar(puerto = PUERTO) {
  const mios = [`127.0.0.1:${puerto}`, `localhost:${puerto}`];
  const servidor = createServer(async (req, res) => {
    const dar = (codigo, tipo, cuerpo) => { res.writeHead(codigo, { "Content-Type": `${tipo}; charset=utf-8`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY" }); res.end(cuerpo); };
    const json = (codigo, o) => dar(codigo, "application/json", JSON.stringify(o));
    try {
      // Sin esto, una web cualquiera abierta en tu navegador podría darle órdenes a tu panel.
      if (!mios.includes(req.headers.host)) return dar(403, "text/plain", "No.");
      const u = new URL(req.url, "http://x");
      if (req.method === "GET") {
        const que = u.searchParams.get("p");
        if (u.pathname === "/" && que) return dar(200, "text/html", pagina(que, u.searchParams.get("t")));
        const f = TIPOS[u.pathname];
        return f ? dar(200, f[1], readFileSync(join(PANEL, f[0]))) : dar(404, "text/plain", "No existe.");
      }
      if (req.method !== "POST" || !/^application\/json/.test(req.headers["content-type"] || "") || (req.headers.origin && !mios.includes(req.headers.origin.replace(/^http:\/\//, "")))) return json(403, { mensaje: "No." });
      let cuerpo = "";
      for await (const t of req) { cuerpo += t; if (cuerpo.length > 3e6) return json(413, { mensaje: "Demasiado grande." }); }
      const q = JSON.parse(cuerpo || "{}");
      if (u.pathname === "/publico") return json(200, publico(q.f, q.d));
      if (u.pathname === "/api/estado") return json(200, { conectado: !!conexion(), carpeta: CASA });
      if (u.pathname === "/api/conectar") { await conectar(q.url, q.clave); return json(200, { ok: true }); }
      if (u.pathname === "/api/desconectar") { desconectar(); return json(200, { ok: true }); }
      if (u.pathname === "/api/hacer") return json(200, { r: await hacer(q.accion, q.datos) });
      return json(404, { mensaje: "No existe." });
    } catch (e) {
      if (!e.aviso) console.error(e);
      json(400, { mensaje: e.aviso ? e.message : "Algo ha fallado. Mira la ventana del panel." });
    }
  });
  return new Promise((ok, mal) => { servidor.once("error", mal); servidor.listen(puerto, "127.0.0.1", () => ok(servidor)); });
}
