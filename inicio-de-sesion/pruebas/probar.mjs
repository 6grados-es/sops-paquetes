// Pruebas contra el servidor de verdad (sin navegador). Uso: node pruebas/probar.mjs
// Cada forma sola, las cuatro juntas, cada forma apagada llamando directo al servidor y los trucos de siempre.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash, generateKeyPairSync, createSign, randomBytes } from "node:crypto";
import { crearEntrada, cifrarClave, comprobarClave, ITERACIONES } from "../plantilla/entrada/nucleo.mjs";
import { almacenLocal } from "../plantilla/entrada/almacen.mjs";
import { servir } from "../plantilla/servidor.mjs";
import { googleDeMentira } from "./google-de-mentira.mjs";

const TODAS = ["equipo", "usuario", "google", "huella"];
const carpeta = mkdtempSync(join(tmpdir(), "puerta-"));
writeFileSync(join(carpeta, "index.html"), "<h1>SECRETO-DE-LA-WEB</h1>");
writeFileSync(join(carpeta, "favicon.ico"), "ico");
mkdirSync(join(carpeta, "entrada")); writeFileSync(join(carpeta, "entrada", "entrada.config.mjs"), "x");
const G = await googleDeMentira();
const CLAVE = "correcaminos-azul-27";
const envTodo = { ENTRADA_SECRETO: "s".repeat(43), ENTRADA_CODIGO_DUENO: "codigo-del-dueno-de-prueba-123456", CLAVE_EQUIPO_HASH: await cifrarClave(CLAVE, 2000), ...G.env };
let bien = 0;
const prueba = async (nombre, f) => { try { await f(); bien++; } catch (e) { console.log("FALLA:", nombre, "\n", e.message); process.exitCode = 1; } };

const abiertos = [];
async function montar(formas, { env = envTodo, almacen = almacenLocal() } = {}) {
  let servidor;
  await new Promise((ok) => { servidor = servir({ entrada: { puerta: (p, ip) => entrada.puerta(p, ip) }, carpeta, origen: "http://localhost:4999" }).listen(0, "127.0.0.1", ok); });
  const config = { nombre: "Prueba", url: "http://localhost:4999", formas: Object.fromEntries(TODAS.map((f) => [f, formas.includes(f)])), dueno: "dueno@ejemplo.com", personas: ["ana@ejemplo.com", "luis@ejemplo.com"], dias: 7, publico: ["/favicon.ico"] };
  abiertos.push(servidor);
  var entrada = crearEntrada({ config, env, almacen, google: G.puntos, iteraciones: 2000 });
  const base = "http://127.0.0.1:" + servidor.address().port;
  const get = (ruta, galleta = "", mas = {}) => fetch(base + ruta, { redirect: "manual", headers: { accept: "text/html", cookie: galleta, ...mas } });
  const post = async (ruta, d, { galleta = "", origen = "http://localhost:4999", tipo = "application/json" } = {}) => {
    const r = await fetch(base + ruta, { method: "POST", redirect: "manual", headers: { origin: origen, "content-type": tipo, cookie: galleta }, body: JSON.stringify(d) });
    const galletas = r.headers.getSetCookie();
    return { estado: r.status, j: await r.json().catch(() => ({})), galletas, sesion: galletas.find((g) => g.startsWith("entrada_sesion="))?.split(";")[0] || "" };
  };
  const dentro = async (galleta) => (await (await get("/", galleta)).text()).includes("SECRETO-DE-LA-WEB");
  return { entrada, almacen, config, get, post, dentro, cerrar: () => servidor.close(), base };
}

