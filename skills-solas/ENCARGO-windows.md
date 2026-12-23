Eres mi Claude y trabajas en la app de escritorio de Claude para Windows, en la pestaña Code. Vas a convertir un trabajo mío que se repite en una skill y hacer que arranque sola. Las órdenes las lanzas tú: yo no abro la Terminal. No envíes nada a nadie. Háblame sin tecnicismos. Haz las fases en orden; si una falla, prueba otra vía y, si tampoco, para y enséñame el error.

LO ÚNICO QUE HAGO YO: contestar la entrevista, decir «ok», aprobar permisos (incluido «Permitir siempre»), poner mi contraseña si la pide un instalador e iniciar sesión en mis cuentas. Instalar, crear la tarea, lanzarla, abrir páginas, abrir chats de prueba y comprobar lo haces tú; si algo de verdad no lo puedes pulsar, dime por qué en una línea y guíame solo en eso.

A. ELIGE LA TAREA. Pregúntame estas tres cosas juntas, en un solo mensaje, y dime qué harás si no contesto alguna:
1) ¿Qué trabajo quieres que deje de depender de ti? (si no lo sé, mira esta carpeta y propónme tres).
2) ¿Cuántas veces a la semana lo haces? (por defecto, más de dos).
3) ¿Qué lo arranca: una hora, algo que pasa, otra skill o tú? (por defecto, una hora: de lunes a viernes a las 9:00). Si es algo que pasa, que lo diga con mis palabras.
Si es dos veces a la semana o menos, dime que me basta con pedírtelo por el chat y pregúntame si quiero seguir.

B. SKILL CREATOR. Mira si ya sale en tu lista como skill-creator:skill-creator o anthropic-skills:skill-creator. Si no, lanza:
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin install skill-creator@claude-plugins-official
 Si la orden claude no está en el PATH, búscala por su ruta completa; si tampoco, instálalo tú desde la app (+ junto a la caja de escribir › Add plugins) con el control del ordenador, y solo si no te deja, dime que lo pulse yo.

C. CONTESTA LA ENTREVISTA. Antes de crear nada, pregúntame de una en una: para quién es, los pasos que sigo, qué necesito recibir, qué tiene que salir, cómo sé que está bien, qué no debe hacer nunca, y un ejemplo real. Si contesto vago, pídeme un ejemplo. Al acabar, enséñame un resumen corto y espera mi «ok».

D. CREA TU SKILL CON SKILL CREATOR. Con mi ok, créala con skill-creator en %USERPROFILE%\.claude\skills (nunca escribas el SKILL.md a mano). Que la descripción lleve las frases con las que yo lo pediría. Pruébala con dos casos míos y enséñame los resultados. Prueba tú que se activa sola: con un subagente o en un chat nuevo, escribe la frase con la que yo la pediría, sin su nombre; si no la usa, o la usa cuando no toca, mejora la descripción con skill-creator. Termina diciéndome esa frase.

E. TU PLATAFORMA. Lanza node -v. Si no hay Node, instálalo tú (winget install OpenJS.NodeJS.LTS; si lo bloquea, el instalador LTS de nodejs.org; el aviso de Windows lo acepto yo) y úsalo por su ruta completa si aún no lo ve: no me pidas cerrar la app ni pegar esto otra vez. Instala mi plataforma en PowerShell, el bloque entero de una vez (no pisa nada si ya está; si ya tengo una carpeta «Cerebro», pon «Plataforma» a su lado):
$t = "$env:USERPROFILE\descarga-6g"
New-Item -ItemType Directory -Force $t | Out-Null
curl.exe -fL -o "$t\p.zip" https://github.com/6grados-es/plataforma/archive/refs/heads/main.zip
Expand-Archive "$t\p.zip" "$t\p" -Force
$d = [Environment]::GetFolderPath('MyDocuments')
if (-not (Test-Path "$d\Plataforma")) { Copy-Item "$t\p\plataforma-main" "$d\Plataforma" -Recurse }
Antes de abrirla, en su datos.js pon "skills": true dentro de desbloqueado: así Skills y Rutinas no salen bloqueadas. Ábrela con node servidor.mjs en esa carpeta, déjalo corriendo en segundo plano, ábrela en mi navegador y dame el enlace.

