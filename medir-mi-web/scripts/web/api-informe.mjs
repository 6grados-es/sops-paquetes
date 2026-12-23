// medir-mi-web · devuelve los contadores de los últimos días. Solo con la llave.
import { almacen, hoy } from "./medir.mjs";

export default {
  async fetch(peticion) {
    const llave = (process.env.LLAVE_INFORME || "").trim();
    if (!llave || peticion.headers.get("x-llave") !== llave) return new Response("No", { status: 401 });
    const pedidos = Number(new URL(peticion.url, "http://x").searchParams.get("dias")) || 15;
    const dias = Math.min(Math.max(pedidos, 1), 750);
    const mediodia = Date.parse(hoy() + "T12:00:00Z");
    const fechas = Array.from({ length: dias }, (_, i) => new Date(mediodia - i * 86400000).toISOString().slice(0, 10));
    try {
      const filas = await almacen(fechas.map((f) => ["HGETALL", "medir:" + f]));
      const salida = {};
      fechas.forEach((f, i) => {
        const plano = filas[i]?.result || [];
        salida[f] = {};
        for (let j = 0; j < plano.length; j += 2) salida[f][plano[j]] = Number(plano[j + 1]);
      });
      return Response.json(salida, { headers: { "cache-control": "no-store" } });
    } catch (e) { return new Response("Error: " + e.message, { status: 503 }); }
  },
};
