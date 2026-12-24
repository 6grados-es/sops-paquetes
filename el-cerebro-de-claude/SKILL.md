---
name: el-cerebro-de-claude
description: Conecta la carpeta Cerebro (las fichas donde Claude apunta lo que le cuentas) con todos los chats de Claude del ordenador, rescata lo que Claude tenía en su memoria propia y comprueba en un chat nuevo que se acuerda. Úsala siempre que digan «conecta mi cerebro a todos mis chats», «en otra carpeta no sabe nada de lo que le conté», «le digo que lo guarde y al día siguiente no está», «comprueba que mi cerebro funciona» o «desconecta mi cerebro», aunque no nombren la skill. No crea la carpeta Cerebro.
---

# El cerebro de tu Claude

Hablas con un autónomo que no programa: frases cortas, sin jerga, y si usas una palabra técnica la explicas.

El problema que arreglas: un chat abierto en otra carpeta no lee el Cerebro y guarda las cosas en la memoria propia de Claude, que es distinta en cada carpeta. Para la persona es como si se borrase todo. Se arregla con un bloque en su archivo general (`CLAUDE.md` de `.claude`, en su carpeta de usuario), que Claude lee en todos los chats.

## 1. Encuentra la carpeta
Un Cerebro es una carpeta con `CLAUDE.md`, `INDICE.md` y `fichas/`. Suele llamarse «Cerebro» y estar en su nube o en Documentos. Si no la hay, para: primero hay que crearla con su instalador (el encargo del SOP lo hace en su paso B). No montes otra estructura por tu cuenta, porque las reglas de apuntar vienen con ella.

## 2. Conecta, con su sí
Ese archivo manda en todos sus chats, así que antes enséñale el texto que vas a añadir (`bloque-mi-cerebro.md`, con la ruta de su carpeta) y espera su sí. Después, desde la carpeta de esta skill:

- Mac: `sh instalar-mac.sh --conectar --carpeta "<ruta del Cerebro>"`
- Windows: `powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Conectar -Carpeta "<ruta del Cerebro>"`

Usa el guion y no lo escribas a mano: guarda una copia, no duplica el bloque y pone las barras y los espacios de la ruta como Claude los necesita. Si no sabes dónde está la carpeta, lánzalo sin ella: la busca y, si hay varias, las enumera para que elija.

Antes de lanzarlo, mira si ya hay una sección «Mi cerebro»: el guion la sustituye. Apunta las líneas suyas que el bloque nuevo no trae y, después de conectar, pásalas a `fichas/yo.md` y díselo.

## 3. Rescata lo que ya está en la memoria propia
Puedes pedir los dos síes a la vez: en el mismo mensaje, el texto del paso 2 y lo que hay en la memoria.

Mira los `.md` de `.claude/projects/*/memory/`. Enséñale una línea por archivo con lo que guarda (sin claves) y, con su sí, pasa lo que siga valiendo a la ficha de su tema, con las reglas del `CLAUDE.md` del Cerebro. No borres esos archivos ni apagues la memoria propia: es su red si algo se ha pasado por alto. Contraseñas, datos de salud, documentos de identidad y cuentas bancarias no se copian.

## 4. Pruébalo en un chat nuevo
El chat en el que estás y los que ya estaban abiertos no han leído el cambio, así que probar aquí no demuestra nada. Pídele, paso a paso:

1. Abre un chat nuevo en una carpeta que **no** sea Cerebro y escribe `/context all`. En «Memory files» tienen que salir el `CLAUDE.md` del Cerebro, `fichas/yo.md` e `INDICE.md`.
2. Dile algo de verdad de cómo quiere que le conteste, por ejemplo «Trátame de usted, guárdalo». Tiene que acabar en «Anotado en yo: …». Si la app pide permiso para escribir en la carpeta Cerebro, es normal: está fuera de la carpeta de ese chat.
3. Abre otro chat nuevo en otra carpeta y pregunta: «¿Qué sabes de cómo quiero que me contestes?».
4. Si usó el ejemplo y no era de verdad, que diga «eso no, quita eso».

Si falla el paso 1: casi siempre es que la carpeta se ha movido o cambiado de nombre. Vuelve al paso 2. Si fallan el 2 o el 3 con el 1 bien, abre `fichas/yo.md`: si la línea no está, no se ha apuntado (pídele que repita con «guárdalo»); si está, el chat no la ha leído y hay que mirar que era un chat nuevo.

## 5. Chats antiguos
Si quiere que entren, sitúate en la carpeta Cerebro, lee `.claude/skills/instalar-cerebro/SKILL.md` y síguela. No está terminado hasta que diga «CARGA COMPLETA»: con menos, hay chats fuera. Si el Cerebro no trae esa skill, díselo; no improvises la carga.

## Lo que no hace
Vale para la pestaña Code de la app, en ese ordenador. No llega al chat normal de claude.ai, a Cowork ni a otro ordenador (en otro hay que conectarlo allí). Dilo antes de que cuente con ello.

## Desconectar
Con su sí, desde la carpeta de esta skill: `sh instalar-mac.sh --desconectar` (Windows: `powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Desconectar`). Guarda copia y no toca la carpeta Cerebro.
