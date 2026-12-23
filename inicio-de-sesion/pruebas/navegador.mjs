// Pruebas en un Chrome sin ventana, con una huella virtual y un Google de mentira.
//   node pruebas/navegador.mjs [carpeta para las capturas]     (CHROME=<ruta> si no lo encuentra)
import assert from "node:assert/strict";
import net from "node:net";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crearEntrada, cifrarClave } from "../plantilla/entrada/nucleo.mjs";
import { almacenLocal } from "../plantilla/entrada/almacen.mjs";
import { servir } from "../plantilla/servidor.mjs";
import { googleDeMentira } from "./google-de-mentira.mjs";

const capturas = process.argv[2] || mkdtempSync(join(tmpdir(), "capturas-"));
mkdirSync(capturas, { recursive: true });
const rutas = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", process.env.PROGRAMFILES && join(process.env.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"), "/usr/bin/google-chrome"].filter(Boolean);
const chrome = rutas.find((r) => existsSync(r));
if (!chrome) { console.log("No encuentro Chrome. Pon CHROME=<ruta>."); process.exit(2); }

const web = mkdtempSync(join(tmpdir(), "web-"));
writeFileSync(join(web, "index.html"), '<!doctype html><meta name="viewport" content="width=device-width"><h1>SECRETO-DE-LA-WEB</h1>');
const G = await googleDeMentira();
const CLAVE = "correcaminos-azul-27";
const env = { ENTRADA_SECRETO: "s".repeat(43), ENTRADA_CODIGO_DUENO: "codigo-del-dueno-de-prueba-123456", CLAVE_EQUIPO_HASH: await cifrarClave(CLAVE), ...G.env };

// Primero un puerto libre; con él se monta todo.
const hueco = net.createServer(); await new Promise((ok) => hueco.listen(0, "127.0.0.1", ok));
const puerto = hueco.address().port; await new Promise((ok) => hueco.close(ok));
const origen = "http://localhost:" + puerto;
let entrada;
const real = servir({ entrada: { puerta: (p, ip) => entrada.puerta(p, ip) }, carpeta: web, origen });
await new Promise((ok) => real.listen(puerto, "127.0.0.1", ok));
const montar = (formas) => { entrada = crearEntrada({ config: { nombre: "Mi app", url: origen, formas: Object.fromEntries(formas.map((f) => [f, true])), dueno: "dueno@ejemplo.com", personas: ["ana@ejemplo.com"], dias: 7, publico: ["/favicon.ico"] }, env, almacen: almacenLocal(), google: G.puntos }); };

const perfil = mkdtempSync(join(tmpdir(), "perfil-"));
const proceso = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + perfil, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
let ws;
const fin = () => { try { ws?.close(); } catch {} proceso.kill(); for (const s of [real, G.servidor]) { s.closeAllConnections(); s.close(); } setTimeout(() => { for (const d of [perfil, web]) rmSync(d, { recursive: true, force: true, maxRetries: 5 }); }, 800); };
const reloj = setTimeout(() => { console.log("FALLA: se ha quedado colgado."); proceso.kill(); process.exit(1); }, 90000);

