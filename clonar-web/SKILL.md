---
name: clonar-web
description: "Copia una web PROPIA (o con permiso escrito de su dueño) a otro dominio: estilos, textos, fotos y productos, con su base, en GitHub y Vercel, sin tocar la original ni el correo. Úsala siempre que digan «clona mi web», «copia mi tienda», «quiero mi web en otro dominio», «no tengo el código de mi web», «sácame mi web de ese proveedor» o «copia los textos e imágenes de mi web»."
---

# Clonar tu web

Copias una web en otro dominio en doce pasos. Trabaja tú. Pregunta solo lo que no puedas saber, todo junto y al principio. Trabajas en la carpeta de este chat; si no la ves o no puedes ejecutar órdenes en ella, para.

**Solo se copia una web propia o con permiso escrito de su dueño. Lo primero es preguntarlo.** Si la respuesta es no, o no está clara, no se descarga nada.

Si la persona solo quiere los textos y las fotos de su web, haz el paso 1 y entrégale `material/original/`.

En las órdenes de abajo, `AQUI` es la carpeta de esta skill (cámbialo por su ruta, entre comillas). Los guiones comunes están al lado, en `AQUI/../comun-web/`. Valen igual en Mac y en Windows y piden Node 22 o más; los que abren el navegador piden además Playwright (si falta, el guion dice cómo instalarlo). Si tu terminal no deja abrir puertos o el navegador, pide permiso: no des las capturas por hechas sin verlas.

Debajo, «yo», «mi» y «me» son la persona; «tú» eres tú.

## LO QUE NECESITAS SABER (pídelo todo junto; los huecos [ASÍ] valen para todo el texto)
Web de origen: [DIRECCIÓN]
Dominio nuevo: [DOMINIO], comprado en [PROVEEDOR DEL DOMINIO]
Mi usuario de GitHub: [USUARIO] (nunca mi contraseña)
Proyecto de Supabase vacío: [PROYECTO DE SUPABASE]
Nombre del repositorio y del proyecto de Vercel (corto, sin espacios): [NOMBRE]
De dónde salen los productos: [API pública de la tienda, o NO LA SÉ]
Mi ordenador: [Mac o Windows]
Si te falta alguno, pregúntamelo antes de seguir.

## ANTES DE EMPEZAR (una sola tanda y un solo «sí»)
1. Comprueba y dime qué falta: conectores de Supabase y de Vercel (y el del proveedor del
   dominio, si lo hay), `gh auth status`, la aplicación de Vercel instalada en GitHub (no basta
   con entrar en Vercel con GitHub), Node 22 o superior (`node -v`), Python
   (`python3 --version`; en Windows, `python --version`) y `vercel --version`. Si falta algo,
   dame su orden de instalación, en una línea (está en AQUI/../comun-web/instalar.md).
2. Dime juntos todos los permisos que voy a tener que dar y espera mi «sí».
3. Una orden o instalación que la app no te deje lanzar, dámela en una línea y la pego yo.
4. Ninguna clave va en el chat. En GitHub o Vercel, dame la ruta pantalla a pantalla.
5. Crea aquí la carpeta `material/` para tus archivos de trabajo. Esa carpeta no se publica.

## EL ENCARGO (literal, no lo cambies)
La web es mía o tengo permiso escrito de su dueño; si no, para. (Pregúntamelo siempre,
aunque parezca evidente: «¿Es tuya, o tienes permiso escrito de su dueño?») Si es para un negocio y mi
Vercel es Hobby (gratis), para: hace falta Pro, 20 $ al mes por persona. Trabaja solo en main y
devel; si la rama actual no es main, para y pregúntame antes de seguir. No subas claves ni material/: apúntalos en .gitignore y .vercelignore, las
listas de lo que no se sube. Replica la web actual de [DIRECCIÓN] sin
rediseñar. El código original no lo tengo: reconstrúyela a partir de lo que se ve públicamente.
Copia los productos, fotos, precios y categorías a tablas nuevas de Supabase, con solo lectura
pública. No copies pedidos ni clientes. La tienda original es solo lectura. Sube el código a un
repositorio privado, publícalo en Vercel y conecta [DOMINIO]. Mira los DNS antes de tocarlos y
no borres los de correo. La copia no cobra: comprar lleva a la tienda original. Ponle noindex.
Comprueba de verdad y dime lo que no hayas podido comprobar. Al acabar, tiene que cumplirse todo
esto. La copia se ve igual que la original y los listados salen en el mismo orden. La clave
pública solo puede leer, nada personal. Comprar lleva a la tienda original, cada página lleva
noindex y los registros MX y TXT del correo siguen como estaban.

## LOS 12 PASOS (cada uno acaba en su COMPRUEBA; sin ella, no pases al siguiente)

