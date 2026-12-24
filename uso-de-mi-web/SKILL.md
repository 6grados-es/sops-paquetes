---
name: uso-de-mi-web
description: Pone en la web o en la aplicación del usuario (páginas html, Next.js, React, Vue, Astro, Nuxt, SvelteKit, Express y otras de JavaScript) un medidor de uso y un panel privado que enseña qué partes de la portada miran, qué botones pulsan (también encima de la propia web, como mapa de calor), a qué hora entran, qué camino hacen y en qué paso se van antes de reservar, comprar o escribir; y cada mes ayuda a cambiar una sola cosa y comprobar si ha funcionado. Úsala siempre que digan «pon el medidor de uso», «ponlo en mi app», «integra el panel de uso en este proyecto», «quiero ver qué hacen en mi web», «por qué entran y no me escriben», «dónde se va la gente», «qué parte de mi web no ve nadie», «mejorar mi web», «abre el panel de mi web», «quiero un mapa de calor de mi web», «cuántos pulsan este botón», «quiero ver los ratones de la gente» o «cómo ha ido el cambio que hicimos», aunque no digan la palabra analítica. Para solo contar visitas y de dónde llegan basta medir-mi-web.
---

# Uso de mi web

Se lanza: cuando lo pide la persona; la rutina de cada mes, cuando quiera mirar cómo va.

La persona no sabe nada de informática. Háblale corto, en palabras de 11 años, y haz tú lo técnico. Lo que de verdad es suyo (iniciar sesión, aceptar condiciones, pagar, pegar la llave, decir «publica») se lo pides, con su página ya abierta, y esperas. Instalar, copiar y abrir páginas lo haces tú.

De serie no mira por dónde mueven el ratón. Puede hacerlo, apagado y con permiso de cada visita: «Ver los ratones», abajo. No lo enciendas por tu cuenta ni lo ofrezcas al instalar: solo si te lo pide.

## La rutina de cada mes (para esto sirve)
1. Abre su panel (`su web/uso`; en una aplicación, `su web/api/uso?panel`), «Ver 28 días», o lanza `node <esta skill>/scripts/informe.mjs "<carpeta>" https://<su web>` (`--hoy` para las de hoy).
2. Mira **el paso donde más gente se va** y la parte que casi nadie ve. Para verlo en su sitio, «Ver sobre la web» (abajo, «El mapa de calor»).
3. Cambiad **UNA sola cosa** (mira «Qué probar»). Dos a la vez y no sabréis cuál fue.
4. Apunta en `cambios-de-la-web.md`, en la carpeta de la web: la fecha, qué se cambió y las cifras de antes.
5. **Cuatro semanas después**, compara con «Elegir fechas»: los 28 días desde el cambio. El panel los pone frente a los 28 de antes.
6. Con menos de 30 visitas no saques conclusiones. Si el panel dice «puede ser casualidad», dilo así y no lo vendas como mejora.

Qué probar, según dónde se vayan:
- Se van en la primera pantalla: que se entienda qué haces y para quién, y que el botón se vea sin bajar.
- Casi nadie llega a una parte importante: súbela.
- Muchos tocan algo que no hace nada: haz que lo haga o que no parezca un botón.
- Abren la página de reservar y no terminan: pide menos datos.

## El mapa de calor: la web con las cifras encima
En el panel, botón **«Ver sobre la web»**. Se abre su web de verdad y se recorre como siempre; al pasar de página salen las cifras de esa página.
- **«Ver qué pulsan»:** cada botón lleva sus clics y qué parte de las visitas que vieron la página lo pulsó («54 · 15 %»). Más rojo, más clics. Al tocar la cifra sale su detalle.
- **«Ver dónde se paran»:** cada parte lleva los segundos que se quedan y cuántos llegan.
- «Ver móvil» y «Ver ordenador» van por separado: son dos páginas distintas.
- Con menos de 30 visitas de esa página salen los clics y ningún porcentaje.
- Si el mismo enlace sale varias veces en la misma parte, comparten la cifra y pone «entre 4».

Solo lo ve quien ha entrado con la llave. Con él abierto no se cuenta nada y no se envía nada: ni formularios ni pagos. Si sale en blanco, la web prohíbe que la abran dentro de otra página: en `vercel.json`, `X-Frame-Options: SAMEORIGIN` (y, con `Content-Security-Policy`, `frame-ancestors 'self'`). En una aplicación va en su configuración de cabeceras (`next.config`, `nuxt.config`, helmet…). `probar.mjs` lo avisa.

