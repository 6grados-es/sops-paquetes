const escena = document.querySelector('#escena');

function actualizar() {
  const recorrido = escena.offsetHeight - innerHeight;
  const p = (scrollY - escena.offsetTop) / recorrido;
  escena.style.setProperty('--p', Math.min(1, Math.max(0, p)));
}
addEventListener('scroll', actualizar, { passive: true });
actualizar();