### PASO 1 · Estudiar la web

  Descarga un ejemplo de cada tipo de página (portada, listados, ficha,
  textos), los estilos, las fuentes y las imágenes, y ábrela.
  Con el permiso ya confirmado, este guion baja páginas, estilos, letras, fotos y textos:
```
node "AQUI/herramientas/copiar-web.mjs" [DIRECCIÓN] material/original --tengo-permiso
node "AQUI/../comun-web/herramientas/capturas.mjs" [DIRECCIÓN] --paginas /,/LISTADO,/UNA-FICHA --salida material/capturas/original
```
  material/original/inventario.json dice qué hay en cada página. El guion solo lee.
  COMPRUEBA: tienes ese ejemplo de cada tipo y has visto la web.

### PASO 2 · Reutilizar lo público

  Mismo CSS y mismo marcado; no dibujes de nuevo.
  COMPRUEBA: los estilos y las fuentes de la original están en tu carpeta.

### PASO 3 · Entender lo que se mueve

  Lo del navegador está en sus archivos JavaScript: rehazlo
  igual. Lo del servidor (un buscador, por ejemplo) no se ve: dedúcelo con consultas y dime que
  es una aproximación.
  COMPRUEBA: me das la lista de lo rehecho igual y de lo aproximado.

### PASO 4 · Pasar los datos de base a base

  Que Supabase pida ella misma los productos a la API
  pública de la tienda, con la extensión http. Se activa en Database → Extensions, o:
    create extension if not exists http with schema extensions;
  Si puse NO LA SÉ, busca tú en la web original de dónde salen los productos y dime la dirección
  y un ejemplo de lo que devuelve, sin copiar nada todavía. Si la tienda no tiene API pública,
  PARA y dímelo. La consulta la escribes tú, con la dirección de esa API. Los productos no pasan
  por este chat. Guárdalos en las tablas nuevas y, al terminar, desactiva http.
  COMPRUEBA: el número de productos de tus tablas es el de la tienda y http ya no está activada.

### PASO 5 · Cerrar los permisos

  Activa la seguridad por filas (RLS) en todas las tablas. Lectura
  pública solo en el catálogo. Ejecuta tú este SQL, con el conector de Supabase (si no puedes,
  dámelo para que lo pegue en «SQL Editor» de mi proyecto), una vez por tabla del catálogo
  (aquí, productos). Si falla, dímelo.
    alter table public.productos enable row level security;
    revoke all on table public.productos from anon, authenticated;
    grant select on table public.productos to anon, authenticated;
    drop policy if exists lectura on public.productos;
    create policy lectura on public.productos for select to anon, authenticated using (true);
  Lo que la web original no enseña va a una tabla privada: solo las dos primeras líneas y, si
  hace falta algo de ella, una función que devuelva solo lo necesario.
  COMPRUEBA: con la clave pública (la «publishable»: la ves con el conector o en Connect o
  Settings → API Keys, de Supabase), prueba tú las tres cosas: escribir en el catálogo falla,
  leer la tabla privada no devuelve nada y leer el catálogo funciona.

### PASO 6 · Montar la web

  Un programa de Node sin dependencias junta las plantillas con los
  productos y genera páginas fijas. Rehaz en JavaScript sencillo el menú del móvil, el buscador,
  el orden, las páginas de los listados y, si lo hay, el cuestionario. El contacto abre el
  correo.
  COMPRUEBA: el programa genera todas las páginas sin errores y funciona en local.

### PASO 7 · Quitar lo que no toca

  Fuera las estadísticas y los avisos de cookies. noindex en cada
  página y en la cabecera del servidor: va en vercel.json, en la raíz:
  {"outputDirectory":"PUBLIC","headers":[{"source":"/(.*)","headers":[{"key":"X-Robots-Tag","value":"noindex"}]}]}
  (PUBLIC es la carpeta donde genera tu programa.)
  COMPRUEBA: cada página lleva noindex y vercel.json tiene la cabecera. Ya publicada (paso 11),
  esta orden la enseña (en Mac y en Windows, cada una la suya):
    curl -sI https://[DOMINIO] | grep -i x-robots-tag
    curl.exe -sI https://[DOMINIO] | Select-String -Pattern x-robots-tag

### PASO 8 · Probar en local

  Capturas en ordenador y en móvil, en `material/capturas/`. Compara con
  la original el orden de cada listado (PUBLIC es la carpeta donde genera tu programa):
```
node "AQUI/../comun-web/herramientas/capturas.mjs" PUBLIC --paginas /,/LISTADO.html,/UNA-FICHA.html --salida material/capturas/copia
node "AQUI/herramientas/comparar.mjs" [DIRECCIÓN]/LISTADO PUBLIC/LISTADO.html --selector "EL-NOMBRE-DE-CADA-PRODUCTO" --comprar "EL-BOTÓN-DE-COMPRAR"
```
  COMPRUEBA: portada y listados se parecen y salen en el mismo orden. Dime cuántos.

