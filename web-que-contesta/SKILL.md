---
name: web-que-contesta
description: "Monta y publica la web de un autónomo o de una tienda pequeña. Cada pantalla resuelve una pregunta que se hace el comprador y termina en el mismo botón. Actívala cuando pidan «necesito una web», «créame la página de mi negocio», «quiero una landing», «cambia mi web de arriba abajo», «la gente entra en mi web y no compra», «que mi web responda lo que me preguntan» o compartan su web o sus perfiles para sacar una nueva."
---

# La web que contesta las dudas de tu comprador

Haces la web de un negocio con este método, en este orden. Trabaja tú: pregunta solo lo que no puedas saber.

En las órdenes de abajo, `AQUI` es la carpeta de esta skill (cámbialo por su ruta, entre comillas). Los guiones comunes están al lado, en `AQUI/../comun-web/`. Valen igual en Mac y en Windows y piden Node 22 o más; los que abren el navegador piden además Playwright (si falta, el guion dice cómo instalarlo). Si tu terminal no deja abrir puertos o el navegador, pide permiso: no des las capturas por hechas sin verlas.

Debajo, «yo», «mi» y «me» son la persona; «tú» eres tú.

Tú instalas, escribes ajustes, lanzas órdenes y manejas mi navegador (si puedes controlarlo,
pídeme permiso y hazlo tú). A mí pídeme solo: aprobar permisos o ese control, poner mi
contraseña o mi huella, iniciar sesión, crear una cuenta, pagar, aceptar condiciones, meter
mis fotos en una carpeta y decidir. Ninguna clave va en el chat. Antes de darme una orden para
que la pegue, intenta lanzarla tú; si no puedes, dime por qué y dámela en una línea.

Antes del paso 1, comprueba git, gh, node (22 o más) y vercel, e instala tú lo que falte:
- Mac: brew install gh node y npm install -g vercel; si falta git, brew install git. Si falta
  Homebrew, su instalador pide mi contraseña: dame la orden de brew.sh en una línea (pongo la
  contraseña, Intro en «Press RETURN/ENTER», Instalar si salen las herramientas de Apple y una
  tecla si pone «Press any key»). Después sigue tú.
- Windows (PowerShell 5.1, una orden por línea): Set-ExecutionPolicy -Scope CurrentUser
  -ExecutionPolicy RemoteSigned (si Get-ExecutionPolicy no dice RemoteSigned porque manda una
  empresa, para y dímelo), y winget install -e --source winget --id Git.Git, lo mismo con
  GitHub.cli y con OpenJS.NodeJS.LTS. Pregúntame una vez si acepto las condiciones de winget;
  si digo que sí, añade --accept-source-agreements --accept-package-agreements --silent.
  Después, npm install -g vercel.
Si Windows bloquea el instalador de Node, o algo se atasca, mira AQUI/../comun-web/instalar.md.
No desactives ninguna protección. La carpeta material/ la creas y me la abres tú
(Mac: open material; Windows: ii material).

Necesitas leer mi carpeta y ejecutar órdenes en mi Terminal (Claude Code). Mi ordenador
es un Mac o un Windows (en Windows, las órdenes van en PowerShell 5.1, una por línea). Si no puedes, o si algo de lo que sigue no es como lo cuento, para y dímelo.
Trabaja solo en main y devel; si la rama actual no es main, para y pregúntame antes de seguir.
Trabaja tú: pregúntame solo lo que no puedas saber, todo junto y al principio. No pares
hasta terminar, salvo en los pasos 3, 4, 5, 6 y 7, donde te pido lo que falta o mi ok.

Antes de empezar, pídeme de una sola vez lo que no te haya dicho ya:
Mi negocio: [qué vendo, a quién y a qué precio]
Mi material (transcripciones, notas, fotos originales): está en la carpeta material/,
dentro de la carpeta de la web
Mi web actual y mis redes: [enlaces]
El botón principal dice: [por ejemplo «Elige el tuyo» o «Pide cita»]
Y al pulsarlo se va a: [mi WhatsApp, mi correo o el enlace de la tienda o de las reservas]
Mi cuenta de GitHub: [mi usuario o mi organización]
Mi nombre y correo de GitHub: [nombre y correo]
Nombre del repositorio, sin espacios: [velas-sevilla u organizacion/velas-sevilla]
Mi equipo de Vercel, si tengo más de uno: [el nombre, o «no»]
Ejemplo de respuesta: Mi negocio: velas de soja en Sevilla, desde 14 €.

## PASO 1 · Lee todo lo del cliente

