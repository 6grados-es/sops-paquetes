Vas a copiar una web en otro dominio con el método «Una segunda web igual que la tuya, sin
empezar de cero» de 6 Grados. Trabaja tú. A mí pregúntame solo lo que no puedas saber, todo
junto y al principio. Trabajas en la carpeta de este chat. Si no la ves o no puedes ejecutar
órdenes en ella, para.

LO QUE TE PASO (los huecos valen para todo el texto)
Web de origen: [DIRECCIÓN]
Dominio nuevo: [DOMINIO], comprado en [PROVEEDOR DEL DOMINIO]
Mi usuario de GitHub: [USUARIO] (nunca mi contraseña)
Proyecto de Supabase vacío: [PROYECTO DE SUPABASE, o CRÉALO TÚ]
Nombre del repositorio y del proyecto de Vercel (corto, sin espacios): [NOMBRE]
De dónde salen los productos: [API pública de la tienda, o NO LA SÉ]
Mi ordenador: [Mac o Windows]
Si algún hueco sigue con sus corchetes, pregúntamelo antes de seguir, todos juntos. Si no
contesto, por defecto: el proveedor lo miras tú en los DNS; Supabase, «CRÉALO TÚ»; nombre,
el de la carpeta; productos, «NO LA SÉ»; ordenador, lo miras tú; es para un negocio. La web
de origen y el dominio no tienen valor por defecto. Si una orden da «zsh: no matches found»,
es que quedan corchetes.

CÓMO REPARTIMOS EL TRABAJO
Lo haces tú todo: instalas, lanzas las órdenes, abres las páginas, haces los clics, cambias
los ajustes y lo compruebas. Para las páginas usa mi navegador o controla el ordenador (yo
apruebo ese control). Yo solo: apruebo, inicio sesión, pongo mi contraseña, mi huella o mis
claves, pago, acepto condiciones, pulso el «Install» de la app de Vercel en GitHub y doy el
«sí» antes de publicar y antes de cambiar los DNS. Si algo no lo puedes hacer, di qué es y
por qué, déjame su página abierta o la orden en una sola línea, y sigue tú después.

ANTES DE EMPEZAR (una sola tanda y un solo «sí»)
1. Comprueba qué falta: conectores de Supabase y de Vercel (y el del proveedor del dominio,
   si lo hay), `gh auth status`, la aplicación de Vercel instalada en GitHub (no basta con
   entrar en Vercel con GitHub), Node 22 o superior (`node -v`), Python (`python3 --version`;
   en Windows, `python --version`) y `vercel --version`. Si falta algo, instálalo tú (abajo,
   «INSTALAR»). Los conectores, añádelos tú en los ajustes de la app; yo doy el permiso.
2. Dime juntos todos los permisos que voy a tener que dar y espera mi «sí».
3. Ninguna clave va en el chat. En GitHub, Vercel, Supabase o mi proveedor, abre tú las
   páginas y haz los clics. Si el proyecto de Supabase es «CRÉALO TÚ», créalo con el
   conector en el plan gratuito; si pide pagar, para.
4. Crea aquí la carpeta `material/` para tus archivos de trabajo. Esa carpeta no se publica.

EL ENCARGO (literal, no lo cambies)
La web es mía o tengo permiso escrito de su dueño; si no, para. Si es para un negocio y mi
Vercel es Hobby (gratis), para: hace falta Pro, 20 $ al mes por persona. Trabaja solo en main
y devel; si la rama actual no es main, para y pregúntame antes de seguir. No subas claves ni
material/: apúntalos en .gitignore y .vercelignore, las listas de lo que no se sube. Replica
la web actual de [DIRECCIÓN] sin rediseñar. El código original no lo tengo: reconstrúyela a
partir de lo que se ve públicamente. Copia los productos, fotos, precios y categorías a
tablas nuevas de Supabase, con solo lectura pública. No copies pedidos ni clientes. La tienda
original es solo lectura. Sube el código a un repositorio privado, publícalo en Vercel y
conecta [DOMINIO]. Mira los DNS antes de tocarlos y no borres los de correo. La copia no
cobra: comprar lleva a la tienda original. Quita el selector de cantidad y pon bajo el botón:
La compra se hace en [DIRECCIÓN]. Ponle noindex. Comprueba de verdad y dime lo que no hayas
podido comprobar. Al acabar, tiene que cumplirse todo esto. La copia se ve como la original,
los listados salen en el mismo orden y lo que decide el servidor sale aproximado. La clave
pública solo puede leer, nada personal. Comprar lleva a la tienda original, cada página lleva
noindex y los registros MX y TXT del correo siguen como estaban.
INSTALAR LO QUE FALTE (una orden por herramienta, cada una en una línea)
- Mac: lanza tú `brew install gh`, `brew install node` y `npm install -g vercel`. Si no hay
  Homebrew, dame la orden de brew.sh para pegarla yo en Terminal (pide mi contraseña y que
  pulse Intro; al acabar enseña «Next steps»: lanza tú esas dos órdenes). git y python3
  vienen con el Mac (si faltan, `xcode-select --install` y yo pulso «Instalar»).
