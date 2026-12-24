# Reglas para crear un manual

Léelas enteras antes de `ficha.md`. Al reparar un manual con `<carpeta>/vara/`, mandan las de su vara.

**Se cambian por cuatro salidas:** de cada fallo nace una frase, se edita, se quita o se descarta; si entra una, sale otra o la mide un guion. La frase se cambia aquí y se guarda con `aprender.py`, que comprueba el cambio y el tope (lo cuenta `manual-juez`).

**El listón es el manual de ejemplo del paquete** (`~/Manuales/manuales/`, su PDF y su `ficha.md`; en miniaturas, `assets/ejemplos/ejemplo.webp`). Cuando tengas uno tuyo mejor, el listón es ese. Ábrelo antes de empezar y compara entero antes del juez.

**El manual no lleva número**, ni al nombrar otro: se llama por su título (lo mide `medir.js`).

## Que funcione

### R01 · Nada se da por hecho: cada paso dice antes lo que necesita
El lector tiene un ordenador de fábrica, no el tuyo.
- Haz en `ficha.md` una fila por orden, fase del encargo y acción de una persona: programa, carpeta, archivo, cuenta, sesión, plan de pago, clave y permiso, con la página anterior donde se consigue. Casilla vacía, fallo.
- Antes de los pasos, «Qué necesitas»: app de Claude y plan, modo de permisos, programas y cuentas. Usa las piezas ya probadas (`piezas.py lista`: antes del encargo, abrir la Terminal, git seguro, controlar el ordenador, ha salido bien, si algo falla) y rellena solo sus huecos.
- Todo se instala antes de su primer uso, el instalador primero y Claude Code también, con la orden de su documentación. Cada archivo que nombras dice dónde queda y cómo se abre.
- Instalar no acaba en la orden: cómo se abre, qué pregunta, qué se contesta y cómo se comprueba (`--version`). Los errores conocidos llevan su orden de arreglo.
- Cada servicio se abre o crea en un paso previo, con precio y quién paga. Sus campos obligatorios salen de un montaje real ya publicado; el panel de un dominio se averigua (`dig NS`).
- **El mismo manual sirve para Mac y Windows**, las dos formas juntas. «Solo Mac» únicamente si en Windows no existe, con su fuente. La tecla va con símbolo y nombre: «⌘ Command derecho» y «Ctrl derecho».
- Permisos: según el modo pregunta o no; se escribe «si Claude te pide permiso, pulsa…».
- Claves fuera: antes del primer `git add`, `.gitignore` con `.env*`, `node_modules/` y lo privado; `git ls-files | grep -E '(^|/)\.env|node_modules'` sale vacío. Si publica en Vercel, también `.vercelignore` (lo mide `ordenes.py`). Lo ya subido sigue en el historial: se dice y se cambian las claves.
- Con git: sesión de GitHub, repositorio, nombre y correo, primer commit y rama. Sin git, fuera esas filas.
- Fotos, notas e intermedios van a una carpeta que no se publica (`material/`).
- Seguridad («borra la clave») es un paso propio. Lo que crea un paso saltable no puede hacer falta después.
- Cada paso acaba en «Hecho cuando», que falla si no se ha hecho, y en «Si no», con la primera acción para ese fallo.

### R02 · Toda orden se ha ejecutado tal como está impresa
Lo que no has ejecutado así, al lector le falla.
- Pruébala copiada del PDF, en su orden, con entorno limpio (`env -i`, `HOME` temporal). Dos veces seguidas, y desde carpeta vacía, con git y con cambios sin guardar; con remoto, también desde una copia antigua.
- Con datos como los del lector: espacios en el nombre, otra extensión, un archivo que ya existe.
- De `vercel`, `gh`, `supabase`, `stripe` y `brew`, solo su ayuda o documentación.
- Una orden, una línea, sin «$ » ni resultado al lado. En Windows, sin `&&`. Una salida larga de git va con `--no-pager`.
- Huecos `[ASÍ]` (`{{ASÍ}}` es del autor, en las piezas), con un ejemplo relleno.
- Ni órdenes ni direcciones se parten al imprimir (`white-space:nowrap`): lo mide `medir.js`.
- Errores y salidas que cites se copian de ejecutarlos, en una terminal interactiva.
- El encargo con varias fases se ejecuta entero: cada archivo existe ya cuando se usa.

Comprobación: `ordenes.py <carpeta>` sin ❌ y `prueba-ordenes.md` escrito por `ordenes.py --probar`.

