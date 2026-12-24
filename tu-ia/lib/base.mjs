// Dónde está todo dentro de tu carpeta.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROGRAMA = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CASA = process.env.MI_IA || PROGRAMA;
export const ruta = (...p) => join(CASA, ...p);

// En Windows un .txt puede llegar en UTF-16 (PowerShell 5.1) o en ANSI (Bloc de notas antiguo). Si se leyera mal,
// el revisor no reconocería los nombres y los dejaría pasar sin decir nada.
function decodificar(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}
export const leerTexto = (f) => decodificar(readFileSync(f)).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
export const leerJson = (f, defecto) => (existsSync(f) ? JSON.parse(leerTexto(f)) : defecto);
export const ajustes = () => ({ nombre: 'Mi asistente', de: 'este negocio', modelo: 'haiku', ...leerJson(ruta('ajustes.json'), {}) });
export function indice() {
  const i = leerJson(ruta('corpus', 'indice.json'), null);
  if (!i) throw new Error('Todavía no está preparado el material. Lanza: node ia.mjs preparar');
  return i;
}
export { join };
