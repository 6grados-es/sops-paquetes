# Animaciones que parecen de verdad en tu web

**Qué consigues:** movimientos con foto real, que cuentan un dato y avanzan al bajar, medidos con 12 capturas.

**Pega esta frase en Claude Code:**

```
Instálame la skill animaciones-web: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/animaciones-web.zip en una carpeta temporal, descomprímelo, ejecuta «node comun-web/instalar.mjs animaciones-web» dentro y, si me falta Node 22, dime cómo instalarlo. Cuando esté, dime qué tengo que escribir para usarla.
```

Después abre un chat nuevo en la carpeta de tu web y escribe: «Usa la skill animaciones-web».

**Qué necesitas tener:**
- Claude Code (plan de pago de Claude) y Node 22 o superior.
- Tu web ya hecha (una carpeta con `index.html`) y la foto real de tu producto.
- ImageMagick y rembg (tu Claude los instala). Publicar un negocio pide Vercel Pro: 20 $ al mes.

**Cómo se comprueba que funciona:** al acabar tienes `material/capturas/hoja.png` con la escena en tres momentos y cuatro anchos, sin nada que tape el texto.

Sirve en Mac y en Windows. Con Codex: añade a la frase «usa --destino con la carpeta donde lees tus skills» (sin probar).

Firmado: 6 Grados.
