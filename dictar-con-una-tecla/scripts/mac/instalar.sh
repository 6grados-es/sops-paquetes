#!/bin/bash
# Pone la tecla en un Mac. Handy y Hammerspoon tienen que estar ya instalados.
# Uso: bash instalar.sh [command|option] [app|handy] [idioma]
set -eu
TECLA="${1:-command}"; MODO="${2:-app}"; IDIOMA="${3:-es}"
case "$TECLA" in command|option) ;; *) echo "La tecla es command u option (las dos, las de la derecha)"; exit 1;; esac
case "$MODO" in app|handy) ;; *) echo "El modo es app o handy"; exit 1;; esac
AQUI="$(cd "$(dirname "$0")" && pwd)"
HS="$HOME/.hammerspoon"
AJUSTES="$HOME/Library/Application Support/com.pais.handy/settings_store.json"
if [ ! -f "$AJUSTES" ]; then
  echo "Falta $AJUSTES"; echo "Abre Handy unos 10 segundos para que lo cree, ciérralo y repite."; exit 1
fi
if pgrep -x handy >/dev/null 2>&1 || pgrep -x Handy >/dev/null 2>&1; then
  echo "Handy está abierto: ciérralo del todo (menú de Handy > Salir) y repite."; exit 1
fi
osascript -l JavaScript "$AQUI/ajustes-handy.js" "$AJUSTES" "$IDIOMA"
mkdir -p "$HS"
# Si ya tenias archivos con esos nombres (y no son de una instalacion anterior), se guardan
if ! grep -q "dictado-una-tecla" "$HS/init.lua" 2>/dev/null; then
  for f in tecla.lua tecla_config.lua; do
    if [ -f "$HS/$f" ]; then cp "$HS/$f" "$HS/$f.antes-del-dictado"; fi
  done
fi
cp "$AQUI/tecla.lua" "$HS/tecla.lua"
printf 'return { tecla = "%s", modo = "%s" }\n' "$TECLA" "$MODO" > "$HS/tecla_config.lua"
touch "$HS/init.lua"
if ! grep -q "dictado-una-tecla" "$HS/init.lua"; then
  cp "$HS/init.lua" "$HS/init.lua.antes-del-dictado"
  cat >> "$HS/init.lua" <<'LUA'

-- dictado-una-tecla (inicio)
dictadoUnaTecla = require("tecla").start()
hs.autoLaunch(true)
-- dictado-una-tecla (fin)
LUA
fi
echo "Puesto: tecla $TECLA derecha, modo $MODO, idioma $IDIOMA."
echo "Ahora: menú de Hammerspoon > Reload Config, y abre Handy."