## Ver los ratones (apagado de serie)
Encima de la web se ven los ratones de todas las visitas a la vez, como si hubieran entrado en el mismo momento, cada uno con su hora de entrada. En el móvil se ve un dedo, y se le ve arrastrar. Cuando una visita se va, su ratón se pone rojo y se deshace. Muévete libre o elige uno y la página le sigue. Para enseñárselo sin encender nada: el panel con `?ejemplo` (`&ejemplo` en una aplicación), «Ver los ratones».

**Aquí ya no son solo totales.** Se guarda el camino de cada visita: 30 días, el ratón en ordenador y el dedo en móvil, solo en la portada (`partes.pagina` del mapa) y solo de quien dice que sí a un aviso que lo cuenta. Sin nombre ni IP. Un número al azar une los trozos de una visita: se guarda con el camino, se borra con él y el panel no lo enseña.

Para encenderlo, si te lo pide, en este orden:
1. Léele el párrafo de arriba y dile que **antes lo tiene que leer su abogado**. Si no lo ha leído, no sigas.
2. Añade a su página de privacidad el segundo texto de `referencias/privacidad.md`, con su botón. La portada tiene que enlazar esa página: sin enlace, el aviso no sale.
3. Los dos interruptores: `npx vercel@latest env add USO_RATON production` y `npx vercel@latest env add USO_RECORRIDO production`, los dos con el valor `si`. Con uno solo no se pregunta ni se guarda nada.
4. `probar.mjs` y, con su sí, publicar. Entra en la portada con un ordenador o un móvil que no haya abierto el panel, di que sí, muévete y sal: en «Ver los ratones», «Ver hoy», sale el tuyo.

Para apagarlo, quita uno de los dos (`npx vercel@latest env rm USO_RECORRIDO production`) y publica: deja de preguntar, de guardar y de enseñarse. Lo guardado se borra solo a los 30 días. Las visitas de antes de encenderlo no se pueden recuperar.

## Ponerlo por primera vez
1. **Mira la carpeta.** Vale el código de cualquier web o aplicación de JavaScript; `poner.mjs` reconoce cuál es y elige cómo montarlo:

   | Lo que hay | Cómo se monta | Panel | Mapa |
   |---|---|---|---|
   | Páginas `.html` en Vercel | copia los archivos y pone una línea en cada página | `/uso` | `api/_uso-mapa.mjs` |
   | Next.js, Nuxt, SvelteKit, Astro, Express; React, Vue, Angular o Svelte con Vite, en Vercel o Netlify | carpeta `medidor-uso/`, la puerta `/api/uso` y una línea en la plantilla común | `/api/uso?panel` | `medidor-uso/mapa.mjs` |
   | Remix, Hono, Fastify, Koa, NestJS, otras | deja la carpeta y te dice las dos cosas que faltan: `referencias/aplicaciones.md` | `/api/uso?panel` | `medidor-uso/mapa.mjs` |

   WordPress, Wix, Shopify, PHP, Django o Rails: no vale; dilo y no toques nada. En una aplicación, lo que cambia de estos pasos está justo debajo.
