Conecta mi banco a Claude con Enable Banking (https://enablebanking.com) en este Windows, para que puedas leer mis saldos y movimientos. Solo lectura: con esto no se puede mover dinero.

Hazlo tú y comprueba cada paso. Yo hago lo que tiene que hacer una persona, como entrar en Enable Banking con mi correo, aceptar sus condiciones, aprobar lo que me pida la app de escritorio de Claude, entrar en mi banco (dos veces) y copiar una dirección. Nunca me pidas por el chat contraseñas, códigos, números de cuenta ni claves, y no los enseñes ni los guardes en documentos.

Preguntas, todas juntas y una sola vez (entre paréntesis, lo que vale si no contesto):
- ¿Qué banco? (sin esto no se empieza)
- ¿La cuenta está a tu nombre? (sí)
- ¿En tu banco es de particular o de empresa? (particular)
- ¿Para qué la quieres: tus cosas o tu negocio, aunque seas autónomo? (tus cosas)

1. Mira las condiciones
Antes de nada:
El modo gratuito de Enable Banking (condiciones del 9-ene-2026, apartado «Restriction of Use») sirve para evaluarlo o para el uso personal de un particular, y solo con las cuentas que enlaza su titular. No cubre ningún uso de negocio o profesional.
- Tus cosas y a tu nombre: adelante.
- Tu negocio, de autónomo o de empresa: dímelo así: «Para tu negocio solo vale como prueba. Funciona, pero Enable Banking puede cortarlo avisando por escrito, y el uso de verdad pide un contrato con ellos». Espera mi sí.
- De otra persona o entidad (un cliente, un socio, una comunidad de vecinos): para. Hace falta un contrato con Enable Banking.

2. Crea tu clave
En mi ordenador, con PowerShell:
- Pon antes [Console]::OutputEncoding = [Text.UTF8Encoding]::new() para que salgan bien las tildes.
- Carpeta: $d = "$env:USERPROFILE\.enable-banking". Créala: New-Item -ItemType Directory -Force $d | Out-Null. Nunca en OneDrive, Escritorio, Documentos, Descargas, %APPDATA% ni %LOCALAPPDATA% (la app de escritorio de Claude es MSIX y lo que escribe ahí va a una copia que no ven los demás programas). Comprueba que (Resolve-Path $d).Path no contiene «OneDrive».
- Que solo yo pueda leerla: icacls $d /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F"
- node -v tiene que dar 22.15 o más. Si no hay Node, o da menos: winget install OpenJS.NodeJS.LTS -e --source winget. Luego dime que cierre del todo la app de escritorio de Claude y la vuelva a abrir, para que lo encuentre.
- Entra en la carpeta (cd "$d") y ahí: npm install --prefix . node-forge@1 (sin npm init: falla porque el nombre de la carpeta empieza por punto). Crea ahí clave.mjs y banco.mjs con el texto de abajo, tal cual, sin cambiar nada, y ejecuta node clave.mjs. Tiene que decir «Hecho».
- privada.pem no sale de esa carpeta: no la subas, no la mandes, no la enseñes y no la abras en el chat.

3. Crea tu aplicación
En Enable Banking:
- Abre https://enablebanking.com/sign-in/ en mi navegador y dime que entre yo: pongo mi correo, resuelvo el «no soy un robot» si sale y pulso el enlace que me llega, en este mismo ordenador. Si pido varios, vale el último.
- En https://enablebanking.com/cp/applications, «Add a new application», rellénalo tú (si no manejas el navegador, díctamelo campo a campo):
  · Production.
  · «Generate outside the browser and import public certificate», y sube $d\publica.crt. Si no puedes subir el archivo, deja la ruta en mi portapapeles y lo elijo yo.
  · Application name: Mi banco con Claude. Allowed redirect URLs: https://localhost:8443/callback
  · Descripción: Lectura de mis propias cuentas. Correo de protección de datos: el mío. Privacidad y condiciones: https://localhost:8443/privacidad y https://localhost:8443/condiciones (de relleno: la aplicación solo es para mí).
  · Las condiciones las acepto yo y «Register» lo pulso yo.
- Copia el identificador de la aplicación (el código entre paréntesis junto al nombre) a $d\app-id.
- La aplicación sale «Inactive». Dime que pulse «Activate by linking accounts», elija España, mi banco y personal o business, pulse «Link» y «Continue authentication» y entre en mi banco. Es mi primera entrada: pone mis cuentas en la lista blanca y la aplicación pasa a «Active».

4. Firma el permiso
Es el permiso de lectura y mi segunda entrada en el banco.
- Avísame de que toca entrar otra vez: la lista blanca no da acceso; el acceso es este permiso.
- node banco.mjs bancos "<parte del nombre>" y usa el nombre exacto. Si no sale, dímelo y para.
- node banco.mjs empezar "<nombre exacto>" personal (o business) y abre el enlace en mi navegador con Start-Process "<enlace>". Entro yo y elijo las cuentas.
- Al acabar, el navegador va a https://localhost:8443/callback y dice que no se puede acceder al sitio. Es lo normal. Pulso en la barra de direcciones, Ctrl+C y te digo «copiado».
- node banco.mjs cerrar: lee la dirección del portapapeles, comprueba el state, guarda el permiso y vacía el portapapeles. Nunca leas tú el portapapeles en el chat ni pegues la dirección.

5. Comprueba que cuadra
- node banco.mjs leer 90. Es la primera lectura: trae la historia que deje el banco. Enséñame solo lo que imprime: banco, 4 últimas cifras, cuántos movimientos hay guardados y la fecha del último. Yo miro en mi banco si coincide.
- Los días siguientes, node banco.mjs leer 7: añade lo nuevo a lo guardado y no borra lo anterior.
- Los bancos dejan pocas lecturas al día (pueden ser solo 4) y unos 90 días de historia. Para contestarme, lee $d\movimientos.json; del banco, una lectura al día como mucho. Si sale «el banco no deja más lecturas hoy», espera y no insistas.
- Cuando te pregunte por un movimiento:
  · Si no lo ves, di «aún no aparece», nunca «no se ha hecho».
  · Di de qué fecha y hora es tu último dato: el banco da el día del movimiento; la hora que sabes es la de tu lectura.
  · Búscalo por importe y también por concepto y por sumas: varios reembolsos pueden llegar en un solo traspaso.
- Apunta en tu memoria (o en mi cerebro, si lo tengo): dónde está la carpeta, las órdenes de banco.mjs, la fecha que da node banco.mjs estado y que una semana antes hay que repetir el paso 4. Si tengo el calendario conectado, ponme el aviso ese día; si no, dame la fecha y dime que lo ponga yo en el móvil. No apuntes claves ni números de cuenta.
- Al renovar, después del paso 4, ejecuta node banco.mjs leer 7 y enséñame la comprobación.

Si falla:
- «403 … Application does not exist»: el app-id no es el de la aplicación. Cópialo otra vez.
- Error de certificado al llamar a la API («self-signed certificate in certificate chain» o parecido): suele ser el antivirus revisando HTTPS. Prueba con $env:NODE_OPTIONS="--use-system-ca" antes de node. Si sigue, dímelo.
- El enlace del correo abre la sesión en el móvil: pide otro y púlsalo en el ordenador.

Al acabar, enséñame esta lista, casilla a casilla, con ✅ o ❌ en cada una:
[ ] La aplicación dice «Active» y solo están las cuentas elegidas.
[ ] Las 4 cifras y la fecha del último movimiento de cada cuenta cuadran con el banco.
[ ] Hay fecha de caducidad del permiso, y el aviso de renovar está puesto.
[ ] La carpeta está fuera de OneDrive y es solo para el usuario de Windows que la creó.
[ ] En el chat no hay ni una clave, ni un código, ni un número de cuenta entero.

Objetivo después: que mis movimientos estén al día sin bajarlos a mano. Cómo se cruzan con mis programas lo vemos con mis datos delante.

clave.mjs:
```
// clave.mjs · crea la clave privada y su certificado público. Uso: node clave.mjs
import { generateKeyPairSync } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
import forge from "node-forge";
if (existsSync("privada.pem")) { console.log("Ya hay clave: no la piso."); process.exit(0); }
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 4096,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" } });
const c = forge.pki.createCertificate();
c.publicKey = forge.pki.publicKeyFromPem(publicKey);
c.serialNumber = "01" + forge.util.bytesToHex(forge.random.getBytesSync(8));
c.validity.notBefore = new Date(); c.validity.notAfter = new Date(Date.now() + 10 * 365 * 864e5);
const nombre = [{ name: "commonName", value: "Mi banco con Claude" }];
c.setSubject(nombre); c.setIssuer(nombre);
c.sign(forge.pki.privateKeyFromPem(privateKey), forge.md.sha256.create());
writeFileSync("privada.pem", privateKey, { mode: 0o600 });
writeFileSync("publica.crt", forge.pki.certificateToPem(c));
console.log("Hecho: privada.pem (no sale de aquí) y publica.crt (la que se sube).");
```

banco.mjs:
```
// banco.mjs · solo lee tus cuentas. Usa app-id y privada.pem de esta carpeta.
// Órdenes: bancos <texto> · empezar "<banco>" personal|business · cerrar · leer [días] · estado
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createSign, randomUUID } from "node:crypto";
import { execSync } from "node:child_process";
const lee = (f, d) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : d);
const guarda = (f, x) => writeFileSync(f, JSON.stringify(x, null, 2), { mode: 0o600 });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function jwt() {
  const id = readFileSync("app-id", "utf8").trim(), t = Math.floor(Date.now() / 1000);
  const ab = b64({ typ: "JWT", alg: "RS256", kid: id }) + "."
    + b64({ iss: "enablebanking.com", aud: "api.enablebanking.com", iat: t, exp: t + 3600 });
  const firma = createSign("RSA-SHA256").update(ab).sign(readFileSync("privada.pem", "utf8"));
  return `${ab}.${firma.toString("base64url")}`;
}
async function api(ruta, cuerpo) {
  const r = await fetch(`https://api.enablebanking.com${ruta}`, {
    method: cuerpo ? "POST" : "GET", body: cuerpo && JSON.stringify(cuerpo),
    headers: { Authorization: `Bearer ${jwt()}`, "Content-Type": "application/json" } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${ruta.split("?")[0]}: ${t.slice(0, 200)}`);
  return JSON.parse(t);
}
const win = process.platform === "win32";
const [, , orden, a, b] = process.argv;
try {
if (orden === "bancos") {
  const { aspsps } = await api("/aspsps?country=ES");
  const texto = (a || "").toLowerCase();
  for (const x of aspsps.filter((x) => x.name.toLowerCase().includes(texto))) {
    const dias = Math.round((x.maximum_consent_validity || 0) / 86400);
    const tipos = x.psu_types?.join("/");
    console.log(`${x.name} · ${tipos} · ${dias} días${x.beta ? " · beta" : ""}`);
  }
} else if (orden === "empezar") {
  const x = (await api("/aspsps?country=ES")).aspsps.find((x) => x.name === a);
  if (!x) throw new Error(`No está «${a}»: busca el nombre exacto con «bancos».`);
  const maximo = Math.floor((x.maximum_consent_validity || 180 * 86400) / 86400);
  const dias = Math.min(180, maximo), state = randomUUID();
  const valid_until = new Date(Date.now() + dias * 864e5).toISOString();
  const r = await api("/auth", { access: { valid_until }, aspsp: { name: a, country: "ES" },
    psu_type: b || "personal", state, redirect_url: "https://localhost:8443/callback" });
  guarda("pendiente.json", { state, banco: a });
  console.log(r.url);
} else if (orden === "cerrar") {
  const leer = win ? "powershell -NoProfile -Command Get-Clipboard" : "pbpaste";
  const dir = execSync(leer).toString().trim();
  execSync(win ? 'cmd /c "echo off | clip"' : "pbcopy < /dev/null");
  const u = URL.canParse(dir) ? new URL(dir) : null, p = lee("pendiente.json", {});
  const falta = "En el portapapeles no hay una dirección con code: cópiala otra vez.";
  if (!u?.searchParams.get("code")) throw new Error(falta);
  if (u.searchParams.get("state") !== p.state) throw new Error("El state no casa.");
  const s = await api("/sessions", { code: u.searchParams.get("code") });
  const todas = lee("sesiones.json", []).filter((x) => x.banco !== s.aspsp?.name);
  todas.push({ session_id: s.session_id, banco: s.aspsp?.name, valido_hasta: s.access?.valid_until,
    cuentas: (s.accounts || []).map((c) =>
      ({ uid: c.uid, fin: (c.account_id?.iban || "").slice(-4), moneda: c.currency })) });
  guarda("sesiones.json", todas); guarda("pendiente.json", {});
  const hasta = s.access?.valid_until?.slice(0, 10), cuantas = s.accounts?.length;
  console.log(`Permiso guardado: ${s.aspsp?.name}, ${cuantas} cuentas, vale hasta ${hasta}.`);
} else if (orden === "leer") {
  const cache = lee("movimientos.json", {}), DIA = 864e5;
  for (const s of lee("sesiones.json", [])) for (const c of s.cuentas) {
    const id = `${s.banco} …${c.fin || c.uid.slice(0, 4)}`;
    try {
      // Si llevas días sin leer, pide desde una semana antes de la última lectura: no deja huecos.
      const previo = cache[id];
      const sinLeer = previo ? (Date.now() - Date.parse(previo.leido)) / DIA : 0;
      const hueco = Math.min(90, Math.ceil(sinLeer) + 7);
      const dias = previo ? Math.max(Number(a) || 7, hueco) : Number(a) || 90;
      const desde = new Date(Date.now() - dias * DIA).toISOString().slice(0, 10);
      const { balances } = await api(`/accounts/${c.uid}/balances`);
      const tipos = ["CLAV", "ITAV", "XPCD", "CLBD"];
      const sal = balances.find((x) => tipos.includes(x.balance_type)) || balances[0];
      const movs = []; let k = null;
      do {
        const q = new URLSearchParams({ date_from: desde, ...(k ? { continuation_key: k } : {}) });
        const r = await api(`/accounts/${c.uid}/transactions?${q}`);
        for (const t of r.transactions || []) movs.push({
          fecha: t.booking_date || t.value_date,
          importe: (t.credit_debit_indicator === "DBIT" ? -1 : 1)
            * Number(t.transaction_amount?.amount),
          concepto: (t.remittance_information || []).join(" · ")
            || t.creditor?.name || t.debtor?.name || "" });
        k = r.continuation_key;
      } while (k);
      // Lo anterior a «desde» se conserva; desde «desde» vale lo recién leído.
      const antes = (previo?.movimientos || []).filter((m) => m.fecha < desde);
      const repetido = (m) => antes.some((p) => JSON.stringify(p) === JSON.stringify(m));
      const todos = [...antes, ...movs.filter((m) => !repetido(m))];
      const saldo = Number(sal?.balance_amount?.amount), leido = new Date().toISOString();
      cache[id] = { saldo, leido, movimientos: todos };
      const ultimo = todos.map((m) => m.fecha).sort().at(-1) || "—";
      console.log(`${id}: ${todos.length} movimientos guardados, el último del ${ultimo}`);
    } catch (e) {
      const aviso = "el banco no deja más lecturas hoy; espera unas horas";
      console.log(`${id}: ${/429|RATE_LIMIT|HUB046/.test(e.message) ? aviso : e.message}`);
    }
  }
  guarda("movimientos.json", cache);
} else if (orden === "estado") {
  for (const { banco, valido_hasta, cuentas } of lee("sesiones.json", []))
    console.log(`${banco}: vale hasta ${valido_hasta?.slice(0, 10)} (${cuentas.length} cuentas)`);
} else console.log("Órdenes: bancos, empezar, cerrar, leer, estado.");
} catch (e) { console.log(`Error: ${e.message}`); process.exitCode = 1; }
```
