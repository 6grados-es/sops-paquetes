# Clonar tu web

**Qué consigues:** una copia de tu web en otro dominio tuyo, con sus productos en tu base, sin tocar la original ni tu correo.

**Pega esta frase en Claude Code:**

```
Instálame la skill clonar-web: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/clonar-web.zip en una carpeta temporal, descomprímelo, ejecuta «node comun-web/instalar.mjs clonar-web» dentro y, si me falta Node 22, instálalo tú. Cuando esté, dime qué tengo que escribir para usarla.
```

Después abre un chat nuevo en la carpeta de tu web y escribe: «Usa la skill clonar-web».

**Qué necesitas tener:**
- Claude Code (plan de pago de Claude) y Node 22 o superior.
- Que la web sea tuya, o tener permiso escrito de su dueño.
- Un dominio comprado, y cuentas de GitHub, Vercel (Pro para un negocio: 20 $ al mes) y Supabase.
- Python 3.

**Cómo se comprueba que funciona:** la copia se ve como la original (lo que decide el servidor sale aproximado), los listados salen en el mismo orden, comprar lleva a tu tienda original y cada página lleva `noindex`.

La copia no cobra: comprar lleva a la tienda original.

Sirve en Mac y en Windows. Con Codex: añade a la frase «usa --destino con la carpeta donde lees tus skills» (sin probar).

Firmado: 6 Grados.
