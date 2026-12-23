---
name: uso-de-mi-web
description: Pone en la web del usuario un medidor de uso y un panel privado en su-web/uso que enseña qué partes de la portada miran, qué botones pulsan (también encima de la propia web, como mapa de calor), a qué hora entran, qué camino hacen y en qué paso se van antes de reservar, comprar o escribir; y cada mes ayuda a cambiar una sola cosa y comprobar si ha funcionado. Úsala siempre que digan «pon el medidor de uso», «quiero ver qué hacen en mi web», «por qué entran y no me escriben», «dónde se va la gente», «qué parte de mi web no ve nadie», «mejorar mi web», «abre el panel de mi web», «quiero un mapa de calor de mi web», «cuántos pulsan este botón», «quiero ver los ratones de la gente» o «cómo ha ido el cambio que hicimos», aunque no digan la palabra analítica. Para solo contar visitas y de dónde llegan basta medir-mi-web.
---

# Uso de mi web

La persona no sabe nada de informática. Háblale corto, en palabras de 11 años, y haz tú lo técnico. Lo que de verdad es suyo (iniciar sesión, aceptar condiciones, pagar, pegar la llave, decir «publica») se lo pides, con su página ya abierta, y esperas. Instalar, copiar y abrir páginas lo haces tú.

De serie no mira por dónde mueven el ratón. Puede hacerlo, apagado y con permiso de cada visita: «Ver los ratones», abajo. No lo enciendas por tu cuenta ni lo ofrezcas al instalar: solo si te lo pide.

## La rutina de cada mes (para esto sirve)
1. Abre `su web/uso`, «Ver 28 días», o lanza `node <esta skill>/scripts/informe.mjs "<carpeta>" https://<su web>` (`--hoy` para las de hoy).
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

Solo lo ve quien ha entrado con la llave. Con él abierto no se cuenta nada y no se envía nada: ni formularios ni pagos. Si sale en blanco, la web prohíbe que la abran dentro de otra página: en `vercel.json`, `X-Frame-Options: SAMEORIGIN` (y, con `Content-Security-Policy`, `frame-ancestors 'self'`). `probar.mjs` lo avisa si está en `vercel.json`.

## Ver los ratones (apagado de serie)
Encima de la web se ven los ratones de todas las visitas a la vez, como si hubieran entrado en el mismo momento, cada uno con su hora de entrada. Se mueve libre o elige uno y la página le sigue. Para enseñárselo sin encender nada: `su web/uso?ejemplo`, «Ver los ratones».

**Aquí ya no son solo totales.** Se guarda el camino de cada visita: 30 días, solo en ordenador, solo en la portada (`partes.pagina` del mapa) y solo de quien dice que sí a un aviso que lo cuenta. Sin nombre ni IP, con un número al azar que se pierde al cerrar la página.

Para encenderlo, si te lo pide, en este orden:
1. Léele el párrafo de arriba y dile que **antes lo tiene que leer su abogado**. Si no lo ha leído, no sigas.
2. Añade a su página de privacidad el segundo texto de `referencias/privacidad.md`, con su botón. La portada tiene que enlazar esa página: sin enlace, el aviso no sale.
3. Los dos interruptores: `npx vercel@latest env add USO_RATON production` y `npx vercel@latest env add USO_RECORRIDO production`, los dos con el valor `si`. Con uno solo no se pregunta ni se guarda nada.
4. `probar.mjs` y, con su sí, publicar. Entra en la portada con un ordenador que no haya abierto el panel, di que sí, mueve el ratón y sal: en «Ver los ratones», «Ver hoy», sale el tuyo.

Para apagarlo, quita uno de los dos (`npx vercel@latest env rm USO_RECORRIDO production`) y publica: deja de preguntar, de guardar y de enseñarse. Lo guardado se borra solo a los 30 días. Las visitas de antes de encenderlo no se pueden recuperar.