// Un aparato con huella, hecho a mano para la prueba.
function aparato() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const id = randomBytes(16);
  const sha = (x) => createHash("sha256").update(x).digest();
  const datos = (marcas, contador, extra = Buffer.alloc(0), rp = "localhost") => { const c = Buffer.alloc(4); c.writeUInt32BE(contador); return Buffer.concat([sha(rp), Buffer.from([marcas]), c, extra]); };
  const cliente = (type, challenge, origin) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  const largo = Buffer.alloc(2); largo.writeUInt16BE(id.length);
  return {
    alta: (reto, { origin = "http://localhost:4999", marcas = 0x45 } = {}) => ({ id: id.toString("base64url"), clientDataJSON: cliente("webauthn.create", reto, origin).toString("base64url"), authenticatorData: datos(marcas, 1, Buffer.concat([Buffer.alloc(16), largo, id])).toString("base64url"), spki: publicKey.export({ type: "spki", format: "der" }).toString("base64url"), alg: -7 }),
    entrar: (reto, contador, { origin = "http://localhost:4999", marcas = 0x05, rp = "localhost" } = {}) => {
      const cd = cliente("webauthn.get", reto, origin), ad = datos(marcas, contador, undefined, rp);
      return { id: id.toString("base64url"), clientDataJSON: cd.toString("base64url"), authenticatorData: ad.toString("base64url"), signature: createSign("SHA256").update(Buffer.concat([ad, sha(cd)])).sign(privateKey).toString("base64url") };
    },
  };
}
async function conGoogle(p, { correo = "ana@ejemplo.com", cambios = {}, firmaFalsa = false, estadoFalso = false, sinGalleta = false } = {}) {
  Object.assign(G.trampa, { correo, cambios, firmaFalsa });
  const a = await p.get("/entrar/google?vuelve=%2F");
  if (a.status !== 302) return { estado: a.status };
  const galleta = a.headers.getSetCookie()[0].split(";")[0];
  const b = await fetch(a.headers.get("location"), { redirect: "manual" });
  const v = new URL(b.headers.get("location"));
  if (estadoFalso) v.searchParams.set("state", "inventado");
  const c = await p.get(v.pathname + v.search, sinGalleta ? "" : galleta);
  return { estado: c.status, texto: await c.text(), sesion: c.headers.getSetCookie().find((g) => /^entrada_sesion=[^;]/.test(g))?.split(";")[0] || "" };
}
const altaDueno = (p, clave) => p.post("/entrar/alta/clave", { t: envTodo.ENTRADA_CODIGO_DUENO, clave });

await prueba("contraseñas: PBKDF2 lento, con sal y distinta cada vez", async () => {
  assert.equal(ITERACIONES, 600000);
  const a = await cifrarClave("x".repeat(12), 2000), b = await cifrarClave("x".repeat(12), 2000);
  assert.notEqual(a, b); assert.ok(await comprobarClave("x".repeat(12), a)); assert.ok(!(await comprobarClave("y".repeat(12), a)));
});

await prueba("sin entrar no se ve nada", async () => {
  const p = await montar(TODAS);
  const r = await p.get("/"); assert.equal(r.status, 302); assert.match(r.headers.get("location"), /^\/entrar\?vuelve=/);
  assert.equal((await p.get("/api/datos", "", { accept: "application/json" })).status, 401);
  assert.equal((await p.post("/api/datos", {})).estado, 401);
  assert.equal((await p.get("/favicon.ico")).status, 200);
  for (const ruta of ["/entrada/entrada.config.mjs", "/%65ntrada/entrada.config.mjs", "//entrada/entrada.config.mjs", "/middleware.js", "/entrada.secretos.env"]) assert.equal((await p.get(ruta)).status, 404, ruta);
  assert.ok(!(await p.dentro("entrada_sesion=inventada.inventada")));
  p.cerrar();
});

await prueba("sin ninguna forma o sin secreto: cerrado del todo", async () => {
  for (const p of [await montar([]), await montar(TODAS, { env: { ...envTodo, ENTRADA_SECRETO: "corto" } })]) {
    assert.equal((await p.get("/")).status, 503); assert.equal((await p.get("/entrar")).status, 503); p.cerrar();
  }
});

await prueba("cada forma sola enseña solo la suya", async () => {
  const marcas = { equipo: 'id="equipo"', usuario: 'id="usuario"', google: 'id="google"', huella: 'id="huella"' };
  for (const sola of TODAS) {
    const p = await montar([sola]);
    const h = await (await p.get("/entrar")).text();
    for (const f of TODAS) assert.equal(h.includes(marcas[f]), f === sola, `${sola}: botón de ${f}`);
    p.cerrar();
  }
});

await prueba("forma apagada: el servidor la rechaza aunque se llame directo", async () => {
  for (const apagada of TODAS) {
    const p = await montar(TODAS.filter((f) => f !== apagada));
    if (apagada === "equipo") assert.equal((await p.post("/entrar/equipo", { clave: CLAVE })).estado, 403);
    if (apagada === "usuario") {
      await p.almacen.poner("u:ana@ejemplo.com", { hash: await cifrarClave("clave-de-ana", 2000) });
      const r = await p.post("/entrar/usuario", { correo: "ana@ejemplo.com", clave: "clave-de-ana" }); assert.equal(r.estado, 403); assert.equal(r.sesion, "");
      assert.equal((await altaDueno(p, "clave-larga-1")).estado, 403);
    }
    if (apagada === "google") {
      assert.equal((await p.get("/entrar/google")).status, 403);
      const r = await p.get("/entrar/google/vuelta?code=x&state=y"); assert.equal(r.status, 403); assert.ok(!r.headers.getSetCookie().some((g) => /^entrada_sesion=[^;]/.test(g)));
    }
    if (apagada === "huella") for (const a of ["reto", "entrar", "alta-reto", "alta"]) assert.equal((await p.post("/entrar/huella/" + a, { t: envTodo.ENTRADA_CODIGO_DUENO })).estado, 403, a);
    p.cerrar();
  }
});

