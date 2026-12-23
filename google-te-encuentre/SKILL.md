---
name: google-te-encuentre
description: "Deja una web lista para que Google la encuentre y la da de alta en Search Console: mapa, robots, títulos, descripciones, canónica, idioma, redirección de www y regla para las páginas nuevas. Úsala siempre que digan «que Google me encuentre», «no salgo en Google», «haz el SEO», «dame de alta en Google», «Search Console», «sitemap» o «¿Google puede leer mi web?»."
---

# Tu web apuntada en Google para que te encuentren

Dejas la web lista para que Google la encuentre, en estas seis fases y en este orden.

En las órdenes de abajo, `AQUI` es la carpeta de esta skill (cámbialo por su ruta, entre comillas). Los guiones comunes están al lado, en `AQUI/../comun-web/`. Valen igual en Mac y en Windows y piden Node 22 o más; los que abren el navegador piden además Playwright (si falta, el guion dice cómo instalarlo). Si tu terminal no deja abrir puertos o el navegador, pide permiso: no des las capturas por hechas sin verlas.

Para la fase 5 hace falta manejar el navegador de la persona (Claude in Chrome o el control del navegador que tengas). Si aún no puedes, instala Chrome tú si falta y abre la página de la extensión: ella pulsa «Añadir a Chrome» y entra con su cuenta.

Debajo, «yo», «mi» y «me» son la persona; «tú» eres tú.

Necesitas estar en la carpeta del código de mi web y poder leer, editar archivos y ejecutar
órdenes. Si algo de esto no es así, para y dímelo. Mira si el ordenador es Mac o Windows y
dímelo (en Windows, PowerShell 5.1: una orden por línea, sin && ni ||).

Mis tres datos. Los que no te haya dicho, propónlos tú y pregúntamelos juntos al acabar la fase 1:
1. Mi web (si no contesto: la que veas en la carpeta o en el panel donde se publica; si no sale, pregúntamela ya).
2. Qué hago y dónde, en una frase (si no contesto: la sacas del texto de mi web y me la enseñas).
3. Con www o sin www (si no contesto: la que hoy responde sin redirigir; si responden las dos, sin www).

Antes de empezar, comprueba git y Node 22 o más, e instala tú lo que falte (Mac: brew install
git node, o el instalador oficial; Windows: winget install --id Git.Git -e --source winget y
winget install --id OpenJS.NodeJS.LTS -e --source winget).

Reglas para todo el encargo:
- Háblame en sencillo, sin palabras técnicas sin explicar.
- No publiques nada sin mi «sí».
- No inventes precios, plazos, servicios ni opiniones.
- No cambies el nombre de ningún archivo.
- Si algo pide una clave, una cuenta nueva o dinero, para y pregúntame.
- Yo solo apruebo, inicio sesión, pongo mi huella o contraseña, acepto condiciones y decido: avísame y espera. Todo lo demás (instalar, clics, ajustes y órdenes) lo haces tú; no me mandes hacerlo a mí.

## FASE 1 · MIRAR, SIN TOCAR NADA
**A.** Haz la lista de páginas públicas (las ve cualquiera sin entrar) y la de privadas: el acceso, el panel, las firmas, las plantillas de correo y todo lo que hay en /api. Si una página no está en esa lista y no la enlaza ninguna otra, pregúntame de qué lado va.
**B.** De cada página pública, dime su título y su descripción, y cuáles se repiten.
**C.** Dime si hay sitemap.xml (el mapa: la lista de páginas para Google), robots.txt (lo que Google no debe mirar), etiqueta canónica (la dirección oficial de cada página) e idioma «es». Dime qué páginas públicas llevan noindex (la orden de no apuntarlas), en la etiqueta robots o en la cabecera X-Robots-Tag.
**D.** Comprueba si la web responde con www y sin www. Si no puedes, dilo.
Este guion te da casi todo de una vez, sin cambiar nada (en «carpeta», la que se publica):
```
node "AQUI/herramientas/comprobar-google.mjs" . --direccion https://MI-DIRECCION
node "AQUI/herramientas/comprobar-google.mjs" https://MI-DIRECCION
```
La primera orden mira los archivos; la segunda, la web publicada y si la otra dirección salta.
Con --privadas nombre1,nombre2 le dices qué más es privado. Repasa tú lo que el guion no sabe
(por ejemplo, páginas que hace un programa y no son archivos .html).
Enséñame esas cuatro cosas en una lista corta, con los datos que propones de los tres de arriba, y para hasta que te diga «sigue».

