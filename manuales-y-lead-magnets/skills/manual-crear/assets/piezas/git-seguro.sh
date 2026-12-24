git --version >/dev/null 2>&1 || { echo "PARA: falta git; instálalo."; exit 1; }
top=$(git rev-parse --show-toplevel 2>/dev/null) && cd "$top"
yo=$(cd "$HOME" && pwd -P)
[ "$(pwd -P)" != "$yo" ] || { echo "PARA: es tu carpeta personal; abre la del proyecto."; exit 1; }
[ -d .git ] || [ -n "$top" ] || git init -q -b main
git symbolic-ref -q HEAD >/dev/null || { echo "PARA: no estás en ninguna rama."; exit 1; }
[ -z "$(git ls-files -u)" ] || { echo "PARA: hay una unión de cambios a medias."; exit 1; }
git config user.name >/dev/null || git config user.name "${NOMBRE:?pregunta su nombre}" || exit 1
git config user.email >/dev/null || git config user.email "${CORREO:?pregunta su correo}" || exit 1
for l in '.env*' '*.env' '!.env.example' 'node_modules/' '.DS_Store'; do
  grep -qxF -e "$l" .gitignore 2>/dev/null || printf '\n%s' "$l" >> .gitignore
done
git rm -r -q -f --cached --ignore-unmatch -- \
  '.env*' '*/.env*' '*.env' '*node_modules/*' ':(exclude)*.env.example' || exit 1
git add -A || exit 1
if ! git rev-parse -q --verify HEAD >/dev/null || ! git diff --cached --quiet; then
  git commit -q --allow-empty -m "Copia antes de empezar" || exit 1
fi
echo "COPIA GUARDADA"
git --no-pager log --oneline -n 1
