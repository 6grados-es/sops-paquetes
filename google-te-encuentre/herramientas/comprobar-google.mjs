// ¿Puede Google leer tu web? Mira la carpeta del código o la web ya publicada. No cambia nada.
//
//   En la carpeta:  node comprobar-google.mjs <carpeta que se publica> --direccion https://tudominio.es [--privadas admin,firma.html,api]
//   Ya publicada:   node comprobar-google.mjs https://tudominio.es
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : undefined; };
const destino = args[0];
if (!destino || destino.startsWith('--')) { console.error('Uso: node comprobar-google.mjs <carpeta|dirección> [--direccion https://tudominio.es] [--privadas a,b]'); process.exit(2); }
const online = /^https?:\/\//.test(destino);
const buena = (online ? destino : opt('direccion') || '').replace(/\/+$/, '');
const privadas = ['admin', 'api', 'firma', 'acceso', 'login', 'panel', 'plantillas', 'material', 'node_modules', ...(opt('privadas') || '').split(',').filter(Boolean)];
const esPrivada = ruta => ruta.split('/').some(t => privadas.includes(t.replace(/\.html$/, '')));
const fallos = [], avisos = [];
const limpia = u => { try { return decodeURI(u).replace(/\/index\.html$/, '/').replace(/\/$/, ''); } catch { return u; } };
const atributo = (html, etiqueta, clave, valor, quiero) => {
  for (const t of html.match(new RegExp(`<${etiqueta}\\b[^>]*>`, 'gi')) || []) {
    const at = Object.fromEntries([...t.matchAll(/([\w-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)].map(m => [m[1].toLowerCase(), m[3] ?? m[4]]));
    if ((at[clave] || '').toLowerCase() === valor) return at[quiero] || '';
  }
  return '';
};
const lee = html => {
  const sin = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, '');
  return {
    titulo: (sin.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').trim(),
    descripcion: atributo(sin, 'meta', 'name', 'description', 'content').trim(),
    canonica: atributo(sin, 'link', 'rel', 'canonical', 'href'),
    robots: atributo(sin, 'meta', 'name', 'robots', 'content') || atributo(sin, 'meta', 'name', 'googlebot', 'content'),
    idioma: sin.match(/<html\b[^>]*\blang\s*=\s*["']([^"']*)/i)?.[1] || '',
    enlaces: [...sin.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#?]+)/gi)].map(m => m[1]),
  };
};

let mapa = null, robots = null;
const paginas = [];
if (online) {
  const pide = async (u, extra) => { try { return await fetch(u, extra); } catch (e) { return { status: 0, headers: new Headers(), text: async () => '', error: e.cause?.code || e.message }; } };
  const rm = await pide(buena + '/sitemap.xml', { redirect: 'manual' });
  if (rm.status === 200) mapa = await rm.text(); else fallos.push(`sitemap.xml responde ${rm.status || rm.error}`);
  const rr = await pide(buena + '/robots.txt', { redirect: 'manual' });
  if (rr.status === 200) robots = await rr.text(); else fallos.push(`robots.txt responde ${rr.status || rr.error}`);
  const urls = mapa ? [...mapa.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1]) : [buena + '/'];
  for (const url of urls) {
    const r = await pide(url, { redirect: 'manual' });
    if (r.status !== 200) { fallos.push(`${url} ${mapa ? 'está en el mapa y ' : ''}responde ${r.status || r.error}${r.status >= 300 && r.status < 400 ? ' (redirige: pon la dirección final)' : ''}`); continue; }
    paginas.push({ ruta: url, url, noindexCabecera: /noindex/i.test(r.headers.get('x-robots-tag') || ''), ...lee(await r.text()) });
  }
  // La otra dirección (con www o sin www) tiene que saltar a la buena.
  const u = new URL(buena);
  if (!/^(localhost|127\.)/.test(u.hostname)) {
    const otra = `${u.protocol}//${u.hostname.startsWith('www.') ? u.hostname.slice(4) : 'www.' + u.hostname}/`;
    const r = await pide(otra, { redirect: 'manual' });
    const va = r.headers.get('location') || '';
    if ([301, 308].includes(r.status) && limpia(va).startsWith(limpia(buena))) console.log(`La otra dirección (${otra}) salta a la buena.`);
    else fallos.push(`la otra dirección (${otra}) ${r.status ? `responde ${r.status}` : `no responde (${r.error})`} y tendría que saltar a ${buena} con una redirección permanente`);
  }
} else {
  const raiz = resolve(destino);
  if (!buena) avisos.push('sin --direccion no puedo comprobar el mapa ni las canónicas contra tu dirección buena');
  const recorre = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') || ['node_modules', 'material'].includes(e.name) ? [] : e.isDirectory() ? recorre(join(d, e.name)) : e.name.toLowerCase().endsWith('.html') ? [join(d, e.name)] : []);
  const cabeceras = existsSync(join(raiz, 'vercel.json')) ? readFileSync(join(raiz, 'vercel.json'), 'utf8') : '';
  const sinExt = /"cleanUrls"\s*:\s*true/.test(cabeceras);
  if (/x-robots-tag/i.test(cabeceras) && /noindex/i.test(cabeceras)) fallos.push('vercel.json manda la cabecera X-Robots-Tag: noindex');
  const todas = recorre(raiz).map(f => relative(raiz, f).split(sep).join('/'));
  const fuera = todas.filter(esPrivada);
  if (fuera.length) console.log(`Privadas (no van al mapa): ${fuera.join(', ')}`);
  if (existsSync(join(raiz, 'robots.txt'))) {
    const cerradas = [...readFileSync(join(raiz, 'robots.txt'), 'utf8').matchAll(/^\s*disallow:\s*(\/\S*)/gim)].map(m => m[1]);
    fuera.filter(r => !cerradas.some(c => ('/' + r).startsWith(c))).forEach(r => fallos.push(`robots.txt no deja fuera ${r}, que es privada`));
  }
  for (const ruta of todas.filter(r => !esPrivada(r))) {
    let via = ruta.replace(/(^|\/)index\.html$/, '$1');
    if (sinExt) via = via.replace(/\.html$/, '');
    paginas.push({ ruta, url: buena ? `${buena}/${encodeURI(via)}` : '', ...lee(readFileSync(join(raiz, ruta), 'utf8')) });
  }
  if (existsSync(join(raiz, 'sitemap.xml'))) mapa = readFileSync(join(raiz, 'sitemap.xml'), 'utf8'); else fallos.push('no hay sitemap.xml');
  if (existsSync(join(raiz, 'robots.txt'))) robots = readFileSync(join(raiz, 'robots.txt'), 'utf8'); else fallos.push('no hay robots.txt');
  for (const p of paginas) {
    const enlazada = p.ruta === 'index.html' || paginas.some(q => q !== p && q.enlaces.some(h => { if (/^[a-z]+:/i.test(h) && !(buena && h.startsWith(buena))) return false; const base = 'http://x/' + q.ruta; const dest = new URL(buena && h.startsWith(buena) ? h.slice(buena.length) || '/' : h, base).pathname.slice(1); const d = decodeURI(dest); return d === p.ruta || d + '.html' === p.ruta || (d.replace(/\/$/, '') + '/index.html').replace(/^\//, '') === p.ruta; }));
    if (!enlazada) avisos.push(`${p.ruta}: ninguna otra página pública la enlaza. ¿Es pública o privada?`);
  }
}

console.log(`\nPáginas públicas (${paginas.length}):`);
for (const p of paginas) {
  console.log(`- ${p.ruta}\n    título: ${p.titulo || '(no tiene)'}\n    descripción: ${p.descripcion || '(no tiene)'}`);
  if (!p.titulo) fallos.push(`${p.ruta}: sin título`);
  if (!p.descripcion) fallos.push(`${p.ruta}: sin descripción`);
  if (!/^es(-|$)/i.test(p.idioma)) fallos.push(`${p.ruta}: el idioma dice «${p.idioma || 'nada'}» y tiene que ser «es»`);
  if (/noindex/i.test(p.robots) || p.noindexCabecera) fallos.push(`${p.ruta}: lleva noindex (Google no la apunta)`);
  if (!p.canonica) fallos.push(`${p.ruta}: sin canónica`);
  else if (p.url && limpia(p.canonica) !== limpia(p.url)) fallos.push(`${p.ruta}: su canónica es ${p.canonica} y debería ser ${p.url}`);
}
for (const [campo, nombre] of [['titulo', 'título'], ['descripcion', 'descripción']]) {
  const vistos = {};
  paginas.forEach(p => p[campo] && (vistos[p[campo]] ||= []).push(p.ruta));
  Object.entries(vistos).filter(([, r]) => r.length > 1).forEach(([v, r]) => fallos.push(`${nombre} repetido «${v}»: ${r.join(', ')}`));
}
if (mapa && buena) {
  const enMapa = [...mapa.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1]);
  enMapa.filter(u => !u.startsWith(buena + '/') && u !== buena).forEach(u => fallos.push(`el mapa lleva ${u}, que no es de la dirección buena`));
  enMapa.filter(u => esPrivada(new URL(u).pathname.slice(1))).forEach(u => fallos.push(`el mapa lleva una privada: ${u}`));
  if (!online) paginas.filter(p => !enMapa.some(u => limpia(u) === limpia(p.url))).forEach(p => fallos.push(`${p.ruta}: no está en el mapa`));
  if (!online) enMapa.filter(u => !paginas.some(p => limpia(u) === limpia(p.url))).forEach(u => fallos.push(`el mapa lleva ${u} y no hay ninguna página pública con esa dirección`));
  if (/<(priority|changefreq)>/.test(mapa)) avisos.push('el mapa lleva priority o changefreq: se pueden quitar');
}
if (robots !== null) {
  if (/^\s*disallow:\s*\/\s*$/im.test(robots)) fallos.push('robots.txt lleva «Disallow: /»: cierra toda la web a Google');
  if (!/^\s*sitemap:\s*https?:\/\//im.test(robots)) fallos.push('robots.txt no nombra el mapa con su dirección completa');
}
if (avisos.length) console.log(`\nPara mirar:\n- ${avisos.join('\n- ')}`);
console.log(fallos.length ? `\nFALLOS (${fallos.length}):\n- ${fallos.join('\n- ')}` : '\nTodo lo que mira este guion está bien.');
process.exit(fallos.length ? 1 : 0);