await prueba("apagar una forma echa las sesiones que entraron por ella", async () => {
  const almacen = almacenLocal();
  const a = await montar(["equipo", "google"], { almacen });
  const s = (await a.post("/entrar/equipo", { clave: CLAVE })).sesion; assert.ok(await a.dentro(s)); a.cerrar();
  const b = await montar(["google"], { almacen }); assert.ok(!(await b.dentro(s))); b.cerrar();
});

await prueba("contraseña del equipo: entra, galleta segura, 6.º intento bloqueado, cambiarla echa a todos", async () => {
  const p = await montar(["equipo"]);
  const r = await p.post("/entrar/equipo", { clave: CLAVE });
  assert.equal(r.estado, 200); assert.ok(await p.dentro(r.sesion));
  for (const x of ["HttpOnly", "Secure", "SameSite=Lax", "Max-Age=604800", "Path=/"]) assert.ok(r.galletas[0].includes(x), x);
  for (let i = 0; i < 5; i++) assert.equal((await p.post("/entrar/equipo", { clave: "mala" })).estado, 401);
  assert.equal((await p.post("/entrar/equipo", { clave: CLAVE })).estado, 429, "también si el 6.º es el bueno");
  p.cerrar();
  const q = await montar(["equipo"], { env: { ...envTodo, CLAVE_EQUIPO_HASH: await cifrarClave("otra-contraseña-9", 2000) } });
  assert.ok(!(await q.dentro(r.sesion))); q.cerrar();
});

await prueba("un aparato frenado no bloquea a los demás", async () => {
  const p = await montar(["equipo", "usuario"]);
  await p.almacen.poner("u:ana@ejemplo.com", { hash: await cifrarClave("clave-de-ana", 2000) });
  const pide = (ruta, d, ip) => p.entrada.puerta(new Request("http://localhost:4999" + ruta, { method: "POST", headers: { origin: "http://localhost:4999", "content-type": "application/json" }, body: JSON.stringify(d) }), ip);
  for (let i = 0; i < 120; i++) await pide("/entrar/equipo", { clave: "mala" }, "10.0.0.1");
  for (let i = 0; i < 40; i++) await pide("/entrar/usuario", { correo: "ana@ejemplo.com", clave: "mala" }, "10.0.0.1");
  assert.equal((await pide("/entrar/equipo", { clave: CLAVE }, "10.0.0.2")).status, 200);
  assert.equal((await pide("/entrar/usuario", { correo: "ana@ejemplo.com", clave: "clave-de-ana" }, "10.0.0.2")).status, 200);
  p.cerrar();
});

await prueba("órdenes desde otra web o sin JSON: rechazadas", async () => {
  const p = await montar(["equipo"]);
  assert.equal((await p.post("/entrar/equipo", { clave: CLAVE }, { origen: "https://mala.example" })).estado, 403);
  assert.equal((await p.post("/entrar/equipo", { clave: CLAVE }, { tipo: "text/plain" })).estado, 415);
  p.cerrar();
});

