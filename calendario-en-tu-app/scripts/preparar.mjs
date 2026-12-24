// preparar.mjs — deja las claves en tu carpeta privada, sin enseñarlas nunca.
//   node preparar.mjs direccion        crea direccion-secreta.txt con una línea vacía para que la pegues
//   node preparar.mjs llave [archivo]  mueve la llave descargada de Google (si no dices cuál, la busca en Descargas)
//   node preparar.mjs estado           qué hay (sin valores) y, si hay dirección, cuántas citas lee esta semana
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { carpetaPrivada, leerDirecciones, leerLlave, crearCalendario } from './modulo/calendario.mjs';

const [que, cual] = process.argv.slice(2), carpeta = carpetaPrivada();
const asegura = () => fs.mkdirSync(carpeta, { recursive: true, mode: 0o700 });
for (let d = carpeta; d !== path.dirname(d); d = path.dirname(d))
  if (fs.existsSync(path.join(d, '.git'))) { console.log(`${carpeta} cae dentro de un repositorio (${d}): se podría subir a internet. No sigo.`); process.exit(1); }

if (que === 'direccion') {
  asegura();
  const f = path.join(carpeta, 'direccion-secreta.txt');
  if (!fs.existsSync(f)) fs.writeFileSync(f, '# Pega debajo tu «Dirección secreta en formato iCal» (una por línea) y guarda. No la pegues en ningún chat.\n\n', { mode: 0o600 });
  console.log(`Archivo: ${f}\nDirecciones pegadas: ${leerDirecciones(carpeta).length}`);
} else if (que === 'llave') {
  let origen = cual, otras = 0;
  // Sin decir cuál, solo se coge una llave hecha para este calendario: en Descargas puede haber llaves de otras cosas.
  const esDeAqui = f => { try { return (JSON.parse(fs.readFileSync(f, 'utf8')).web?.redirect_uris || []).some(u => u.endsWith('/api/calendario/vuelta')); } catch { return false; } };
  if (!origen) {
    const descargas = [path.join(os.homedir(), 'Downloads'), path.join(os.homedir(), 'Descargas')];
    origen = descargas.flatMap(d => { try { return fs.readdirSync(d).filter(n => /^client_secret.*\.json$/i.test(n)).map(n => path.join(d, n)); } catch { return []; } })
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs).filter(f => esDeAqui(f) || !++otras)[0];
  }
  if (!origen && otras) { console.log(`En Descargas hay ${otras} llave(s) sin la dirección de vuelta de este calendario: no las toco. Si una es la de este calendario, di cuál: node preparar.mjs llave "<archivo>". Si le falta la dirección de vuelta, añádela en Google Cloud; la pantalla te enseña cuál es.`); process.exit(1); }
  if (!origen || !fs.existsSync(origen)) { console.log('No encuentro la llave descargada (client_secret….json) en Descargas. Si cerraste la ventana sin descargarla, crea un secreto nuevo en Google Cloud.'); process.exit(1); }
  let j; try { j = JSON.parse(fs.readFileSync(origen, 'utf8')); } catch {}
  const g = j?.web || j?.installed;
  if (!g?.client_id || !g?.client_secret) { console.log('Ese archivo no es una llave de Google. No lo toco.'); process.exit(1); }
  asegura();
  const destino = path.join(carpeta, 'google-calendario.json');
  if (path.resolve(origen) === destino) { console.log('La llave ya está guardada en su sitio.'); process.exit(0); }
  if (fs.existsSync(destino)) fs.renameSync(destino, destino.replace(/\.json$/, `-anterior-${Date.now()}.json`));
  fs.copyFileSync(origen, destino); fs.chmodSync(destino, 0o600); fs.rmSync(origen);
  console.log(`Llave guardada en ${destino} (y quitada de Descargas).`);
  if (j.web) console.log('Direcciones de vuelta apuntadas en ella: ' + ((g.redirect_uris || []).join(' , ') || 'ninguna'));
} else if (que === 'estado') {
  const dirs = leerDirecciones(carpeta), l = leerLlave(carpeta);
  console.log(`Carpeta privada: ${carpeta}`);
  console.log(`Dirección secreta: ${dirs.length ? dirs.map((d, i) => `línea ${i + 1} ${d.error ? 'MAL: ' + d.error : 'con buena forma'}`).join(' · ') : 'no hay'}`);
  console.log(`Llave de Google: ${!l ? 'no hay' : l.mala ? 'el archivo no vale' : 'guardada'} · Permiso («Conectar»): ${fs.existsSync(path.join(carpeta, 'permiso.json')) ? 'dado' : 'no'}`);
  // Una lectura de prueba, por la misma puerta que la pantalla. Solo se dice cuántas citas salen.
  const c = crearCalendario({ proyecto: path.join(os.tmpdir(), 'sin-proyecto') });
  let salida = '';
  await c.manejar({ method: 'GET', url: '/api/calendario', headers: { host: 'localhost:4710' }, socket: { remoteAddress: '127.0.0.1' } }, { writeHead() {}, end(t) { salida = t; } });
  const r = JSON.parse(salida);
  console.log(r.error ? 'Lectura: ' + r.error : r.modo === 'nada' ? 'Lectura: todavía no hay nada que leer.' : `Lectura (${r.modo}): ${r.citas.length} citas esta semana.` + r.avisos.map(a => '\nAviso: ' + a).join(''));
} else {
  console.log('Uso: node preparar.mjs direccion | llave [archivo] | estado');
  process.exit(2);
}
