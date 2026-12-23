# Uso de mi web

Un panel en tu propia web que te dice qué partes miran, qué pulsan, a qué hora entran, qué camino hacen y dónde se van antes de reservar, comprar o escribirte. Sin saber quién es nadie: solo totales por día.

## Para instalarlo, pega esto en Claude

> Instala la skill uso-de-mi-web: baja tú https://github.com/6grados-es/sops-paquetes/raw/main/zip/uso-de-mi-web.zip a una carpeta temporal (en Mac con `curl -fL -o`; en Windows con `curl.exe -fL -o`), descomprímelo, ejecuta con node el `instalar.mjs` que trae dentro y, cuando acabe, sigue los pasos de su `SKILL.md` para poner el medidor de uso en la web de esta carpeta.

Pégalo con la carpeta de tu web abierta: no tienes que bajar nada tú. Las próximas veces basta con decir «Pon el medidor de uso en mi web».

## Qué necesitas

Un Mac o un Windows, Claude con plan de pago (pestaña Code), Node 22 o más y una web de páginas `.html` publicada en Vercel. Si la web es de un negocio, Vercel Pro: 20 US$ al mes por persona. El almacén de las cifras (Upstash) tiene un plan gratis de 500.000 órdenes al mes; con esto caben unas 20.000 visitas al mes. Es el mismo almacén y la misma llave que medir-mi-web.

No sirve para WordPress, Wix, Shopify ni Next.js.

## Cómo se comprueba que funciona

Abres tu web desde el móvil, pulsas el botón de WhatsApp y el panel (tu-web/uso) enseña 1 visita y 1 contacto de hoy.

## Cómo está hecho

- **Dato crudo** (`uso-medir.js`, `api/uso.mjs`): se copia igual en cualquier web.
- **Análisis** (`uso/analisis.js`): se copia igual.
- **Mapa de la web** (`api/_uso-mapa.mjs`): lo único que se cambia.
- **Lo que pinta** (`uso/index.html`, `panel.js`, `panel.css`, `demo.js`): se copia igual.

No es asesoría legal.

---
6 Grados
