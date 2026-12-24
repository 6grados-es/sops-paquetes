# Aplicaciones que `poner.mjs` no monta del todo

`poner.mjs` monta solo Next.js, Nuxt, SvelteKit, Astro, Express y las de una sola página (React, Vue, Angular, Svelte) en Vercel o Netlify. En las demás deja la carpeta `medidor-uso/` y faltan **dos cosas**:

1. **La puerta.** `/api/uso`, GET y POST, tiene que llegar a `medidor-uso/`, sin iniciar sesión y antes que lo demás.
2. **La línea**, justo antes de `</body>` en la plantilla común a todas las páginas:

```html
<script src="/api/uso?medir" defer data-app></script>
```

Ajusta la ruta del `import` a donde esté cada archivo. Después, en este orden:

1. `poner.mjs "<carpeta>" --arranca`: ve que ya están las dos, arranca la aplicación y propone el mapa. Antes mira qué hace al encenderse (correos, base de datos); si no conviene, arráncala tú y usa `--url`.
2. `probar.mjs "<carpeta>"`. Si la aplicación no hace caso a `PORT` ni a `--port`, dile cómo se arranca: `--orden "npm run dev -- --port {puerto}"`.

## La puerta, según la aplicación

Hay dos formas de llamar al medidor. Si el marco trabaja con `Request` y `Response` de la web, `servidor.fetch(peticion)`. Si trabaja con los `req` y `res` de Node, `nodo(req, res)`.

**Hono**
```js
import servidor from './medidor-uso/servidor.mjs';
app.all('/api/uso', (c) => servidor.fetch(c.req.raw));
```

**Fastify**
```js
import nodo from './medidor-uso/nodo.mjs';
app.addContentTypeParser('*', { parseAs: 'buffer' }, (q, cuerpo, ok) => ok(null, cuerpo));  // si ya hay uno, sobra
app.all('/api/uso', (q, r) => { r.hijack(); q.raw.body = q.body; return nodo(q.raw, r.raw); });
```

**Koa**, antes de los demás `app.use`
```js
import nodo from './medidor-uso/nodo.mjs';
app.use(async (c, sigue) => { if (c.path !== '/api/uso') return sigue(); c.respond = false; await nodo(c.req, c.res); });
```

**NestJS**, en `main`, justo después de crear la aplicación
```js
const { default: nodo } = await import('./medidor-uso/nodo.mjs');
app.use('/api/uso', nodo);
```

**React Router (y Remix)**: archivo `app/routes/api.uso.js`; si el proyecto tiene `app/routes.ts`, añade ahí `route('api/uso', 'routes/api.uso.js')`. La línea va en `app/root`, antes de `</body>`.
```js
import servidor from '../../medidor-uso/servidor.mjs';
export const loader = ({ request }) => servidor.fetch(request);
export const action = ({ request }) => servidor.fetch(request);
```

**TanStack Start**: archivo `src/routes/api/uso.js`
```js
import { createFileRoute } from '@tanstack/react-router';
import servidor from '../../../medidor-uso/servidor.mjs';
const puerta = ({ request }) => servidor.fetch(request);
export const Route = createFileRoute('/api/uso')({ server: { handlers: { GET: puerta, POST: puerta } } });
```

**Una web sin servidor propio** (Next en modo `export`, Gatsby, Eleventy, Vite) publicada en Vercel o Netlify: la puerta es una función del alojamiento. En Vercel, `api/uso.mjs` en la raíz; en Netlify, `netlify/functions/uso.mjs`, que además lleva `export const config = { path: '/api/uso' };`.
```js
// api/uso.mjs (Vercel)
import servidor from '../medidor-uso/servidor.mjs';
export default { fetch: (peticion) => servidor.fetch(peticion) };
```
```js
// netlify/functions/uso.mjs (Netlify)
import servidor from '../../medidor-uso/servidor.mjs';
export default (peticion) => servidor.fetch(peticion);
export const config = { path: '/api/uso' };
```

**Una web en un alojamiento que solo sirve archivos** (GitHub Pages, un FTP): no hay dónde poner la puerta. Dilo; hay que pasarla antes a uno que ejecute código.

## El mapa cuando no se propone solo

`medidor-uso/mapa.mjs` trae ejemplos en sus comentarios. Mira el código de la portada y pon cada parte en `partes.bloques`, en el orden en que salen, con su `id`: el atributo `data-uso` si lo tiene; si no, su `id`; si no, su clase propia (no las de estilo). Lo más seguro es ponerle `data-uso="precios"` a cada parte.

## Si algo no sale

- **La puerta contesta con la portada o un 404:** otra ruta se la queda antes. Súbela por encima del comodín (`*`).
- **La puerta pide iniciar sesión:** deja pasar `/api/uso` en el guardia (`middleware`, `proxy`, `hooks`). El panel ya lleva su propia llave.
- **«Cannot find module … medidor-uso» al publicar:** el alojamiento no ha subido la carpeta. Si el servidor se compila a `dist/`, cópiala allí también.
- **El panel se abre sin estilos o la medición no sale en el navegador:** una política de contenido (`Content-Security-Policy`) bloquea los scripts propios: tiene que permitir `script-src 'self'` y `connect-src 'self'`.
