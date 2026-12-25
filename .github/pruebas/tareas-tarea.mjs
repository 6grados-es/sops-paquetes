// Apunta y cambia las tareas con el mismo código que usa la web. Funciona aunque la web esté apagada.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url));
const plataforma = fs.readFileSync(path.join(aqui, 'plataforma.txt'), 'utf8').replace(/^\uFEFF/, '').trim();
const config = process.env.PLATAFORMA_CONFIG || path.join(os.homedir(), '.config', 'plataforma');
const { crearTareas } = await import(pathToFileURL(path.join(plataforma, 'tareas.mjs')).href);
const T = crearTareas({ carpeta: config, ajustes: () => { try { return JSON.parse(fs.readFileSync(path.join(config, 'ajustes.json'), 'utf8')); } catch { return {}; } } });
const [orden, a, b] = process.argv.slice(2);
const cambiar = (accion, valor) => T.cambiar({ id: a, accion, valor });
const linea = t => `${t.fecha || 'sin fecha '} · ${t.titulo} · ${t.id}`;
try {
  if (orden === 'ver') {
    const h = await T.leer();
    console.log('HOY ES ' + h.fecha + ' (' + new Date().toLocaleDateString('es-ES', { weekday: 'long' }) + ') · hechas hoy: ' + h.hechas);
    if (h.en === 'ordenador') {
      let l = [];
      try { l = JSON.parse(fs.readFileSync(path.join(config, 'tareas.json'), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
      const vivas = l.filter(t => !t.hecha && !t.archivada).sort((x, y) => String(x.fecha || '9').localeCompare(String(y.fecha || '9')));
      console.log('PENDIENTES (' + vivas.length + ')'); vivas.forEach(t => console.log(linea(t)));
      console.log('HECHAS (últimas 10)'); l.filter(t => t.hecha && !t.archivada).sort((x, y) => String(x.hecha_en).localeCompare(String(y.hecha_en))).slice(-10).forEach(t => console.log(linea(t)));
      console.log('QUITADAS'); l.filter(t => t.archivada).forEach(t => console.log(linea(t)));
    } else {
      const p = await T.proximos();
      console.log('PENDIENTES DE HOY Y 7 DÍAS (guardadas en Supabase)'); h.tareas.concat(...p.dias.map(d => d.tareas)).forEach(t => console.log(linea(t)));
    }
  } else if (orden === 'nueva') {
    const r = await T.nueva({ titulo: a, fecha: b === 'sin' ? undefined : b });
    if (b === 'sin') await T.cambiar({ id: r.tarea.id, accion: 'fecha', valor: null });
    console.log('Apuntada: ' + linea({ ...r.tarea, fecha: b === 'sin' ? null : r.tarea.fecha }));
  } else if (['nombre', 'fecha', 'hecha', 'reabrir', 'quitar', 'recuperar'].includes(orden)) {
    if (orden === 'nombre') await cambiar('nombre', b);
    if (orden === 'fecha') await cambiar('fecha', b === 'sin' ? null : b);
    if (orden === 'hecha') await cambiar('hecha');
    if (orden === 'reabrir') await cambiar('deshacer-hecha');
    if (orden === 'quitar') await cambiar('archivar');
    if (orden === 'recuperar') await cambiar('desarchivar');
    console.log('Cambiado.');
  } else console.log("ver · nueva 'nombre' [AAAA-MM-DD|sin] · nombre <id> 'nuevo' · fecha <id> AAAA-MM-DD|sin · hecha|reabrir|quitar|recuperar <id>");
} catch (e) { console.error('✘ ' + e.message); process.exitCode = 1; }
