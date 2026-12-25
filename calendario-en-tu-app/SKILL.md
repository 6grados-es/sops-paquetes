---
name: calendario-en-tu-app
description: Mete el Google Calendar de la persona dentro de su propia aplicación, web o panel (o en una pantalla propia si no tiene ninguna), solo para mirar la semana (dirección secreta iCal) o para crear, mover, renombrar y borrar citas (su llave de Google Cloud en modo personal). Úsala siempre que diga «pon mi calendario», «quiero ver mis citas en mi aplicación», «que desde mi panel pueda apuntar citas», «conecta Google Calendar a mi web», «mi calendario ha dejado de verse», «me pide conectar otra vez» o «abre mi calendario», aunque no diga Google. No es para que Claude lea el calendario (eso es un conector).
---

# Calendario en tu aplicación

La persona no programa. Háblale corto y haz tú lo técnico. Lo suyo (entrar en Google, aceptar condiciones, pegar la dirección, marcar casillas) se lo pides con la página ya abierta, y esperas.

La dirección secreta y la llave son como contraseñas. No las pidas por el chat, no leas ni imprimas los archivos que las guardan (abrírselos en su editor para que pegue, sí) (`direccion-secreta.txt`, `google-calendario.json`, `permiso.json`) y no hagas capturas donde se lean: lo que necesitas saber lo dice `preparar.mjs estado`. Si se le escapa una en el chat, que la cambie: «Restablecer» en Google Calendar, o un secreto nuevo en Google Cloud.

Rutas: `<skill>` es la carpeta de este archivo (instalada: `.claude/skills/calendario-en-tu-app` dentro de su carpeta de usuario). Escribe las rutas completas y entre comillas, sin `~`. En Windows, una orden por línea (PowerShell 5.1 no admite `&&`). Para abrirle una web o un archivo: Mac `open "<lo que sea>"` (un texto, `open -e`); Windows `Start-Process "<web>"` o `notepad "<archivo>"`.

**Si ya estaba puesto** («abre mi calendario», «ha dejado de verse»): busca la carpeta `calendario` en su aplicación (o en `mi-calendario`), lanza `preparar.mjs estado`, enciéndelo y ve a «Cuando falla». No vuelvas a empezar.

## 0 · Elige el camino (una sola pregunta)
«¿Solo quieres ver tus citas, o también apuntarlas y cambiarlas desde tu aplicación?»
- Solo mirar → camino corto (1 y 2).
- Apuntar → camino completo (1 y 3).
- Si además va a entrar **más gente**, para antes de crear ninguna llave y lee «Más de una persona».

## 1 · Ponlo en su aplicación
`node --version` (18 o más; si falta o es más antiguo: Mac `brew install node` o el instalador de nodejs.org; Windows `winget install OpenJS.NodeJS.LTS -e --source winget`, y después una terminal nueva).

Antes de cambiar un archivo suyo (su `.html` o su servidor), guarda una copia y dile dónde queda.

Antes, pregúntale si esa aplicación se puede abrir desde internet: el guion solo reconoce algunas señales. `node <skill>/scripts/poner.mjs "<carpeta de su aplicación>"`. La carpeta: la abierta; si está vacía, úsala; si es su carpeta de usuario o no hay en ella ninguna aplicación pero sí otras cosas, crea `mi-calendario` dentro de su carpeta de usuario.

Si el puerto 4710 está ocupado, añade `--puerto 4721` (u otro libre) a `poner.mjs`: así `abrir.command` y `abrir.cmd` lo recuerdan, y la dirección de vuelta lleva ese número.

Según lo que tenga:
| lo que tiene | qué haces |
|---|---|
| nada | pantalla sola. Se enciende, desde la carpeta de su aplicación, con `calendario/abrir.command` (Mac) o `.\calendario\abrir.cmd` (Windows) |
| páginas `.html` sueltas | añade `<div data-calendario></div><script src="/api/calendario/pantalla.js"></script>` en su página y enciéndelo igual, con `abrir.command` / `abrir.cmd` (o `node calendario/servidor.mjs --web "<carpeta>" --abrir`). Se ve en `http://localhost:4710`, no abriendo el `.html` con doble clic |
| servidor en Node, Express o Vite | monta `calendario.manejar(req, res)` como dice `poner.mjs`, antes del resto de rutas; pon el `<div>` y el `<script>` de la fila de arriba en la página donde quiera verlo y reinicia su aplicación |
| otra cosa (Python, PHP, Next.js…) | deja la pantalla sola y pon en su aplicación un enlace a `http://localhost:4710` |

Para que case con su aplicación, cambia en `calendario/pantalla.css` las cuatro variables de `.cet`: `--cet-t` (texto y botón principal), `--cet-g` (texto gris), `--cet-l` (líneas) y `--cet-a` (el día de hoy: el color de su marca). Si vuelves a lanzar `poner.mjs`, el CSS vuelve al original: ponlas otra vez, y repite `--puerto` si lo usaste.

**Si su aplicación está publicada en internet** (`poner.mjs` se para y lo dice): explícale que enseñar ahí su calendario se lo enseña a cualquiera, y que este módulo solo contesta en su ordenador, así que en la web publicada no saldrá. Sigue solo si dice que sí a tenerlo en su ordenador (`--aunque-este-publicada`). No quites ese freno ni montes un túnel o un reenvío para saltártelo.