## FASE 2 · LA DIRECCIÓN BUENA
**E.** La del dato 3 (la mía o la que te he aceptado) es «la dirección buena».

## FASE 3 · ARREGLAR EN EL CÓDIGO
Antes de tocar nada, guarda una copia de la carpeta en ~/Documents, en una carpeta «copia_web» con la fecha de hoy (en Windows, en Documentos), que no se publica.
**F.** Crea o corrige sitemap.xml en la raíz de lo que se publica: solo páginas públicas, con la dirección buena y sin priority ni changefreq. En el mapa y en la canónica usa la dirección final, la que responde sin redirigir (mira vercel.json, cleanUrls y las rutas del programa con que está hecha la web). La portada va como «/»; los espacios, como %20.
**G.** Crea o corrige robots.txt: deja fuera las privadas y nombra el mapa con su dirección completa. Nunca «Disallow: /».
**H.** En cada página pública: un título propio (qué es + el nombre del negocio) y una descripción propia de una o dos frases, sacados del texto de la página y de mi frase de arriba; la etiqueta canónica a sí misma, y el idioma «es» (si dice otro, cámbialo). Quita el noindex de las públicas; si alguna parece llevarlo a propósito, pregúntame.
**I.** Si la web responde con las dos direcciones, dime dónde se pone que la otra salte a la buena con una redirección permanente. En Vercel es el panel del proyecto, en Dominios. Con mi «sí» y mi sesión iniciada, hazlo tú en mi navegador. Solo si de verdad no puedes, dime los pasos.
**J.** Comprueba que el mapa y el robots se leen, que no queda ningún título repetido ni página pública con noindex, y dímelo. Ábrela en local o, si no puedes, lee los archivos.
Vuelve a lanzar la primera orden de la fase 1 hasta que no salga ningún fallo.

## FASE 4 · PUBLICAR
**K.** Crea o completa .gitignore y .vercelignore, sin borrar lo que haya, con .env*, node_modules/
y material/. En .vercelignore añade además CLAUDE.md (y AGENTS.md si existe): son notas tuyas y no salen en la web. Si
una página usa archivos de material/, para y dímelo.
**L.** Comprueba que no sube nada privado. Este guion hace K y L:
```
node "AQUI/../comun-web/herramientas/limpio.mjs" . --vercel-extra CLAUDE.md
```
Si dice PARA, para y dímelo. Si dice que no hay git, dímelo y sigue en M (sin hacer git init ni mirar lo de abajo). Si el Mac pide instalar
herramientas de Apple, pulsa Instalar tú y déjame a mí las condiciones y la contraseña. Comprueba
git config user.name y git config user.email; si salen vacíos, pídemelos. Mira git branch
--show-current: trabaja solo en main y devel; si la rama actual no es main, para y pregúntame
antes de seguir. Si la web se publica con git, ejecuta git push --dry-run origin main (no sube
nada): si pide usuario o contraseña, o da error, para y dímelo.
**M.** Enséñame qué ha cambiado y pídeme el «sí». Con mi «sí», publica como se publica siempre esta web. Si no sabes cómo, para y pregúntame. Después, si en I te faltaba mi paso, espera a que te diga que está hecho.
**N.** Abre la dirección buena con /sitemap.xml, con /robots.txt y cada dirección del mapa: responden sin redirigir y sin noindex. Abre la otra dirección y comprueba que salta a la buena. Si hay .env, material/ o CLAUDE.md, abre en la web la ruta de un archivo suyo: tiene que dar 404.
Para lo del mapa y la otra dirección: node "AQUI/herramientas/comprobar-google.mjs" https://MI-DIRECCION

