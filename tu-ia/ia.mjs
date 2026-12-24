#!/usr/bin/env node
// Tu asistente. Sin nada detrás abre la pantalla.
const [orden = 'abrir', ...resto] = process.argv.slice(2);
const AYUDA = `node ia.mjs                      abre la pantalla en tu ordenador
node ia.mjs preparar             lee material/ (con --vistos da por buenos los avisos)
node ia.mjs preguntar "…"        una pregunta, sin pantalla
node ia.mjs examen               pasa preguntas.md (con --solo 3, las tres primeras)
node ia.mjs publicar             monta web/ para tus clientes (no despliega)
node ia.mjs cliente "Ana"        crea un código de acceso (con --nuevo, se lo cambia)
node ia.mjs baja "Ana"           se lo quita`;

if (Number(process.versions.node.split('.')[0]) < 20) { console.error('Hace falta Node 20 o más nuevo: https://nodejs.org'); process.exit(1); }
try {
  if (orden === 'abrir') (await import('./lib/servidor.mjs')).servir();
  else if (orden === 'preparar') { const r = await (await import('./lib/preparar.mjs')).preparar({ vistos: resto.includes('--vistos'), sinDibujos: resto.includes('--sin-dibujos') }); if (r.parado) process.exitCode = 2; }
  else if (orden === 'preguntar') {
    if (!resto[0]) throw new Error('Escribe la pregunta entre comillas.');
    const r = await (await import('./lib/preguntar.mjs')).preguntar(resto.join(' '));
    console.log(r.texto);
    for (const c of r.citas) console.log(`${c.existe ? 'existe   ' : 'NO EXISTE'} ${c.cita}`);
  }
  else if (orden === 'examen') { const i = resto.indexOf('--solo'); await (await import('./lib/examen.mjs')).examen({ solo: i >= 0 ? Number(resto[i + 1]) : 0 }); }
  else if (orden === 'publicar') (await import('./lib/publicar.mjs')).publicar();
  else if (orden === 'cliente') (await import('./lib/publicar.mjs')).alta(resto.filter((x) => x !== '--nuevo').join(' ').trim(), resto.includes('--nuevo'));
  else if (orden === 'baja') (await import('./lib/publicar.mjs')).baja(resto.join(' ').trim());
  else console.log(AYUDA);
} catch (e) {
  console.error(e.code === 'ERR_MODULE_NOT_FOUND' ? 'Faltan piezas: lanza «npm install» en esta carpeta.' : e.message);
  process.exit(1);
}
