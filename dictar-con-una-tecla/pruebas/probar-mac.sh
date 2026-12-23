#!/bin/bash
# Prueba instalar, comprobar y deshacer en una carpeta de usuario de mentira. No toca la tuya.
# Los programas (pgrep) se sustituyen por unos falsos. Uso: bash probar-mac.sh
set -u
AQUI="$(cd "$(dirname "$0")/../scripts/mac" && pwd)"
T="$(mktemp -d "${TMPDIR:-/tmp}/dictado.XXXXXX")"
export HOME="$T/casa"; mkdir -p "$HOME" "$T/bin"
printf '#!/bin/sh\nexit 1\n' > "$T/bin/pgrep"; chmod +x "$T/bin/pgrep"
export PATH="$T/bin:$PATH"
D="$HOME/Library/Application Support/com.pais.handy"
MAL=0; ok() { if eval "$2"; then echo "OK  $1"; else echo "MAL $1"; MAL=1; fi; }
bash "$AQUI/instalar.sh" >/dev/null 2>&1; ok "sin ajustes de Handy, avisa y no toca nada" '[ $? -ne 0 ] && [ ! -d "$HOME/.hammerspoon" ]'
mkdir -p "$D" "$HOME/.hammerspoon"
cat > "$D/settings_store.json" <<'JSON'
{"settings":{"onboarding_completed":false,"selected_model":"","spoken_languages":[],"reliable_paste":false,"clipboard_handling":"dont_modify","autostart_enabled":false,"paste_method":"ctrl_v","shortcut_activation":"hold_or_toggle","bindings":{"transcribe":{"id":"transcribe","current_binding":"option+space"}},"otra_cosa":7}}
JSON
cp "$D/settings_store.json" "$T/original.json"
printf -- '-- lo que ya tenia\nprint("hola")\n' > "$HOME/.hammerspoon/init.lua"; cp "$HOME/.hammerspoon/init.lua" "$T/init.original"
bash "$AQUI/instalar.sh" option app es >/dev/null; ok "instalar acaba bien" '[ $? -eq 0 ]'
ok "Handy queda en F18 y con pulsar para empezar y parar" 'grep -q "\"f18\"" "$D/settings_store.json" && grep -q "\"toggle\"" "$D/settings_store.json"'
ok "lo demas de tus ajustes sigue" 'grep -q "\"otra_cosa\": 7" "$D/settings_store.json"'
ok "hay copia de los ajustes de antes" 'cmp -s "$D/settings_store.json.antes-del-dictado" "$T/original.json"'
ok "la tecla elegida queda guardada" 'grep -q "tecla = \"option\"" "$HOME/.hammerspoon/tecla_config.lua"'
bash "$AQUI/instalar.sh" command handy es >/dev/null
ok "repetir no duplica ni pisa la copia" '[ "$(grep -c "dictado-una-tecla (inicio)" "$HOME/.hammerspoon/init.lua")" = 1 ] && cmp -s "$D/settings_store.json.antes-del-dictado" "$T/original.json"'
ok "comprobar avisa de lo que falta" '! bash "$AQUI/comprobar.sh" >/dev/null'
bash "$AQUI/deshacer.sh" >/dev/null
ok "deshacer deja los ajustes como antes" 'cmp -s "$D/settings_store.json" "$T/original.json"'
ok "deshacer deja tu init.lua como antes" '[ "$(sed -e :a -e "/^\n*$/{\$d;N;ba" -e "}" "$HOME/.hammerspoon/init.lua")" = "$(cat "$T/init.original")" ]'
ok "deshacer quita la tecla" '[ ! -f "$HOME/.hammerspoon/tecla.lua" ]'
rm -rf "$T"; exit $MAL