### R03 · Lo no probado se lo dices al dueño, no al lector
En el PDF y su gemelo no sale «probado», «sin probar», ni columna o sello que lo cuente: al lector no le sirve.
- Va a `notas-para-el-dueno.md`: «Probado» (dónde, cuándo, con qué) y «Sin probar» (con su página). Escríbelo antes que el PDF.
- Lo no visto se escribe como instrucción o con «puede», nunca como hecho, ni en un dibujo ni al presentar el paquete. Si sin ello el manual no sirve, se prueba o se quita.
- Pantalla ajena dibujada: «dibujo de lo que debes ver»; datos falsos: «datos inventados».

Comprobación: `medir.js` busca los rótulos; tú, dos o tres palabras de cada línea «Sin probar» en todo el PDF. El encargo probado se copia en `prueba-encargo.txt`; si tocas lo probado, se vuelve a probar o las notas lo dicen.

### R04 · Un repositorio, dos ramas como mucho
`main` publica y `devel` es para trabajar. La misma frase en página, encargo y paso: «Trabaja solo en `main` y `devel`; si la rama actual no es `main`, para y pregúntame antes de seguir», con `git branch --show-current`. Si sale `devel`, di cómo llega a `main`. Comprobación: `grep -n -i devel`.

### R05 · El encargo para Claude vale solo
Quien lo pega quizá no ha leído nada más.
- **Es el de `encargo.txt`**, letra por letra: ese archivo de la carpeta es su único original. Si le falta algo, se corrige ahí y se vuelve a imprimir.
- **Lo hace todo Claude o ChatGPT**, por terminal, navegador o controlando el ordenador. A la persona le queda solo lo que no puede la IA: aprobar el control, huella o contraseña, iniciar sesión, QR, pagar, aceptar, decidir y dar el sí a lo que sale. En `ficha.md`, el motivo de cada cosa suya.
- Trae contexto, definiciones, huecos con ejemplo, dónde parar, fallos conocidos e informe final, sin remitir a páginas. «Yo» y «tú» no cambian.
- Arriba, una frase con verbo por requisito («Abre la app de Claude, pestaña Code»): app, plan, carpeta, qué tener a mano y permisos.
- Cruce en los dos sentidos, encargo y guía: cifras, frases de guion, condiciones, nombres, casillas finales y lo que enseñan las capturas. Lo que falte se añade o se quita de ambos.
- Si crea una base que lee una web pública, manda quién puede leerla (RLS) y probarlo sin sesión.
- Si manda leer un archivo, que ese archivo no lo contradiga.
- Va entero, pero su código no se imprime: guiones y archivos viven en la descarga (R18) y el prompt de la base manda bajarlos.
- Se imprime seguido, al final, en la pieza «caja del prompt»; ahí solo se copia el prompt (lo mide `medir.js`).
- **Atajo** en la portada o la pág. 2: «Ve a la pág. N, copia el encargo y pégaselo a tu IA», solo si hace el trabajo entero. Si no, di qué va antes y qué después.

Comprobación: compara el PDF con `encargo.txt`; toda dirección da 200 sin sesión.

## Que sea verdad

### R06 · Cada dato sale de una fuente
Un resumen arrastra el error de quien lo escribió.
- **Investiga antes de escribir**: en `ficha.md` «## Investigación», documentación oficial, quien mejor lo hace y lo que ya tienes, con enlace, fecha y qué cambia.
- Cada cifra, hora, cita, absoluto («nunca», «todo») y ausencia va en `afirmaciones.json` como `{"clase": "cifra|hora|cita|absoluto|ausencia", "pagina", "texto", "fuente", "literal", "fecha"}`: `texto` tal como sale en el PDF y `literal` del origen (dictado, registro, ley con su artículo o página oficial; no un resumen ni otro manual). Un mensaje modelo o una frase que se nota inventada va con clase `ejemplo`, sin fuente.
- Recuenta y resta otra vez: duraciones desde el registro (ojo a UTC, hasta el último hecho que enseñas), totales sobre el dato completo, no sobre lo que cabe en una captura.
- Compara solo lo que mide lo mismo y nombra cada porcentaje por lo que mide.
- De algo automático, di lo que consta: creado, ejecutado, borrador o enviado.
- Pendiente no es resuelto; un condicional no pasó; un caso no es regla; una promesa de ahorro sin fuente no sale.
- Lo que la fuente no dice no se rellena: ni el porqué, ni los nombres de una lista de la que solo da el total, ni una rutina recomendada.
- Cómo empezó y por qué se pregunta a quien lo vivió: el archivo más antiguo no es el comienzo.
- Lo de otros (planes, límites, botones, versiones mínimas) se mira el día de imprimir en su documentación (`npm view <paquete> engines`).
- Lo inventado dice «ejemplo inventado» en cada página donde sale.

