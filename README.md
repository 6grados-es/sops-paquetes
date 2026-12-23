# Paquetes de los SOPs

Cada carpeta es una skill. Su README dice que consigues y la frase para pegar en Claude.

Cada paquete se baja suelto, sin cuenta: `https://github.com/6grados-es/sops-paquetes/raw/main/zip/<paquete>.zip`

## Antes de cada commit

Los ZIP de `zip/` salen de las carpetas. Se rehacen con `node empaquetar.mjs` y se comprueban con `node empaquetar.mjs --comprobar`.

Para que git lo compruebe solo, una vez en cada copia del repositorio: `git config core.hooksPath .githooks`

Firmado: 6 Grados.
