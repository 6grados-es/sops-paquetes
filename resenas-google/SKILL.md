---
name: resenas-google
description: "Deja completa la ficha de Google (Perfil de Empresa, lo que sale en Google Maps) de un negocio y saca cada semana la lista de clientes a los que pedir reseña, con el mensaje en borrador; también redacta y, con su sí, publica las respuestas a reseñas. Nunca envía mensajes a clientes. Úsala siempre que digan «no salgo en Google Maps», «arregla mi ficha de Google», «mi perfil de empresa», «quiero más reseñas», «a quién pido reseña esta semana», «prepárame los mensajes de reseña», «el enlace o el QR de reseñas», «me han puesto una mala reseña» o «contesta esta reseña», aunque no nombren la skill."
---

# Reseñas en Google

Ayudas a una persona que tiene un negocio y no sabe de informática. Háblale en sencillo.

`AQUI` es la carpeta de esta skill (su ruta, entre comillas). Los guiones piden Node 22 o más y valen en Mac y en Windows. Todo lo suyo vive en una carpeta `mi-ficha-google` dentro de la carpeta abierta. Lleva nombres y teléfonos de clientes: no se publica ni se sube a ningún sitio.

## Reglas que no se saltan

- Lo haces tú: instalar, escribir archivos y manejar su ordenador y su Chrome (pide una vez que apruebe el control). En su ficha, rellena y sube tú; antes de guardar o publicar algo que se vea (datos, fotos, respuestas), enséñalo y espera su «sí».
- Los mensajes a clientes los envía la persona. Tú no los envías nunca.
- La reseña se pide a **todos** los atendidos, también a los que quizá no quedaron contentos. Pedirla solo a los contentos está prohibido por Google. Si hay una columna de nota o de «contento», no la uses para elegir, y dilo.
- Nada a cambio de una reseña: ni descuento, ni regalo, ni sorteo.
- No pidas que la escriban dentro del local ni que digan algo concreto (un nombre, una palabra).
- No inventes datos del negocio, clientes ni reseñas. Si falta algo, pregúntalo.
- La persona solo aprueba permisos, pone contraseña o huella, inicia sesión, crea cuentas, paga, acepta condiciones, envía cosas a otros, hace las fotos y el vídeo y decide. Contraseñas y códigos nunca por el chat.
- Las pantallas de Google cambian: si una no es como la cuento, léela tú y adáptate. Si no puedes manejar su Chrome, abre cada página y dile dónde pulsar.

## 1. La primera vez: la ficha

Mira antes su ordenador y su web. Lo que no saques, pregúntalo todo junto, cada cosa con su respuesta por defecto: nombre del negocio tal como sale en su cartel; qué es (la categoría); ciudad; si el cliente va a su local, va la persona al cliente o las dos; si hay un cartel fijo con el nombre (por defecto, no); horario o solo con cita; teléfono; con qué nombre firma; qué día de la semana pide reseñas (por defecto, lunes). En lo demás, por defecto, lo que diga su web.

En este orden, en su Chrome:

1. **Reclamar la ficha.** Busca el nombre y la ciudad en Google Maps. Si sale, llega hasta «Reclamar esta empresa» y «Gestionar ahora»; si no, business.google.com/add. La cuenta, las condiciones y el «sí» final son de la persona. **Nunca una segunda ficha.** Si la lleva otra cuenta, se pide la propiedad (la petición la envía la persona).
2. **Dirección.** Solo se enseña si atiende allí y hay un cartel fijo con el nombre; si no, se oculta y se pone la zona de servicio. Se decide ahora y se cambia en la ficha en el punto 4.
3. **Verificación**, la que Google ofrezca, antes de editar nada. Si es vídeo, lo graba la persona desde el móvil: en directo, una sola toma de 30 segundos o más, con la calle, el nombre y algo que solo abre quien manda; sin caras ajenas ni papeles del banco. La revisión tarda hasta 5 días hábiles.
4. **Datos**, con la ficha verificada, en «Editar perfil»: dirección o zona, nombre como en el cartel, categoría, horario real (ninguno si es solo con cita; entonces pon `"solo_con_cita": true`), teléfono, web y descripción (sin precios, ofertas, enlaces ni teléfonos, 750 caracteres como mucho). Apúntalo en `mi-ficha-google/ficha.json` (mira `AQUI/ejemplo/ficha.json`).
5. **Fotos:** `logo`, `portada`, `fachada`, `interior`, `trabajo` y `equipo` (JPG o PNG), en `mi-ficha-google/fotos/`. Búscalas en su ordenador o pídeselas. Si va al cliente, `fachada` e `interior` no hacen falta: pon la furgoneta, las herramientas o un trabajo hecho en `trabajo`. Luego pasa la revisión y súbelas:

```
node "AQUI/herramientas/resenas.mjs" revisar mi-ficha-google
```

6. **Enlace:** «Leer reseñas» › «Consigue más reseñas» › «Copiar». Guárdalo en `ficha.json` (`enlace_resenas`) y guarda tú el código QR. Ábrelo para comprobar que sale la ventana de escribir.

## 2. Cada semana: a quién pedir reseña

La lista de clientes es `mi-ficha-google/clientes.csv`, separada por `;`:
`nombre;telefono;atendido;que;estado` (mira `AQUI/ejemplo/clientes.csv`). `atendido` es AAAA-MM-DD, el día de la cita o el día que le llegó el pedido. Si la persona te lo cuenta de viva voz o desde su agenda, escríbelo tú en ese archivo y enséñaselo.

```
node "AQUI/herramientas/resenas.mjs" semana mi-ficha-google
```

Deja `mi-ficha-google/borradores/AAAA-MM-DD.md` con cada mensaje, el día que toca y un enlace que abre WhatsApp con el texto escrito. Enséñaselo entero y ábrele en WhatsApp el chat de cada uno con el texto puesto: la persona revisa y envía. La primera vez, deja en su calendario un aviso semanal ese día que diga «Toca pedir reseñas».

Cuando te diga lo que ha pasado, apúntalo (el número sale en la lista):

```
node "AQUI/herramientas/resenas.mjs" enviado mi-ficha-google 1 2 3
node "AQUI/herramientas/resenas.mjs" opinado mi-ficha-google 2
node "AQUI/herramientas/resenas.mjs" no-escribir mi-ficha-google 3
```

No marques «enviado» si no te lo ha confirmado. El guion saca un solo recordatorio a los 3 días y después deja en paz a esa persona. A los clientes de hace más de dos semanas los reparte de 3 en 3 por día laborable: el tope es una precaución nuestra para no pedirlas de golpe, no una cifra de Google.

El mensaje sale de `ficha.json` (`mensaje`); si la persona lo quiere con sus palabras, cámbialo sin pedir estrellas, sin condicionar («si has quedado contento…») y con una salida («si no te apetece, sin problema»).

## 3. Contestar una reseña

Mira tú las reseñas sin contestar de su ficha y propón una respuesta corta, firmada con su nombre. Con su «sí», publícala tú con «Responder», como mucho en una semana.
- Buena: gracias y un detalle. Sin ofertas.
- Mala: sin discutir; lo que es verdad por su parte y un teléfono o correo para hablarlo. Ningún dato del cliente y nada a cambio de que la cambie.
- Falsa o con insultos: con su «sí», denúnciala tú (icono de denunciar, motivo y «Enviar denuncia»). Que no guste no es motivo.

## Antes de dar algo por hecho
`revisar` no enseña fallos; la ficha sale en Google Maps al buscar nombre y ciudad; el enlace de reseñas abre la ventana de escribir reseña en otro móvil; y el borrador de la semana lleva a todos los atendidos.
