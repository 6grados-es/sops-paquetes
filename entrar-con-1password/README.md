# Entrar con 1Password

**Qué consigues:** dices «entra en tal web» y Claude entra con tu cuenta. Tú apruebas en 1Password y Claude no ve la contraseña.

## Para instalarlo

Pega esto en un chat de Claude, en la pestaña Code de la app de Claude para Mac:

    Instala la skill entrar-con-1password: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/entrar-con-1password.zip en una carpeta temporal y descomprímelo.
    Copia su carpeta entrar-con-1password entera en ~/.claude/skills/entrar-con-1password, ejecuta scripts/comprobar.sh y dime qué me falta.

Si la descargas tú ([ZIP](https://github.com/6grados-es/sops-paquetes/raw/main/zip/entrar-con-1password.zip)): copia la carpeta `entrar-con-1password` dentro de `~/.claude/skills/`.

## Qué necesitas

- Un Mac (no funciona en Windows).
- Claude de pago (Pro, Max, Team o Enterprise), su app y la extensión Claude in Chrome.
- Google Chrome.
- 1Password (de pago), con su app y su extensión, versión 8.12.28 o más.

## Cómo sabes que funciona

Abre un chat nuevo y escribe «comprueba que 1Password está listo». Después, «entra en …» con una web sin importancia: sale una ventana de 1Password, apruebas y la web se abre con tu cuenta.

Las skills de `~/.claude/skills` se cargan en la pestaña Code, no en Cowork.

Firmado: 6 Grados.