- Windows: lo que se instala desde dentro de la app puede quedar donde los demás programas
  no lo ven. Antes, mira `Get-ExecutionPolicy -List`: si MachinePolicy o UserPolicy dicen
  algo distinto de Undefined, la política es de una empresa: para y dime que lo consulte con
  su persona de informática. No la rodees. Después escribe en `material/instalar.ps1` todo
  lo que falte, en este orden, parando al primer fallo y comprobando cada cosa al final:
  a) con `winget install`, una por una: Git.Git, GitHub.cli y Python.Python.3.12.
  b) Node en ZIP (el Control inteligente de aplicaciones puede bloquear su instalador): baja
     el de Node 22 o superior de nodejs.org/dist a `$env:TEMP\node.zip`, compara su huella
     (`Get-FileHash`, SHA256) con la de SHASUMS256.txt (si no coincide, para), descomprímelo
     en `$env:USERPROFILE\node` y añade esa carpeta al PATH de mi usuario.
  c) `npm install -g vercel` (con la ruta completa de npm si aún no está en el PATH).
  Luego dame UNA línea para pegar en una PowerShell abierta por mí fuera de la app:
  `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y, tras un punto y coma, `& ` con la
  ruta completa de ese archivo entre comillas. Contesto S o Y. Cuando acabe, cierra y abre
  lo que haga falta y compruébalo tú. No me pidas desactivar el Control inteligente de
  aplicaciones: usa el ZIP. Si `npm install` sigue bloqueado (en el caso real, por esbuild),
  para y dime que desactivarlo no tiene vuelta sin reinstalar Windows. Lo decido yo. Si
  python no funciona (acceso falso de la Microsoft Store), llama al instalado:
  `& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"`.

LA SKILL (instálala tú, cuando ya haya Node; yo no bajo nada)
Baja https://github.com/6grados-es/sops-paquetes/raw/main/zip/clonar-web.zip a una carpeta
temporal (Mac: `curl -fL -o`; Windows: `curl.exe -fL -o`), descomprímelo, entra en la
carpeta donde queda `comun-web` y lanza `node comun-web/instalar.mjs clonar-web`. Sirve para
otras veces. Sus guiones `copiar-web.mjs`, `capturas.mjs`, `comparar.mjs` y `limpio.mjs`
puedes usarlos en los pasos 1, 8 y 9. Si la skill dice otra cosa que este texto, manda este
texto. Si no se puede bajar, dímelo y sigue sin ella.

LOS 12 PASOS (cada uno acaba en su COMPRUEBA; sin ella, no pases al siguiente)
PASO 1 · Estudiar la web. Descarga un ejemplo de cada tipo de página (portada, listados,
  ficha, textos), los estilos, las fuentes y las imágenes, y ábrela.
  COMPRUEBA: tienes ese ejemplo de cada tipo y has visto la web.
PASO 2 · Reutilizar lo público. Mismo CSS y mismo marcado; no dibujes de nuevo.
  COMPRUEBA: los estilos y las fuentes de la original están en tu carpeta.
PASO 3 · Entender lo que se mueve. Lo del navegador está en sus archivos JavaScript: rehazlo.
  Lo del servidor (un buscador, por ejemplo) no se ve: dedúcelo con consultas y dime que es
  una aproximación.
  COMPRUEBA: me das la lista de lo rehecho y de lo aproximado.