await prueba("usuario sin Google: alta con código de un solo uso, invitar, un solo uso, freno", async () => {
  const p = await montar(["usuario"]);
  assert.equal((await p.post("/entrar/alta/clave", { t: "x".repeat(32), clave: "clave-larga-1" })).estado, 403);
  assert.equal((await altaDueno(p, "corta")).estado, 400);
  const d = await altaDueno(p, "clave-del-dueno"); assert.equal(d.estado, 200); assert.ok(await p.dentro(d.sesion));
  assert.equal((await altaDueno(p, "otra-clave-larga")).estado, 403, "el código del dueño vale una vez");
  assert.equal((await p.post("/entrar/invitar", { correo: "ana@ejemplo.com" })).estado, 403);
  assert.equal((await p.post("/entrar/invitar", { correo: "intruso@otra.example" }, { galleta: d.sesion })).estado, 400);
  const inv = await p.post("/entrar/invitar", { correo: "ana@ejemplo.com" }, { galleta: d.sesion });
  const t = new URL(inv.j.enlace).hash.slice(3);
  const [x, y] = await Promise.all([p.post("/entrar/alta/clave", { t, clave: "clave-de-ana" }), p.post("/entrar/alta/clave", { t, clave: "clave-de-ana" })]);
  assert.deepEqual([x.estado, y.estado].sort(), [200, 403], "dos a la vez: solo una");
  const ana = (x.sesion || y.sesion);
  assert.equal((await p.post("/entrar/invitar", { correo: "luis@ejemplo.com" }, { galleta: ana })).estado, 403, "solo el dueño invita");
  assert.equal((await p.post("/entrar/usuario", { correo: "ANA@ejemplo.com", clave: "clave-de-ana" })).estado, 200);
  for (let i = 0; i < 5; i++) assert.equal((await p.post("/entrar/usuario", { correo: "ana@ejemplo.com", clave: "no" })).estado, 401);
  assert.equal((await p.post("/entrar/usuario", { correo: "ana@ejemplo.com", clave: "clave-de-ana" })).estado, 429);
  assert.equal((await p.post("/entrar/usuario", { correo: "nadie@ejemplo.com", clave: "no" })).j.error, "Correo o contraseña incorrectos.");
  assert.equal((await p.post("/entrar/quitar", { correo: "ana@ejemplo.com" }, { galleta: d.sesion })).estado, 200);
  assert.equal(await p.almacen.leer("u:ana@ejemplo.com"), null);
  // Quitar a alguien de la lista le echa aunque su sesión siga sin caducar.
  p.cerrar();
  const q = await montar(["usuario"], { almacen: p.almacen });
  assert.ok(await q.dentro(ana));
  q.config.personas.length = 0;
  const r = crearEntrada({ config: { ...q.config, personas: [] }, env: envTodo, almacen: p.almacen });
  assert.equal(await r.usuario(new Request("http://localhost:4999/", { headers: { cookie: ana } })), null);
  q.cerrar();
});

await prueba("Google: entra quien está en la lista, con state, nonce, firma, audiencia y correo verificado", async () => {
  const p = await montar(["google"]);
  const ok = await conGoogle(p); assert.equal(ok.estado, 303); assert.ok(await p.dentro(ok.sesion));
  const fuera = await conGoogle(p, { correo: "intruso@otra.example" }); assert.equal(fuera.estado, 403); assert.equal(fuera.sesion, ""); assert.match(fuera.texto, /No tienes acceso/);
  const casos = { "firma falsa": { firmaFalsa: true }, "otra audiencia": { cambios: { aud: "otra-app" } }, "otro emisor": { cambios: { iss: "https://mala.example" } }, "nonce cambiado": { cambios: { nonce: "otro" } }, "caducado": { cambios: { exp: 1000 } }, "correo sin verificar": { cambios: { email_verified: false } } };
  for (const [n, c] of Object.entries(casos)) { const r = await conGoogle(p, c); assert.equal(r.estado, 401, n); assert.equal(r.sesion, "", n); }
  for (const [n, c] of Object.entries({ "state falso": { estadoFalso: true }, "sin la galleta": { sinGalleta: true } })) { const r = await conGoogle(p, c); assert.equal(r.estado, 400, n); assert.equal(r.sesion, "", n); }
  p.cerrar();
});

