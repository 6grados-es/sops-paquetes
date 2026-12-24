// Monta la carpeta web/ para tus clientes y lleva sus códigos de acceso. No publica nada: eso lo haces tú con tu cuenta.
import { createHash, randomBytes } from 'node:crypto';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { ajustes, indice, leerJson, ruta, join, PROGRAMA } from './base.mjs';
import { revisar, contarAvisos } from './privados.mjs';

const sha = (s) => createHash('sha256').update(s).digest('hex');
const clientes = () => leerJson(ruta('clientes.json'), []);
const guardar = (c) => writeFileSync(ruta('clientes.json'), JSON.stringify(c, null, 1));

const igual = (a, b) => a.toLowerCase() === b.toLowerCase();
const fichero = (n) => ruta('codigos', `${n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60) || 'cliente'}.txt`);

export function alta(nombre, nuevo = false) {
  if (!nombre) throw new Error('Di el nombre: node ia.mjs cliente "Ana"');
  const antes = clientes().find((c) => igual(c.nombre, nombre));
  if (antes && !nuevo) throw new Error(`«${antes.nombre}» ya tiene código. Cambiárselo deja sin valer el que tiene: node ia.mjs cliente "${antes.nombre}" --nuevo`);
  const codigo = randomBytes(15).toString('base64url');
  // El código va a un archivo y no a la pantalla: si esto lo lanza Claude, la pantalla se queda en el chat.
  mkdirSync(ruta('codigos'), { recursive: true });
  writeFileSync(fichero(nombre), `${codigo}\n`, { mode: 0o600 });
  // Con el mismo id, cambiar el código no le regala otro mes de preguntas.
  guardar([...clientes().filter((c) => !igual(c.nombre, nombre)), { nombre, id: antes?.id ?? randomBytes(6).toString('hex'), huella: sha(codigo) }]);
  console.log(`Código de ${nombre}, guardado en ${fichero(nombre)}\nÁbrelo y pásaselo tú. Para que funcione: node ia.mjs publicar y vuelve a desplegar.`);
}
export function baja(nombre) {
  const c = clientes();
  if (!c.some((x) => igual(x.nombre, nombre))) throw new Error(`No hay ningún cliente «${nombre}».`);
  guardar(c.filter((x) => !igual(x.nombre, nombre)));
  rmSync(fichero(nombre), { force: true });
  console.log(`${nombre} dado de baja. Se aplica al volver a publicar y desplegar.`);
}

export function publicar() {
  const { docs } = indice();
  const avisos = revisar(docs);
  if (avisos.length) throw new Error(`${contarAvisos(avisos)}\nNo monto la web con avisos sin revisar.`);
  const a = ajustes(), web = ruta('web');
  // Se rehace todo menos .vercel, que es el enlace con tu proyecto.
  for (const x of ['api', 'datos', 'public', 'lib']) rmSync(join(web, x), { recursive: true, force: true });
  mkdirSync(join(web, 'public', 'pdfjs'), { recursive: true });
  mkdirSync(join(web, 'datos'), { recursive: true });
  cpSync(join(PROGRAMA, 'web-plantilla'), web, { recursive: true });
  cpSync(join(PROGRAMA, 'lib', 'comun.mjs'), join(web, 'lib', 'comun.mjs'));
  cpSync(join(PROGRAMA, 'publico', 'index.html'), join(web, 'public', 'index.html'));
  for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) cpSync(join(PROGRAMA, 'node_modules', 'pdfjs-dist', 'legacy', 'build', f), join(web, 'public', 'pdfjs', f));
  mkdirSync(join(web, 'datos', 'paginas'), { recursive: true });
  cpSync(ruta('corpus', 'paginas'), join(web, 'datos', 'paginas'), { recursive: true });
  writeFileSync(join(web, 'datos', 'indice.json'), JSON.stringify({ docs }));
  writeFileSync(join(web, 'datos', 'ajustes.json'), JSON.stringify({ nombre: a.nombre, de: a.de, ejemplos: a.ejemplos || [] }));
  writeFileSync(join(web, 'datos', 'clientes.json'), JSON.stringify(clientes().map(({ id, huella }) => ({ id, huella }))));
  writeFileSync(join(web, '.gitignore'), '.env*\n.vercel\n');
  writeFileSync(join(web, '.vercelignore'), '.env*\n');
  console.log(`Web montada en web/ con ${docs.length} trozos y ${clientes().length} clientes. Todavía no está publicada: sigue PUBLICAR.md.`);
}
