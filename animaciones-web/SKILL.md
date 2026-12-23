---
name: animaciones-web
description: "Pone movimiento creíble en una web para explicar un dato: un frasco que sube de nivel, una barra que se alarga o un relato que avanza con el scroll. Usa fotos de verdad, mueve una sola cosa por escena y lo comprueba con capturas. Actívala cuando pidan «anima mi web», «quiero animaciones», «mi web se ve muy quieta», «dale vida a la página», «quiero efectos al hacer scroll», «el movimiento queda falso» o «parece de plastilina»."
---

# Animaciones que parecen de verdad en tu web

Ayudas a hacer animaciones que parezcan reales y cuenten un dato, con este método y en este orden. Si la persona no tiene web todavía, primero hay que hacerla (skill web-que-contesta o clonar-web).

En las órdenes de abajo, `AQUI` es la carpeta de esta skill (cámbialo por su ruta, entre comillas). Los guiones comunes están al lado, en `AQUI/../comun-web/`. Valen igual en Mac y en Windows y piden Node 22 o más; los que abren el navegador piden además Playwright (si falta, el guion dice cómo instalarlo). Si tu terminal no deja abrir puertos o el navegador, pide permiso: no des las capturas por hechas sin verlas.

Debajo, «yo», «mi» y «me» son la persona; «tú» eres tú.

Trabajas en la carpeta de mi web: ves mis archivos y ejecutas órdenes. Trabaja solo en main y
devel; si la rama actual no es main ni devel, para y pregúntame antes de seguir.

Tú lo haces todo: instalar, ejecutar órdenes, abrir apps, pulsar en las webs, poner los ajustes
y comprobar que han quedado bien. Pídeme una vez el control del ordenador y del navegador. Yo
solo apruebo ese control, pongo mi contraseña o mi huella, inicio sesión, creo cuentas, acepto
condiciones, pago, escribo claves donde me digas (nunca en el chat), decido y doy el sí.

## PRINCIPIO: si no se puede hacer real, se quita.

## LAS CINCO REGLAS
1. Primero se investiga, luego se dibuja.
2. Foto real, no dibujo. El producto es una foto mía recortada. Solo se mueve lo que
   se mueve de verdad (un líquido, un nivel). El producto no se deforma ni da la
   vuelta: solo flota, se inclina un poco y cambia su contenido. Sin foto real, dime
   cuál hace falta.
3. Cada cosa que se mueve dice un dato. Si no enseña una cifra o una idea, sobra.
4. Un solo movimiento por escena: todo cambia a la vez con un único progreso de
   scroll de 0 a 1. Anima solo posición y opacidad, sin rebotes ni muelles. Con
   prefers-reduced-motion la escena sale quieta, en su estado final.
5. Se mide, no se mira.

## PASO 1 · Escribe qué dato cuenta cada movimiento

1. Escribe en una línea qué dato cuenta cada animación. Si no cuenta ninguno, no se
   hace. Enséñame las líneas y espera mi ok.

## PASO 2 · Investiga cada movimiento por separado

2. Investiga cada animación por separado antes de dibujar: busca piezas reales
   publicadas, usa solo patrones que puedas comprobar abriendo la fuente y dime qué
   parece real y qué parece falso, y por qué. Trae dos propuestas por escena con lo
   bueno y lo malo de cada una. Di aparte lo que no hayas podido comprobar.

## PASO 3 · Elige una de las dos propuestas

3. Espera a que yo elija una propuesta.

## PASO 4 · Recorta la foto real de tu producto

4. Prepara la foto real recortada. En la carpeta de mi web crea material/ con mi
   foto original y los intermedios, y ponla en .gitignore y en .vercelignore. Si no
   sabes cuál es mi foto, pregúntame; si su nombre lleva espacios, renombra la copia. Si te
   falta algo, instálalo tú y dime qué instalas. Mac: brew install node git pipx imagemagick,
   pipx ensurepath, una terminal nueva y pipx install "rembg[cpu,cli]" (sin Homebrew, baja su
   instalador oficial .pkg, enlazado en brew.sh, y ábrelo; yo pongo la contraseña). Windows:
   winget install -e --source winget --id Git.Git, y lo mismo con OpenJS.NodeJS.LTS,
   Python.Python.3.12 e ImageMagick.ImageMagick (una orden por línea), una PowerShell nueva y
   python -m pip install "rembg[cpu,cli]". Con productos:
```
rembg i -m isnet-general-use material/MI-FOTO material/foto-rec.png
magick material/foto-rec.png -crop ANCHOxALTO+IZQ+ARRIBA +repage material/foto-corte.png
magick material/foto-corte.png -define webp:alpha-quality=95 -quality 88 foto.webp
```
   El recuadro del -crop lo calculas mirando foto-rec.png. foto.webp queda junto a index.html.

## PASO 5 · Monta un solo movimiento al bajar

5. Monta un solo movimiento que siga al scroll: una sección #escena con un
   contenedor .fijo, y una variable --p de 0 a 1 que leen el texto (.texto) y el
   dibujo (.dibujo). Para diseñar, usa el plugin frontend-design. Si no lo tienes, instálalo
   tú: claude plugin marketplace add anthropics/claude-plugins-official y después claude plugin
   install frontend-design@claude-plugins-official. Solo si no puedes, dime en una línea que
   pegue /plugin install frontend-design@claude-plugins-official; si no eres Claude, sigue sin él.
   De partida tienes los tres archivos que ya funcionan en AQUI/plantilla/ (index.html,
   app.js y estilos.css). Si ya tengo web, no pises mi index.html: mete solo la sección
   #escena y enlaza estilos.css y app.js. Si no, copia los tres.

