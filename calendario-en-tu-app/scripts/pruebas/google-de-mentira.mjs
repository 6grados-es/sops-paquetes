// Un Google inventado en 127.0.0.1 que contesta con la forma del de verdad, también cuando dice que no.
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';

export const EVENTOS = 'https://www.googleapis.com/auth/calendar.events';
export const LISTA = 'https://www.googleapis.com/auth/calendar.calendarlist.readonly';
export const SECRETA = 'https://calendar.google.com/calendar/ical/taller%40ejemplo.test/private-0123456789abcdef0123456789abcdef/basic.ics';
export const LLAVE = { web: { client_id: 'id-inventado.apps.googleusercontent.com', client_secret: 'GOCSPX-secreto-inventado', redirect_uris: [] } };
export const RENOVABLE = '1//permiso-duradero-inventado';

export async function googleFalso({ hoy } = {}) {
  const dia = n => { const d = new Date((hoy || new Date().toISOString().slice(0, 10)) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const cita = (id, summary, n, i, f, extra) => ({ id, iCalUID: id + '@ejemplo.test', status: 'confirmed', summary, start: { dateTime: `${dia(n)}T${i}:00+01:00` }, end: { dateTime: `${dia(n)}T${f}:00+01:00` }, organizer: { email: 'ana@ejemplo.test', self: true }, ...extra });
  const g = { visto: [], modo: {}, codigos: new Map(), alcance: EVENTOS + ' ' + LISTA,
    calendarios: [{ id: 'ana@ejemplo.test', summary: 'ana@ejemplo.test', summaryOverride: 'Ana', backgroundColor: '#4986e7', primary: true, selected: true, accessRole: 'owner' },
      { id: 'obras@ejemplo.test', summary: 'Obras', backgroundColor: '#16a765', selected: true, accessRole: 'owner' },
      { id: 'fiestas@ejemplo.test', summary: 'Festivos', backgroundColor: '#f83a22', accessRole: 'reader' }],
    eventos: { 'ana@ejemplo.test': [cita('e1', 'Visita a una obra', 0, '09:30', '10:30'), cita('e2', 'Presupuesto de la cocina', 0, '12:00', '13:00', { attendees: [{ email: 'luis@ejemplo.test' }] }),
        cita('ajena', 'Reunión de la comunidad', 1, '18:00', '19:00', { organizer: { email: 'otra@ejemplo.test', displayName: 'Otra persona' } }),
        cita('serie_20261224T150000Z', 'Llamada semanal', 0, '16:00', '16:30', { recurringEventId: 'serie' }),
        { id: 'dia', iCalUID: 'dia@x', summary: 'Inventario', start: { date: dia(1) }, end: { date: dia(2) }, organizer: { self: true } }],
      'obras@ejemplo.test': [cita('t1', 'Entrega de material', 0, '16:00', '17:00', { organizer: { email: 'obras@ejemplo.test', self: true } })],
      'fiestas@ejemplo.test': [{ id: 'f1', iCalUID: 'f1@x', summary: 'Festivo inventado', start: { date: dia(0) }, end: { date: dia(1) }, organizer: { email: 'fiestas@ejemplo.test' } }] } };
  const error = (code, reason, message, status) => [code, { error: { code, message, errors: [{ message, domain: 'global', reason }], status } }];
  g.servidor = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), p = u.pathname; let c = '';
    req.on('data', x => { c += x; }); req.on('end', () => {
      g.visto.push({ metodo: req.method, ruta: req.url, cuerpo: c, auth: req.headers.authorization || '' });
      const da = (s, x) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(s === 204 ? '' : JSON.stringify(x)); };
      if (p.startsWith('/calendar/ical/')) {
        if (g.modo.ical === 404 || !p.includes('private-0123456789abcdef')) return da(404, {});
        if (g.modo.ical === 'salto') { res.writeHead(302, { location: 'https://otro.ejemplo/' }); return res.end(); }
        if (g.modo.ical === 'web') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<html>Inicia sesión</html>'); }
        res.writeHead(200, { 'content-type': 'text/calendar' }); return res.end(fs.readFileSync(new URL('./calendarios/taller.ics', import.meta.url), 'utf8'));
      }
      if (p === '/auth') {
        const q = u.searchParams, code = 'codigo-' + g.codigos.size;
        g.codigos.set(code, { vuelta: q.get('redirect_uri'), reto: q.get('code_challenge') });
        res.writeHead(302, { location: q.get('redirect_uri') + '?' + new URLSearchParams(g.modo.niega ? { error: 'access_denied', state: q.get('state') } : { code, state: q.get('state') }) }); return res.end();
      }
      if (p === '/token') {
        const b = new URLSearchParams(c);
        if (b.get('client_id') !== LLAVE.web.client_id || b.get('client_secret') !== LLAVE.web.client_secret || g.modo.llaveMala) return da(401, { error: 'invalid_client', error_description: 'Unauthorized' });
        if (b.get('grant_type') === 'refresh_token') {
          if (b.get('refresh_token') !== RENOVABLE || g.modo.caducado) return da(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' });
          return da(200, { access_token: 'pase', expires_in: 3599, scope: g.alcance, token_type: 'Bearer' });
        }
        const i = g.codigos.get(b.get('code'));
        if (!i || i.vuelta !== b.get('redirect_uri') || crypto.createHash('sha256').update(b.get('code_verifier') || '').digest('base64url') !== i.reto) return da(400, { error: 'invalid_grant', error_description: 'Bad Request' });
        g.codigos.delete(b.get('code'));
        return da(200, { access_token: 'pase', refresh_token: RENOVABLE, expires_in: 3599, scope: g.alcance, token_type: 'Bearer' });
      }
      if (req.headers.authorization !== 'Bearer pase' || g.modo.sinPase) return da(...error(401, 'authError', 'Invalid Credentials', 'UNAUTHENTICATED'));
      if (g.modo.apagada) return da(...error(403, 'accessNotConfigured', 'Google Calendar API has not been used in project 123456 before or it is disabled.', 'PERMISSION_DENIED'));
      if (g.modo.sinCasilla) return da(...error(403, 'insufficientPermissions', 'Request had insufficient authentication scopes.', 'PERMISSION_DENIED'));
      if (g.modo.deprisa) return da(...error(403, 'rateLimitExceeded', 'Rate Limit Exceeded'));
      if (p === '/calendar/v3/users/me/calendarList') return da(200, { items: g.calendarios });
      const m = /^\/calendar\/v3\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/.exec(p);
      const lista = m && g.eventos[decodeURIComponent(m[1])];
      if (!lista) return da(...error(404, 'notFound', 'Not Found'));
      if (req.method === 'POST') { const n = { id: 'n' + g.visto.length, status: 'confirmed', organizer: { self: true }, ...JSON.parse(c) }; if (n.start.dateTime) for (const k of ['start', 'end']) n[k] = { ...n[k], dateTime: n[k].dateTime + '+01:00' }; lista.push(n); return da(200, n); }
      if (!m[2]) {
        const desde = Date.parse(u.searchParams.get('timeMin')), hasta = Date.parse(u.searchParams.get('timeMax'));
        if (!(hasta > desde)) return da(...error(400, 'timeRangeEmpty', 'The specified time range is empty.'));
        return da(200, { items: lista.filter(x => Date.parse(x.start.dateTime || x.start.date) < hasta && Date.parse(x.end.dateTime || x.end.date) > desde) });
      }
      const e = lista.find(x => x.id === decodeURIComponent(m[2]));
      if (!e) return da(...error(404, 'notFound', 'Not Found'));
      if (req.method === 'PATCH') { const n = JSON.parse(c); if (n.start?.dateTime) for (const k of ['start', 'end']) n[k] = { ...n[k], dateTime: n[k].dateTime + '+01:00' }; return da(200, Object.assign(e, n)); }
      if (req.method === 'DELETE') { lista.splice(lista.indexOf(e), 1); return da(204); }
      return da(200, e);
    });
  });
  await new Promise(ok => g.servidor.listen(0, '127.0.0.1', ok));
  g.url = 'http://127.0.0.1:' + g.servidor.address().port;
  return g;
}
