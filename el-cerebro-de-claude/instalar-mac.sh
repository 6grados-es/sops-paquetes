#!/bin/sh
# instalar-mac.sh
#   sh instalar-mac.sh                                deja la skill en tu Claude (no toca tu archivo general)
#   sh instalar-mac.sh --conectar [--carpeta <ruta>]  hace que todos tus chats lean tu carpeta Cerebro
#   sh instalar-mac.sh --desconectar                  quita el bloque de tu archivo general (con copia)
# No necesita Node ni Python. No borra nada: antes de cambiar tu CLAUDE.md guarda una copia al lado.
set -eu

aqui=$(cd "$(dirname "$0")" && pwd)
base="$HOME/.claude"
destino="$base/skills/el-cerebro-de-claude"
conectar=0
quitar=0
carpeta=""
while [ $# -gt 0 ]; do
  case "$1" in
    --conectar) conectar=1; shift ;;
    --desconectar) quitar=1; shift ;;
    --carpeta) [ $# -ge 2 ] || { echo "Falta la ruta despues de --carpeta."; exit 1; }; carpeta=$2; shift 2 ;;
    *) echo "No entiendo «${1}». Uso: sh instalar-mac.sh [--conectar | --desconectar] [--carpeta <ruta>]"; exit 1 ;;
  esac
done

general="$base/CLAUDE.md"
tmp=$(mktemp -d "${TMPDIR:-/tmp}/cerebro.XXXXXX"); trap 'rm -rf "$tmp"' EXIT

# Tu archivo sin la seccion «## Mi cerebro» (solo ese titulo exacto, o seguido de un parentesis). Lo que va
# entre ``` no cuenta como titulo.
sin_bloque() {
  : > "$tmp/resto"
  [ -f "$general" ] || return 0
  awk '
    /^[ \t]*(```|~~~)/ { valla = !valla }
    !valla && /^## Mi cerebro[ \t]*(\(.*)?\r?$/ { dentro = 1; next }
    dentro && !valla && /^(#|##) / { dentro = 0 }
    dentro { next }
    /^[ \t\r]*$/ { vacias = vacias $0 "\n"; next }
    { printf "%s", vacias; vacias = ""; print }
  ' "$general" > "$tmp/resto"
}
copiar() {
  copia="$general.copia-$(date +%Y%m%d-%H%M%S)"
  i=1; while [ -e "$copia" ]; do i=$((i + 1)); copia="$general.copia-$(date +%Y%m%d-%H%M%S)-$i"; done
  cp -p "$general" "$copia"
  echo "Copia de como estaba: $copia"
}

if [ "$quitar" = 1 ]; then
  sin_bloque
  if [ ! -f "$general" ] || ! grep -q '^## Mi cerebro' "$general" || cmp -s "$tmp/resto" "$general"; then
    echo "No estabas conectado. No he cambiado nada."; exit 0
  fi
  copiar
  cat "$tmp/resto" > "$general"
  echo "Desconectado. Tu carpeta Cerebro no se toca."
  exit 0
fi

# 1. La skill.
if [ "$aqui" != "$destino" ]; then
  mkdir -p "$destino"
  for f in SKILL.md bloque-mi-cerebro.md instalar-mac.sh instalar-windows.ps1; do cp "$aqui/$f" "$destino/$f"; done
  echo "Skill instalada en: $destino"
fi
[ "$conectar" = 1 ] || exit 0

# 2. Donde esta la carpeta Cerebro.
es_cerebro() { [ -f "$1/CLAUDE.md" ] && [ -f "$1/INDICE.md" ] && [ -d "$1/fichas" ]; }
if [ -z "$carpeta" ]; then
  hay=""; n=0
  for d in "$HOME/Library/Mobile Documents/com~apple~CloudDocs/Cerebro" \
           "$HOME/Library/CloudStorage"/GoogleDrive-*/"Mi unidad"/Cerebro \
           "$HOME/Library/CloudStorage"/GoogleDrive-*/"My Drive"/Cerebro \
           "$HOME/Library/CloudStorage"/OneDrive*/Cerebro \
           "$HOME/Documents/Cerebro" "$HOME/Desktop/Cerebro" "$HOME/Cerebro"; do
    es_cerebro "$d" || continue
    n=$((n + 1)); carpeta=$d; hay="$hay
  $d"
  done
  if [ "$n" = 0 ]; then
    echo "No encuentro tu carpeta Cerebro. Primero hay que crearla con su instalador (paso B del encargo)."
    echo "Si ya la tienes en otro sitio: sh instalar-mac.sh --conectar --carpeta \"<ruta>\""
    exit 2
  fi
  if [ "$n" -gt 1 ]; then
    echo "Hay mas de una carpeta Cerebro:$hay"
    echo "Elige una y repite con --carpeta \"<ruta>\""
    exit 3
  fi
fi
es_cerebro "$carpeta" || { echo "En «${carpeta}» no hay un cerebro (CLAUDE.md, INDICE.md y fichas/). No toco nada."; exit 2; }
carpeta=$(cd "$carpeta" && pwd)

# 3. El bloque en el archivo general. En la linea del @ cada espacio lleva una \ delante.
case "$carpeta" in *"#"*) echo "La ruta lleva el signo # y con el Claude no la carga: cambia el nombre de esa carpeta. No toco nada."; exit 2 ;; esac
RUTA=$carpeta RUTA_AT=$(printf '%s' "$carpeta" | sed 's/ /\\ /g') awk '
  function pon(t, marca, valor,   i, r) { r = ""; while ((i = index(t, marca)) > 0) { r = r substr(t, 1, i - 1) valor; t = substr(t, i + length(marca)) } return r t }
  { $0 = pon($0, "{{RUTA_AT}}", ENVIRON["RUTA_AT"]); print pon($0, "{{RUTA}}", ENVIRON["RUTA"]) }
' "$destino/bloque-mi-cerebro.md" > "$tmp/bloque"

sin_bloque
if [ $(( $(grep -cE '^[[:space:]]*(```|~~~)' "$tmp/resto" || true) % 2 )) = 1 ]; then
  echo "Tu $general tiene un bloque de codigo (tres comillas) sin cerrar: el bloque nuevo quedaria dentro. No toco nada; cierralo y repite."
  exit 4
fi
{ if [ -s "$tmp/resto" ]; then cat "$tmp/resto"; echo; fi; cat "$tmp/bloque"; } > "$tmp/nuevo"

if [ -f "$general" ] && cmp -s "$tmp/nuevo" "$general"; then
  echo "Ya estaba conectado a: $carpeta. No he cambiado nada."
  exit 0
fi
if [ -f "$general" ]; then
  copiar
  if grep -q '^## Mi cerebro' "$general"; then echo "He cambiado la seccion «Mi cerebro» que tenias; si llevaba lineas tuyas, estan en la copia."; fi
fi
cat "$tmp/nuevo" > "$general"
echo "Conectado. Todos los chats nuevos leeran: $carpeta"
echo "Para comprobarlo: abre un chat nuevo en OTRA carpeta y escribe /context all"
