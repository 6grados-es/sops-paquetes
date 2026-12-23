// Qué pasa con cada pago. Puede llegar dos veces: usa pago.id para no apuntarlo dos veces.
// pago.livemode === false es de prueba. Si algo falla, deja que salte el error y Stripe lo reintenta.
// No escribas en el registro nombres ni correos de tus clientes.
export async function alPagar(pago) {
  // Mientras no hagas nada aquí, los pagos solo se ven en el panel de Stripe.
  console.log('pago', pago.livemode ? 'real' : 'de prueba', pago.id);
}