2. **Pregunta** «¿La web es de tu negocio?» (solo si está en Vercel). Si lo es, Vercel gratis (Hobby) no vale: sus condiciones lo limitan a uso personal. El plan Pro cuesta 20 US$ al mes por persona y lo contrata él en vercel.com. No sigas sin que lo sepa. Si no ves dónde se publica (no hay `.vercel/` ni nada de otro alojamiento), pregúntaselo en la misma pregunta.
3. **Programas:** `node --version` (22 o más). Si falta, instálalo tú: Mac, `brew install node` o, sin Homebrew, el instalador de https://nodejs.org (la contraseña del ordenador la pone él); Windows, `winget install OpenJS.NodeJS.LTS`, y si lo bloquea, el ZIP de la misma página. Luego `npx vercel@latest login` y `npx vercel@latest link` en la carpeta de la web: el inicio de sesión lo hace él en el navegador. Si ya tiene `.vercel/`, no hace falta.
4. **Ponlo:** `node <esta skill>/scripts/poner.mjs "<carpeta>"`. Lee lo que escribe: cada «OJO» es algo que arreglas tú antes de seguir.
5. **Repasa el mapa** (`api/_uso-mapa.mjs` o `medidor-uso/mapa.mjs`), que es lo único que se cambia: los nombres de las partes y botones con palabras suyas, el paso de en medio del camino y qué cuenta como «lo conseguido» (grupo `final`: de serie, pulsar WhatsApp, teléfono o correo, o enviar un formulario). Si su botón de reservar o pagar lleva a otra web, añade `destino:>esa-web.com` al grupo `final`. Si es un botón de su propia página, que avise él al terminar (`(window.uso = window.uso || []).push("cita")`) y pon `cita` en `hechos` y `hecho:cita` en `final`. Mira de paso que esos botones hagan algo de verdad: un WhatsApp con un número de mentira o un botón que no lleva a ningún sitio explica solo por qué nadie escribe, y eso se dice antes que nada. Enséñale en dos líneas qué has puesto.
6. **Pruébalo aquí:** `node <esta skill>/scripts/probar.mjs "<carpeta>"`. Todo tiene que salir BIEN. Abre un puerto en este ordenador: si falla con «listen EPERM», es la caja de seguridad de Claude; lánzalo fuera de ella (le pasa igual a `poner.mjs`, que además puede tardar unos minutos callado mientras arranca una aplicación). Para enseñarle ya cómo es el panel, sin publicar: la misma orden con `--abierta` y abre la dirección que da, con `/uso?ejemplo` o `/api/uso?panel&ejemplo`.
7. **El almacén.** Si ya puso medir-mi-web, ya lo tiene: salta al 8. Si no, en la carpeta de la web:
   `npx vercel@latest integration add upstash/upstash-kv --billing-plan free --meta primaryRegion=fra1 --no-env-pull`
   La primera vez se para y da una dirección para aceptar las condiciones: las lee y las acepta él, no tú. Luego repite la orden.
8. **La llave** a Vercel, sin enseñarla (si ya está subida de medir-mi-web, sobra): `node <esta skill>/scripts/llave.mjs subir "<carpeta>"`.
9. **El texto de privacidad.** Añade a su página de privacidad el de `referencias/privacidad.md` (créala si no existe y enlázala al pie), con sus huecos rellenos. Puedes dejarlo puesto en este ordenador; antes de publicar lo lee él y le cuentas el aviso legal de abajo. Si la web es de salud, abogados, religión o algo así de delicado, saber qué página se mira ya dice algo de la persona: que lo vea su abogado sí o sí.
10. **Publica solo con su sí:** `npx vercel@latest --prod`. Si publica subiendo a GitHub, se publica así. Después, `https://<su web>/.medir-llave`, `/.env.local` y `/CLAUDE.md` no tienen que enseñar nada.
11. **Comprueba de verdad:** que abra la web desde un móvil que no haya entrado en el panel, pulse el botón de WhatsApp y cierre. `informe.mjs ... --hoy` tiene que decir 1 visita y 1 contacto.
12. **Que entre en el panel** (`su web/uso` o `su web/api/uso?panel`). Cópiala tú sin enseñarla con `node <esta skill>/scripts/llave.mjs copiar "<carpeta>"`, ábrele el panel y que él solo la pegue. No la escribas en el chat, en la página ni en la dirección. Enséñale el botón «Ver sobre la web». Para verlo antes de tener visitas: `su web/uso?ejemplo` o `su web/api/uso?panel&ejemplo`.
13. Dile que abra `su web/?no-contar` en sus otros aparatos para no contarse.

