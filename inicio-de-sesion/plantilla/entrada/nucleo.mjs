// La puerta. Recibe una petición web (Request) y decide: la atiende ella (pantalla, entrar, salir), la rechaza,
// o la deja pasar (devuelve null). Solo usa la criptografía que ya trae el sistema (WebCrypto): PBKDF2, HMAC,
// SHA-256 y la comprobación de firmas. Nada inventado.
import { pantalla, paginaAlta, paginaCuenta, paginaSinAcceso } from "./pantalla.mjs";

export const GOOGLE = {
  autorizar: "https://accounts.google.com/o/oauth2/v2/auth",
  canjear: "https://oauth2.googleapis.com/token",
  llaves: "https://www.googleapis.com/oauth2/v3/certs",
  emisores: ["https://accounts.google.com", "accounts.google.com"],
};
export const ITERACIONES = 600000; // PBKDF2-SHA256, lo que pide la guía de contraseñas de OWASP
const VENTANA = 15 * 60; // segundos de espera tras demasiados fallos
const INVITA_S = 48 * 3600;

const enc = new TextEncoder();
export const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const deB64u = (s) => { s = String(s || "").replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const azar = (n = 32) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (x) => new Uint8Array(await crypto.subtle.digest("SHA-256", typeof x === "string" ? enc.encode(x) : x));
const shaTexto = async (x) => b64u(await sha(x));
const unir = (a, b) => { const r = new Uint8Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
// Comparación en tiempo constante: tarda lo mismo acierte o falle.
export function iguales(a, b) {
  const x = typeof a === "string" ? enc.encode(a) : a, y = typeof b === "string" ? enc.encode(b) : b;
  let r = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) r |= (x[i] | 0) ^ (y[i] | 0);
  return r === 0;
}

async function derivar(texto, sal, iter) {
  const k = await crypto.subtle.importKey("raw", enc.encode(String(texto).normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: sal, iterations: iter, hash: "SHA-256" }, k, 256));
}
export async function cifrarClave(texto, iter = ITERACIONES) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2-sha256:${iter}:${b64u(sal)}:${b64u(await derivar(texto, sal, iter))}`;
}
export async function comprobarClave(texto, guardado) {
  const [alg, iter, sal, h] = String(guardado || "").split(":");
  const n = Number(iter);
  if (alg !== "pbkdf2-sha256" || !(n >= 1000 && n <= 2000000) || !sal || !h) return false;
  return iguales(await derivar(texto, deB64u(sal), n), deB64u(h));
}

// Las firmas de las huellas llegan en formato DER; WebCrypto las quiere en crudo.
function derACrudo(der) {
  let i = 2; if (der[1] & 0x80) i = 2 + (der[1] & 0x7f);
  const leer = () => {
    if (der[i++] !== 0x02) throw new Error("der");
    const n = der[i++]; let v = der.slice(i, i + n); i += n;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    const r = new Uint8Array(32); r.set(v, 32 - v.length); return r;
  };
  return unir(leer(), leer());
}
const importarHuella = (alg, spki) => {
  if (alg === -7) return crypto.subtle.importKey("spki", spki, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  if (alg === -257) return crypto.subtle.importKey("spki", spki, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  throw new Error("alg");
};

const correoLimpio = (c) => String(c || "").trim().toLowerCase();
const esCorreo = (c) => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(c) && c.length <= 200;

export function crearEntrada({ config, env = {}, almacen, google = GOOGLE, iteraciones = ITERACIONES, pedir = fetch }) {
  const base = new URL(config.url);
  const origen = base.origin, rp = base.hostname, https = base.protocol === "https:";
  if (!https && rp !== "localhost" && rp !== "127.0.0.1") throw new Error("config.url tiene que empezar por https://");
  const F = config.formas || {};
  const dueno = correoLimpio(config.dueno);
  const personas = new Set([dueno, ...(config.personas || []).map(correoLimpio)].filter(esCorreo));
  const secreto = String(env.ENTRADA_SECRETO || "");
  const codigoDueno = String(env.ENTRADA_CODIGO_DUENO || "");
  const dias = Math.min(Math.max(Number(config.dias) || 7, 1), 30);
  // Una forma está activa solo si la elegiste Y está todo lo que necesita. Si falta algo, cerrada.
  const falta = {
    equipo: !String(env.CLAVE_EQUIPO_HASH || "").startsWith("pbkdf2-sha256:") || !almacen,
    usuario: !dueno || !almacen,
    google: !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !personas.size,
    huella: !dueno || !almacen,
  };
  const activa = (f) => secreto.length >= 32 && F[f] === true && falta[f] === false;
  const activas = Object.fromEntries(["equipo", "usuario", "google", "huella"].map((f) => [f, activa(f)]));
  const hayPuerta = Object.values(activas).some(Boolean);

  const galleta = (n) => (https ? "__Host-" : "") + n;
  const leerGalleta = (p, n) => {
    for (const trozo of (p.headers.get("cookie") || "").split(";")) {
      const i = trozo.indexOf("=");
      if (i > 0 && trozo.slice(0, i).trim() === galleta(n)) return trozo.slice(i + 1).trim();
    }
    return "";
  };
  const ponerGalleta = (n, v, segundos, sitio) => `${galleta(n)}=${v}; Path=/; Max-Age=${segundos}; HttpOnly; Secure; SameSite=${sitio}`;

  async function firmar(tipo, datos) {
    const k = await crypto.subtle.importKey("raw", enc.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const d = b64u(enc.encode(JSON.stringify(datos)));
    return d + "." + b64u(await crypto.subtle.sign("HMAC", k, enc.encode(tipo + "." + d)));
  }
  async function leerFirmado(tipo, texto) {
    const [d, f, sobra] = String(texto || "").split(".");
    if (!d || !f || sobra !== undefined || secreto.length < 32) return null;
    const k = await crypto.subtle.importKey("raw", enc.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    if (!iguales(f, b64u(await crypto.subtle.sign("HMAC", k, enc.encode(tipo + "." + d))))) return null;
    try { const o = JSON.parse(new TextDecoder().decode(deB64u(d))); return o.exp > Date.now() ? o : null; } catch { return null; }
  }
  // Si cambias la contraseña del equipo, las sesiones abiertas con la vieja dejan de valer.
  const marcaEquipo = async () => (await shaTexto("equipo|" + env.CLAVE_EQUIPO_HASH)).slice(0, 16);
  const sesionNueva = async (forma, correo, extra) => ponerGalleta("entrada_sesion", await firmar("sesion", { f: forma, c: correo, exp: Date.now() + dias * 86400000, ...extra }), dias * 86400, "Lax");

  // Quién está dentro. Se mira en CADA petición: si la forma se apagó o la persona se quitó, fuera.
  async function usuario(peticion) {
    const s = await leerFirmado("sesion", leerGalleta(peticion, "entrada_sesion"));
    if (!s || !activa(s.f)) return null;
    if (s.f === "equipo") return s.k === (await marcaEquipo()) ? { correo: "", forma: "equipo" } : null;
    return personas.has(s.c) ? { correo: s.c, forma: s.f, desde: s.exp - dias * 86400000 } : null;
  }

  const cabeceras = (extra = {}) => new Headers({ "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY", ...extra });
  const json = (o, estado = 200, galletas = []) => {
    const h = cabeceras({ "content-type": "application/json; charset=utf-8" });
    for (const g of galletas) h.append("set-cookie", g);
    return new Response(JSON.stringify(o), { status: estado, headers: h });
  };
  const no = (error, estado = 401) => json({ ok: false, error }, estado);
  const html = (pinta, datos, estado = 200, galletas = []) => {
    const nonce = azar(16);
    const h = cabeceras({
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
    });
    for (const g of galletas) h.append("set-cookie", g);
    return new Response(pinta({ nombre: String(config.nombre || "Mi app"), nonce, ...datos }), { status: estado, headers: h });
  };
  // Solo rutas de esta web: ni «//otra», ni «/\otra», ni caracteres raros, ni de vuelta a la propia puerta.
  const vuelta = (v) => { v = String(v || "/"); return !v.startsWith("/") || v.startsWith("//") || /[\\\x00-\x1f]/.test(v) || v.startsWith("/entrar") ? "/" : v; };

  // Cuenta el intento ANTES de comprobar, así probar muchas a la vez no se salta el tope.
  // Las claves van de la más estrecha a la más ancha: quien ya está frenado no gasta el cupo de los demás.
  async function frenado(claves) {
    for (const [k, tope] of claves) if ((await almacen.sumar("i:" + k, VENTANA, tope)) > tope) return true;
    return false;
  }
  const espera = () => no("Demasiados intentos. Espera 15 minutos.", 429);

  // ── 1. Contraseña del equipo ──
  async function entrarEquipo(d, ip) {
    if (!activa("equipo")) return no("Esta forma de entrar está apagada.", 403);
    const k = "equipo:" + ip;
    if (await frenado([[k, 5], ["equipo:todos", 100]])) return espera();
    const clave = String(d.clave || "");
    if (clave.length > 200 || !(await comprobarClave(clave, env.CLAVE_EQUIPO_HASH))) return no("Contraseña incorrecta.");
    await almacen.borrar("i:" + k);
    return json({ ok: true, vuelve: vuelta(d.vuelve) }, 200, [await sesionNueva("equipo", "", { k: await marcaEquipo() })]);
  }

  // ── 2. Correo y contraseña ──
  let _relleno;
  async function entrarUsuario(d, ip) {
    if (!activa("usuario")) return no("Esta forma de entrar está apagada.", 403);
    const c = correoLimpio(d.correo).slice(0, 200), clave = String(d.clave || "");
    const quien = await shaTexto(c);
    if (await frenado([[`u:${quien}:${ip}`, 5], [`u:${quien}`, 30], [`ip:${ip}`, 50]])) return espera();
    if (clave.length > 200) return no("Correo o contraseña incorrectos.");
    const reg = personas.has(c) ? await almacen.leer("u:" + c) : null;
    // Sin cuenta se calcula igual: así el tiempo de respuesta no dice quién existe.
    _relleno ||= await cifrarClave(azar(), iteraciones);
    const bien = await comprobarClave(clave, reg?.hash || _relleno);
    if (!reg || !bien) return no("Correo o contraseña incorrectos.");
    await almacen.borrar(`i:u:${quien}:${ip}`); await almacen.borrar(`i:u:${quien}`);
    return json({ ok: true, vuelve: vuelta(d.vuelve) }, 200, [await sesionNueva("usuario", c)]);
  }

  // ── 3. Google (flujo con código, con state, nonce y PKCE) ──
  const vueltaGoogle = origen + "/entrar/google/vuelta";
  async function googleIr(url) {
    if (!activa("google")) return html(pantalla, { activas, aviso: "La entrada con Google está apagada." }, 403);
    const st = { s: azar(24), n: azar(24), p: azar(48), v: vuelta(url.searchParams.get("vuelve")), exp: Date.now() + 600000 };
    const g = new URL(google.autorizar);
    g.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: vueltaGoogle, response_type: "code", scope: "openid email", state: st.s, nonce: st.n, code_challenge: await shaTexto(st.p), code_challenge_method: "S256", prompt: "select_account" }).toString();
    const h = cabeceras({ location: g.href });
    h.append("set-cookie", ponerGalleta("entrada_google", await firmar("google", st), 600, "Lax"));
    return new Response(null, { status: 302, headers: h });
  }
  let _llaves = [];
  async function llaveDe(kid) {
    let k = _llaves.find((x) => x.kid === kid);
    if (!k) { const r = await pedir(google.llaves); if (r.ok) _llaves = (await r.json()).keys || []; k = _llaves.find((x) => x.kid === kid); }
    return k;
  }
  async function correoDeToken(token, nonce) {
    try {
      const [h, d, f] = String(token || "").split(".");
      const cab = JSON.parse(new TextDecoder().decode(deB64u(h)));
      if (cab.alg !== "RS256" || !cab.kid) return null;
      const jwk = await llaveDe(cab.kid);
      if (!jwk || jwk.kty !== "RSA") return null;
      const k = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, deB64u(f), enc.encode(h + "." + d)))) return null;
      const p = JSON.parse(new TextDecoder().decode(deB64u(d)));
      const ahora = Math.floor(Date.now() / 1000);
      if (!google.emisores.includes(p.iss) || p.aud !== env.GOOGLE_CLIENT_ID) return null;
      if (!(typeof p.exp === "number" && p.exp > ahora - 60) || (typeof p.iat === "number" && p.iat > ahora + 300)) return null;
      if (typeof p.nonce !== "string" || !iguales(p.nonce, nonce)) return null;
      if (p.email_verified !== true && p.email_verified !== "true") return null;
      return correoLimpio(p.email) || null;
    } catch { return null; }
  }
  async function googleVuelve(peticion, url) {
    const borrar = ponerGalleta("entrada_google", "", 0, "Lax");
    const mal = (aviso, estado) => html(pantalla, { activas, aviso }, estado, [borrar]);
    if (!activa("google")) return mal("La entrada con Google está apagada.", 403);
    const st = await leerFirmado("google", leerGalleta(peticion, "entrada_google"));
    if (!st || !iguales(url.searchParams.get("state") || "", st.s)) return mal("Ese intento no vale o ha caducado. Vuelve a probar.", 400);
    const codigo = url.searchParams.get("code");
    if (!codigo) return mal("Google no ha dado permiso. Vuelve a probar.", 400);
    let correo = null;
    try {
      const r = await pedir(google.canjear, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: codigo, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: vueltaGoogle, grant_type: "authorization_code", code_verifier: st.p }).toString() });
      if (r.ok) correo = await correoDeToken((await r.json()).id_token, st.n);
    } catch { correo = null; }
    if (!correo) return mal("Google no ha confirmado la cuenta. Vuelve a probar.", 401);
    if (!personas.has(correo)) return html(paginaSinAcceso, { correo }, 403, [borrar, ponerGalleta("entrada_sesion", "", 0, "Lax")]);
    const h = cabeceras({ location: st.v });
    h.append("set-cookie", await sesionNueva("google", correo));
    h.append("set-cookie", borrar);
    return new Response(null, { status: 303, headers: h });
  }

  // ── Alta: con el código del dueño (la primera vez) o con un enlace de invitación de un solo uso ──
  const puedeAlta = () => activa("usuario") || activa("huella");
  async function verAlta(t) {
    t = String(t || "");
    if (!puedeAlta() || t.length < 20 || t.length > 200) return null;
    if (codigoDueno.length >= 24 && iguales(await sha(t), await sha(codigoDueno))) {
      const marca = "d:" + (await shaTexto(codigoDueno));
      return (await almacen.leer(marca)) ? null : { correo: dueno, gastar: () => almacen.crear(marca, 1) };
    }
    const k = "n:" + (await shaTexto(t));
    const inv = await almacen.leer(k);
    return inv && personas.has(inv.correo) ? { correo: inv.correo, gastar: async () => !!(await almacen.sacar(k)) } : null;
  }
  const altaMala = () => no("Ese enlace o código no vale, ya se usó o ha caducado. Pide otro.", 403);

  async function altaVer(d, ip) {
    if (!puedeAlta()) return no("No hace falta darse de alta.", 403);
    if (await frenado([["alta:" + ip, 20]])) return espera();
    const a = await verAlta(d.t);
    return a ? json({ ok: true, correo: a.correo }) : altaMala();
  }
  async function altaClave(d, ip) {
    if (!activa("usuario")) return no("Esta forma de entrar está apagada.", 403);
    if (await frenado([["alta:" + ip, 20]])) return espera();
    const a = await verAlta(d.t);
    if (!a) return altaMala();
    const clave = String(d.clave || "");
    if (clave.length < 8 || clave.length > 200) return no("La contraseña tiene que tener 8 caracteres o más.", 400);
    const hash = await cifrarClave(clave, iteraciones);
    if (!(await a.gastar())) return altaMala();
    await almacen.poner("u:" + a.correo, { hash });
    return json({ ok: true, vuelve: "/entrar/cuenta" }, 200, [await sesionNueva("usuario", a.correo)]);
  }

  // ── 4. Huella (passkey) ──
  const generacion = async (correo) => Number(await almacen.leer("g:" + correo)) || 0;
  async function nuevoReto(tipo, correo, ip) {
    if (await frenado([["reto:" + ip, 40]])) return null;
    const reto = azar(32);
    await almacen.poner("r:" + (await shaTexto(reto)), { tipo, correo }, 300);
    return reto;
  }
  // Comprueba lo común: tipo, reto (de un solo uso), de qué web viene y que se puso el dedo, la cara o el código.
  async function ceremonia(tipo, d) {
    const cd = JSON.parse(new TextDecoder().decode(deB64u(d.clientDataJSON)));
    if (cd.type !== tipo || cd.origin !== origen || cd.crossOrigin === true || typeof cd.challenge !== "string") return null;
    const reto = await almacen.sacar("r:" + (await shaTexto(cd.challenge)));
    if (!reto || reto.tipo !== tipo) return null;
    const ad = deB64u(d.authenticatorData);
    if (ad.length < 37 || !iguales(ad.slice(0, 32), await sha(rp))) return null;
    if ((ad[32] & 0x01) === 0 || (ad[32] & 0x04) === 0) return null;
    return { ad, contador: new DataView(ad.buffer, ad.byteOffset + 33, 4).getUint32(0), correo: reto.correo };
  }
  // Quién puede añadir una huella: quien ha entrado con su propio correo, o quien trae una invitación.
  async function paraAlta(peticion, d) {
    if (d.t) return verAlta(d.t);
    const u = await usuario(peticion);
    // Desde una sesión, solo si es reciente: una sesión olvidada en un ordenador no debe poder añadir huellas.
    return u && u.correo && Date.now() - u.desde < 15 * 60 * 1000 ? { correo: u.correo, gastar: async () => true, sesion: u } : null;
  }
  async function huella(accion, peticion, d, ip) {
    if (!activa("huella")) return no("Esta forma de entrar está apagada.", 403);
    if (accion === "reto") {
      const reto = await nuevoReto("webauthn.get", "", ip);
      return reto ? json({ ok: true, reto, rp }) : espera();
    }
    if (accion === "entrar") {
      if (await frenado([["huella:" + ip, 20]])) return espera();
      try {
        const id = b64u(deB64u(d.id));
        const c = await ceremonia("webauthn.get", d);
        const llave = c && (await almacen.leer("p:" + id));
        if (!llave || !personas.has(llave.correo) || llave.gen !== (await generacion(llave.correo))) return no("Esta huella no vale aquí.");
        let firma = deB64u(d.signature);
        if (llave.alg === -7) firma = derACrudo(firma);
        const clave = await importarHuella(llave.alg, deB64u(llave.spki));
        const datos = unir(c.ad, await sha(deB64u(d.clientDataJSON)));
        if (!(await crypto.subtle.verify(llave.alg === -7 ? { name: "ECDSA", hash: "SHA-256" } : { name: "RSASSA-PKCS1-v1_5" }, clave, firma, datos))) return no("No se ha podido comprobar la huella.");
        // El contador de la huella solo puede subir. Si baja, alguien tiene una copia. (Las de la nube mandan siempre 0.)
        if ((c.contador || llave.contador) && c.contador <= llave.contador) return no("Esta huella no vale aquí.");
        if (c.contador !== llave.contador && !(await almacen.cambiar("p:" + id, llave, { ...llave, contador: c.contador }))) return no("Vuelve a intentarlo.");
        await almacen.borrar("i:huella:" + ip);
        return json({ ok: true, vuelve: vuelta(d.vuelve) }, 200, [await sesionNueva("huella", llave.correo)]);
      } catch { return no("No se ha podido comprobar la huella."); }
    }
    const a = await paraAlta(peticion, d);
    if (!a) return no("Para añadir una huella entra de nuevo, o usa un enlace de invitación que no haya caducado.", 403);
    if (accion === "alta-reto") {
      const reto = await nuevoReto("webauthn.create", a.correo, ip);
      return reto ? json({ ok: true, reto, rp, correo: a.correo, usuario: b64u((await sha("id|" + a.correo)).slice(0, 16)) }) : espera();
    }
    if (accion === "alta") {
      try {
        const c = await ceremonia("webauthn.create", d);
        if (!c || c.correo !== a.correo || (c.ad[32] & 0x40) === 0) throw new Error("ceremonia");
        const largo = (c.ad[53] << 8) | c.ad[54];
        const id = b64u(deB64u(d.id));
        if (!iguales(id, b64u(c.ad.slice(55, 55 + largo)))) throw new Error("id");
        const alg = Number(d.alg);
        await importarHuella(alg, deB64u(d.spki));
        if (await almacen.leer("p:" + id)) throw new Error("repetida");
        if (!(await a.gastar())) return altaMala();
        if (!(await almacen.crear("p:" + id, { correo: a.correo, alg, spki: b64u(deB64u(d.spki)), contador: c.contador, gen: await generacion(a.correo) }))) throw new Error("repetida");
        // Con invitación se queda dentro; desde dentro conserva la sesión que ya tenía.
        return json({ ok: true, vuelve: "/entrar/cuenta" }, 200, a.sesion ? [] : [await sesionNueva("huella", a.correo)]);
      } catch { return no("No se ha podido registrar la huella.", 400); }
    }
    return no("No existe.", 404);
  }

  // ── Cosas del dueño ──
  async function soloDueno(peticion) {
    const u = await usuario(peticion);
    return u && dueno && u.correo === dueno;
  }
  async function invitar(peticion, d) {
    if (!puedeAlta()) return no("Las invitaciones son para las formas 2 y 4.", 403);
    if (!(await soloDueno(peticion))) return no("Solo el dueño puede invitar.", 403);
    const c = correoLimpio(d.correo);
    if (!personas.has(c)) return no("Ese correo no está en la lista de personas. Añádelo en entrada.config.mjs y publica.", 400);
    const t = azar(32);
    await almacen.poner("n:" + (await shaTexto(t)), { correo: c }, INVITA_S);
    // El enlace lleva el código detrás de «#»: esa parte no viaja al servidor ni queda en sus registros.
    return json({ ok: true, enlace: `${origen}/entrar/alta#t=${t}`, horas: INVITA_S / 3600 });
  }
  async function quitarHuellas(peticion, d) {
    if (!almacen || !(await soloDueno(peticion))) return no("Solo el dueño puede hacer esto.", 403);
    const c = correoLimpio(d.correo);
    if (!personas.has(c)) return no("Ese correo no está en la lista.", 400);
    await almacen.poner("g:" + c, (await generacion(c)) + 1);
    await almacen.borrar("u:" + c);
    return json({ ok: true });
  }

  async function atender(peticion, url, ip) {
    const ruta = url.pathname.replace(/\/+$/, "") || "/";
    if (peticion.method === "GET" || peticion.method === "HEAD") {
      if (ruta === "/entrar") return html(pantalla, { activas, vuelve: vuelta(url.searchParams.get("vuelve")) });
      if (ruta === "/entrar/google") return googleIr(url);
      if (ruta === "/entrar/google/vuelta") return googleVuelve(peticion, url);
      if (ruta === "/entrar/alta") return html(paginaAlta, { activas }, puedeAlta() ? 200 : 403);
      if (ruta === "/entrar/cuenta") {
        const u = await usuario(peticion);
        if (!u) return new Response(null, { status: 302, headers: cabeceras({ location: "/entrar" }) });
        return html(paginaCuenta, { activas, correo: u.correo, esDueno: !!dueno && u.correo === dueno, personas: u.correo === dueno ? [...personas] : [] });
      }
      return no("No existe.", 404);
    }
    if (peticion.method !== "POST") return no("No existe.", 405);
    // Las órdenes solo valen si salen de esta misma web.
    if (peticion.headers.get("origin") !== origen) return no("Petición de otra web. Abre la app por " + origen, 403);
    if (!(peticion.headers.get("content-type") || "").startsWith("application/json")) return no("Petición rara.", 415);
    let d;
    try { const t = await peticion.text(); if (t.length > 20000) throw 0; d = JSON.parse(t); if (!d || typeof d !== "object") throw 0; } catch { return no("Petición rara.", 400); }
    if (ruta === "/entrar/salir") return json({ ok: true }, 200, [ponerGalleta("entrada_sesion", "", 0, "Lax")]);
    if (ruta === "/entrar/equipo") return entrarEquipo(d, ip);
    if (ruta === "/entrar/usuario") return entrarUsuario(d, ip);
    if (ruta === "/entrar/alta/ver") return altaVer(d, ip);
    if (ruta === "/entrar/alta/clave") return altaClave(d, ip);
    const h = ruta.match(/^\/entrar\/huella\/(reto|entrar|alta-reto|alta)$/);
    if (h) return huella(h[1], peticion, d, ip);
    if (ruta === "/entrar/invitar") return invitar(peticion, d);
    if (ruta === "/entrar/quitar") return quitarHuellas(peticion, d);
    return no("No existe.", 404);
  }

  async function puerta(peticion, ip = "?") {
    const url = new URL(peticion.url);
    let limpia = url.pathname;
    try { limpia = decodeURIComponent(limpia); } catch { return no("Dirección rara.", 400); }
    // El código de la puerta no se enseña nunca, ni a quien ha entrado.
    if (/^\/+(entrada\/|middleware\.[mc]?[jt]s|proxy\.[mc]?[jt]s|entrada\.secretos)/i.test(limpia)) return no("No existe.", 404);
    if (!hayPuerta) return new Response("La entrada no está configurada todavía. Nadie puede pasar.", { status: 503, headers: cabeceras({ "content-type": "text/plain; charset=utf-8" }) });
    if (url.pathname === "/entrar" || url.pathname.startsWith("/entrar/")) {
      try { return await atender(peticion, url, ip); } catch (e) { console.error("entrada:", e.message); return no("Ahora mismo no se puede comprobar. Prueba en un rato.", 503); }
    }
    if ((config.publico || []).includes(url.pathname)) return null;
    if (await usuario(peticion)) return null;
    if (peticion.method === "GET" && (peticion.headers.get("accept") || "").includes("text/html"))
      return new Response(null, { status: 302, headers: cabeceras({ location: "/entrar?vuelve=" + encodeURIComponent(url.pathname + url.search) }) });
    return no("Hay que entrar primero.", 401);
  }

  return { puerta, usuario, activas, falta };
}