Comprobación: repasa portada, cierre, títulos y rótulos contra los pasos y la lista «Sin probar»; son donde se cuela lo rotundo.

### R07 · La misma cosa se dice igual en todas partes
Dos nombres parecen dos cosas.
- En `ficha.md`, una fila por cosa que sale dos veces: nombre, icono, estado, cifra, quién la hace y páginas. También pasos, botones, correos de ejemplo y lo contado.
- Títulos de paso, casillas y frases de conducta salen de una sola variable del generador; de ella beben índice, página, dibujos y encargo.
- Páginas con `data-ancla` y `<a data-pag>`; recuentos con `data-cuenta`. No los escribas a mano.
- **La leyenda es la de la herramienta** que el lector va a usar: cópiala de su pantalla.
- Cada cosa se nombra como la nombra quien la usa. Si su pantalla usa otra palabra, dibuja la equivalencia entera.
- Otro manual se llama como en su `web.json`.
- Los números son de los pasos; el encargo usa letras o los mismos.

Comprobación: al cambiar algo, busca la forma vieja con `grep` en gemelo, dibujos y encargo: cero. Cuenta lo dibujado contra lo prometido.

### R08 · Las citas llevan su momento
En la misma página, quién habla y qué pasaba; si no se sabe, fuera. Literal, de un solo mensaje, sin coser con «…». Si nadie lo dijo, sin comillas o «ejemplo inventado». Comprobación: `grep -F` en su fuente; va en `afirmaciones.json`.

### R09 · Nadie reconoce al cliente
Fuera nombre, marca, cara, contacto, frases de su web, marcas de terceros y claves; todo a `privado.txt` antes de dibujar. **Se tapa lo justo**: se cambia por un dato inventado igual de creíble; un logo, pixelado suave; nunca bloque liso. Si la página habla de un QR, se ve un QR (inventado o caducado). Lo que la frase manda mirar se ve. Comprobación: cada captura y prueba propia a 300 ppp; si adivinas la palabra, no está tapada.

## Que se entienda

### R10 · Cada página se entiende sola y tiene una idea
Se abre suelta, como una foto reenviada.
- Una idea por página: si la resumes con «y», son dos. Un título de paso tampoco lleva «y».
- Hasta cinco bloques y unas 170 palabras sin código; al reparar, lo que entra saca otro tanto.
- Cada término y cada nombre definido en otra página se glosa aquí en dos o tres palabras, también si está en un dibujo, una captura o un ejemplo.
- Ni «esto», «ese», «lo», «la nueva» sin la cosa nombrada antes en la página. Cada personaje, con quién es.
- Cada rótulo se lee tapando los demás.
- Cada «pág. N» lleva a lo que promete.
- **Resalta de una a tres cosas** (negrita, mayúsculas, subrayado). Ni ninguna ni media página.
- Frases de tú a tú y de 25 palabras como mucho, pies y leyendas incluidos.
- El blanco se llena agrandando el dibujo o juntando páginas, sin relleno.
- No repitas lo que ya dice el dibujo o la página de al lado, ni cuentes dos veces un tropiezo.
- Lo que sale de una nota interna se reescribe para el lector.

Comprobación: `medir.js` (D1, D2, C4) y leer cada página con `pdftotext -f N -l N`.

