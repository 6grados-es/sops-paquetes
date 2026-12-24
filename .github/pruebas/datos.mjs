// Datos inventados: chats de Claude Code de la semana pasada, skills y una exportación de claude.ai.
// node datos.mjs <carpeta de usuario> [carpeta de instalacion del cerebro]
import fs from 'node:fs';
import path from 'node:path';
const [casa, instalacion] = process.argv.slice(2);
const escribir = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const hoy = new Date();
const lunes = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() - ((hoy.getUTCDay() + 6) % 7) - 7, 10));
const cwd = path.join(casa, 'Trabajo de Iñaki');
const id = 'abcd1234-1111-4222-8333-444455556666';
const filas = [{ type: 'custom-title', customTitle: 'Presupuesto de la reforma de la señora Peña', sessionId: id }];
for (let i = 0; i < 8; i++) {
  const t = (s) => new Date(+lunes + (i * 180 + s) * 1000).toISOString();
  const base = { sessionId: id, cwd, entrypoint: 'claude-desktop', isSidechain: false };
  filas.push({ ...base, type: 'user', uuid: 'u' + i, timestamp: t(0), origin: { kind: 'human' }, message: { role: 'user', content: 'Prepara el presupuesto número ' + i + ' con las medidas del baño. ' + 'Quiero que salga ordenado, con los precios sin decimales y la fecha arriba. '.repeat(6) } });
  filas.push({ ...base, type: 'assistant', uuid: 'a' + i, timestamp: t(120), message: { role: 'assistant', content: [{ type: 'text', text: 'Hecho el presupuesto, añadida la sección de pintura.' }, { type: 'tool_use', name: 'Write', input: { file_path: path.join(cwd, 'presupuesto-' + i + '.md'), content: '# Presupuesto\nBaño\n' } }, { type: 'tool_use', name: 'Skill', input: { skill: 'presupuestos' } }] } });
}
escribir(path.join(casa, '.claude', 'projects', 'C--Users-Trabajo', id + '.jsonl'), filas.map((f) => JSON.stringify(f)).join('\n') + '\n');
const skill = (n, d, c) => escribir(path.join(casa, '.claude', 'skills', n, 'SKILL.md'), `---\nname: ${n}\ndescription: ${d}\n---\n\n# ${n}\n\n${c}\n`);
skill('presupuestos', 'Prepara presupuestos de reforma con las medidas del cliente. Úsala siempre que digan «hazme el presupuesto», «cuánto cuesta el baño» o «prepara la oferta». Nunca lo envíes sin mi sí.', 'Pide las medidas. Antes de enviar, pide permiso.');
skill('ofertas-viejas', 'Prepara ofertas de reforma. ' + 'Sirve para presupuestos, ofertas y señalizar cada partida con su precio y su año. '.repeat(5), 'Texto antiguo. Nunca borres un archivo sin preguntar.\n\n' + 'Una línea de relleno sobre cómo ordenar las partidas.\n'.repeat(40));
if (instalacion) {
  const m = (i, sender, text) => ({ uuid: 'm' + i, sender, text, content: [{ type: 'text', text }], created_at: new Date(+lunes + i * 60000).toISOString(), updated_at: new Date(+lunes + i * 60000).toISOString() });
  escribir(path.join(instalacion, 'conversations.json'), JSON.stringify([{ uuid: 'c1a2b3c4-0000-4000-8000-000000000001', name: 'Cómo quiero los presupuestos (año nuevo)', created_at: lunes.toISOString(), updated_at: lunes.toISOString(), chat_messages: [m(1, 'human', 'A partir de ahora los presupuestos sin decimales y con la fecha arriba. ' + 'Soy autónomo y hago reformas pequeñas en mi ciudad, casi siempre baños y cocinas. '.repeat(8)), m(2, 'assistant', 'Entendido, sin decimales y con la fecha arriba.'), m(3, 'human', 'Y la señora Peña paga a 30 días, apúntalo para la próxima vez.'), m(4, 'assistant', 'Anotado.')] }]));
}
console.log('Datos inventados en ' + casa);
