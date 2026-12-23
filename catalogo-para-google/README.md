# Catálogo para Google

**Qué consigues:** el archivo de productos que lee Google, los datos de cada página de producto y una lista, producto a producto, de lo que hay que corregir antes de subirlo.

**Pega esta frase en la app de Claude (pestaña Code):**

```
Instala la skill catalogo-para-google: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/catalogo-para-google.zip en una carpeta temporal, descomprímelo y ejecuta dentro `node catalogo-para-google/instalar.mjs`. Si me falta Node 22, instálalo tú. Cuando esté, dime qué tengo que escribir para usarla.
```

Después abre un chat nuevo en la carpeta de tu web o de tu negocio y escribe: «Usa la skill catalogo-para-google».

**Qué necesitas tener:**
- La app de Claude para tu ordenador (claude.ai/download), con plan de pago, y Node 22 o superior.
- Una web donde se pueda comprar, con una página por producto, y una cuenta de Google. Merchant Center no cuesta dinero.

**Cómo se comprueba que funciona:** `node herramientas/catalogo.mjs revisar ejemplo` dice «6 productos: 1 en el archivo, 5 fuera hasta que los corrijas» (el ejemplo lleva cinco fallos puestos a propósito).

Sirve en Mac y en Windows. También la instala en Codex, si lo tienes.

Firmado: 6 Grados.
