# Tu web apuntada en Google para que te encuentren

**Qué consigues:** tu web preparada para Google, dada de alta en Search Console y con tu lista de páginas entregada.

**Pega esta frase en Claude Code:**

```
Instálame la skill google-te-encuentre: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/google-te-encuentre.zip en una carpeta temporal, descomprímelo, ejecuta «node comun-web/instalar.mjs google-te-encuentre» dentro y, si me falta Node 22, dime cómo instalarlo. Cuando esté, dime qué tengo que escribir para usarla.
```

Después abre un chat nuevo en la carpeta de tu web y escribe: «Usa la skill google-te-encuentre».

**Qué necesitas tener:**
- Claude Code (plan de pago de Claude) y Node 22 o superior.
- Tu web publicada, con dominio propio, y la carpeta de su código.
- Cuenta de Google, acceso al panel de tu dominio y Claude in Chrome.
- Vercel Pro (20 $ al mes) si tu web de negocio está en Vercel.

**Cómo se comprueba que funciona:** el guion `comprobar-google.mjs` acaba en «Todo lo que mira este guion está bien» y Search Console enseña el dominio verificado y el mapa sin error. Salir en Google puede tardar una semana o más, y el puesto lo decide Google.

Sirve en Mac y en Windows. Con Codex: añade a la frase «usa --destino con la carpeta donde lees tus skills» (sin probar).

Firmado: 6 Grados.