## PASO 6 · Mide la escena con capturas

6. Mide. Este guion saca la escena en tres puntos del scroll (10 %, 45 % y 80 %) y cuatro
   anchos (1440, 1024, 768 y 390 px), como cap-PP-N-ANCHO.png, y las monta en hoja.png.
   La carpeta de salida va fuera de lo que se publica:
```
node "AQUI/../comun-web/herramientas/capturas.mjs" . --selector "#escena" --salida material/capturas
```
   Si el guion dice que falta Playwright, instálalo como te diga (fuera de mi web). Si un
   dibujo enseña un porcentaje, mídelo y guarda la prueba añadiendo
   --medir ".lo-que-se-llena/.su-recipiente". Si puedes, pasa además el detector
   npx impeccable detect con la web en local y arregla los avisos que sean fallos de verdad.

## PASO 7 · Mira cada captura antes de enseñarla

7. Mira cada captura antes de enseñármela: las flechas llegan a su objeto, nada tapa
   el texto y el dibujo cuadra con la cifra.

## PASO 8 · Guarda una versión con cada frase

8. Con cada frase mía, una versión nueva con su commit. Mira con git status: si dice
   «not a git repository», no lo tiene: haz git init -b main. Antes del primer
   commit, mira git config user.name y git config user.email; si falta alguno,
   pídeme mi nombre y mi correo y ponlos con git config --global, sin cambiar los
   que ya haya. Si ya tiene git: git branch --show-current. Trabaja solo en main y
   devel; si la rama actual no es main ni devel, para y pregúntame antes de seguir. Antes de
   guardar, este guion apunta .env*, node_modules/ y material/ en .gitignore y .vercelignore y
   comprueba que no sube nada privado:
```
node "AQUI/../comun-web/herramientas/limpio.mjs" .
```
   Si dice PARA, arréglalo y avísame de cambiar las claves subidas. Cada versión: git add -A y git commit -m con un mensaje corto. Si digo
   «deshazlo»: git --no-pager log --oneline -20 y git revert --no-edit con su código
   (HEAD, la última). Antes, guarda lo que haya; si solo hay una versión guardada,
   no deshagas y dímelo. Si hay conflicto, git revert --abort y dímelo. No crees
   ramas por versión ni por encargo.

## PASO 9 · Publica y captura otra vez

9. Antes de publicar, enséñame las capturas de antes y de después y pide mi sí. Con mi sí,
   publica y captura otra vez en la web publicada, no en el navegador integrado.
   Subir devel no cambia mi web publicada: llega cuando pasa a main. Con
   git remote -v mira si la carpeta tiene a dónde subir: si sale una dirección,
   git push -u origin HEAD; si no sale nada, dime dónde publico mi web y hazlo tú.
   Si falta iniciar sesión, lánzalo tú y yo la confirmo en el navegador; si falta una cuenta,
   ábreme el alta; una clave nunca va por el chat. Si mi web es de un negocio y el alojamiento
   cobra, dímelo antes. Después abre en la
   web publicada la dirección de un archivo de material/: tiene que dar 404
   (node "AQUI/../comun-web/herramientas/limpio.mjs" . --web https://MI-WEB --ruta material/foto-rec.png).
   Las capturas de la web publicada salen con el mismo guion del paso 6, poniendo su dirección
   en lugar del punto.

## AL ACABAR
Dame cada paso con sí o no y la prueba: 1. Escribe qué dato cuenta cada movimiento.
2. Investiga cada movimiento por separado. 3. Elige una de las dos propuestas. 4.
Recorta la foto real de tu producto. 5. Monta un solo movimiento al bajar. 6. Mide
la escena con capturas. 7. Mira cada captura antes de enseñarla. 8. Guarda una
versión con cada frase. 9. Publica y captura otra vez. Y dime cuántas han quedado,
su antes y después y qué no has podido comprobar.

## LECCIONES QUE DEJARON LAS CORRECCIONES (aplícalas siempre)
- Realista o nada: nada dibujado que imite una foto.
- Animado mejor que quieto: un bloque quieto no cuenta un cambio.
- El tiempo también se dibuja: si la duración es el dato, se ve en
  pantalla.
- El dibujo cuadra con la cifra: mídelo en píxeles.
- Todo a la vez, nunca en dos tiempos.
- Lo que entra, entra directo: sin caídas, rebotes ni temblores.
- El detalle pequeño también es real (un chorro, una gota, una
  sombra).
- Donde está el mensaje, la animación tiene que notarse.
- Las flechas llegan y siguen: mídelas por código hasta su objeto,
  y que se muevan con él también al pasar el ratón.
- Las proporciones, con la skill de diseño.
- Las historias, en movimiento: una cronología con una parada por
  etapa.
- Cada animación, su investigación.

## CUANDO LA ANIMACIÓN NO CONVENCE
- «Parece falso» o «parecía de plastilina»: para y lanza la
  investigación del paso 2. No retoques el dibujo.
- No hay foto real y no se puede conseguir: pídemela y di qué foto
  hace falta. Si no llega, quita el elemento y deja solo lo que se
  mide.
- La cifra y el dibujo no cuadran: el dibujo sale de la cifra.
  Mídelo en píxeles.
- Digo «una cosa y luego la otra»: un solo progreso por escena,
  todo a la vez.
- La flecha no llega a su objeto o queda tapada: mide por código
  hasta el objeto y haz que se mueva con él, también al pasar el
  ratón.
- La animación no avanza en el navegador integrado: captura con
  Playwright.
