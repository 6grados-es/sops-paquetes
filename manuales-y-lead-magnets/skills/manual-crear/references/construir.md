# Cómo se construye el manual

`C` es la carpeta de esta skill. Lo que usa Chrome va fuera del sandbox. El mismo HTML da la web y, al final, el PDF.

1. **El HTML**, `manual.html`, enlaza `marca.css` (colores, tipografías y papel A4: lo único común) y lleva en su `<style>` su propia forma. Cada página es un `<div class="pag">` de 210 × 297 mm, con su pie en `<div class="pie">` acabado en el número. `sin-chequeo` (portada y cierre a sangre) la libra de la comprobación de márgenes. Si es largo, genera el HTML desde datos con un `construir.py`.
2. **Nada se escribe dos veces.** Los títulos de los pasos salen de una sola lista (en la barra de pasos, «PASO 1»; días de la semana, solo si se hace en días distintos), y los números los pone `python3 $C/scripts/rellenar.py manual.html`:
   - `data-ancla="paso-2"` en la `.pag`, y `<a data-pag="paso-2"></a>` donde vaya su número.
   - `<ul data-lista="indice"></ul>`, el índice. `<ul data-lista="comprobar"></ul>`, la lista para marcar, de `comprobar.json`.
   - `data-cuenta`, para «cinco pasos» y parecidos.
3. **Las piezas** de `assets/piezas/` se copian con sus comentarios `<!-- pieza:… -->` y se rellenan sus `{{HUECOS}}`. `python3 $C/scripts/piezas.py iguales manual.html` dice cuáles se han cambiado.
4. **Los dibujos** van en SVG, en `dibujos/`, con `<!--SVG:nombre-->` y `python3 $C/scripts/incrustar.py manual.html` (deja `manual.final.html`). Trazo irregular, tinta y color de acento en lo que manda. Antes de dibujar de cero, mira el catálogo (`diagramas.py muestra <carpeta>`): `python3 $C/scripts/diagramas.py <tipo> <datos.json>` los hace con tus datos, a lo ancho de la página.
5. **Cada pieza visual lleva `data-pieza`**: `emoji`, `antes-despues`, `mockup`, `dibujo`, `flujo`, `secuencia`, `arquitectura`, `estados`, `arbol`, `linea-tiempo`, `carriles`, `grafica`, `codigo`, `foto`, `captura` o `framework`. La primera de la página es la principal. Las capturas, con una clase que contenga `cap`.
6. **Las capturas**, con Playwright sobre una copia local con datos inventados. El «antes» sale del git sin tocar el repositorio: `git -C <repo> archive <commit> <carpeta> | tar -x -C <temporal>`; nunca `checkout`, `reset` ni `stash`, porque hay otros trabajando ahí. Lo que identifica a alguien se cambia por algo inventado antes de capturar, nunca se tapa (R09).
7. **El encargo** va entero en `encargo.txt`, en la carpeta, y en la página se copia de ahí.
8. **La web:** `python3 $C/scripts/web.py <carpeta> --sin-pdf`. El PDF no se imprime hasta `vuelta.py --exportar`; si ahí Chrome dice «Printing failed», cambia en 1 px el tamaño del emoji de la última página que tocaste.
9. **El gemelo**, `<id>.md`, es lo que copia el botón «Para Claude»: `python3 $C/scripts/gemelo.py manual.final.html <id>.md --titulo "…"`.
10. **La vista**, `vista-paginas.png`: todas las láminas en miniatura (`node $C/assets/web/capturar.js <id>.web.html <temporal>` y `magick` `+append` y `-append`). Sirve para ver el ritmo.

## La web
Títulos, instrucciones y dibujos van en HTML o SVG normal, **nunca en `<canvas>` ni pintados con `<script>`**: la web los quita, y `web.py` se para en rojo si los encuentra.

La web sale sola del HTML (`web.py`) y `medir.js` la prueba antes del juez. Se para con las frases que solo valen en papel («en la 4.ª página», «la hoja siguiente», «tijeras»): se cambian solo para la web en `web-textos.json`, en la carpeta del manual, sin tocar el PDF.

```json
{"textos": [{"de": "está en la 4.ª página", "a": "está más abajo", "pag": "alias"}], "vale": ["tu página web"]}
```
`de` es el texto tal cual, una sola vez en esa página (`pag`, su `data-alias`; sin él, en todo el manual); `a`, lo que se lee en la web (`null`, se quita). En `vale`, el trozo que sí puede quedarse porque no habla del papel.

`$TMPDIR` cambia fuera del sandbox: usa rutas enteras.

**Cómo cuenta el guion.** Un bloque es lo que el ojo separa: un dibujo con su pie, una lista, una caja, una orden. Las palabras incluyen las de los dibujos, no el código ni el pie.
