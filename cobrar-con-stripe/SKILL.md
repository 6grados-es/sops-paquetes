---
name: cobrar-con-stripe
description: Pone el cobro con tarjeta en una web que ya existe, con la página de pago de Stripe, el aviso (webhook) firmado y su prueba sin cobrar. Úsala siempre que alguien quiera cobrar en su web, poner un botón de «comprar» o «pagar», montar Stripe o un checkout, recibir el aviso de un pago, o cuando Stripe cobra pero el pedido no aparece o el webhook da «400» o «firma», aunque no diga «Stripe». No sirve para montar una tienda entera con cesta y panel de pedidos (para eso, la plantilla de tienda) ni para mandar un enlace de pago suelto. Úsala también cuando el encargo del SOP «cobrar con tarjeta» la pida como base.
---

# Cobrar con tarjeta en una web que ya existe

El cliente pulsa «Comprar» en la web, paga en la página de Stripe (la tarjeta nunca pasa por la web) y Stripe avisa al
servidor de que ha pagado. Habla en palabras sencillas y en español.

**Primero mira de dónde viene.** Si la persona trae el encargo del SOP de cobrar con tarjeta, esta skill es su base y donde digan cosas distintas (cesta, panel, rutas, variables, guion de claves) manda el encargo.
**Si no lo trae, mira si es esto lo que hace falta.** Si quiere cesta, pedidos guardados, albarán y un panel, no lo montes a
mano: usa la plantilla `https://github.com/6grados-es/tienda-plantilla` y sigue su `INSTALAR.md`.
Si solo quiere cobrar una vez a alguien, un enlace de pago de Stripe (*Payment Links*) basta y no hay que programar.

## Reglas que no se saltan
- **Nunca pidas que peguen una clave en el chat**, ni la leas, ni la escribas en un archivo del repo. Las pone la
  persona en su terminal (`scripts/poner-claves.mjs`) o en la web de su alojamiento. Si pegan una, di que la borren en
  Stripe y creen otra.
- **El precio lo pone el servidor.** El navegador solo manda qué producto y cuántos. Si el precio viene del navegador,
  cualquiera compra a un céntimo.
- **Recorta los espacios del secreto del webhook.** Un salto de línea al final tumba la firma: Stripe cobra y el pedido
  no se guarda.
- **Prueba con la clave restringida** (`rk_test_…`), no con la completa: así el permiso que falte sale antes de vender.
- En Windows, las variables se mandan a Vercel con el guion (en UTF-8). A mano, PowerShell añade saltos de línea.
- Pon el `.vercelignore` **antes** de publicar la primera vez, para no subir `.env` ni datos.
- No publiques, ni pases a la clave real, sin que la persona lo diga.

## Pasos
1. **Mira la web**: qué tecnología usa, dónde se publica y si tiene funciones de servidor. Sin servidor (solo HTML en
   un alojamiento que no ejecuta código) no se puede recibir el aviso: propón Vercel o un Payment Link.
2. **Pregunta** qué se vende, a cuánto, si hay envío y qué tiene que pasar al pagar (correo, apuntarlo, nada).
3. **Copia las plantillas** a la web (están hechas para funciones de Vercel; en otra tecnología, respeta las mismas
   reglas):
   - `plantillas/pagar.mjs` → `api/pagar.mjs`
   - `plantillas/pagado.mjs` → `api/pagado.mjs`
   - `plantillas/catalogo.mjs` → `api/_catalogo.mjs` (aquí van los precios, en céntimos)
   - `plantillas/al-pagar.mjs` → `api/_al-pagar.mjs` (qué pasa con cada pago y con cada devolución)
   - `plantillas/vercelignore` → `.vercelignore`, en la carpeta desde la que se publica
4. **El botón**:
   ```js
   const r = await fetch('/api/pagar', { method: 'POST', body: JSON.stringify({ items: [{ id: 'mi-producto', cantidad: 1 }] }) });
   const { url } = await r.json();
   if (url) location.href = url;
   ```
5. **Prueba sin Stripe** (no necesita claves): `node <ruta de esta skill>/scripts/probar.mjs <carpeta api de la web>`.
   Tiene que acabar en `TODO BIEN`. Una prueba que ya has visto fallar y arreglas vale más que una que no has mirado.
6. **En Stripe, modo prueba** (las pantallas las llevas tú en su navegador y rellenas lo que no es secreto; la persona inicia sesión, crea y copia las claves y las pega):
   - clave restringida con escritura en **Checkout Sessions** y en **Refunds** (devoluciones), y nada más;
   - webhook a `https://<dominio>/api/pagado` con `checkout.session.completed`,
     `checkout.session.async_payment_succeeded` y `charge.refunded`;
   - `vercel link` y `node <ruta>/scripts/poner-claves.mjs`; la variable `SITIO` (`https://<dominio>`) no es secreta;
   - publicar.
7. **Compra de prueba** con `4242 4242 4242 4242`, fecha futura y cualquier CVC. En Stripe, *Webhooks*, la respuesta
   tiene que ser `200`.
8. **Para cobrar de verdad**: clave real, webhook real (su `whsec_` es otro), publicar, comprar algo barato, devolverlo.

## Si algo falla
| Pasa | Causa |
|---|---|
| El aviso responde `400` | El `whsec_` no es el de ese webhook (prueba y real son distintos) o se pegó mal. Vuelve a ponerlo con el guion y publica. |
| `502` al comprar | A la clave restringida le falta un permiso, o no está puesta. El registro del alojamiento dice cuál. |
| Cambié una variable y sigue igual | Falta volver a publicar. |
| El pago de prueba no sale en Stripe | Estás mirando el modo real. |

Las devoluciones llegan a `alDevolver`, en el mismo archivo. `GET /api/pagar` dice en qué modo está el cobro: sin
variables (`false`), `prueba`, `oculta` (clave real sin `CESTA=abierta`) o `todos`. Es solo información: el botón del
paso 4 no la consulta; si quieres esconderlo hasta abrir, haz que la pregunte antes de enseñarse.

Lo que se apunta en `_al-pagar.mjs` puede llegar **dos veces** (Stripe repite el aviso): usa el id del pago para no
duplicar. Si tu código falla, deja que salte el error: así Stripe lo reintenta. Mientras no apuntes nada, los pagos
solo se ven en el panel de Stripe.
