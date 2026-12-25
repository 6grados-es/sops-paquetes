set -e
cd "$(dirname "$0")"
C="$HOME/.claude/skills/manual-crear"
python3 -B dibujos/hacer.py; python3 -B construir.py; python3 -B "$C/scripts/rellenar.py" manual.html; python3 -B "$C/scripts/incrustar.py" manual.html
node "$C/scripts/imprimir.js" manual.final.html encargos-de-tartas.pdf
python3 -B "$C/scripts/gemelo.py" manual.final.html encargos-de-tartas.md --titulo "La hoja que hace que no se te pase un encargo"
rm -rf .mira; mkdir .mira; pdftoppm -r 55 -png encargos-de-tartas.pdf .mira/p
