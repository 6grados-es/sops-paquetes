// El panel en tu ordenador. Solo escucha en tu máquina.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, resolve, sep } from "node:path";

const TIPOS = { ".html": "text/html; charset=utf-8", ".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8" };

export function servir(raiz, puerto = 4800) {
  const base = resolve(raiz);
  const s = createServer((req, res) => {
    let ruta;
    try { ruta = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400).end(); return; }
    let f = resolve(join(base, ruta));
    if (f !== base && !f.startsWith(base + sep)) { res.writeHead(404).end("No existe"); return; }
    if (existsSync(f) && statSync(f).isDirectory()) {
      if (!ruta.endsWith("/")) { res.writeHead(308, { location: ruta + "/" }).end(); return; }
      f = join(f, "index.html");
    }
    if (!existsSync(f)) { res.writeHead(404).end("No existe"); return; }
    res.writeHead(200, { "content-type": TIPOS[extname(f)] || "application/octet-stream", "cache-control": "no-store" }).end(readFileSync(f));
  });
  s.on("error", (x) => { console.error(x.code === "EADDRINUSE" ? `El puerto ${puerto} está ocupado: prueba «panel ${puerto + 1}».` : x.message); process.exit(1); });
  s.listen(puerto, "127.0.0.1", () => console.log(`Panel en http://127.0.0.1:${puerto}  (para cerrarlo: Ctrl+C)`));
}
