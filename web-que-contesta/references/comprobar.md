# Antes de dar la web por buena

Léelo en el paso 5, antes de enseñar la web, y repásalo en los pasos 6 y 8 con la dirección ya publicada. Cada punto se mira de verdad: si no lo has podido mirar, va en «Lo que no he podido comprobar».

## 1 · Lo que dice la web

- Cada cifra, plazo, garantía y opinión está en `material/prometer.md` con la frase de donde sale. Lo que no está, sale como «XXX» o se quita.
- Cada escena abre con una duda dicha como la diría quien compra, la contesta ahí mismo y termina en el botón principal.
- En cada pantalla manda un solo botón principal y siempre dice lo mismo.
- La historia habla en primera persona y las fotos son las de la persona.
- No quedan textos de relleno ni notas para ti a la vista.

## 2 · Lo que se ve

Abre las hojas de `capturas.mjs` y míralas una a una a 1440, 1024, 768 y 390 px. Lee también `avisos.txt`: el guion solo caza errores de consola, páginas que no cargan, fotos rotas, desbordes de lado y la falta de `viewport`. Esto lo ves tú:

- Textos cortados, montados unos sobre otros o demasiado pequeños para leerlos en el móvil.
- La cabecera fija no tapa títulos ni botones.
- Fotos sin caja blanca alrededor, sin deformar y sin cortar lo importante.
- Cada dibujo con un dato mide lo que dice su cifra.
- Nada queda en blanco esperando una animación, tampoco con el movimiento reducido.

## 3 · Lo que se toca

- Pulsa todos los botones y enlaces. El principal lleva al destino que dio la persona: el número, el correo o la tienda correctos.
- Si hay buscador, pruébalo con una errata y con algo que no existe.
- Si hay formulario, envía una prueba y confirma con la persona que le ha llegado.
- Se puede recorrer con el tabulador y se ve dónde estás. Las fotos que informan llevan texto alternativo.

## 4 · Textos legales (España)

Enlázalos al pie, en todas las páginas. Los datos se los preguntas a la persona; lo que falte queda como «XXX». Dile que es una base y que la revise quien le lleve lo legal.

- **Aviso legal** (art. 10 de la LSSI): nombre o razón social, NIF, dirección, correo y otra forma de contacto directo. Si le toca: datos del registro, autorización administrativa o colegio profesional. Los precios, claros, diciendo si llevan impuestos y envío.
- **Privacidad** (art. 13 del RGPD), si la web recoge algún dato: quién responde, para qué y con qué base legal, quién más lo recibe, si sale de Europa, cuánto se guarda, qué derechos hay y que se puede reclamar ante la AEPD.
- **Cookies** (art. 22.2 de la LSSI): lo que no sea imprescindible para que la web funcione no se carga hasta que la persona acepta. Si no hay nada de eso, no pongas aviso.
- **Si se compra o contrata por internet** (Ley de consumidores): antes de pagar se ven el precio total, el plazo de entrega, cómo reclamar y el derecho a echarse atrás en 14 días naturales, o la excepción que se aplique.

## 5 · Antes de publicar

- `limpio.mjs` termina en «Limpio».
- Has mirado `git status`: no van claves, `material/` ni archivos que no sean de la web.

## 6 · Ya publicada

- Cada página responde 200, sin errores en la consola.
- `/material/prometer.md` da 404.
- Has repetido las capturas sobre la dirección publicada y has vuelto a pulsar el botón principal.
