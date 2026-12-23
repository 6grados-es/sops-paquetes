// medir-mi-web · apunta una visita o un clic. Solo suma contadores del día.
// No lee ni guarda la IP ni ningún identificador.
const CONOCIDOS = [[/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"], [/duckduckgo/, "duckduckgo"],
  [/instagram/, "instagram"], [/facebook|^fb\./, "facebook"], [/tiktok/, "tiktok"], [/youtube|^youtu\.be$/, "youtube"],
  [/linkedin|^lnkd\.in$/, "linkedin"], [/^t\.co$|^x\.com$|twitter/, "x"], [/chatgpt|openai/, "chatgpt"],
  [/perplexity/, "perplexity"], [/claude\.ai/, "claude"], [/whatsapp|^wa\.me$/, "whatsapp"]];
const ROBOTS = /bot\b|crawl|spider|slurp|headless|lighthouse|pingdom|facebookexternalhit/i;
const CANALES = ["whatsapp", "telefono", "correo", "formulario", "reserva"];
const DIAS_GUARDADO = 750; // menos de 25 meses

export const hoy = (ahora = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(ahora);

function origen(texto) {
  const t = String(texto || "directo").toLowerCase().replace(/^www\./, "");
  for (const [patron, nombre] of CONOCIDOS) if (patron.test(t)) return nombre;
  return /^[a-z0-9._-]{1,40}$/.test(t) ? t : "otro";
}

function pagina(texto) {
  const p = String(texto || "").replace(/index\.html$/, "");
  return /^\/[A-Za-z0-9\-._~%\/]{0,80}$/.test(p) ? p : null;
}

export async function almacen(ordenes) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const clave = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !clave) throw new Error("falta el almacén");
  const r = await fetch(url.replace(/\/$/, "") + "/pipeline", {
    method: "POST", headers: { Authorization: "Bearer " + clave }, body: JSON.stringify(ordenes),
  });
  if (!r.ok) throw new Error("el almacén contesta " + r.status);
  return r.json();
}

export default {
  async fetch(peticion) {
    const nada = (status = 204) => new Response(null, { status });
    if (peticion.method !== "POST") return nada(405);
    // Solo cuenta lo que mandan las páginas de esta misma web.
    const desde = peticion.headers.get("origin");
    const casa = peticion.headers.get("x-forwarded-host") || peticion.headers.get("host") || new URL(peticion.url).host;
    let suya = false;
    try { suya = new URL(desde).host === casa; } catch {}
    if (!suya) return nada(403);
    if (ROBOTS.test(peticion.headers.get("user-agent") || "")) return nada();
    if (process.env.VERCEL_ENV === "preview") return nada(); // las copias de prueba no cuentan
    let dato;
    try {
      const texto = await peticion.text();
      if (texto.length > 500) return nada(413);
      dato = JSON.parse(texto);
    } catch { return nada(400); }
    const p = pagina(dato.p);
    if (!p) return nada(400);
    const clave = "medir:" + hoy();
    const campos = [];
    if (dato.t === "v") {
      campos.push("v|" + p);
      if (dato.e) campos.push("e|" + p, "o|" + p + "|" + origen(dato.o));
    } else if (dato.t === "c" && CANALES.includes(dato.c)) campos.push("c|" + p + "|" + dato.c);
    else return nada(400);
    try {
      await almacen([...campos.map((c) => ["HINCRBY", clave, c, 1]), ["EXPIRE", clave, DIAS_GUARDADO * 86400]]);
    } catch (e) { console.error("medir:", e.message); return nada(503); }
    return nada();
  },
};
