# Cobrar con tarjeta en tu web

## Qué consigues
Un botón de «Comprar» en la web que ya tienes: se paga en la página de Stripe y tu servidor recibe el aviso firmado.
Si quieres tienda entera (cesta, pedidos, albarán, panel), usa
[tienda-plantilla](https://github.com/6grados-es/tienda-plantilla).

## La frase para pegar en Claude (o Codex)
```
Instala la skill cobrar-con-stripe: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/cobrar-con-stripe.zip en una carpeta temporal, descomprímelo, ejecuta dentro `node cobrar-con-stripe/instalar.mjs` y úsala para poner el cobro con tarjeta en mi web. Las claves no me las pidas nunca en el chat.
```

## Qué necesitas
- Una web con funciones de servidor (por ejemplo en Vercel; para vender hace falta su plan de pago).
- Una cuenta de Stripe: sin cuota, con comisión por cada cobro (stripe.com/es/pricing).
- Node 22 o más nuevo (si falta, lo instala Claude).

## Cómo se comprueba que funciona
`node scripts/probar.mjs <carpeta api de tu web>` acaba en `TODO BIEN` (no cobra ni necesita claves). Después, una
compra de prueba con la tarjeta `4242 4242 4242 4242`: en Stripe el aviso responde `200`.

Hecho por 6 Grados.
