# Reseñas en Google

**Qué consigues:** tu ficha de Google Maps completa y, cada semana, la lista de a quién pedir reseña con el mensaje ya escrito. No envía nada: envías tú.

**Pega esta frase en Claude Code:**

```
Instálame la skill resenas-google: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/resenas-google.zip en una carpeta temporal (en Windows con curl.exe), descomprímelo y lanza dentro «node comun-web/instalar.mjs resenas-google». Si mi ordenador no tiene Node 22, instálalo tú. Al acabar, explícame cómo se usa.
```

Después abre un chat nuevo en una carpeta de tu negocio y escribe: «Usa la skill resenas-google».

**Qué necesitas tener:**
- Claude Code (plan de pago de Claude) y Node 22 o superior.
- Una cuenta de Google para tu negocio. La ficha es gratis.
- Tus clientes atendidos, aunque sea en tu agenda.

**Cómo se comprueba que funciona:** `node herramientas/resenas.mjs revisar mi-ficha-google` acaba en «La ficha está completa», y `semana` deja un archivo con los borradores en `mi-ficha-google/borradores/`.

La carpeta `mi-ficha-google` lleva nombres y teléfonos de clientes: no la subas a internet.

Sirve en Mac y en Windows. Con Codex: añade a la frase «usa --destino con la carpeta donde lees tus skills».

Firmado: 6 Grados.