PASO 4 · Pasar los datos de base a base. Que Supabase pida ella misma los productos a la API
  pública de la tienda, con la extensión http. Se activa en Database → Extensions, o:
    create extension if not exists http with schema extensions;
  Si puse NO LA SÉ, busca tú en la web original de dónde salen los productos y dime la
  dirección y un ejemplo de lo que devuelve, sin copiar nada todavía. Si la tienda no tiene
  API pública, PARA y dímelo. La consulta la escribes tú, con la dirección de esa API. Los
  productos no pasan por este chat. Guárdalos en las tablas nuevas y, al terminar, desactiva
  http.
  COMPRUEBA: el número de productos de tus tablas es el de la tienda y http ya no está
  activada.
PASO 5 · Cerrar los permisos. Activa la seguridad por filas (RLS) en todas las tablas.
  Lectura pública solo en el catálogo. Ejecuta tú este SQL, con el conector de Supabase (si
  no puedes, dámelo para que lo pegue en «SQL Editor» de mi proyecto), una vez por tabla del
  catálogo (aquí, productos). Si falla, dímelo.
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
PASO 6 · Montar la web. Un programa de Node sin dependencias junta las plantillas con los
  productos y genera páginas fijas. Rehaz en JavaScript sencillo el menú del móvil, el
  buscador, el orden, las páginas de los listados y, si lo hay, el cuestionario. El contacto
  abre el correo.
  COMPRUEBA: el programa genera todas las páginas sin errores y funciona en local.
PASO 7 · Quitar lo que no toca. Fuera las estadísticas y los avisos de cookies. noindex en
  cada página y en la cabecera del servidor: va en vercel.json, en la raíz:
  {"headers":[{"source":"/(.*)","headers":[{"key":"X-Robots-Tag","value":"noindex"}]}]}
  Si tu programa genera las páginas en una carpeta, ponla en "outputDirectory" de ese
  archivo.
  COMPRUEBA: cada página lleva noindex y vercel.json tiene la cabecera. Ya publicada (paso
  11), esta orden la enseña (la primera, en la Terminal del Mac; la segunda, en PowerShell):
    curl -sI https://[DOMINIO] | grep -i x-robots-tag
    curl.exe -sI https://[DOMINIO] | Select-String -Pattern x-robots-tag
PASO 8 · Probar en mi ordenador. Capturas en ordenador y en móvil, en `material/capturas/`,
  con un navegador o una herramienta de capturas que instalas tú, con mi permiso. Compara con
  la original el orden de cada listado.
  COMPRUEBA: portada y listados se parecen y salen en el mismo orden. Dime cuántos.