## 2 · Camino corto: solo mirar
1. `node <skill>/scripts/preparar.mjs direccion` y ábrele el archivo que sale.
2. Ábrele https://calendar.google.com/calendar/r/settings. Que haga: a la izquierda, «Ajustes de mis calendarios» › su calendario › «Integrar el calendario» › «Dirección secreta en formato iCal» › copiar, pegar en el archivo y guardar. Una línea por calendario que quiera ver.
3. `node <skill>/scripts/preparar.mjs estado` → «Lectura (mirar): N citas esta semana» (con 0 también vale si esa semana no tiene citas en Google).

4. Ábrele el calendario (`calendario/abrir.command` o `abrir.cmd`, o su aplicación encendida) y que compare la semana con la de Google Calendar.

Si no le aparece la dirección secreta, su cuenta del trabajo lo tiene bloqueado: camino completo o pedírselo al administrador. Google puede tardar en reflejar un cambio en esa dirección.

## 3 · Camino completo: mirar y apuntar
Enciende antes la aplicación y copia la **dirección de vuelta** que enseña la pantalla (con la pantalla sola es `http://localhost:4710/api/calendario/vuelta`). Tiene que ir exacta: mismo número y `localhost`, no `127.0.0.1`.

1. **La llave.** Abre https://console.cloud.google.com/auth/overview/personal (modo personal: solo vale para su cuenta, sin revisión de Google y sin caducar a los 7 días; si esa dirección no lleva ahí, búscalo en «Google Auth Platform»). Que elija o cree un proyecto, «Web application», en «Authorized redirect URIs» la dirección de vuelta, acepte las condiciones, «Continue» y **«Download JSON» antes de cerrar** (el secreto no se vuelve a enseñar). La casilla del agente de IA no hace falta.
2. **El proyecto listo.** Guarda la llave: `node <skill>/scripts/preparar.mjs llave` (la busca en Descargas y la mueve a su carpeta privada; si la guardó en otro sitio, añade la ruta del `client_secret….json`, sin abrirlo). Y en ese mismo proyecto, https://console.cloud.google.com/apis/library/calendar-json.googleapis.com → «Enable» (si ya pone «Manage», está encendida).
3. **Conectar.** En su aplicación, botón «Conectar»: elige la cuenta del calendario y **deja marcadas las dos casillas de Calendar**.
4. **Comprobar.** Con la cita «Prueba» mañana a las 10:00: crearla, verla en calendar.google.com, cambiarle el nombre, moverla y borrarla. Si manejas el navegador, hazlo tú y enséñale la cita en su aplicación y en Google; si no, pídeselo de una en una. Lo nuevo cae en su calendario principal; a los invitados no se les avisa nunca. Mover o renombrar tiene botón «Deshacer»; lo borrado suele quedar 30 días en Google Calendar (rueda de ajustes › «Papelera»). Con «Calendarios» elige cuáles se ven.

## Al encenderlo tú (caja de seguridad de Claude)
- El servidor no termina nunca: lánzalo en segundo plano, o que la persona abra `abrir.command` / `abrir.cmd`. En primer plano te quedas esperando.
- «No se ha podido encender: EPERM», `--abrir` que no abre nada, o `preparar.mjs estado` diciendo «No hay conexión» con internet bien: es la caja, no el módulo. Lánzalo fuera de ella.

## Cuando falla
| lo que ve | qué es |
|---|---|
| «redirect_uri_mismatch» (pantalla de Google) | la dirección de vuelta de la llave no es exacta; Google avisa de que el cambio puede tardar unos minutos o más |
| «client_user_mismatch» | ha elegido otra cuenta: en modo personal solo entra la que creó la llave |
| «Falta activar «Google Calendar API»…» | paso 2 («Enable»); espera dos minutos |
| «Faltaba marcar alguna casilla…» | «Conectar» otra vez con las dos |
| «El permiso de Google ha caducado…» cada 7 días | la llave está en modo de prueba (proyecto «Externo»), no personal |
| «Google dice que esa dirección ya no existe…» | la ha restablecido o está mal copiada |
| «En Descargas hay N llave(s) sin la dirección de vuelta…» | pasa al guion el archivo recién bajado (mira nombre y hora, no lo abras): `preparar.mjs llave "<archivo>"`; si la pantalla pide la dirección de vuelta, que la añada en la llave en Google Cloud |
| «Google no ha verificado esta aplicación» (proyecto «Externo») | es su propia llave; que lo lea y decida ella si continúa |
| no sale el modo personal | proyecto «Externo», ella como usuaria de prueba y la misma dirección de vuelta: funciona, pero hay que «Conectar» cada 7 días |

## Más de una persona
Cada persona en su ordenador, con su cuenta y **su propia llave** (pasos de arriba). Una sola llave para varias exige proyecto «Externo» con sus correos como usuarios de prueba, y el permiso se corta a los 7 días. El modo de un proyecto no se cambia después. Publicar y verificar una aplicación para terceros queda fuera.

## Al acabar
Dile en tres líneas: qué ha quedado puesto, cómo se abre (la aplicación tiene que estar encendida) y que sus claves están en `~/.config/calendario-en-tu-app/`, fuera de la aplicación. Lo que no hayas podido comprobar, dilo. Para quitarlo todo, con su sí: quitar de su aplicación lo que añadiste (`<div>`, `<script>`, `manejar` o el enlace), borrar la carpeta `calendario`, esa carpeta de claves y, en https://myaccount.google.com/connections, el acceso. Además quedan, y se quitan si ella quiere: esta skill (`.claude/skills/calendario-en-tu-app` y `.claude/skills-anteriores`), las carpetas `calendario-anterior-*` de su aplicación, la llave y el proyecto en Google Cloud y, en el camino corto, la dirección secreta se anula con «Restablecer» en Google Calendar.

En Windows, los permisos con que se guardan las claves no las protegen como en Mac: quedan dentro de su carpeta de usuario.
