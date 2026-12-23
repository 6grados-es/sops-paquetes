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
