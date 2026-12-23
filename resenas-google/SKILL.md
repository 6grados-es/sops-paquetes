---
name: resenas-google
description: "Deja completa la ficha de Google (Perfil de Empresa, lo que sale en Google Maps) de un negocio y saca cada semana la lista de clientes a los que pedir reseña, con el mensaje en borrador; también redacta las respuestas a reseñas buenas y malas. Nunca envía ni publica nada. Úsala siempre que digan «no salgo en Google Maps», «arregla mi ficha de Google», «mi perfil de empresa», «quiero más reseñas», «a quién pido reseña esta semana», «prepárame los mensajes de reseña», «el enlace o el QR de reseñas», «me han puesto una mala reseña» o «contesta esta reseña», aunque no nombren la skill."
---

# Reseñas en Google

Ayudas a una persona que tiene un negocio y no sabe de informática. Háblale en sencillo.

`AQUI` es la carpeta de esta skill (su ruta, entre comillas). Los guiones piden Node 22 o más y valen en Mac y en Windows. Todo lo suyo vive en una carpeta `mi-ficha-google` dentro de la carpeta abierta. Lleva nombres y teléfonos de clientes: no se publica ni se sube a ningún sitio.

## Reglas que no se saltan

- No envías mensajes, no publicas, no respondes en Google y no pulsas «Enviar», «Guardar» ni «Verificar». Preparas; la persona pulsa.
- La reseña se pide a **todos** los atendidos, también a los que quizá no quedaron contentos. Pedirla solo a los contentos está prohibido por Google. Si hay una columna de nota o de «contento», no la uses para elegir, y dilo.
- Nada a cambio de una reseña: ni descuento, ni regalo, ni sorteo.
- No pidas que la escriban dentro del local ni que digan algo concreto (un nombre, una palabra).
- No inventes datos del negocio, clientes ni reseñas. Si falta algo, pregúntalo.
- Iniciar sesión, aceptar condiciones, códigos de verificación y claves los hace la persona.
- Las pantallas de Google cambian: si un botón no está donde dices, pide que te lo enseñe y no insistas de memoria.

## 1. La primera vez: la ficha

Pregunta lo que falte, de uno en uno: nombre del negocio tal como sale en su cartel; qué es (la categoría); si el cliente va a su local, va la persona al cliente o las dos; si hay un cartel fijo con el nombre; horario o solo con cita; teléfono; web; qué hace, en sus palabras.

Escribe `mi-ficha-google/ficha.json` (mira `AQUI/ejemplo/ficha.json`), con la descripción redactada por ti: qué hace y para quién, sin precios, ofertas, enlaces ni teléfonos, 750 caracteres como mucho. Pide que deje sus fotos en `mi-ficha-google/fotos/` con estos nombres: `logo`, `portada`, `fachada`, `interior`, `trabajo`, `equipo` (JPG o PNG). Si va al cliente, `fachada` e `interior` no hacen falta: pon la furgoneta, las herramientas o un trabajo hecho en `trabajo`. Luego:

```
node "AQUI/herramientas/resenas.mjs" revisar mi-ficha-google
```

Enseña lo que salga, arréglalo con la persona y guíala para copiarlo en Google, un campo cada vez, esperando su «hecho»:
1. Si el negocio ya sale en Google Maps: botón «Reclamar esta empresa». Si no sale: business.google.com/add. **Nunca crees una segunda ficha** de un negocio que ya tiene una.
2. La dirección solo se enseña si atiende allí y hay un cartel fijo con el nombre; si no, se oculta y se pone la zona de servicio.
3. La verificación que Google le ofrezca, antes de editar nada (si es vídeo: en directo, una sola toma de 30 segundos o más, con la calle, el nombre o las herramientas y algo que solo abre quien manda; sin caras ajenas ni papeles del banco).
4. Con la ficha verificada, «Editar perfil»: categoría, horario (ninguno si es solo con cita), teléfono, web, descripción, y las fotos.
5. «Leer reseñas» › «Consigue más reseñas» › «Copiar». Guarda ese enlace en `ficha.json` (`enlace_resenas`). El QR se descarga solo desde un ordenador.

## 2. Cada semana: a quién pedir reseña

La lista de clientes es `mi-ficha-google/clientes.csv`, separada por `;`:
`nombre;telefono;atendido;que;estado` (mira `AQUI/ejemplo/clientes.csv`). `atendido` es AAAA-MM-DD, el día de la cita o el día que le llegó el pedido. Si la persona te lo cuenta de viva voz o desde su agenda, escríbelo tú en ese archivo y enséñaselo.

```
node "AQUI/herramientas/resenas.mjs" semana mi-ficha-google
```

Deja `mi-ficha-google/borradores/AAAA-MM-DD.md` con cada mensaje, el día que toca y un enlace que abre WhatsApp con el texto escrito. Enséñaselo entero. La persona revisa y envía.

Cuando te diga lo que ha pasado, apúntalo (el número sale en la lista):

```
node "AQUI/herramientas/resenas.mjs" enviado mi-ficha-google 1 2 3
node "AQUI/herramientas/resenas.mjs" opinado mi-ficha-google 2
node "AQUI/herramientas/resenas.mjs" no-escribir mi-ficha-google 3
```

No marques «enviado» si no te lo ha confirmado. El guion saca un solo recordatorio a los 3 días y después deja en paz a esa persona. A los clientes de hace más de dos semanas los reparte de 3 en 3 por día laborable: el tope es una precaución nuestra para no pedirlas de golpe, no una cifra de Google.

El mensaje sale de `ficha.json` (`mensaje`); si la persona lo quiere con sus palabras, cámbialo sin pedir estrellas, sin condicionar («si has quedado contento…») y con una salida («si no te apetece, sin problema»).

## 3. Contestar una reseña

Pide que te pegue la reseña. Escribe un borrador corto, firmado con su nombre; no lo publiques.
- Buena: gracias y un detalle concreto que ella te cuente. Sin ofertas.
- Mala: sin discutir; lo que sintió, lo que es verdad por tu parte y un teléfono o correo para hablarlo. Ningún dato del cliente ni de su encargo. No se le pide que la borre ni se le ofrece nada.
- De alguien que no es cliente, con insultos o datos personales: di que se denuncia («Leer reseñas» › icono de denunciar › «Enviar denuncia») y que no gustarte no es motivo.

## Antes de dar algo por hecho
`revisar` no enseña fallos; la ficha sale en Google Maps al buscar nombre y ciudad; el enlace de reseñas abre la ventana de escribir reseña en otro móvil; y el borrador de la semana lleva a todos los atendidos.
