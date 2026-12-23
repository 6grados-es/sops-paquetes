---
name: conectar-banco
description: Conecta tu banco a Claude con Enable Banking, en solo lectura, para preguntar por saldos y movimientos. Úsala siempre que digan «conecta mi banco», «quiero que veas mi cuenta», «¿ha salido la transferencia?», «renueva el permiso del banco», «ha caducado el banco» o «/conectar-banco», aunque no nombren Enable Banking. Nunca mueve dinero.
---

# Conectar mi banco

Solo lectura: con esto no se puede mover dinero. El método entero está en `referencias/encargo.md`: léelo antes de empezar y síguelo en ese orden, con esos nombres. Lo de abajo solo dice qué guion usar en cada paso.

Nunca pidas en el chat contraseñas, códigos, números de cuenta ni claves. No abras ni enseñes `privada.pem`, ni leas tú el portapapeles.

Antes del paso 1 haz las cuatro preguntas del encargo, todas juntas.

1. **Mira las condiciones.** Para si la cuenta es de otra persona o entidad. Si es para su negocio, dile la frase del encargo y espera su sí.
2. **Crea tu clave.** Comprueba `node -v` (22.15 o más) y lanza `node scripts/preparar.mjs` desde la carpeta de esta skill: crea `.enable-banking` en la carpeta del usuario, la deja solo para él, copia `clave.mjs` y `banco.mjs`, instala lo que falta y crea la clave. Hace lo que describe el encargo, así que no lo repitas a mano.
3. **Crea tu aplicación.** Como dice el encargo. «Register» y las condiciones los pulsa la persona.
4. **Firma el permiso.** `node banco.mjs bancos`, `empezar`, `cerrar`, desde `.enable-banking`. La persona entra en su banco y copia la dirección.
5. **Comprueba que cuadra.** `node banco.mjs leer 90` la primera vez; después `leer 7`, una vez al día como mucho.

Al acabar enseña la lista de cinco casillas del encargo, con ✅ o ❌.

La guía está escrita y pensada para Windows. En Mac los guiones usan `pbpaste` y `chmod` en lugar de PowerShell e `icacls`: dilo, porque ese camino no lo cubre la guía.
