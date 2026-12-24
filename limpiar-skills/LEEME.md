# Repasar tus skills

Tu Claude mira qué skills tienes, cuáles usas y cuáles se pisan, y te propone una lista numerada: mantener, dudosa o quitar. Tú dices cuáles. No borra nada: apaga, guarda copia y se puede deshacer. Las descripciones largas (lo que Claude lee en cada chat) las acorta, y el texto de la que más pesa lo recorta: en una copia, probado antes y después, y solo con tu sí.

## Qué necesitas
Un Mac o un Windows, Claude Code (la app, en la pestaña Code, o la terminal), con plan de pago, y [Node](https://nodejs.org) 18 o más nuevo. Si no tienes Node, pídele a Claude que te lo ponga.

## Instalar
Pega esto en Claude, con la carpeta descomprimida:

> Instala esta carpeta: lee su LEEME.md y lanza `node instalar.mjs`. Si me falta Node, instálalo.

O a mano, desde la carpeta:

Mac:

    sh instalar.command

Windows (PowerShell):

    powershell -ExecutionPolicy Bypass -File instalar.ps1

Abre un chat nuevo en la carpeta donde sueles trabajar y di: **«Repasa mis skills»**.

## Cómo se comprueba que funciona
El primer mensaje te dice cuántas skills tienes, cuánto pesan y desde qué día hay registros, y no ha cambiado nada.

## Para volver atrás
Di: **«Deshaz el repaso»**. Las copias están en la carpeta `.claude/repaso-skills` de tu usuario.

## Qué mira y qué no
- De tus chats solo cuenta nombres de skills y fechas, en tu ordenador. No enseña ni copia su texto.
- Solo cambia tus skills y las del proyecto abierto. Las de complementos se apagan con `/plugin`; las de claude.ai, en claude.ai.
- Claude Code borra a los 30 días los registros de la terminal (los de la app de escritorio los guarda más, y el plazo se puede cambiar): con poco historial no se quita nada solo por no usarlo.