## En una aplicación: lo que cambia
- **Se lanza igual.** `poner.mjs` arranca la aplicación un momento en este ordenador para ver la portada ya pintada, propone el mapa y la apaga. Tiene que tener sus dependencias instaladas (`npm install`). No duplica nada si lo repites.
- **Si no arranca sola**, dice por qué. Dos salidas: `--orden "npm run dev -- --port {puerto}"` con la orden buena, o arráncala tú y usa `--url http://localhost:3000`. Un servidor de Express no lo arranca por su cuenta, porque puede hacer cosas de verdad al encenderse (enviar correos, escribir en la base): míralo y, si no pasa nada, `--arranca`. `probar.mjs` entiende `--orden`.
- **Si arrancarla pide claves** que no están en este ordenador, no las busques: `--sin-arrancar` y rellena tú las partes del mapa mirando el código de la portada.
- **Las partes que cambian de nombre al publicar** o no tienen: `poner.mjs` dice cuáles. Ponles `data-uso="precios"` en su etiqueta y vuelve a lanzarlo borrando antes el mapa.
- **Las pantallas** con parte variable salen juntas: `/bici/12` y `/bici/40` son `bici/*`. Cambiar de pantalla sin recargar también cuenta.
- **Revisa el cambio** con `git status` y `git diff`: solo tiene que haber la carpeta `medidor-uso/`, la puerta `/api/uso`, una línea en la plantilla, `.gitignore` y, en las de una sola página, `public/uso-medir.js`; además, los `data-uso` que hayas puesto tú. Next puede crear un `AGENTS.md` al arrancar: si antes no estaba, bórralo. Si tiene orden de construir (`npm run build`), pásala también.
- **Si no está en Vercel** (Netlify, Railway, un servidor propio), los pasos 3, 7, 8 y 10 cambian. Díselo a `poner.mjs` si es Netlify (`--donde netlify`): sin un `netlify.toml` no lo sabe. El almacén lo crea él en https://console.upstash.com (Redis, plan gratis, región de Europa) y en su alojamiento pone tres variables: `KV_REST_API_URL`, `KV_REST_API_TOKEN` y `LLAVE_INFORME`. Los valores los pega él: los dos primeros los copia de Upstash; el tercero se lo dejas en el portapapeles con `llave.mjs copiar`. Publicar es como lo haga ya (casi siempre, subir a GitHub). En Netlify, arrastrar la carpeta `dist` a su web no vale: no se lleva la puerta `/api/uso`.
- **Los ratones**, si los pide, se encienden con las mismas dos variables, `USO_RATON` y `USO_RECORRIDO`.

## Después de cambiar la web
Si añades páginas, partes o botones, lanza `poner.mjs` otra vez (no pisa el mapa), añade lo nuevo al mapa y publica. Hasta entonces sale como «otra» u «otro». No cambies el `id` de una parte que ya existe: perdería su historia.

Si mueves una parte de sitio, pon `partes.bloques` del mapa en el mismo orden que la portada: «el salto más grande» se calcula con ese orden. `probar.mjs` da MAL hasta que cuadran.

## Aviso legal (cuéntalo con palabras llanas, sin quitar nada)
No hay que prometer que «no hace falta aviso». La guía de la AEPD de enero de 2024 sobre cookies de medición (https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf) deja medir sin pedir permiso, por página y sumado por día, cosas como el tiempo, cuánto se baja, los clics y la página desde la que se llega, siempre informando; y dice que lo que pase de su lista necesita permiso. Esta medición va más allá en el detalle por trozo de página, la hora a la que entran, los pasos del camino por visita y de dónde venía quien acaba escribiendo. Que lo confirme con quien le lleve lo legal antes de publicar. «Ver los ratones» no entra en esa lista: guarda el camino de cada visita, necesita el sí de cada una y que un abogado lo lea antes de encenderlo. No es asesoría legal.

## Gasto
El almacén (Upstash, plan gratis) da 500.000 órdenes al mes (https://upstash.com/pricing/redis, comprobado el 23-12-2026). Cada envío cuesta 3 órdenes (5 el primero del día) y una visita suele hacer entre 2 y 8 envíos: caben **unas 20.000 visitas al mes**, o más. Si además tiene medir-mi-web, comparten el tope: unas 15.000. Abrir el panel gasta unas decenas de órdenes. Con los ratones encendidos, cada envío de quien dijo que sí cuesta 3 más. Se guardan como mucho 1.000 envíos al día y se enseñan las 60 últimas visitas.

## Lo que no hace
- No cuenta personas, cuenta visitas. Tampoco enseña el recorrido de una visita de una página a otra: solo parejas de páginas sumadas. «Ver los ratones» enseña el de la portada, si se enciende.
- «Pulsó para escribir» no es «escribió».
- Alguien con malas intenciones puede inflar las cifras.
- El mapa de calor enseña qué se pulsa y dónde se paran, no el punto exacto. Va sobre la web de hoy: si has quitado un botón, sus clics de antes no salen encima.
- En una aplicación con inicio de sesión no sabe quién es cada uno: suma a todos.
