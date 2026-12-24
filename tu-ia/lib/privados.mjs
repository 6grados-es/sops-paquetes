// Busca datos que no deberían llegar a tus clientes. No cambia nada: solo dice dónde están.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { plano } from './comun.mjs';
import { ruta, leerJson, leerTexto } from './base.mjs';

const PATRONES = {
  correo: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  'teléfono': /(?<!\d)(?:\+34[\s.-]?)?[6789]\d{2}(?:[\s.-]?\d{2,3}){2,3}(?!\d)/g,
  IBAN: /(?<![A-Z])[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}/g,
  'DNI o NIE': /(?<![\w])(?:\d{8}|[XYZ]\d{7})[- ]?[A-Z](?![\w])/g,
  'clave': /(?:sk-[\w-]{16,}|sk_(?:live|test)_\w{10,}|gh[pousr]_\w{20,}|eyJ[\w-]{20,}|AIza[\w-]{30,}|sb_secret_\w{10,}|AKIA[0-9A-Z]{16}|(?:contraseña|password)\s*[:=]\s*\S+)/gi,
};
const huella = (x) => createHash('sha256').update(x).digest('hex').slice(0, 16);
const tapar = (tipo, v) => (tipo === 'tus palabras' ? v : `${v.slice(0, 3)}…${v.slice(-2)}`);

export function revisar(docs) {
  const lista = existsSync(ruta('privados.txt')) ? leerTexto(ruta('privados.txt')).split('\n').map((l) => l.split('#')[0].trim()).filter((l) => l.length > 2) : [];
  // Un nombre partido en dos líneas del PDF sigue siendo el mismo nombre.
  const junto = (s) => plano(s).replace(/\s+/g, ' ');
  const vistos = new Set(leerJson(ruta('revisado.json'), []));
  const avisos = [];
  for (const d of docs) {
    const dentro = [];
    for (const [tipo, p] of Object.entries(PATRONES)) for (const m of d.texto.matchAll(p)) dentro.push([tipo, m[0]]);
    for (const t of lista) if (new RegExp(`(?<![a-z0-9ñ])${junto(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9ñ])`).test(junto(`${d.titulo}\n${d.texto}`))) dentro.push(['tus palabras', t]);
    for (const [tipo, v] of dentro) {
      const h = huella(`${d.titulo}|${d.marca}|${tipo}|${v}`);
      if (!vistos.has(h) && !avisos.some((a) => a.h === h)) avisos.push({ h, tipo, donde: `${d.titulo}, ${d.tipo === 'clase' ? 'min' : 'pág.'} ${d.marca}`, muestra: tapar(tipo, v) });
    }
  }
  return avisos;
}
export const contarAvisos = (a) => `${a.length} ${a.length === 1 ? 'aviso' : 'avisos'} sin revisar:\n${a.map((x) => `  - ${x.tipo} · ${x.donde} · ${x.muestra}`).join('\n')}`;
