// Qué pasa con cada pago. Puede llegar dos veces: usa pago.id para no apuntarlo dos veces.
// pago.livemode === false es de prueba. Si algo falla, deja que salte el error y Stripe lo reintenta.
// No escribas en el registro nombres ni correos de tus clientes.
export async function alPagar(pago) {
  // Mientras no hagas nada aquí, los pagos solo se ven en el panel de Stripe.
  console.log('pago', pago.livemode ? 'real' : 'de prueba', pago.id);
}

// Se ha devuelto dinero, todo o una parte. cargo.amount_refunded es el total devuelto, en céntimos.
// Puede llegar dos veces. Busca el pedido por cargo.payment_intent y, si no es tuyo, no hagas nada.
export async function alDevolver(cargo) {
  console.log('devolución', cargo.livemode ? 'real' : 'de prueba', cargo.id);
}
