# Uso de mi web

Un panel en tu propia web que te dice qué partes miran, qué pulsan, a qué hora entran, qué camino hacen y dónde se van antes de reservar, comprar o escribirte. Y un mapa de calor: tu web de verdad con los clics encima de cada botón. Sin saber quién es nadie: solo totales por día.

Trae además, apagado, «Ver los ratones»: los de todas las visitas a la vez, moviéndose sobre tu web. Eso ya no son totales: guarda el camino de cada visita 30 días, solo en ordenador, solo en la portada y solo de quien dice que sí a un aviso. Que lo lea un abogado antes de encenderlo.

## Para instalarlo, pega esto en Claude

> Instala la skill uso-de-mi-web: baja tú https://github.com/6grados-es/sops-paquetes/raw/main/zip/uso-de-mi-web.zip a una carpeta temporal (en Mac con `curl -fL -o`; en Windows con `curl.exe -fL -o`), descomprímelo, ejecuta con node el `instalar.mjs` que trae dentro y, cuando acabe, sigue los pasos de su `SKILL.md` para poner el medidor de uso en la web de esta carpeta.

Pégalo con la carpeta de tu web abierta: no tienes que bajar nada tú. Las próximas veces basta con decir «Pon el medidor de uso en mi web».

## Qué necesitas

Un Mac o un Windows, Claude con plan de pago (pestaña Code), Node 22 o más y una web de páginas `.html` publicada en Vercel. Si la web es de un negocio, Vercel Pro: 20 US$ al mes por persona. El almacén de las cifras (Upstash) tiene un plan gratis de 500.000 órdenes al mes; con esto caben unas 20.000 visitas al mes. Es el mismo almacén y la misma llave que medir-mi-web.

No sirve para WordPress, Wix, Shopify ni Next.js.

## Cómo se comprueba que funciona

Abres tu web desde el móvil, pulsas el botón de WhatsApp y el panel (tu-web/uso) enseña 1 visita y 1 contacto de hoy. En «Ver sobre la web», ese botón lleva un 1.

## Cómo está hecho

- **Dato crudo** (`uso-medir.js`, `api/uso.mjs`): se copia igual en cualquier web.
- **Análisis** (`uso/analisis.js`): se copia igual.
- **Mapa de la web** (`api/_uso-mapa.mjs`): lo único que se cambia.
- **Lo que pinta** (`uso/index.html`, `panel.js`, `panel.css`, `demo.js`): se copia igual.
- **Los ratones** (`uso/ratones.js`): se copia igual. Solo guardan algo con los dos interruptores puestos, `USO_RATON` y `USO_RECORRIDO`, en su propio sitio del almacén, que se borra solo a los 30 días.
- **El mapa de calor** (`uso/mapa.js`, `mapa.css`): abre tu web dentro del panel y pone las cifras encima. Se copia igual y ahí dentro no se mide ni se envía nada.

No es asesoría legal.

---
6 Grados