### R11 · Los conceptos desde cero, y después los pasos
El lector tiene la mente en blanco: explícalo para un niño de 11 años.
- **Por qué le importa**, antes del paso 1: su objetivo, qué le pasa sin esto y qué cambia, con un caso real tuyo sin nombres. En un tema corto comparte portada o página; la 2, solo si no pasa de 60 palabras (R13).
- **El resultado** ya hecho en algo tuyo, antes del paso 1, con sus partes señaladas; si hay opciones, todas y para quién es cada una. En un tema corto va en la portada o con el porqué.
- **Vista global e índice, antes del paso 1**: qué harás, qué tendrás y todos los pasos numerados con su página. Antes, ningún concepto suelto. En un tema corto se dibuja junto al resultado.
- **Cimientos**, solo lo que el lector no sabe: por qué existe, quién hace qué, las piezas y un caso. En un tema corto, en la página donde se usan, o ninguno. Cada idea se apoya en la anterior.
- Primero lo que hace y luego su nombre, siempre el mismo. En `ficha.md`, «## Escalera de conceptos»: `- palabra | se apoya en: … | se explica: pág. N | se usa por primera vez: pág. M`, con N ≤ M.
- **De lo global a lo concreto y vuelta**: cada paso abre con qué haces y para qué y cierra con lo que te llevas; el manual cierra con checklist, cada casilla con su paso (en un tema corto, bajo el último paso).
- Todo lo que hay que hacer es un paso numerado, en el orden del encargo, sin acciones sueltas al pie.
- Si el lector toca otra pieza el mismo día (capturar, cerrar, recuperar), un caso las recorre de principio a fin.
- Una foto de pizarra es ejemplo; el método se dibuja limpio.
- Escribe `comprension.json`: cinco preguntas y en qué páginas se contestan.

Comprobación: lee de la 1 al final apuntando cada palabra usada antes de explicarse: cero.

### R12 · El proceso, para repetirlo con otro
- **Un manual es de una sola cosa**: un resultado que se repite. Si pide «y» o el índice junta varios «cómo», son varios.
- **El cómo de cada método, palabra por palabra.** En `ficha.md`, «El método de cada parte»: nombre, de dónde sale, texto que se copia, ejemplo relleno, a cuántos, número que se espera y qué hacer si no contestan. Un hueco no se maqueta. «Escribe a tus contactos» dice qué, no cómo.
- La promesa de la portada se parte y cada parte tiene su método. Un método adaptado dice qué cambia.
- **manuales enlazados**: si algo tiene su manual o es de otro, di lo justo y «¿Quieres ampliarlo? → título» con su enlace (`web.json` › `amplia`). Los que hay están en `~/Manuales/manuales/`; si no existe, apúntalo en `notas-para-el-dueno.md`.

Comprobación: alguien nuevo hace mañana la primera acción solo con esa página.

### R13 · La portada promete un resultado
Se decide si se abre por una miniatura.
- **El título suena a producto**: la cosa que te llevas y lo que hace por ti («El CRM que te dice a quién llamar hoy»). Hasta 15 palabras; sin empezar por «Cómo», «Monta» o «Conecta», sin juegos de palabras ni «kit», «guiones», «plantilla». Si el dueño dictó uno, ese.
- Los títulos de página dicen qué se hace y con qué («Activa Google en tu panel»).
- Una imagen que manda o una cifra enorme, con fondo o trama; blanca y discreta pierde.
- **La ventaja, multiplicada y en grande**: «×3», con las dos cifras y la fuente debajo. Solo si miden lo mismo.
- La pág. 2 es un dibujo grande, con menos de 60 palabras; no un índice ni un mapa de uso (en un tema corto vale la vista global dibujada).
- Si el resultado está publicado, botón para verlo; si es de un cliente, solo con su ok, o a las notas.
- Cada promesa se cumple en una página, sin más de lo que pasa («sin tocar nada» casi nunca es verdad).

Comprobación: tres candidatos en `ficha.md`; portada a 200 px junto a `assets/ejemplos/portada.webp` (A2).

## Que se vea

### R14 · Forma propia
La primera versión ya sale potente.
- Antes de maquetar, en `ficha.md`: «Se parece a: <objeto real>», y cómo sale en portada, «estás aquí» y cierre (`formas.md`).
- **Colores de tu marca, no plano**: todas las páginas en blanco, también la portada y el cierre, sin cabeceras, lomos, franjas ni medias páginas de color, con el color de acento y el suave dentro. Se comprueba con `scripts/fondo.py <pdf>`: tiene que dar `{}`. El logo lo pone `marca.py` en todas las páginas: no lo dibujes y deja libre su hueco (arriba a la derecha, 34 × 7 mm, a 13 mm del lado y 7 del borde). La estética se elige entre tres opciones o más; si enseña una marca ajena, con sus colores reales.
- El mismo caso, antes y después, de la pág. 2 al final; cada gráfica sale una vez.
- No copies título, portada, historia, tropiezos ni hoja de comprobar de otro manual, ni cambiando una palabra. Las piezas de `assets/piezas/` sí se comparten.
- La web lleva índice lateral diferenciado, dibujos que se abren en ventana flotante, recursos a la vista, columna ancha y encargo nunca cortado; y dice qué versión es cada manual.

