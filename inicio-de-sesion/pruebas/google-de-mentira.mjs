// Un «Google» falso para las pruebas: firma sus propios tokens. Solo existe en las pruebas: la puerta usa el Google
// de verdad salvo que el CÓDIGO que la crea le pase otro (no hay variable ni ajuste que lo cambie publicado).
import http from "node:http";
import { createSign, createHash, generateKeyPairSync, randomUUID } from "node:crypto";

export async function googleDeMentira({ puerto = 0 } = {}) {
  const par = () => generateKeyPairSync("rsa", { modulusLength: 2048 });
  const buena = par(), intrusa = par();
  const b = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
  const codigos = new Map();
  // Lo que se quiere estropear en la siguiente entrada.
  const trampa = { correo: "ana@ejemplo.com", cambios: {}, firmaFalsa: false };
  let base;
  const servidor = http.createServer(async (req, res) => {
    const u = new URL(req.url, base);
    if (u.pathname === "/autorizar") {
      const codigo = randomUUID();
      codigos.set(codigo, Object.fromEntries(u.searchParams));
      const v = new URL(u.searchParams.get("redirect_uri"));
      v.search = new URLSearchParams({ code: codigo, state: u.searchParams.get("state") }).toString();
      return res.writeHead(302, { location: v.href }).end();
    }
    if (u.pathname === "/llaves") return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ keys: [{ ...buena.publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256" }] }));
    if (u.pathname === "/canjear") {
      let t = ""; for await (const c of req) t += c;
      const f = new URLSearchParams(t), pedido = codigos.get(f.get("code"));
      codigos.delete(f.get("code"));
      if (!pedido || f.get("client_secret") !== "secreto-de-prueba" || createHash("sha256").update(f.get("code_verifier") || "").digest("base64url") !== pedido.code_challenge) return res.writeHead(400).end("{}");
      const ahora = Math.floor(Date.now() / 1000);
      const cuerpo = b({ alg: "RS256", kid: "k1" }) + "." + b({ iss: base, aud: "cliente-de-prueba", exp: ahora + 600, iat: ahora, nonce: pedido.nonce, email: trampa.correo, email_verified: true, ...trampa.cambios });
      const firma = createSign("RSA-SHA256").update(cuerpo).sign((trampa.firmaFalsa ? intrusa : buena).privateKey).toString("base64url");
      return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id_token: cuerpo + "." + firma }));
    }
    res.writeHead(404).end();
  });
  await new Promise((ok) => servidor.listen(puerto, "127.0.0.1", ok));
  base = "http://127.0.0.1:" + servidor.address().port;
  return {
    trampa, servidor,
    puntos: { autorizar: base + "/autorizar", canjear: base + "/canjear", llaves: base + "/llaves", emisores: [base] },
    env: { GOOGLE_CLIENT_ID: "cliente-de-prueba", GOOGLE_CLIENT_SECRET: "secreto-de-prueba" },
    cerrar: () => servidor.close(),
  };
}