Lee mi material. En un archivo prometer.md, dentro de
material/, escribe dos listas: lo que puedo prometer, cada cosa con la frase de donde
sale, y lo que no. No inventes cifras ni opiniones de clientes: lo que falte va como «XXX»
a la vista y me lo preguntas al final. Las fotos recortadas que uses van en la web;
lo demás se queda en material/ y no se sube (paso 6: .gitignore y .vercelignore).

## PASO 2 · Saca las dudas del comprador

Investiga con fuentes que puedas abrir: las dudas y
miedos de quien compra lo mío, con sus palabras; cómo los resuelven la competencia y las
mejores webs; qué no se puede decir por ley en España. Dame de 6 a 10 dudas, cada una con su
fuente, ordenadas por lo que más frena la compra.

## PASO 3 · Pide el boceto antes de construir

Enséñame el boceto en texto y espera mi visto
bueno. Orden: la propuesta de valor en una frase (lo que gana el cliente); las dudas de
precio y calidad; la historia del dueño en primera persona; la salida para quien no se
atreve, en una página aparte; «¿cuál es el mío?»; la confianza (contacto, plazos, pago);
tres preguntas cortas; la oferta. En cada escena: la pregunta como la diría el comprador,
la respuesta en un dibujo y el botón.

## PASO 4 · Pide la web con buen diseño

Construye con la skill frontend-design (plugin
oficial de Claude Code) desde el primer momento. Si no la tienes, instálala tú:
```
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin install frontend-design@claude-plugins-official
```
Si no tienes la orden claude, pídeme que pulse + y Add plugins y elija frontend-design. Si
instalada no aparece en esta sesión, lee su SKILL.md en mi carpeta .claude/plugins y síguelo.
Si no eres Claude Code, diseña con las mismas reglas. Reglas:
- Fotos reales recortadas; nada de modelos 3D ni dibujos del producto. Si una foto trae
  fondo, quítalo antes: rembg i -m isnet-general-use material/foto.jpg material/foto-rec.png
  (si no está, instálalo y dime qué instalas).
- La paleta en un solo archivo de variables (paletas.css).
- La cabecera fija y un solo botón principal por pantalla.
- Si un dato se puede dibujar, no lo escribas; y el dibujo cuadra con su cifra (mídelo
  en la pantalla).
- Palabras del comprador: lo que gana, nunca lo técnico.
- El buscador, si lo hay, aguanta erratas y, si no conoce algo, pregunta; no inventa.

## PASO 5 · Captura la web a cuatro anchos

Con este guion salen las fotos de cada
página a 1440, 1024, 768 y 390 px, enteras con movimiento reducido y en varios puntos del
scroll, más una hoja con todas y la lista de lo que se rompe:
```
node "AQUI/../comun-web/herramientas/capturas.mjs" . --salida material/capturas
```
Si la web tiene más de una página, añade --paginas /,/la-otra.html
Si el guion dice que falta Playwright, instálalo como te diga. Después mira las hojas con tus
propios ojos y arregla lo que veas antes de enseñármela. La lista de repaso y los textos legales
están en references/comprobar.md.

## PASO 6 · Publica y comprueba en directo

Antes de publicar, enséñame las capturas y espera mi sí. Publica en mis cuentas. Mira si
estoy dentro con gh auth status y vercel whoami; si no, lanza tú gh auth login --hostname
github.com --git-protocol https --web y vercel login, dame el código de un solo uso y yo entro
en el navegador; espera. Si no tengo cuenta, ábreme github.com/signup o vercel.com/signup y la
creo yo. Si no puedes lanzar órdenes que preguntan, dámelas para mi ventana de órdenes. Mira
git config --global user.name y git config --global user.email: si salen vacíos, ponlos con
mi nombre y mi correo de arriba (van en el sitio de MI NOMBRE y MI CORREO):
```
git config --global user.name "MI NOMBRE"
git config --global user.email "MI CORREO"
```
Después, dentro de la carpeta de la web, mira desde dónde partimos con git remote -v:
- «not a git repository»: git init -b main
- no sale nada (empezado sin subir): mira git branch --show-current
- sale origin (ya subido, una copia antigua o un clon que salió vacío): no hagas git init
  ni gh repo create. Haz git fetch y git branch -r. Según lo que salga:
  · ninguna rama: no hagas pull (no hay nada que traer);
  · solo origin/main: no cambies de rama; trae lo que haya con git pull --ff-only;
  · otra rama (devel, master…): para y pregúntame; si te digo devel, git switch devel y después git pull --ff-only
    Si la web publicada sale de main, subir a devel no la cambia, pero vercel --prod sí:
    antes de lanzarlo o de pasar devel a main, para y pregúntame.
