# Horas que te ahorra Claude

Cada semana, una página en tu ordenador con las horas que Claude te ha ahorrado, tarea por tarea, y cómo va semana a semana.

## Qué necesitas
Mac o Windows, Claude Code (la app, en la pestaña Code, o la terminal) con plan de pago, y [Node](https://nodejs.org) 18 o más nuevo. Si no tienes Node, pídele a Claude que te lo ponga.

## Instalar
Si ya tienes la carpeta descomprimida, pega esto en Claude:

> Instala esta carpeta: lee su LEEME.md y lanza `node instalar.mjs`. Si me falta Node, instálalo.

O a mano, desde la carpeta. Mac:

    sh instalar.command

Windows (PowerShell):

    powershell -ExecutionPolicy Bypass -File instalar.ps1

## Usarlo
En un chat nuevo de Code:

- **«Cuenta mis horas»**: cuenta las semanas completas (lunes a domingo) que falten, hasta 5 atrás.
- **«En la tarea X yo habría tardado 3 horas»**: la corrige; tu cifra manda.
- **«Añade a la semana un folleto que hice con otra IA, unos 20 minutos»**.
- **«Deshaz eso»**: la semana vuelve a como estaba antes de corregir, añadir o recontar.
- **«Deja puesto que cada lunes a las 9 cuentes la semana»**: con la app abierta y el ordenador despierto.
- **«Enséñame el ejemplo»**: una semana inventada, sin tocar la tuya.

Tu página es `mis-horas-ahorradas/mis-horas.html`, en tu carpeta de usuario. Se abre sin internet.

Si usas Claude Code en la terminal, sus chats se borran a los 30 días: cuenta tus horas antes. Los de la app de escritorio se conservan (versión 2.1.248 o más nueva).

## Cómo se comprueba
Di «Enséñame el ejemplo»: sale una semana inventada de 20 h 20 min de ahorro (23 h 35 sin IA, 3 h 15 de rato).

## Qué mira y qué no
- De tus chats de Code saca minutos, títulos, número de mensajes y los nombres y el tamaño de los archivos que Claude escribió. No copia ni enseña su texto.
- El guion no abre ninguna conexión: no hay servidor, clave ni envío. Para estimar, tu Claude lee esa medida (y puede abrir archivos tuyos para contar unidades), como en cualquier chat tuyo.
- Lo de la web, el móvil u otra IA no sale solo: se añade a mano.
- Las horas sin IA son una estimación, no una medida.

## Quitarlo
Borra la carpeta `.claude/skills/horas-ahorradas` y, si la creaste, la tarea programada. Tus semanas siguen en `mis-horas-ahorradas`; la carpeta descargada puedes tirarla.
