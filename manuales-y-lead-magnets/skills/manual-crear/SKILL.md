---
name: manual-crear
description: Crea un manual en web y en PDF, nivel lead magnet («como un libro de Hormozi»), a partir de algo que se ha hecho de verdad - una web, un panel, un proceso con un cliente, una automatización. Cuenta el proceso real con dibujos, antes y después, ejemplos literales y el prompt para pegar en Claude, con su gemelo en texto, y lo deja listo para el panel en PDF, web y lead magnet. Úsala SIEMPRE que digan «quiero hacer un manual», «hazme un manual de esto», «convierte esto en una guía», «documenta cómo lo hicimos para repetirlo», «un playbook de esto», «hazme un lead magnet con lo que hemos aprendido», «rehaz el manual», «arregla lo que dice el juez», «ponlo en formato web», «hazme la versión web del manual», «genera y abre el panel», «pon mi marca», «desinstala los manuales», aunque no digan la palabra manual. NO lo juzga (`manual-juez`, que va siempre detrás), ni hace diapositivas.
---

# Crear un manual

Una sola fuente, el HTML por láminas: de ella sale la web, donde juzga el juez y corrige el dueño; el PDF se exporta al final.

Un manual es un bono que se puede mandar mañana a un cliente. Lo tiene que entender una persona que no sabe nada del tema y lo tiene que poder seguir un Claude sin adivinar.

`C` es la carpeta de esta skill y `J`, la de `manual-juez`. El sistema (marca, manuales, panel) vive en `~/Manuales`: la marca se cambia en `~/Manuales/marca.json`. En Windows es `python` donde aquí pone `python3`. Los guiones que abren Chrome van fuera del sandbox.

**«Pon mi marca»:** `~/Manuales/marca.json` y `logo.svg`, que lleva el nombre dibujado: sin logo, haz otro con el nombre escrito. Lo que no sepas, pregúntalo; después `generar`. **«Desinstala»:** borra `manual-*` de `skills`, `agents`, `skills-base` y `skills-nuevo` en `~/.claude` (y `~/.codex`); `~/Manuales`, no.

## 1. Lo que pasó de verdad
Reúne las fuentes: transcripciones, dictados, correos, el `git log`, capturas. Un manual cuenta el proceso que se siguió, con sus tropiezos; uno genérico lo habría escrito cualquiera. Cada transcripción se lee entera con Read, no por búsquedas, y en `ficha.md` queda la lista «punto de la reunión → página del manual», también los que se dejan fuera y por qué. Lo que no esté en las fuentes no sale, y menos una cifra.

1. `python3 $C/scripts/nuevo.py <id-con-guiones> --titulo "…" --frase "…"` prepara `~/Manuales/manuales/<id>/`, con la marca puesta.
2. `python3 $J/scripts/vuelta.py <carpeta> --vara` deja en `vara/` las reglas y las casillas con que se juzgará este manual. Son las que lees y las que valen hasta el final, aunque la skill cambie mientras tanto.
3. En `privado.txt`, lo del cliente que no puede salir. En `para-el-juez.md`, dónde están las fuentes y qué ha decidido ya el dueño.
4. En `ficha.md`, «El método de cada parte» (R12): su nombre en el equipo, su fuente, el texto que el lector copia, un ejemplo relleno, el número que se espera y qué hacer si no sale. El manual incluye el cómo de cada método, no solo su nombre.
5. `afirmaciones.json`, a la vez que escribes: cada cifra, hora, cita, «siempre», «nunca» o «no existe» que vaya a salir, con su sitio en la fuente.

```json
[{"clase": "cita", "pagina": 4, "texto": "lo que dice el PDF", "fuente": "ruta/fichero", "literal": "las palabras de la fuente", "fecha": "2026-12-23"}]
```
`clase`: cifra, hora, cita, absoluto o ausencia.

## 2. La forma
Abre el manual de ejemplo (`assets/ejemplos/ejemplo.webp`, o su PDF en `~/Manuales/manuales/`): es el listón. Lee `references/formas.md` y elige a qué se parece el tuyo; es la decisión que más se nota.

El orden que funciona: portada con lo que consigues, el problema con un ejemplo real, la vista de todos los pasos, lo que hace falta, los pasos, los tropiezos, una lista para marcar y «Para tu Claude».

**Tamaño**, antes del guion y de maquetar: en `ficha.md`, «## Tamaño», cuatro listas: a) decisiones de quien lee, b) pantallas donde actúa (no las de su Claude), c) lo que aún no sabe y necesita, d) tropiezos que pasaron. De ahí salen las páginas; nadie pone el número antes. Sobra la que se quita o junta y el lector hace lo mismo; falta si una entrada no tiene sitio o dos ideas van apretadas. Fuera lo que Claude hace solo, código, historia y casos que no pasarán; las capturas se quedan. Última línea: cuántas salen y por qué.

