---
name: carta-semanal
description: Escribe la carta semanal (newsletter) de la persona con su propia voz y maneja su panel local «mi-carta» - lista con permisos, bajas, bienvenida, pruebas, envío desde su Gmail y conexión con Google. Úsala siempre que digan «escribe mi carta de esta semana», «mi newsletter», «abre mi panel de la carta», «importa mi lista», «mándame la carta solo a mí», «envía la carta a mi lista», «la bienvenida», «da de baja a…», «conecta mi cuenta de Google» o quieran mandar un correo a su lista, aunque no digan la palabra newsletter.
---

# Carta semanal

El programa está en `~/mi-carta/app`. Las órdenes: `node ~/mi-carta/app/carta.mjs` (sin nada, las lista). El panel: `node ~/mi-carta/app/carta.mjs panel --abrir`, en segundo plano. En PowerShell escribe `"$HOME\mi-carta\app\carta.mjs"`, porque ahí `~` no siempre se entiende. Empieza siempre por `estado`: dice si es práctica o está conectado y da la dirección del formulario de alta. En práctica nada sale, tampoco `enviar`. Conectado, todas las órdenes leen y escriben en su Google: las altas y bajas del formulario ya salen, no hay que sincronizar.

## Escribir la carta

La carta funciona porque suena a la persona y le pasó de verdad. Una carta con datos inventados le quema la confianza de su lista.

1. **Su voz.** Lee `~/mi-carta/datos/voz.md`. Si no existe, pide dos o tres textos suyos (correos, mensajes largos) o que te cuente la semana hablando, y apunta ahí cómo habla: cómo saluda y se despide, largo de las frases, palabras que usa y las que no diría nunca. Cada corrección suya va a ese archivo.
2. **Cuatro datos:** qué pasó (historia), qué enseña, qué pide (una sola cosa) y su nombre. Lo que falte, pregúntalo; no lo rellenes.
3. **Cuatro partes:** historia corta, un consejo en 3 a 5 pasos, una sola petición y la baja (el pie lo pone el programa: no lo escribas). De 100 a 400 palabras, `Hola {nombre},` al principio.
4. **Repaso:** cada cifra, caso o nombre tiene que haberlo dicho la persona. Si habla de un cliente, sin datos que lo identifiquen salvo que tenga su permiso. En salud, dinero o leyes, sin promesas.
5. Guárdala en un archivo de texto sin formato (primera línea, el asunto; un enlace es la dirección entera, `https://…`; el único comodín es `{nombre}`) y `borrador-carta <archivo>`. Enséñale la carta entera y los avisos. Para corregirla, `borrador-carta <archivo> --id <número>` (sin `--id` sale una carta nueva); lo que había queda en `~/mi-carta/datos/anteriores`.

## Enviar

- Antes, `probar <id>`: llega solo a su dirección de prueba. Que mire en el móvil el asunto, los enlaces y el pie.
- `enviar <id>` sin `--si` solo dice a cuántas personas iría. Díselo y **espera su sí en el chat a ese número**. Solo entonces, la orden tal cual la dio, con `--si` y `--sello`: el sello ata el sí a esa carta y a esa lista, así que si algo cambia no sale y hay que volver a preguntar. Un sí de otra semana, o «prepáralo», no vale: un correo enviado no se puede recoger.
- Si `estado` muestra envíos EN DUDA, que mire «Enviados» antes de repetir nada: en Inicio del panel pulsa «Sí salió» o «No salió: enviar». Si no lo sabe, se queda como está.
- `parar <id>` corta una carta que está saliendo; volver a `enviar` sigue con quien falta.
- Si cuenta que alguien respondió «baja», `baja <correo>` en el momento.
- Si alguien de baja le pide volver, `volver <correo> "cómo y cuándo"`: queda «Sin permiso» y que se apunte otra vez en el formulario. Ni el formulario ni importar deshacen una baja solos, porque cualquiera puede escribir un correo ajeno.

## La lista

`importar <archivo.csv>`; columnas `email,nombre,permiso,fecha,prueba,cliente` (separadas por coma o punto y coma; `permiso` y `cliente`: sí o vacío; `fecha`: AAAA-MM-DD; `prueba`: frase que dice cómo dijo que sí). Si sus columnas son otras, conviértelas a una copia sin inventar permisos ni fechas: sin prueba se queda «Sin permiso», y así debe ser. No propongas escribir a esas personas para pedirles permiso: en España ese correo también puede ser publicidad no pedida. Usa `--clientes-avisados` solo si confirma que, al apuntar sus datos, les ofreció negarse a recibir correos.

## Casilla, bienvenida, baja y pie

Vienen hechos. La casilla del formulario es aparte, opcional y sin marcar; su texto sale de «quién escribe» y «tus servicios». Se guardan en Inicio o con `ajustes <archivo.json>`, con las claves `remite`, `servicios`, `prueba` (su correo de prueba), `privacidad`, `pie` y `tope_dia`; solo las que cambien. No la hagas obligatoria ni la marques: un permiso así no sirve.

La bienvenida nace apagada; `bienvenida` sin nada enseña la que hay, y sus huecos son lo que va entre corchetes. Rellena sus huecos con la persona y guárdala con `bienvenida <archivo>` (primera línea, el asunto); luego `probar bienvenida`, y enciéndela cuando haya visto la prueba y la baja funcione.

`ejemplo --si` rehace la práctica y quita lo que haya metido en ella: pide su sí antes.

## Conectar Google y firmar el dominio

Lee `references/conectar.md`.
