// Un Upstash de mentira, en memoria, que habla su mismo REST (/ y /pipeline). Para probar sin internet.
// El script de api/uso.mjs no se ejecuta aquí (no hay Lua): se imita lo que hace y se cuentan las órdenes como las cobra Upstash.
import { createServer } from "node:http";

export function almacenFalso() {
  const datos = new Map(), plazos = new Map(), cuenta = { ordenes: 0 };
  const hash = (k) => datos.get(k) || (datos.set(k, new Map()), datos.get(k));
  const haz = ([orden, ...a]) => {
    cuenta.ordenes++;
    if (orden === "GET") return { result: datos.get(a[0]) ?? null };
    if (orden === "SET") { if (!(a.includes("NX") && datos.has(a[0]))) datos.set(a[0], String(a[1])); return { result: "OK" }; }
    if (orden === "HINCRBY") { const h = hash(a[0]); h.set(a[1], Number(h.get(a[1]) || 0) + Number(a[2])); return { result: Number(h.get(a[1])) }; }
    if (orden === "HGETALL") return { result: [...(datos.get(a[0]) || [])].flat().map(String) };
    if (orden === "EXPIRE") { if (a[2] === "NX" && plazos.has(a[0])) return { result: 0 }; plazos.set(a[0], Number(a[1])); return { result: 1 }; }
    if (orden === "EXPIREAT") { plazos.set(a[0], Number(a[1])); return { result: 1 }; }
    if (orden === "RPUSH") { const l = datos.get(a[0]) || (datos.set(a[0], []), datos.get(a[0])); return { result: l.push(String(a[1])) }; }
    if (orden === "LTRIM") { const l = datos.get(a[0]) || []; if (Number(a[1]) < 0) l.splice(0, Math.max(0, l.length + Number(a[1]))); return { result: "OK" }; }
    if (orden === "LRANGE") return { result: [...(datos.get(a[0]) || [])] };
    if (orden === "EVAL") {
      const [, , dia, primero, , fecha, ...pares] = a, h = hash(dia), nuevo = !h.has("_");
      for (let i = 0; i < pares.length; i += 2) h.set(pares[i], String(Number(h.get(pares[i]) || 0) + Number(pares[i + 1])));
      h.set("_", "1");
      if (nuevo && !datos.has(primero)) datos.set(primero, fecha);
      cuenta.ordenes += nuevo ? 4 : 2;   // lo que llama el script por dentro
      return { result: pares.length / 2 };
    }
    return { error: "orden no imitada: " + orden };
  };
  const s = createServer(async (q, r) => {
    let cuerpo = ""; for await (const t of q) cuerpo += t;
    const j = JSON.parse(cuerpo);
    r.end(JSON.stringify(q.url.startsWith("/pipeline") ? j.map(haz) : haz(j)));
  });
  return new Promise((ok) => s.listen(0, "127.0.0.1", () => ok({ s, datos, plazos, cuenta, url: `http://127.0.0.1:${s.address().port}` })));
}