## FASE 5 · GOOGLE SEARCH CONSOLE, CON CLAUDE IN CHROME
**O.** Abre https://search.google.com/search-console y espera a que inicie sesión con mi cuenta de Google.
**P.** Añade una propiedad de tipo «Dominio» con mi dominio sin www ni https.
**Q.** Copia el registro TXT que da Google. Mira dónde se gestiona el DNS de mi dominio (sus servidores de nombres: «dig NS» y el dominio; en Windows, «nslookup -type=ns» y el dominio) y dime de quién es ese panel. Ábremelo y espera a que inicie sesión. Si el panel solo deja una cuenta abierta y el dominio está en otra, dime cuál y espera a que cambie yo.
**R.** Añade el TXT en la raíz del dominio. Si el desplegable del tipo de registro no se deja rellenar, elige «TXT» con el teclado. No borres ni cambies ningún otro registro.
**S.** Vuelve a Search Console y pulsa «Verificar». Si falla, espera: el DNS tarda horas. Vuelve a probar más tarde y no lo des por fallado.
**T.** Ya verificado, envía el mapa en «Sitemaps»: la dirección buena con /sitemap.xml.

## FASE 6 · APUNTA CADA PÁGINA NUEVA EL MISMO DÍA
**U.** Añade este párrafo al CLAUDE.md de esta carpeta (si eres ChatGPT o Codex, a AGENTS.md; créalo si no existe), sin las comillas y con la dirección buena en su sitio. Si la web está en Vercel y la carpeta usa git, súbelo como en M, pidiéndomelo antes, y después abre en la web /CLAUDE.md (o /AGENTS.md): tiene que dar 404; si no, para y dímelo. Si está en otro sitio, no lo subas y dímelo: podría quedar a la vista. El párrafo:
«La dirección buena de esta web es [LA DIRECCIÓN BUENA]. Cada página pública nueva entra en sitemap.xml el mismo día, con esa dirección y sin redirigir, su título y su descripción propios, su canónica, idioma es, sin noindex y con un enlace desde otra página. Las privadas no entran nunca. Los registros TXT de Google no se borran nunca del DNS.»
**V.** Lee tú del disco ese archivo y enséñame la línea.
**W.** Con mi «sí», deja programada en tu app, para dentro de 14 días, una tarea que abra Search Console y me diga qué búsquedas me han encontrado en los últimos 28 días y qué páginas no están en Google y por qué, sin cambiar nada. Si tu app no deja programar, dime la fecha en que te lo tengo que pedir.

## INFORME FINAL (rellena cada línea):
- Páginas públicas en el mapa: __
- Páginas privadas fuera del mapa: __
- Títulos repetidos antes: __ · después: __
- Públicas con noindex antes: __ · después: __
- Dirección buena: __ · la otra salta a ella: sí / no / falta (dónde)
- Publicado: sí / no
- Search Console: verificada sí / no · mapa enviado sí / no
- Regla en CLAUDE.md: sí / no
- Mirada a las dos semanas programada: sí / no (fecha)
- Lo que no he podido comprobar: __

## COMPROBACIONES FINALES (todas en sí antes de dar el encargo por hecho):
- [ ] 1. La dirección buena con /sitemap.xml se abre y solo lista páginas públicas.
- [ ] 2. /robots.txt deja fuera lo privado y nombra el mapa.
- [ ] 3. Cada página pública tiene su título y su descripción, sin repetir.
- [ ] 4. Cada página pública lleva su canónica a la dirección buena.
- [ ] 5. La otra dirección salta a la buena.
- [ ] 6. Search Console tiene el dominio verificado.
- [ ] 7. El mapa está enviado en Search Console.
- [ ] 8. La regla para las páginas nuevas está en el CLAUDE.md (la línea de V).