try {
  const url = await new Promise((ok, mal) => { let t = ""; proceso.stderr.on("data", (d) => { t += d; const m = t.match(/DevTools listening on (ws:\S+)/); if (m) ok(m[1]); }); proceso.on("exit", () => mal(new Error("Chrome no ha arrancado"))); });
  ws = new WebSocket(url);
  await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = () => mal(new Error("sin conexión con Chrome")); });
  let n = 0; const esperan = new Map(), errores = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const [ok, mal] = esperan.get(d.id); esperan.delete(d.id); d.error ? mal(new Error(d.error.message)) : ok(d.result); }
    else if (d.method === "Runtime.exceptionThrown") errores.push(d.params.exceptionDetails.text);
    else if (d.method === "Log.entryAdded" && /Content Security Policy/.test(d.params.entry.text)) errores.push(d.params.entry.text);
  };
  const cdp = (method, params = {}, sessionId) => new Promise((ok, mal) => { esperan.set(++n, [ok, mal]); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
  const { sessionId: s } = await cdp("Target.attachToTarget", { targetId, flatten: true });
  for (const m of ["Runtime.enable", "Page.enable", "Log.enable", "Network.enable"]) await cdp(m, {}, s);
  await cdp("WebAuthn.enable", {}, s);
  const { authenticatorId } = await cdp("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } }, s);

  const js = async (x) => (await cdp("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }, s)).result.value;
  const hasta = async (x, que) => { for (let i = 0; i < 150; i++) { try { if (await js(x)) return; } catch {} await new Promise((r) => setTimeout(r, 100)); } throw new Error("no llega: " + que + " · aviso: " + (await js('document.querySelector("#aviso")?.textContent'))); };
  const ir = async (ruta) => { await cdp("Page.navigate", { url: origen + ruta }, s); await hasta('document.readyState==="complete" && location.href!=="about:blank"', ruta); };
  const escribir = (sel, v) => js(`document.querySelector(${JSON.stringify(sel)}).value=${JSON.stringify(v)}`);
  const pulsar = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const existe = (sel) => js(`!!document.querySelector(${JSON.stringify(sel)})`);
  const enLaWeb = () => hasta('document.body.innerText.includes("SECRETO-DE-LA-WEB")', "la web");
  const limpiar = () => cdp("Network.clearBrowserCookies", {}, s);
  const foto = async (nombre) => {
    for (const ancho of [390, 1280]) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: ancho, height: 800, deviceScaleFactor: 1, mobile: ancho < 500 }, s);
      assert.ok(await js("document.documentElement.scrollWidth <= window.innerWidth"), nombre + ": se sale de ancho a " + ancho);
      const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: true }, s);
      writeFileSync(join(capturas, `${nombre}-${ancho}.png`), Buffer.from(data, "base64"));
    }
  };
  const hay = async (formas) => { for (const f of ["equipo", "usuario", "google", "huella"]) assert.equal(await existe("#" + f), formas.includes(f), formas.join("+") + ": " + f); };
  const altaDueno = async () => { await ir("/entrar/alta"); await escribir("#t", env.ENTRADA_CODIGO_DUENO); await pulsar("#codigo button"); await hasta('!document.querySelector("#paso").hidden', "el paso del alta"); };
  const salir = async () => { await ir("/entrar/cuenta"); await pulsar("#salir"); await hasta('location.pathname==="/entrar"', "salir"); };

  // 1. Contraseña del equipo sola
  montar(["equipo"]); await limpiar(); await ir("/"); await hay(["equipo"]); await foto("1-equipo");
  await escribir("#clave-e", "mala-contraseña"); await pulsar("#equipo button"); await hasta('document.querySelector("#aviso").textContent.includes("incorrecta")', "aviso de mala");
  await escribir("#clave-e", CLAVE); await pulsar("#equipo button"); await enLaWeb();
  console.log("bien: contraseña del equipo");

  // 2. Correo y contraseña, sin Google: alta, salir, entrar, invitar y alta de otra persona
  montar(["usuario"]); await limpiar(); await ir("/"); await hay(["usuario"]); await foto("2-usuario");
  await altaDueno(); await foto("2-alta");
  await escribir("#n1", "clave-del-dueno"); await escribir("#n2", "clave-del-dueno"); await pulsar("#nueva button"); await hasta('location.pathname==="/entrar/cuenta"', "cuenta");
  await escribir("#persona", "ana@ejemplo.com"); await pulsar("#invitar button"); await hasta('!document.querySelector("#enlace").hidden', "enlace"); await foto("2-cuenta");
  const enlace = await js('document.querySelector("#enlace").value');
  await salir(); await escribir("#correo", "dueno@ejemplo.com"); await escribir("#clave-u", "clave-del-dueno"); await pulsar("#usuario button"); await enLaWeb();
  await limpiar(); await ir(enlace.slice(origen.length)); await hasta('document.querySelector("#quien")?.textContent==="ana@ejemplo.com"', "invitación de Ana");
  assert.equal(await js("location.hash"), "", "el código se borra de la barra");
  await escribir("#n1", "clave-de-ana"); await escribir("#n2", "clave-de-ana"); await pulsar("#nueva button"); await hasta('location.pathname==="/entrar/cuenta"', "cuenta de Ana");
  assert.ok(!(await existe("#invitar")), "Ana no invita");
  console.log("bien: correo y contraseña, con invitación y sin Google");

  // 3. Google sola
  montar(["google"]); await limpiar(); await ir("/"); await hay(["google"]); await foto("3-google");
  G.trampa.correo = "ana@ejemplo.com"; await pulsar("#google"); await enLaWeb();
  await limpiar(); G.trampa.correo = "intruso@otra.example"; await ir("/entrar"); await pulsar("#google"); await hasta('document.body.innerText.includes("No tienes acceso")', "sin acceso"); await foto("3-sin-acceso");
  console.log("bien: Google (de mentira), dentro y fuera de la lista");

  // 4. Huella sola: el primero se da de alta con el código
  montar(["huella"]); await limpiar(); await ir("/"); await hay(["huella"]); await foto("4-huella");
  await altaDueno(); await pulsar("#huella"); await hasta('location.pathname==="/entrar/cuenta"', "alta de huella");
  await salir(); await pulsar("#huella"); await enLaWeb();
  console.log("bien: huella sola (autenticador virtual)");

  // 5. Las cuatro juntas; después de Google se añade una huella y se entra con ella
  // Aparato nuevo: las huellas del apartado 4 eran de otra app de prueba.
  await cdp("WebAuthn.clearCredentials", { authenticatorId }, s);
  montar(["equipo", "usuario", "google", "huella"]); await limpiar(); await ir("/"); await hay(["equipo", "usuario", "google", "huella"]); await foto("5-las-cuatro");
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }, s); await foto("5-las-cuatro-oscuro"); await cdp("Emulation.setEmulatedMedia", { features: [] }, s);
  G.trampa.correo = "ana@ejemplo.com"; await pulsar("#google"); await enLaWeb();
  await ir("/entrar/cuenta"); await pulsar("#huella"); await hasta('document.querySelector("#aviso").textContent.includes("añadida")', "huella añadida");
  await salir(); await pulsar("#huella"); await enLaWeb();
  console.log("bien: las cuatro juntas");

  assert.deepEqual(errores, []);
  console.log("Navegador: todo bien. Capturas en " + capturas);
} catch (e) { console.log("FALLA:", e.message); process.exitCode = 1; }
clearTimeout(reloj); fin();