await prueba("huella sola: alta del dueño con código, entrar, invitar; reto de un solo uso, contador, origen", async () => {
  const p = await montar(["huella"]);
  const a = aparato(), t = envTodo.ENTRADA_CODIGO_DUENO;
  const reto = async (ruta = "reto", cuerpo = {}, o) => (await p.post("/entrar/huella/" + ruta, cuerpo, o)).j.reto;
  assert.equal((await p.post("/entrar/huella/alta-reto", {})).estado, 403, "sin sesión ni código no hay alta");
  assert.equal((await p.post("/entrar/huella/alta", { t, ...a.alta(await reto("alta-reto", { t }), { origin: "https://mala.example" }) })).estado, 400);
  assert.equal((await p.post("/entrar/huella/alta", { t, ...a.alta(await reto("alta-reto", { t }), { marcas: 0x41 }) })).estado, 400, "sin dedo ni código");
  const alta = await p.post("/entrar/huella/alta", { t, ...a.alta(await reto("alta-reto", { t })) });
  assert.equal(alta.estado, 200); assert.ok(await p.dentro(alta.sesion));
  assert.equal((await p.post("/entrar/huella/alta-reto", { t })).estado, 403, "código gastado");
  const r1 = await reto(); const uno = a.entrar(r1, 5);
  const e = await p.post("/entrar/huella/entrar", uno); assert.equal(e.estado, 200); assert.ok(await p.dentro(e.sesion));
  assert.equal((await p.post("/entrar/huella/entrar", uno)).estado, 401, "repetir lo mismo no vale");
  assert.equal((await p.post("/entrar/huella/entrar", a.entrar(await reto(), 5))).estado, 401, "contador repetido");
  assert.equal((await p.post("/entrar/huella/entrar", a.entrar(await reto(), 4))).estado, 401, "contador hacia atrás");
  assert.equal((await p.post("/entrar/huella/entrar", a.entrar(await reto(), 9, { origin: "https://mala.example" }))).estado, 401);
  assert.equal((await p.post("/entrar/huella/entrar", a.entrar(await reto(), 9, { rp: "mala.example" }))).estado, 401);
  assert.equal((await p.post("/entrar/huella/entrar", a.entrar("reto-inventado", 9))).estado, 401);
  assert.equal((await p.post("/entrar/huella/entrar", aparato().entrar(await reto(), 9))).estado, 401, "aparato desconocido");
  const inv = await p.post("/entrar/invitar", { correo: "luis@ejemplo.com" }, { galleta: e.sesion });
  const t2 = new URL(inv.j.enlace).hash.slice(3), b = aparato();
  assert.equal((await p.post("/entrar/huella/alta", { t: t2, ...b.alta(await reto("alta-reto", { t: t2 })) })).estado, 200);
  p.cerrar();
});

await prueba("huella quitada por el dueño deja de valer", async () => {
  const p = await montar(["usuario", "huella"]);
  const d = await altaDueno(p, "clave-del-dueno");
  const inv = await p.post("/entrar/invitar", { correo: "luis@ejemplo.com" }, { galleta: d.sesion });
  const t = new URL(inv.j.enlace).hash.slice(3), b = aparato();
  await p.post("/entrar/huella/alta", { t, ...b.alta((await p.post("/entrar/huella/alta-reto", { t })).j.reto) });
  assert.equal((await p.post("/entrar/huella/entrar", b.entrar((await p.post("/entrar/huella/reto", {})).j.reto, 2))).estado, 200);
  await p.post("/entrar/quitar", { correo: "luis@ejemplo.com" }, { galleta: d.sesion });
  assert.equal((await p.post("/entrar/huella/entrar", b.entrar((await p.post("/entrar/huella/reto", {})).j.reto, 3))).estado, 401);
  p.cerrar();
});

await prueba("las cuatro juntas; con la del equipo no se añaden huellas; salir", async () => {
  const p = await montar(TODAS);
  const h = await (await p.get("/entrar")).text();
  for (const id of ["equipo", "usuario", "google", "huella"]) assert.ok(h.includes(`id="${id}"`), id);
  const e = await p.post("/entrar/equipo", { clave: CLAVE }); assert.ok(await p.dentro(e.sesion));
  assert.equal((await p.post("/entrar/huella/alta-reto", {}, { galleta: e.sesion })).estado, 403);
  assert.equal((await p.post("/entrar/invitar", { correo: "ana@ejemplo.com" }, { galleta: e.sesion })).estado, 403);
  const g = await conGoogle(p); assert.ok(await p.dentro(g.sesion));
  assert.equal((await p.post("/entrar/huella/alta-reto", {}, { galleta: g.sesion })).estado, 200, "con Google sí");
  const u = await altaDueno(p, "clave-del-dueno"); assert.ok(await p.dentro(u.sesion));
  const s = await p.post("/entrar/salir", {}, { galleta: u.sesion }); assert.match(s.galletas[0], /Max-Age=0/);
  p.cerrar();
});

await prueba("no se vuelve a otra web después de entrar", async () => {
  const p = await montar(["equipo"]);
  for (const v of ["https://mala.example", "//mala.example", "/\\mala.example", "/entrar"]) { await p.almacen.borrar("i:equipo:127.0.0.1"); assert.equal((await p.post("/entrar/equipo", { clave: CLAVE, vuelve: v })).j.vuelve, "/", v); }
  const h = await (await p.get('/entrar?vuelve=%2F%22%3E%3C%2Fscript%3E%3Cscript%3Ealert(1)')).text();
  assert.ok(!h.includes("<script>alert(1)"));
  p.cerrar();
});

abiertos.forEach((s) => { s.closeAllConnections(); s.close(); }); G.servidor.closeAllConnections();
G.cerrar(); rmSync(carpeta, { recursive: true, force: true });
console.log(`${bien} pruebas bien${process.exitCode ? ", y alguna FALLA" : ""}.`);
