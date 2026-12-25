---
name: horas-ahorradas
description: Cuenta cuántas horas te ha ahorrado Claude cada semana, tarea por tarea, y deja una página propia en tu ordenador. Úsala siempre que digan «cuántas horas me ha ahorrado Claude», «cuenta mis horas», «mi semana», «abre mis horas», «pon mi contador de horas», «cada lunes cuenta la semana», «en esa tarea yo habría tardado N horas» (corregir) o «añade a la semana una tarea que hice con otra IA», aunque no nombren la skill.
---

# Horas que te ahorra Claude

Una semana (lunes a domingo, ya terminada), una fila por tarea: **ahorro = lo que habría costado sin IA − el rato de la persona**. El guion mide y hace las cuentas; tú solo pones cuánto habría costado cada tarea.

**No preguntes nada.** Lo que no sepas, estímalo por lo bajo y que se vea en la cuenta: una pregunta detiene la pasada del lunes, que corre sin nadie delante. El guion no envía nada a ningún sitio; tú tampoco mandes la página ni las cifras a nadie.

El guion está junto a este archivo, en `scripts/horas.mjs`; llámalo con su ruta completa: `node <carpeta de la skill>/scripts/horas.mjs <orden>`. Sus datos van a la carpeta `mis-horas-ahorradas` del usuario.

## Contar

Si el guion sale con `EPERM` o «operation not permitted», es el aislamiento de órdenes (sandbox), que no deja escribir en `mis-horas-ahorradas`. Dilo y pide permiso para lanzarlo fuera, o da la orden para pegarla; no cambies ajustes ni busques un rodeo.

1. `medir`. Mide las semanas terminadas que falten (las 5 últimas; más atrás, `--semanas 20`). Con mucho uso pasa de 10 minutos (lee todos los registros del periodo): lánzalo en segundo plano y recógelo al acabar.
   Si no te dejan lanzarlo, no busques otra vía (leer sus registros lo decide la persona): dale la orden en un bloque para que la pegue en su Terminal, y sigue cuando exista `trabajo/<lunes>/medida.json`.
   - Mac: `node "$HOME/.claude/skills/horas-ahorradas/scripts/horas.mjs" medir`
   - Windows (PowerShell): `node "$env:USERPROFILE\.claude\skills\horas-ahorradas\scripts\horas.mjs" medir`
2. Por cada semana, de la más antigua a la más nueva: lee `medida.json` y las reglas (`referencias/reglas.md`), y escribe al lado `estimacion.json`:
   ```json
   {"tareas": [{"tarea": "6 presupuestos", "tipo": "ya", "dia": "2026-01-12", "chats": ["1a2b3c4d"], "cuenta": "6 × 45 min", "unidades": 6, "min_unidad": 45, "repetidas": 0, "personal": false}],
    "usos": [{"tarea": "Avisos que envió el sistema", "antes_min": 3, "despues_min": 0, "usos": 20, "prueba": "20 mensajes en Enviados"}]}
   ```
   `chats` son los `id` de la medida; todo chat necesita al menos una tarea. Para contar unidades puedes abrir los archivos que salieron (`archivos`) o mirar lo enviado. No copies texto de chats ni de archivos a la estimación.
3. `revisar <lunes>` deja en `ciego.json` las diez tareas más grandes sin tu cifra ni el rato. Lanza **un solo subagente**, para todas las semanas pendientes a la vez, que solo lea cada `ciego.json` y `referencias/reglas.md` (dale esas rutas; que no abra `medida.json` ni `estimacion.json`) y escriba al lado de cada uno su `segunda.json`: `[{"tarea": "...", "min": 180}]`, con todas las de `ciego.json` y el nombre igual. Va aparte porque quien ya vio su propia cifra tiende a repetirla. Sin subagentes: `cerrar <lunes> --sin-segunda`.
4. `cerrar <lunes>`. Aplica los frenos, suma y rehace la página. Si se niega, dice qué falta: arréglalo y repite.
5. Di en tres líneas el total (si son varias semanas, el de cada una), las tres tareas que más pesan y la ruta de la página (`mis-horas.html`). Si puedes, ábrela.

Una semana cerrada no se recalcula sola: así la cifra de la semana pasada no cambia bajo los pies. Para rehacerla a propósito: `medir --semana <lunes> --rehacer`, estimar y `cerrar <lunes> --rehacer`; lo corregido y lo añadido se conservan.

## Corregir y añadir

- «En la tarea X yo habría tardado N horas» → `corregir <lunes> "X" --horas N` (vale el número de la fila). Manda su cifra, sin frenos. Di dónde ha quedado guardada.
- Trabajo hecho con otra IA, en la web o en el móvil → `anadir <día> "Tarea" --minutos <sin IA> --mi-rato <minutos>`. Estima tú lo que no diga; su rato sale marcado como estimado.
- «Antes, un presupuesto me llevaba 45 min» → apúntalo en una línea de `mis-horas-ahorradas/antes.md`; la medida lo trae y manda sobre las tarifas.

## Deshacer

Antes de cambiar una semana (corregir, añadir, rehacer) el guion guarda cómo estaba. «Deshaz eso» → `deshacer <lunes>`; repetido, va un cambio más atrás. No borres ni edites a mano los archivos de `semanas`.

## Cada lunes

Si lo piden, crea en la app una tarea programada **local** (no en la nube: allí no están sus registros), los lunes a la hora que digan, con este texto: «Con la skill horas-ahorradas, cuenta las semanas que falten. No preguntes nada.» Avisa de dos cosas: solo salta con la app abierta y el ordenador despierto, y conviene pulsar «Run now» (Ejecutar ahora) una vez para aprobar los permisos. Si no tienes herramienta para programar, dile cómo crearla: pestaña Code, «Scheduled» (o «Routines»), tarea nueva, solo en este ordenador, semanal, y en la carpeta la del usuario.

## Enseñar cómo queda

`demo` genera una semana inventada en `mis-horas-ahorradas/ejemplo/`, sin tocar sus datos. Sus primeras cifras son altas a propósito, para que se vean los frenos: no las tomes como tarifa.