### PASO 9 · Subirla a GitHub y Vercel

  Repositorio privado en mi GitHub y proyecto de Vercel
  enlazado a él, para que cada cambio subido se publique solo.
  a) Cuentas. Mira `gh auth status` y `vercel whoami`; si no estoy dentro, pídeme que escriba en
     mi terminal `gh auth login` y `vercel login`. Las preguntas cambian con la versión: elijo
     GitHub.com, HTTPS, Yes y Login with a web browser; el código de un solo uso lo pego yo en
     el navegador y caduca en unos 15 minutos: avísame (si caduca, repite `gh auth login`).
  b) Carpeta. Entra en la de este chat con `cd` y la ruta entre comillas; comprueba con `pwd`
     (en Windows, `Get-Location`) que estás en ella; si no, PARA y pregúntame. Decide el caso
     con `git status` y `git remote -v`: sin repositorio, caso 1 y `git init -b main`. Con
     repositorio y sin dirección, caso 2: no hagas `git init`. Con dirección, caso 3: no hagas
     `gh repo create`; haz `git fetch` y `git status -sb`, y si dice «behind», PARA y dime que
     mi copia va por detrás: ni pull ni push. En los tres, mira la rama
     (`git branch --show-current`). Trabaja solo en `main` y `devel`; si la rama actual no es
     `main`, para y pregúntame antes de seguir: no la renombres ni subas nada.
  c) Antes del primer `git add`, deja fuera claves, node_modules/, .vercel y material/:
```
node "AQUI/../comun-web/herramientas/limpio.mjs" .
```
     Si dice PARA, haz lo que pone y repítelo. Cuando diga «Limpio», `git add .` y lanza el
     guion otra vez. Antes del commit, mira `git config user.name` y `git config user.email`:
     si falta alguno, pídeme mi nombre y el correo de mi GitHub y ponlos con
     `git config --global`. Luego el commit:
       git commit -m "primera versión"
     Si una clave ya estaba subida a GitHub, sigue en su historial: dímelo.
  d) Mira qué plan tiene mi cuenta de Vercel. Si es Hobby y esto es para un negocio, para y dime
     cómo pasar a Pro (vercel.com, Settings → Billing → Upgrade). Luego
     `gh repo create [NOMBRE] --private --source=. --push` (en el caso 3, en su lugar,
     `git push -u origin main`). Después `vercel link`: Vercel hace unas preguntas (cuenta o
     equipo, proyecto nuevo con el nombre [NOMBRE], no conectar Git aquí y no bajar variables);
     cambian con la versión: léelas. Luego `vercel git connect` y, por último, `vercel --prod`.
     Si Vercel no ve mi repositorio, pídeme instalar su aplicación: github.com/apps/vercel →
     Install → mi cuenta → All repositories → Install. Publicado, abre en la web la ruta de un
     archivo de material/: tiene que dar 404.
  COMPRUEBA: `git --no-pager log --oneline -n 5` enseña el primer commit, github.com enseña mi
  repositorio privado y un cambio subido con `git push` aparece publicado solo.

### PASO 10 · Conectar el dominio

  Mira quién lleva los DNS: `dig NS [DOMINIO] +short` (en Windows,
  `nslookup -type=ns [DOMINIO]`): ese nombre dice en qué panel se entra. Antes de tocar nada,
  guarda cómo están los DNS en material/dns-antes.txt: copia TODOS los registros (tipo, nombre,
  valor y prioridad; sobre todo los MX y los TXT, que son los del correo) y enséñame el archivo
  de DNS antes de seguir. Luego, una orden por línea:
    vercel domains add [DOMINIO] [NOMBRE]
    vercel domains add www.[DOMINIO] [NOMBRE]
  Vercel enseña los valores que hay que poner: cambia solo el registro A y el www. No toques ni
  borres los MX ni los TXT.
  COMPRUEBA: los registros MX y TXT son idénticos a los de material/dns-antes.txt.

### PASO 11 · Comprobar en el dominio

  Páginas, productos, botones de compra, certificado.
  COMPRUEBA: cada botón de compra lleva a la tienda original, el candado está cerrado, las
  pruebas del paso 5 dan lo mismo y la orden del paso 7 enseña noindex.

### PASO 12 · Apuntarlo

  Un archivo material/NOTAS.md con dónde está el código, cómo se publica y
  qué no hace.
  COMPRUEBA: material/NOTAS.md existe y dice qué no hace.

## SI PASA ESTO
- Listados vacíos y la web es Next.js: parte de la página llega en trozos ocultos al final del
  HTML (suelen ser llamadas self.__next_f.push). Recompónlos.
- Una categoría madre sale vacía: que enseñe también los productos de sus hijas.
- El certificado falla unos minutos tras cambiar el dominio: es normal.

## AL TERMINAR, DAME el enlace de la copia, qué has comprobado y cómo (con cifras), lo que no has
podido comprobar o es aproximación, y dónde está el código y cómo se publica.