En el guion, también en `ficha.md`, una línea por página con su idea, las entradas que cumple y la pieza que la dibuja. Delante, la escalera de conceptos (R11): qué tiene que saber ya quien lee cada página y dónde se le ha explicado. De ahí sale el orden, no de cómo se construyó la cosa. Léela entera antes de maquetar: ahí se ven dos ideas en una página o tres páginas seguidas iguales.

`comprension.json`: las cinco preguntas que sabrá contestar quien lo lea una vez (qué consigo, qué necesito antes, cuál es el primer paso, cómo sé que ha salido, qué hago si falla), con las páginas donde está la respuesta. Se las hará un lector que solo tiene el PDF.

```json
[{"pregunta": "¿Qué necesito antes de empezar?", "paginas": [3]}]
```

## 3. Escribe y dibuja
Lee enteros `<carpeta>/vara/reglas.md`, `paginas.md` y `documento.md`, y `references/construir.md`: las reglas se leen antes de empezar, no al corregir. En `ficha.md`, bajo «Casillas del juez», una línea por cada casilla 🔴 con la página donde la cumple.

- Lo que se repite en todos los manuales ya está resuelto y probado: abrir la terminal, qué instalar antes, git, la caja del encargo, «ha salido bien», «si algo falla». `python3 $C/scripts/piezas.py lista`: copia la pieza y rellena sus huecos. Se escribe a mano solo si ninguna sirve.
- El encargo va en `encargo.txt`, en la carpeta del manual; se escribe antes de maquetar y se pega en su página tal cual. Es el camino principal: lo hace la IA, y la persona solo pone lo que solo ella puede poner.
- Donde las reglas o las casillas dicen «PDF» o `pdftotext`, hasta exportar es la web y su gemelo: no imprimas para comprobarlo.
- Las reglas dicen qué tiene que pasar, no cómo. Si hay una forma mejor de contarlo, esa.

## 4. El repaso
Primero la máquina; después, los ojos.

1. `python3 $C/scripts/rellenar.py <html>`, saca el gemelo (`python3 $C/scripts/gemelo.py <html> <nombre-del-pdf>.md --titulo "…"`) y la web: `python3 $C/scripts/web.py <carpeta> --sin-pdf`. No se imprime nada todavía.
2. `python3 $J/scripts/ordenes.py <carpeta> --probar` ejecuta en limpio lo que se puede y lo apunta en `prueba-ordenes.md`. Lo que diga «no ejecutada» (publicar, instalar, entrar con una cuenta) lo pruebas tú con `--help`, en una copia o leyendo su documentación de hoy, y apuntas qué dio.
3. Abre la web y mírala en ordenador y en móvil, lámina a lámina.
4. Lee solo los títulos: tienen que contar el proceso. Lee solo lo de antes del paso 1: se entiende el problema, se ve el resultado y están todos los pasos.
5. Pon cada lámina al lado del ejemplo. ¿La abrirías? ¿Se entiende si alguien te la pasa suelta? ¿Se corta algo? ¿Se ve un dato privado en una captura?
6. Recorre el encargo acción por acción contra los pasos: mismo orden, mismos nombres, y todo lo que un paso espera, mandado.
7. En `notas-para-el-dueno.md`, lo que no se ha probado. En el manual no sale (R03).

**Si piden varios**, antes de empezar se dice al dueño el máximo de vueltas y de gasto. Se hace uno y se para hasta su ok; con el ok, el resto. Mientras el lote está en marcha, cada hora se le dice cuáles están hechos, a medias y sin empezar. Si pide lanzarlos ya, se lanzan.

Un manual largo lo puede escribir un subagente: pásale la carpeta, las fuentes y «sigue la skill manual-crear», no un resumen de las reglas.

## 5. Al juez
Llama a `manual-juez` sin que nadie lo pida. Hasta que lo cierra, no se da por hecho.

## Correcciones, PDF y panel
Se abre la web al dueño; cada corrección cambia la fuente, el gemelo y `web.py <carpeta> --sin-pdf`, sin imprimir. El juez mira lo cambiado antes del PDF, que sale con «Vale: saca el PDF» (`manual-juez`, «Exportar»). Después, «Genera y abre el panel»: `node ~/Manuales/motor/manual.mjs generar` y `… panel` (web, PDF, texto y lead magnet de `~/Manuales/lead-magnet.json`). `generar` nunca hace el PDF de un texto que el juez no ha visto. `… publicar`, solo si el dueño lo pide. Un `MAL ·` deja la versión anterior: arréglalo y vuelve a generar.

## Cuando vuelve con ARREGLAR
Se arregla lo que bloquea y nada más: reescribir lo que ya pasaba trae fallos nuevos.

1. `python3 $C/scripts/reparar.py <carpeta>` escribe `encargo-reparar-vN.md`, o dice que ya no toca.
2. Un subagente nuevo (`general-purpose`, Sonnet): «Sigue al pie de la letra `<carpeta>/encargo-reparar-vN.md`». Sin añadirle nada.
3. Deja `arreglos-vN.md` con una línea por id y las páginas que ha tocado; sin él no hay otra vuelta. Después, `manual-juez`.