## Ponerlo por primera vez
1. **Mira la carpeta.** Tiene que ser la de su web, de páginas `.html`, publicada en Vercel. WordPress, Wix, Shopify, Next.js u otra que se genere al publicar: esto no vale; dilo y no toques nada.
2. **Pregunta** «¿La web es de tu negocio?». Si lo es, Vercel gratis (Hobby) no vale: sus condiciones lo limitan a uso personal. El plan Pro cuesta 20 US$ al mes por persona y lo contrata él en vercel.com. No sigas sin que lo sepa.
3. **Programas:** `node --version` (22 o más). Si falta, instálalo tú: Mac, `brew install node` o, sin Homebrew, el instalador de https://nodejs.org (la contraseña del ordenador la pone él); Windows, `winget install OpenJS.NodeJS.LTS`, y si lo bloquea, el ZIP de la misma página. Luego `npx vercel@latest login` y `npx vercel@latest link` en la carpeta de la web: el inicio de sesión lo hace él en el navegador. Si ya tiene `.vercel/`, no hace falta.
4. **Ponlo:** `node <esta skill>/scripts/poner.mjs "<carpeta>"`.
5. **Repasa el mapa** `api/_uso-mapa.mjs`, que es lo único que se cambia: los nombres de las partes y botones con palabras suyas, el paso de en medio del camino y qué cuenta como «lo conseguido» (grupo `final`: de serie, pulsar WhatsApp, teléfono o correo, o enviar un formulario). Si su botón de reservar o pagar lleva a otra web, añade `destino:>esa-web.com` al grupo `final`. Enséñale en dos líneas qué has puesto.
6. **Pruébalo aquí:** `node <esta skill>/scripts/probar.mjs "<carpeta>"`. Todo tiene que salir BIEN. Abre un puerto en este ordenador: si falla con «listen EPERM», es la caja de seguridad de Claude; lánzalo fuera de ella.
7. **El almacén.** Si ya puso medir-mi-web, ya lo tiene: salta al 9. Si no, en la carpeta de la web:
   `npx vercel@latest integration add upstash/upstash-kv --billing-plan free --meta primaryRegion=fra1 --no-env-pull`
   La primera vez se para y da una dirección para aceptar las condiciones: las lee y las acepta él, no tú. Luego repite la orden.
8. **La llave** a Vercel, sin enseñarla. En Mac y en Windows: `node <esta skill>/scripts/llave.mjs subir "<carpeta>"`.
9. **El texto de privacidad.** Añade a su página de privacidad el de `referencias/privacidad.md` (créala si no existe y enlázala al pie). Enséñaselo antes y léele el aviso legal de abajo.
10. **Publica solo con su sí:** `npx vercel@latest --prod`. Después, `https://<su web>/.medir-llave`, `/.env.local` y `/CLAUDE.md` tienen que dar 404.
11. **Comprueba de verdad:** que abra la web desde un móvil que no haya entrado en el panel, pulse el botón de WhatsApp y cierre. `informe.mjs ... --hoy` tiene que decir 1 visita y 1 contacto.
12. **Que entre en el panel:** `su web/uso`. Cópiala tú sin enseñarla con `node <esta skill>/scripts/llave.mjs copiar "<carpeta>"`, ábrele el panel y que él solo la pegue. No la escribas en el chat, en la página ni en la dirección. Enséñale el botón «Ver sobre la web». Para verlo antes de tener visitas: `su web/uso?ejemplo`.
13. Dile que abra `su web/?no-contar` en sus otros aparatos para no contarse.

## Después de cambiar la web
Si añades páginas, partes o botones, lanza `poner.mjs` otra vez (no pisa el mapa), añade lo nuevo al mapa y publica. Hasta entonces sale como «otra» u «otro». No cambies el `id` de una parte que ya existe: perdería su historia.

Si mueves una parte de sitio, pon `partes.bloques` del mapa en el mismo orden que la portada: «el salto más grande» se calcula con ese orden. `probar.mjs` da MAL hasta que cuadran.

## Aviso legal (dilo tal cual, no lo suavices)
No prometas que «no hace falta aviso». La guía de la AEPD de enero de 2024 sobre cookies de medición (https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf) deja medir sin pedir permiso, por página y sumado por día, cosas como el tiempo, cuánto se baja, los clics y la página desde la que se llega, siempre informando; y dice que lo que pase de su lista necesita permiso. Esta medición va más allá en el detalle por trozo de página, la hora a la que entran, los pasos del camino por visita y de dónde venía quien acaba escribiendo. Que lo confirme con quien le lleve lo legal antes de publicar. «Ver los ratones» no entra en esa lista: guarda el camino de cada visita, necesita el sí de cada una y que un abogado lo lea antes de encenderlo. No es asesoría legal.

## Gasto
El almacén (Upstash, plan gratis) da 500.000 órdenes al mes (https://upstash.com/pricing/redis, comprobado el 23-12-2026). Cada envío cuesta 3 órdenes (5 el primero del día) y una visita suele hacer entre 2 y 8 envíos: caben **unas 20.000 visitas al mes**, o más. Si además tiene medir-mi-web, comparten el tope: unas 15.000. Abrir el panel gasta unas decenas de órdenes. Con los ratones encendidos, cada envío de quien dijo que sí cuesta 3 más. Se guardan como mucho 1.000 envíos al día y se enseñan las 60 últimas visitas.

## Lo que no hace
- No cuenta personas, cuenta visitas. Tampoco enseña el recorrido de una visita de una página a otra: solo parejas de páginas sumadas. «Ver los ratones» enseña el de la portada, si se enciende.
- «Pulsó para escribir» no es «escribió».
- Alguien con malas intenciones puede inflar las cifras.
- El mapa de calor enseña qué se pulsa y dónde se paran, no el punto exacto. Va sobre la web de hoy: si has quitado un botón, sus clics de antes no salen encima.
- En webs que cambian de pantalla sin cargar otra página solo cuenta la primera.