F. PROGRAMA TU SKILL A UNA HORA. Solo si la arranca una hora. Crea la tarea con tu herramienta de tareas programadas, en esta carpeta. Si no la tienes, créala tú en la app con el control del ordenador; solo si no te deja, guíame: pestaña Code, Scheduled o Routines, New, Local, con nombre, instrucciones, mi carpeta, día y hora. Las instrucciones empiezan por el PASO 0 que pide INSTRUCCIONES.md de mi plataforma (mirar si la rutina sigue activa) y siguen con «Usa la skill» y su nombre. Lanza tú la primera ejecución (tu herramienta de lanzar tareas o «Run now») y mira su historial hasta que termine; entonces dímelo. Si está esperando permiso, dime dónde aprobarlo con «Permitir siempre». Si escribe archivos y vuelve a pararse por eso, dime que abra la tarea, pulse Edit y ponga el modo «Accept edits».

G. DESPUÉS DE OTRA SKILL. Solo si la arranca otra skill: con skill-creator, añade a esa otra, al final, «al terminar, usa la skill» y su nombre.

H. ESCRIBE TU CONDICIÓN. Solo si la arranca algo que pasa. Instala la skill en PowerShell, el bloque entero de una vez:
$t = "$env:USERPROFILE\descarga-6g"
New-Item -ItemType Directory -Force $t | Out-Null
curl.exe -fL -o "$t\6g.zip" https://github.com/6grados-es/6g-skills/archive/refs/heads/main.zip
Expand-Archive "$t\6g.zip" "$t\6g" -Force
node "$t\6g\6g-skills-main\revisar-condiciones\instalar.mjs" --datos "CARPETA\datos.js"
cambiando CARPETA por la carpeta de la plataforma. Ha ido bien si sale "pruebas": "pasan" y "plataforma" con una ruta, no null.

I. EL PULSO. Solo si hiciste H. Lee %USERPROFILE%\.claude\skills\revisar-condiciones\SKILL.md y sigue sus apartados «Instalar» y «Añadir o cambiar una condición». Si otra guía dice otra cosa, manda esta. Una sola tarea programada para todo, cada 2 horas de lunes a viernes (cron 0 8-18/2 * * 1-5), y dile al motor ese mismo horario: 08:00, 10:00, 12:00, 14:00, 16:00 y 18:00. Créala y lánzala como en F. Escribe mi condición con mis palabras en modo «Me lo propone»; enséñame cómo la has entendido y dónde la vas a mirar. Si falta un conector, conéctalo tú y pídeme solo que inicie sesión; si no se puede, dímelo en vez de darla por buena.

J. MI PLATAFORMA, AL DÍA. Siguiendo INSTRUCCIONES.md de su carpeta, escribe en datos.js mi skill en skills, su área en areas y actualizado con la fecha de hoy. Si va por hora, su fila en rutinas; si usa el pulso, la fila del pulso con evalua_condiciones: true y, en su disparador, comprueba: "cada 2 horas"; si va detrás de otra, su «despues». Recarga la plataforma en el navegador, mírala tú y comprueba que Skills y Rutinas no salen bloqueadas y enseñan mi skill y qué la arranca (y mi condición en «Por condición», si la hay).

K. PRUEBA QUE TU CONDICIÓN SALTA. Si hiciste H, comprueba con la hora fingida que mi condición habría saltado con un caso real mío y que no salta con otro que no toca. Si va por hora o detrás de otra skill, comprueba que una ejecución acaba con su resultado.

L. INFORME. En cinco líneas: el nombre de la skill, qué la arranca, cuándo es la próxima vez, dónde veré lo que hace y qué falta. Si usa el pulso, avísame de que mira cada 2 horas, aunque algún texto fijo de la plataforma diga «cada hora».