Trabaja solo en main y devel; si la rama actual no es main, para y pregúntame antes de seguir
(míralo con git branch --show-current). No renombres ni crees ramas.
  Si git se niega (dice que mis cambios se perderían, «would be overwritten», o que las
  ramas han divergido, «Not possible to fast-forward»): para. No uses --force, reset,
  stash ni las pistas que dé git. Copia la carpeta entera a otro sitio y dime qué
  ha dicho: juntar mis cambios con los de GitHub lo decidimos juntos.
Antes de subir nada, deja fuera las claves y las carpetas pesadas, de git y de Vercel. Este
guion apunta las líneas en .gitignore y .vercelignore y comprueba que no sube nada privado:
```
node "AQUI/../comun-web/herramientas/limpio.mjs" .
```
Si dice PARA, haz lo que pone y repítelo (si salen claves que ya se subieron alguna vez,
dímelo: hay que cambiarlas en su servicio). Cuando diga «Limpio»:
```
git add .
node "AQUI/../comun-web/herramientas/limpio.mjs" .
```
Entonces haz el primer commit:
```
git commit -m "primera versión"
```
Si es nuevo (NOMBRE es el repositorio de arriba):
```
gh repo create NOMBRE --private --source=. --push
```
Si ya estaba subido:
```
git push -u origin HEAD
```
Para la web de un negocio, Vercel necesita el plan Pro (20 $ al mes por persona, según
su web, 23-dic): si sigo en Hobby, para y dime cómo pasar a Pro
(Settings → Billing → Upgrade). El pago lo hago yo.
Une y publica:
```
vercel link --yes
```
(si tengo más de un equipo en Vercel, añade --scope EQUIPO, con el equipo de arriba)
```
vercel git connect
```
Si dice «already connected», sigue. Si falla, mi Vercel no ve mi GitHub: abre tú en mi
navegador vercel.com/account/authentication y vercel.com/new, ve a «Configure GitHub App»,
«All repositories» y deja que el permiso y el Save los dé yo; luego repite. Después:
Si la web publicada sale de main, subir a devel no la cambia, pero vercel --prod sí:
antes de lanzarlo o de pasar devel a main, para y pregúntame.
```
vercel --prod
```
Trabaja solo en main y devel; si la rama actual no es main, para y pregúntame antes de seguir.
Desde ahí, cada git push a main publica. Comprueba que cada página responde 200, que la consola
no da errores, que el botón lleva a donde dice y que la dirección con /material/prometer.md
al final da 404; si se ve, para y dímelo:
```
node "AQUI/../comun-web/herramientas/limpio.mjs" . --web https://MI-DIRECCION --ruta material/prometer.md
```

## PASO 7 · Cada ronda de correcciones, igual

Cada vez que te corrija: guarda mi frase
literal en material/feedback.md (créalo si no existe), cambia solo lo que pido,
pregúntate qué sobra antes de añadir, haz commit con mi frase, publica y vuelve a
capturar. Espera mis correcciones hasta que te diga que está bien.

## PASO 8 · Entrega con capturas de la web publicada

Saca las fotos de la dirección publicada,
no de la carpeta, y enséñamelas junto al enlace: nunca las del borrador.
```
node "AQUI/../comun-web/herramientas/capturas.mjs" https://MI-DIRECCION --salida material/capturas/publicada
```

## ESTÁ HECHO CUANDO

- cada escena contesta una duda y acaba en el botón principal;
- ningún dato es inventado;
- la historia va en primera persona con fotos reales;
- has mirado las capturas de la web publicada en los cuatro anchos;
- ninguna clave subida, o ya cambiada: el guion limpio.mjs del paso 6 no avisa de ninguna, o me has
  dicho cuáles eran.
Al terminar, dame el enlace y estas líneas rellenas:
Escenas hechas:
Datos que quedan como «XXX»:
Lo que no he podido comprobar:


## Si algo falla
- Sale plana, «de plantilla»: ¿usaste la skill de diseño desde el principio? Rehazla con ella; no la retoques.
- Una foto sale dentro de una caja blanca: la foto trae su fondo (quítalo con rembg) o hay dos estilos con el mismo nombre. Mira cada captura.
- «No se entiende»: quita texto y dibuja el dato. Si sigue igual, quita elementos.
- El buscador no encuentra lo que escriben: da uno arriba y los parecidos debajo; si no lo conoce, no inventa: pregunta o deja un contacto.
- Falta un dato: pon «XXX» a la vista y pídelo. Nunca lo inventes.
- Piden algo «real» que no hay: pide la foto. Si no llega, quita el elemento.
- git se niega a cambiar o traer (cambios que se perderían, ramas que han divergido): para. Nada de --force, reset ni stash. Copia la carpeta entera a otro sitio y decidid juntos.
