# La web que contesta las dudas de tu comprador

**Qué consigues:** una web en internet con una pantalla por cada duda de quien te compra y un botón principal en cada una.

**Pega esta frase en Claude Code:**

```
Instálame la skill web-que-contesta: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/web-que-contesta.zip en una carpeta temporal, descomprímelo, ejecuta «node comun-web/instalar.mjs web-que-contesta» dentro y, si me falta Node 22, dime cómo instalarlo. Cuando esté, dime qué tengo que escribir para usarla.
```

Después abre un chat nuevo en la carpeta de tu web y escribe: «Usa la skill web-que-contesta».

**Qué necesitas tener:**
- Claude Code (plan de pago de Claude) y Node 22 o superior.
- Cuentas de GitHub y Vercel. La web de un negocio pide Vercel Pro: 20 $ al mes por persona.
- Tus fotos reales y notas en una carpeta `material/`.

**Cómo se comprueba que funciona:** pide «enséñame las capturas de la web publicada»: tienen que salir en cuatro anchos, y tu dirección seguida de `/material/prometer.md` tiene que decir 404.

Sirve en Mac y en Windows. Con Codex: añade a la frase «usa --destino con la carpeta donde lees tus skills» (sin probar).

Firmado: 6 Grados.
