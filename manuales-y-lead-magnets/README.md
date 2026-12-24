# Manuales y lead magnets

Cuentas algo que ya haces bien y Claude lo convierte en un manual: primero la página web, que corriges hasta que te guste, y al final el PDF, el lead magnet y un panel con todos tus manuales. Antes de darlo por bueno lo revisa un juez, que es otro Claude que no lo ha escrito. Son las mismas skills que usamos nosotros, sin nuestra marca.

## Para instalarlo, pega esto en Claude (pestaña Code)

> Instala las skills de manuales: baja tú https://github.com/6grados-es/sops-paquetes/raw/main/zip/manuales-y-lead-magnets.zip a una carpeta temporal (en Mac con `curl -fL -o`; en Windows con `curl.exe -fL -o`), descomprímelo, ejecuta con node el `instalar.mjs` que trae dentro (si me falta Node, instálalo) y, cuando acabe, lee su `LEEME.md` y enséñame el panel con el manual de ejemplo.

Después, en un chat nuevo:

1. «Pon mi marca».
2. «Hazme un manual de …».
3. «Pásale el juez».
4. «Vale: saca el PDF».
5. «Genera y abre el panel».

## Qué necesitas

Un Mac o un Windows, Claude Code (la app, en la pestaña Code, o la terminal) con plan de pago, Node 18 o más nuevo y Google Chrome o Microsoft Edge. El instalador pone lo demás (Python, poppler y Tesseract); en Mac usa Homebrew, si lo tienes. El juez y las correcciones gastan bastante más que un chat normal.

## Cómo se comprueba que funciona

Al acabar dice «Listo» y, al pedir el panel, sale un manual de ejemplo de una pastelería inventada, marcado como «Sin aprobar».

## Deshacer

Di «desinstala las skills de manuales»: se quitan `manual-crear`, `manual-juez` y el agente `manual-mirar` de tu carpeta `.claude`. Tu carpeta `Manuales`, con tu marca y tus manuales, no se toca: bórrala tú solo si ya no la quieres. Si tenías una versión anterior de las skills, está en `.claude/skills-anteriores`.
