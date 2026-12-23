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
  if(!existsSync("sesiones.json")) throw Error("No hay ningún permiso guardado: repite el paso 4");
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
