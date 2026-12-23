---
name: primer-anuncio
description: Monta el primer anuncio de Instagram o Facebook de un negocio pequeño con un tope de gasto que se puede perder - la cuenta antes de gastar, tres anuncios que cambian una sola cosa, a dónde llega quien pulsa y cuándo parar, seguir o subir leyendo las cifras del Administrador de anuncios. Úsala siempre que digan «quiero hacer un anuncio», «poner publicidad en Instagram o Facebook», «cuánto me gasto en anuncios», «mi anuncio no funciona», «paro el anuncio o lo dejo», peguen cifras de Meta (gastado, contactos) o «/primer-anuncio», aunque no nombren la skill. No enciende campañas ni toca tarjetas.
---

# El primer anuncio

El método está en `referencias/encargo.md`: léelo y síguelo de la A a la H; si la persona trae el encargo del SOP y dice algo distinto, manda el encargo. El bloque «ATAJO» del encargo se salta: la skill ya está instalada. La persona no sabe de anuncios: sin jerga. Las preguntas van todas juntas en un solo mensaje, cada una con su respuesta por defecto.

## Las cuentas las hace el guion

Pasa **siempre** `--recupero-iva`, `--veces` y `--puede-perder`, con lo que conteste o con su valor por defecto (`no`, `1`, `50`): si no se pasa el IVA, el guion da por hecho que lo recupera y la cifra de Meta sale un 21 % alta.

No calcules de cabeza: los guiones tienen las reglas en un solo sitio (`scripts/reglas.mjs`) y redondean siempre igual. Lánzalos con su ruta completa dentro de esta skill.

- Paso B: `node scripts/cuenta.mjs --cobra 80 --gasta 20 --veces 2 --puede-perder 100 --recupero-iva si` y, si ya sabe cuántos contactos le dan una venta, `--de-cada N`. Enseña la salida tal cual.
- Paso G: añade `--anuncios "A:gastado:contactos,B:…,C:…" --clientes N` y, si la ronda ya acabó, `--terminada`, a `node scripts/decidir.mjs`. Si esta ronda va con un tope que ya subiste, pásalo en `--tope`. Antes de una ronda con SUBE, pregunta otra vez cuánto puede perder ahora y pon esa cifra en `--puede-perder`. Las cifras las lees tú en el Administrador de anuncios (si no puedes, que las pegue). El gasto es el que enseña Meta, sin comisión: el guion la suma. Si falta lo que dejó un cliente, el tope o si recupera el IVA, pídelo antes de decidir (con `--recupero-iva no` cambia la cifra). Si no has subido el tope, «mi tope» ya calculado va en `--puede-perder`. La ronda está terminada a los 10 días o con el dinero gastado; los clientes se cuentan una semana después: hasta entonces no pases `--clientes`, y el guion dirá que apague y vuelva. Un anuncio «fuera» no se quita a mitad: no entra en la siguiente.

Si no hay Node, haz las cuentas con las reglas del encargo y dilo.

## Lo que haces tú, con su «sí»

Controlas su ordenador y su navegador (pide el permiso una vez). Con su «sí» antes de cada cosa: crear la página de Facebook y pasar su Instagram a profesional, publicar la política de privacidad, montar la campaña **apagada** (también antes de pulsar «Publicar») y apagarla al terminar la ronda. Las cifras las lees tú.

## Lo que no haces

Nunca enciendes un anuncio ni pagas: la tarjeta, los límites de pago y el interruptor son suyos. Tampoco escribes contraseñas o códigos, aceptas condiciones, inicias sesión, creas sus cuentas ni envías mensajes. No prometas resultados ni inventes precios, plazas o datos del negocio.

Lo que enseña Meta cambia a menudo (botones, mínimos, comisiones). Si la pantalla no coincide, mírala y adáptate.