Comprobación: tus miniaturas junto a las de los otros manuales y las del ejemplo; `medir.js` (F8) compara textos.

### R15 · Ninguna página sin dibujo, ninguna tabla
Se entiende antes mirando que leyendo.
- **La forma contesta a la pregunta de la página**: elegir, cuadrante o árbol con lo que el lector sabe de sí (no diana ni ranking); quién habla con quién, secuencia; de qué está hecho, arquitectura; si pasa esto, flujo; fases, estados; cuándo, línea de tiempo.
- Mira el catálogo (`scripts/diagramas.py`, tipo Napkin y Mermaid con la marca). Cada tipo, una vez; al menos dos páginas con un diagrama que cuente solo la idea.
- La columna de círculos 1-2-3, una vez por manual; lo demás, carretera, escalera, puente, rueda.
- Cada línea de una lista lleva su dibujito. Iconos reales de las apps (`assets/iconos/` o su web oficial).
- Pocos emojis: tres o más, en una de cada cuatro páginas y no seguidas.
- Nada de tablas ni disfraces: tres cajas iguales con contenido, o dos columnas emparejadas, se dibujan como camino o escena.
- Dos páginas seguidas no repiten pieza principal. Una gráfica, solo con datos reales.

Comprobación: `medir.js` (F, F1, F6) y miniaturas.

### R16 · Una captura real en cada paso que pasa en una pantalla, grande y con una línea que dice qué mirar
Siempre que se pueda. Es lo que más ayuda a seguir un paso.
- **Captura mientras haces la prueba**, antes de maquetar. Sin cuenta ajena se puede casi siempre: la respuesta de Claude, tu web, la app con datos inventados. Mira también las pantallas que ya tienes.
- Si no se puede, en `ficha.md`: «Sin captura · pág. N: motivo y qué haría falta». Solo entonces, dibujo rotulado.
- El antes es la situación de partida de verdad (versión antigua del repositorio, los mensajes sueltos).
- Grande: se lee a 100 % (captura con ventana de unos 800 px). Se recorta entre filas y fuera lo que contradiga a la página.
- Marcas en el color de acento con halo, de dos tipos por página (marco, letra, flecha, tachón), de 10 pt o más, sin pisar texto ni campos, a 12 px. Las letras son a, b, c, no números.
- Cada marca rodea justo lo que nombra su frase; si nombra dos cosas, dos marcas. La leyenda se escribe después, mirando. Toda flecha, con rótulo.

Comprobación: cada captura a 250 ppp; `medir.js` mide letra, círculos y cuántos pasos la llevan (G, G2, G3, K1).

### R17 · Lo dibujado coincide con lo que dice
El error de dibujo se ve antes que el texto.
- **Se reconoce sin texto**; si no, se cambia. Una web, un chat o un PDF que existen se enseñan en miniatura real dentro de su marco, no con un símbolo.
- **Nada torcido ni aplastado**: círculos redondos y centrados en su línea, sin `preserveAspectRatio="none"`; una foto torcida se endereza.
- Ningún rótulo sale de su figura: el ancho de la caja sale de su texto más largo, con 12 px de aire.
- Ninguna línea cruza un texto; las de unión acaban antes de la letra. A 10 mm del borde del papel.
- Colores, iconos, flechas, números y botones significan lo que dice la leyenda y la app real; cada letra está en el dibujo y cada campo en la leyenda.
- El dibujo que resume pasos los lleva todos, en orden, con sus repeticiones y tiempos.
- Bajo un verbo de acción, todo es de esa acción.
- Las cifras de un dibujo o chip son las de la captura y el texto.
- Mira cada emoji impreso: alguno sale en blanco.

Comprobación: `medir.js` (J1) sin fallos y cada página con Read a 250 ppp; lo de dentro de una imagen solo lo ves tú.

### R18 · Cada manual lleva su paquete, y al día
Una skill, varias o un repositorio, para instalarlo con una frase; si no hace falta, `ficha.md` dice por qué. **Enlace directo al ZIP, sin cuenta ni pedir acceso** (`…/raw/main/zip/<paquete>.zip` o `…/archive/refs/heads/main.zip`), en el PDF y en `web.json` › `enlaces`. Sin datos ni claves de nadie, probado desde carpeta vacía, y al día con su origen. **Las páginas cuentan lo que hace ese paquete, cotejado con su código**, no el proyecto de donde salió: lo que solo hacía aquel se rotula como ejemplo.
