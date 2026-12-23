---
name: clonar-web
description: "Copia una web PROPIA (o con permiso escrito de su dueño) a otro dominio: estilos, textos, fotos y productos, con su base, en GitHub y Vercel, sin tocar la original ni el correo. Úsala siempre que digan «clona mi web», «copia mi tienda», «quiero mi web en otro dominio», «no tengo el código de mi web», «sácame mi web de ese proveedor» o «copia los textos e imágenes de mi web»."
---

# Clonar tu web

Copias una web en otro dominio en doce pasos. Trabaja tú. Pregunta solo lo que no puedas saber, todo junto y al principio. Trabajas en la carpeta de este chat; si no la ves o no puedes ejecutar órdenes en ella, para.

**Solo se copia una web propia o con permiso escrito de su dueño. Lo primero es preguntarlo.** Si la respuesta es no, o no está clara, no se descarga nada.

Si la persona solo quiere los textos y las fotos de su web, haz el paso 1 y entrégale `material/original/`.

El encargo entero (los huecos que hay que rellenar, el reparto del trabajo, lo que hay que tener instalado y los 12 pasos con su comprobación) está en `referencias/encargo.md`: léelo entero y síguelo. Su bloque «LA SKILL» (instalar esto) ya está hecho si estás leyendo esto: sáltalo.

Lo haces tú todo: instalas, lanzas las órdenes, abres las páginas y haces los clics, con el navegador de la persona o controlando su ordenador. La persona solo aprueba, inicia sesión, pone contraseña, huella o claves, paga, acepta condiciones y da el «sí» antes de publicar y antes de cambiar los DNS.

Si la persona solo quiere los textos y las fotos de su web, haz el paso 1 y entrégale `material/original/`.

## Los guiones que ahorran trabajo

`AQUI` es la carpeta de esta skill (cámbialo por su ruta, entre comillas). Los guiones comunes están al lado, en `AQUI/../comun-web/`. Valen igual en Mac y en Windows y piden Node 22 o más; los que abren el navegador piden además Playwright (si falta, el guion dice cómo instalarlo: hazlo tú). Si tu terminal no deja abrir puertos o el navegador, pide permiso: no des las capturas por hechas sin verlas.

**Paso 1.** Con el permiso ya confirmado, baja páginas, estilos, letras, fotos y textos. Solo lee; `material/original/inventario.json` dice qué hay en cada página.
```
node "AQUI/herramientas/copiar-web.mjs" [DIRECCIÓN] material/original --tengo-permiso
node "AQUI/../comun-web/herramientas/capturas.mjs" [DIRECCIÓN] --paginas /,/LISTADO,/UNA-FICHA --salida material/capturas/original
```

**Paso 8.** `PUBLIC` es la carpeta donde genera tu programa.
```
node "AQUI/../comun-web/herramientas/capturas.mjs" PUBLIC --paginas /,/LISTADO.html,/UNA-FICHA.html --salida material/capturas/copia
node "AQUI/herramientas/comparar.mjs" [DIRECCIÓN]/LISTADO PUBLIC/LISTADO.html --selector "EL-NOMBRE-DE-CADA-PRODUCTO" --comprar "EL-BOTÓN-DE-COMPRAR"
```

**Paso 9.** Antes del primer `git add`, deja fuera claves, `node_modules/`, `.vercel` y `material/`:
```
node "AQUI/../comun-web/herramientas/limpio.mjs" .
```
Si dice PARA, haz lo que pone y repítelo. Cuando diga «Limpio», `git add .` y lánzalo otra vez.