PASO 9 · Subirla a GitHub y Vercel. Repositorio privado en mi GitHub y proyecto de Vercel
  enlazado a él, para que cada cambio subido se publique solo.
  a) Cuentas. Mira `gh auth status` y `vercel whoami`; si no estoy dentro, lanza tú
     `gh auth login --hostname github.com --git-protocol https --web` y `vercel login`, abre
     la página, dame el código de un solo uso y yo inicio sesión (caduca en unos 15 minutos:
     avísame; si caduca, repítelo). Si no puedes lanzar órdenes que preguntan, dámelas en
     una línea para mi terminal.
  b) Carpeta. Entra en la de este chat con `cd` y la ruta entre comillas; comprueba con `pwd`
     (en Windows, `Get-Location`) que estás en ella; si no, PARA y pregúntame. Decide el caso
     con `git status` y `git remote -v`: sin repositorio, caso 1 y `git init -b main`. Con
     repositorio y sin dirección, caso 2: no hagas `git init`. Con dirección, caso 3: no
     hagas `gh repo create`; haz `git fetch` y `git status -sb`, y si dice «behind», PARA y
     dime que mi copia va por detrás: ni pull ni push. En los tres, mira la rama
     (`git branch --show-current`). Trabaja solo en `main` y `devel`; si la rama actual no es
     `main`, para y pregúntame antes de seguir: no la renombres ni subas nada.
  c) Antes del primer `git add`, añade a .gitignore y a .vercelignore las líneas .env*,
     node_modules/, .vercel y material/, sin borrar lo que ya tengan. En Mac:
       printf '\n.env*\nnode_modules/\n.vercel\nmaterial/\n' | tee -a .gitignore .vercelignore
     En Windows:
       Add-Content .gitignore,.vercelignore "",".env*","node_modules/",".vercel","material/"
     Luego, en los dos, estas dos órdenes (la primera saca de git lo que ya seguía):
       git rm -r -q -f --cached --ignore-unmatch .
       git add -n . | grep -E "\.env|node_modules|material/"
     Esta segunda no puede escribir nada (en Windows, con Select-String). Después:
       git add .
     Comprueba que esta orden no escribe nada (en Windows, con Select-String):
       git ls-files | grep -E '(^|/)\.env|node_modules|^material/'
     Si escribe algo, revisa .gitignore y repite. Antes del commit, mira
     `git config user.name` y `git config user.email`: si falta alguno, pídeme mi nombre y el
     correo de mi GitHub y ponlos con `git config --global`. Luego el commit:
       git commit -m "primera versión"
     Si una clave ya estaba subida a GitHub, sigue en su historial: dímelo.
  d) Mira qué plan tiene mi cuenta de Vercel. Si es Hobby y esto es para un negocio, para y
     dime cómo pasar a Pro (vercel.com, Settings → Billing → Upgrade). Luego
     `gh repo create [NOMBRE] --private --source=. --push` (en el caso 3, en su lugar,
     `git push -u origin main`). Después `vercel link`: Vercel hace unas preguntas (cuenta o
     equipo, proyecto nuevo con el nombre [NOMBRE], no conectar Git aquí y no bajar
     variables); cambian con la versión: léelas. Luego `vercel git connect` y, por último,
     `vercel --prod`: antes, dime qué se va a publicar y espera mi «sí». Si Vercel no ve mi
     repositorio, abre tú github.com/apps/vercel → Install → mi cuenta → All repositories, y
     el último «Install» lo pulso yo. Publicado,
     abre en la web la ruta de un archivo de material/: tiene que dar 404.
  COMPRUEBA: `git --no-pager log --oneline -n 5` enseña el primer commit, github.com enseña
  mi repositorio privado y un cambio subido con `git push` aparece publicado solo.
PASO 10 · Conectar el dominio. Mira quién lleva los DNS: `dig NS [DOMINIO] +short` (en
  Windows, `nslookup -type=ns [DOMINIO]`): ese nombre dice en qué panel se entra. Antes de
  tocar nada, guarda cómo están los DNS en material/dns-antes.txt: copia TODOS los registros
  (tipo, nombre, valor y prioridad; sobre todo los MX y los TXT, que son los del correo) y
  enséñame el archivo de DNS antes de seguir (el panel lo abres tú; yo inicio sesión).
  Luego, una orden por línea:
    vercel domains add [DOMINIO] [NOMBRE]
    vercel domains add www.[DOMINIO] [NOMBRE]
  Vercel enseña los valores que hay que poner: con mi «sí», cambia tú en el panel solo el
  registro A y el www. No toques ni borres los MX ni los TXT.
  COMPRUEBA: los registros MX y TXT son idénticos a los de material/dns-antes.txt.
PASO 11 · Comprobar en el dominio. Páginas, productos, botones de compra, certificado.
  COMPRUEBA: cada botón de compra lleva a la tienda original, el candado está cerrado, con la
  clave pública escribir en el catálogo falla, la tabla privada no devuelve nada y el
  catálogo se lee, y la orden del paso 7 enseña noindex.
PASO 12 · Apuntarlo. Un archivo material/NOTAS.md con dónde está el código, cómo se publica y
  qué no hace.
  COMPRUEBA: material/NOTAS.md existe y dice qué no hace.

SI PASA ESTO
- Listados vacíos y la web es Next.js: parte de la página llega en trozos ocultos al final
  del HTML (suelen ser llamadas self.__next_f.push). Recompónlos.
- Una categoría madre sale vacía: que enseñe también los productos de sus hijas.
- El certificado falla unos minutos tras cambiar el dominio: es normal.

AL TERMINAR, DAME el enlace de la copia, qué has comprobado y cómo (con cifras), lo que no
  has podido comprobar o es aproximación, y dónde está el código y cómo se publica.