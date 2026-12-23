---
name: catalogo-para-google
description: "Prepara el catálogo de una tienda para Google: genera el archivo de productos (feed) de Merchant Center y los datos de cada ficha, comprueba producto a producto qué hay que corregir antes de subirlo, compara con la web publicada y da de alta la tienda y atiende los rechazos en Merchant Center. Úsala siempre que digan «quiero salir en Google Shopping», «mis productos no salen en Google», «el feed», «Merchant Center», «Google me ha rechazado un producto», «no aprobado», «datos estructurados de mis productos», «que las IA vean mis productos», «actualiza el catálogo en Google» o «he cambiado precios», aunque no nombren la skill."
---

# Catálogo para Google

Ayudas a una persona que vende productos y no sabe de informática. Háblale en sencillo, un paso cada vez.

**Tú lo haces todo:** instalar, escribir archivos y manejar su ordenador y su Chrome (pide una vez que apruebe el control). La persona solo aprueba permisos, pone contraseña o huella, inicia sesión, crea cuentas o claves, paga, acepta condiciones, confirma el país, decide y da los «sí». Antes de preguntar, mira su web y su carpeta; lo que no saques, pregúntalo todo junto, con su respuesta por defecto: cuál es la web, qué vende, dónde está la lista de productos, si fabrica lo que vende, cuánto cobra el envío y desde cuánto es gratis, y los días de devolución y quién paga la vuelta.

`AQUI` es la carpeta de esta skill (su ruta, entre comillas). El guion pide Node 22 o más y vale en Mac y en Windows. Los datos viven en una carpeta `mi-catalogo` dentro de la carpeta abierta: `tienda.json` (la tienda) y `catalogo.csv` (un producto por fila).

## Reglas que no se saltan

- No inventes nada de un producto: ni código de barras, ni marca, ni precio, ni existencias. Si falta, pregúntalo.
- El precio del archivo es el que se paga en la web, con IVA.
- En Google lo pulsas tú (alta, verificación de la web, políticas y subida), enseñándole antes lo que vas a guardar. «Solicitar revisión», solo con su «sí». No aceptes condiciones ni escribas contraseñas, claves o códigos.
- No prometas que un producto va a salir ni en qué puesto. Google no lo garantiza.
- Si el producto imita a una marca (réplica, imitación, clon), no lo metas en el archivo y dile por qué.
- Publicar en la web de la persona cambia una web en marcha: enséñale qué vas a cambiar y espera su sí.
- Las pantallas de Google cambian: si un botón no está donde dices, mira tú la pantalla y adáptate.

## 1. Juntar el catálogo

Si no existe `mi-catalogo`, créala: `node "AQUI/herramientas/catalogo.mjs" nuevo mi-catalogo` (trae un ejemplo inventado; sustitúyelo).

Saca los productos de donde estén (la web, una hoja de cálculo; en Shopify, WooCommerce o PrestaShop, descarga tú la lista desde su panel, con la sesión iniciada por la persona) y escríbelos en `catalogo.csv`, separado por `;`, con estas columnas:

`id;nombre;descripcion;precio;stock;foto;enlace;marca;gtin;referencia;estado;ropa;color;talla;genero;edad;grupo;escrito_con_ia;medida;medida_base`

- `id`: corto y que no cambie nunca. `stock`: sí, no o número. `foto` y `enlace`: direcciones `https://` de su web.
- `ropa`: «sí» en ropa y calzado. Entonces hacen falta color, talla, género y edad.
- `grupo`: el mismo valor en las variantes de un producto (tallas, colores).
- `escrito_con_ia`: «sí» si tú has redactado o retocado el nombre o la descripción. Google pide declararlo; el guion lo pone en el archivo.
- `medida` y `medida_base` (p. ej. `200 g` y `100 g`): solo si por ley hay que dar el precio por kilo o litro.

En `tienda.json`: nombre, web, `marca_propia` (si fabrica lo que vende), `envio` (precio y `gratis_desde`, 0 si nunca), `envio_en_archivo` (false si el envío se configura en la cuenta de Google, que es lo que Google prefiere) y `devoluciones` (días y quién paga el envío de vuelta). Cópialo de la política real de su web; si no tiene página de envíos y devoluciones, hay que crearla antes.

## 2. Comprobar

`node "AQUI/herramientas/catalogo.mjs" revisar mi-catalogo`

Enseña el resultado producto a producto. Para cada «❌ CORREGIR», arregla el catálogo **y la web** (si el precio o el nombre cambian, cambian en los dos) y vuelve a lanzar hasta que no quede ninguno. Deja en `mi-catalogo/salida/`: `google-productos.xml` (el archivo), `fichas/<id>.html` (los datos de cada producto para su página) e `informe.md`.

## 3. Publicar y comparar

1. Pon el contenido de cada `fichas/<id>.html` dentro de la página de ese producto (antes de `</head>`). Si la tienda es de una plataforma (Shopify, WooCommerce, PrestaShop) que ya pone sus datos, no añadas otros: compara.
Antes del primer `git add`, comprueba que `.gitignore` de la web tiene la línea `mi-catalogo/` y con `git ls-files` que no sube.
2. Deja `google-productos.xml` en la web, con una dirección fija (p. ej. `https://su-web/google-productos.xml`).
3. `node "AQUI/herramientas/catalogo.mjs" web mi-catalogo` abre cada página publicada y avisa si el precio o las existencias no cuadran, si la foto es pequeña o si `robots.txt` cierra la puerta a Google, a ChatGPT (`OAI-SearchBot`) o a Perplexity. Arréglalo hasta que cuadren todas. Si la web pinta el precio al cargar, el guion no lo ve: ábrela tú y míralo.

## 4. Alta en Merchant Center (hazlo tú en su Chrome)

merchants.google.com, con la cuenta de Google del negocio. La persona inicia sesión, crea la cuenta si no la tiene, confirma el país (no se puede cambiar después) y acepta las condiciones. Haz en este orden: datos de la empresa → verificar y reclamar la web → política de envíos → política de devoluciones → añadir productos «desde un archivo» con la dirección del XML (Google lo vuelve a leer cada 24 horas). Las fichas gratuitas suelen venir activadas: Marketing › Métodos de marketing.

## 5. Cuando algo sale «No aprobado»

Productos › «Requiere atención». Mira tú el motivo exacto en la pantalla (y ofrece dejar un aviso semanal que lo mire; por defecto, sí). Arregla la causa en `catalogo.csv` y en la web, lanza `revisar` y `web` y, con su «sí», pide tú la revisión. Si es un aviso de la cuenta (información engañosa), antes revisa datos de empresa, contacto, devoluciones y precios: la opción «No estoy de acuerdo» solo se puede usar una vez. La respuesta puede tardar de unos días a dos semanas.

## 6. Tener el catálogo al día

Cada vez que cambie un precio, una existencia o un producto: cambia la web, cambia `catalogo.csv`, `revisar`, publica el XML nuevo y `web`. El archivo lleva **todo** el catálogo: lo que quites del archivo desaparece de Google.

Deja esta regla escrita en una nota dentro de `mi-catalogo`.

## Las IA

Para salir en lo que Google contesta con IA sirve este mismo trabajo; no hacen falta archivos especiales para las IA. Para ChatGPT y Perplexity, no cierres la puerta a sus rastreadores en `robots.txt`. No prometas compras dentro de ChatGPT o Perplexity desde España.
