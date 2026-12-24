---
name: manual-juez
description: El juez de los manuales. Mira la versión web, la pasa por un juez independiente que no lo ha escrito (página a página y probando cada orden), decide ENTREGAR o ARREGLAR, exporta el PDF y, con cada corrección, mejora sola la skill que los crea y afina su propio ojo; con ENTREGAR lo lleva al panel. Úsala SIEMPRE que digan «pásale el juez», «juzga este manual», «¿está listo el manual?», «¿pasa el juez?», «otra vuelta del juez», «revisa el PDF del manual», «Vale: saca el PDF», «exporta el manual a PDF», «cómo van los manuales», o cuando el dueño corrija un manual («esto no se entiende», «demasiadas cosas en esta página», «aquí falta…»), porque esa corrección se aprende aquí; y siempre al acabar `manual-crear`, aunque nadie lo pida. NO escribe ni rehace el manual (`manual-crear`), ni juzga ofertas, webs o diapositivas.
---

Se lanza: al acabar `manual-crear`, a demanda, y con cada corrección del dueño a un manual.

# El juez de los manuales

Un manual está terminado cuando un juez que no lo ha escrito dice ENTREGAR sobre su web final: una captura por lámina, en ordenador y en móvil, y su texto. Si cambia, aunque sea una palabra, se mira otra vez. Quien lo escribió no lo juzga, y quien orquesta esto tampoco: el autor ve lo que quiso decir; el lector, lo que pone.

## Una vuelta
`J` es la carpeta de esta skill. En Windows es `python` donde pone `python3`. Los guiones van fuera del sandbox.

1. **Prepárala:** `python3 $J/scripts/vuelta.py <carpeta>`. Prueba las órdenes, pasa el guion y deja a cada juez su expediente y su encargo. Si frena, dice qué falta: se arregla antes de gastar un juez.
2. **Lanza los jueces** que dice `<carpeta>/encargo-juez-finalN.md`, todos a la vez, con la frase que trae cada uno. No les cuentes qué ha cambiado ni qué sospechas: mirarían eso y nada más.
3. **Ciérrala** cuando hayan acabado todos: `python3 $J/scripts/vuelta.py <carpeta> --terminado`. Junta sus partes y calcula el veredicto.
4. **Decide:** `… --decidir`.
   - **OTRA VUELTA:** se repara (skill `manual-crear`, «Cuando vuelve con ARREGLAR») y vuelve a empezar. La segunda y la tercera solo comprueban lo que bloqueaba y lo que ha cambiado.
   - **PARAR:** no hay más. Si la mejor vuelta no es la última, dice cuál restaurar (`… --restaurar N`). Se exporta esa (abajo), sale en el panel como «sin aprobar» y se le dice al dueño qué quedó.
   - **ENTREGAR:** se exporta (abajo), `node ~/Manuales/motor/manual.mjs generar` (sale en el panel como aprobado) y `… panel` para enseñárselo al dueño. Publicar en internet, solo si lo pide.
5. **Aprende, una vez, cuando el manual se cierra** (ENTREGAR o PARAR): `references/aprender.md`. Entre vueltas no: retrasaba el manual y cada fallo acababa en una regla más.

## Exportar
`python3 $J/scripts/vuelta.py <carpeta> --exportar`: imprime el PDF, mide el papel y lo privado y firma la web con él; el PDF solo llega a la carpeta si el guion pasa. No gasta vuelta. Mira cada página exportada: si algo no cabe se arregla la maqueta, no el texto, y se repite.

Si el dueño corrige sobre la web y cambia el texto, no se exporta sin mirarlo: se cambia la fuente, se saca el gemelo, se apunta la página en `arreglos-vN.md` y hay otra vuelta, que solo comprueba esa lámina. Gastadas las tres, `… --ronda-nueva "<su frase>"`.

Un manual que ya tenía vara sin `"sobre": "web"`, o que solo es PDF, se sigue juzgando sobre su PDF, sin exportar.

## Las vueltas
Son tres vueltas como mucho, y cada una con menos rojos que la anterior. Más vueltas gastan y no mejoran. Cada manual se juzga de principio a fin con su `vara/`; lo que se aprende vale desde el siguiente.

Al dueño, solo las dudas que no resuelve ninguna regla. El estado de varios manuales, en tabla.

## Cuando corrige el dueño
Lo que ve el dueño y no vio el juez es lo más valioso. Pasan siempre las dos cosas: se corrige ese manual y se corrige el criterio. En el momento, con su frase literal: `python3 $J/scripts/aprender.py dueno "<frase>" --manual <carpeta>`; después, `references/aprender.md`.

## Versión nueva de un manual aprobado
En una copia de su carpeta, para que la aprobada siga en el panel. Su `web.json` lleva otro `id`, `"retirado": "en el juez"` y `"viene_de": "<carpeta anterior>"`. Con ENTREGAR recupera el `id` de siempre y el `retirado` pasa a la anterior.

## Que no vuelva a engordar
`python3 $J/scripts/aprender.py peso` dice cuánto ocupa cada parte y su tope. Quien quiere meter algo saca otra cosa o lo pasa a un guion; con el tope pasado no se guarda nada.
