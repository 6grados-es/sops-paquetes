#!/bin/sh
# Mira (sin cambiar nada) si el Mac tiene lo necesario para entrar con 1Password.
# RAIZ_APPS y CHROME_DIR solo sirven para probarlo con carpetas de mentira.
APPS="${RAIZ_APPS:-/Applications}"
CHROME="${CHROME_DIR:-$HOME/Library/Application Support/Google/Chrome}"
MIN=8.12.28
faltan=0
ok() { echo "OK     $1"; }
falta() { echo "FALTA  $1"; faltan=$((faltan+1)); }
menor() { awk -v a="$1" -v b="$2" 'BEGIN{split(a,x,".");split(b,y,".");for(i=1;i<=3;i++){if(x[i]+0<y[i]+0)exit 0;if(x[i]+0>y[i]+0)exit 1}exit 1}'; }

if [ "${SISTEMA:-$(uname -s)}" != "Darwin" ]; then
  echo "FALTA  Un Mac. 1Password para Claude no funciona en este sistema."
  exit 2
fi

if [ -d "$APPS/1Password.app" ]; then
  v=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$APPS/1Password.app/Contents/Info.plist" 2>/dev/null)
  if [ -z "$v" ]; then falta "1Password está, pero no puedo leer su versión: ábrelo y mírala en 1Password > Acerca de ($MIN o más)"
  elif menor "$v" "$MIN"; then falta "1Password $v es vieja: actualízala a $MIN o más"
  else ok "App de 1Password $v"; fi
else falta "App de 1Password: bájala de https://1password.com/downloads/mac"; fi

[ -d "$APPS/Claude.app" ] && ok "App de Claude" || falta "App de Claude: bájala de https://claude.com/download"
[ -d "$APPS/Google Chrome.app" ] && ok "Google Chrome" || falta "Google Chrome: bájalo de https://www.google.com/chrome"

# Busca una extensión en cualquier perfil de Chrome y devuelve su versión más nueva.
version_ext() {
  for d in "$CHROME"/Default/Extensions/"$1"/* "$CHROME"/Profile*/Extensions/"$1"/*; do
    [ -d "$d" ] && basename "$d" | cut -d_ -f1
  done | sort -t. -k1,1n -k2,2n -k3,3n -k4,4n | tail -1
}
e=$(version_ext aeblfdkhhhdcdjpifhhbdiojplfjncoa)
if [ -z "$e" ]; then falta "Extensión de 1Password en Chrome: https://chromewebstore.google.com/detail/aeblfdkhhhdcdjpifhhbdiojplfjncoa"
elif menor "$e" "$MIN"; then falta "La extensión de 1Password ($e) es vieja: actualízala a $MIN o más"
else ok "Extensión de 1Password $e"; fi
c=$(version_ext fcoeoabgfenejglbffodgkkbkcdhcgfn)
[ -n "$c" ] && ok "Extensión Claude in Chrome $c" || falta "Extensión Claude in Chrome: https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn"

echo
echo "A mano (este guion no lo ve): plan de pago de Claude, y 1Password conectado en Claude."
if [ "$faltan" -eq 0 ]; then echo "RESULTADO: listo"; else echo "RESULTADO: faltan $faltan"; exit 1; fi
