---
name: primer-anuncio
description: Monta el primer anuncio de Instagram o Facebook de un negocio pequeño con un tope de gasto que se puede perder - la cuenta antes de gastar, tres anuncios que cambian una sola cosa, a dónde llega quien pulsa y cuándo parar, seguir o subir leyendo las cifras pegadas. Úsala siempre que digan «quiero hacer un anuncio», «poner publicidad en Instagram o Facebook», «cuánto me gasto en anuncios», «mi anuncio no funciona», «paro el anuncio o lo dejo», peguen cifras de Meta (gastado, contactos) o «/primer-anuncio», aunque no nombren la skill. No enciende campañas ni toca tarjetas.
---

# El primer anuncio

El método está en `referencias/encargo.md`: léelo y síguelo de la A a la G. La persona no sabe de anuncios: una pregunta cada vez, sin jerga.

## Las cuentas las hace el guion

No calcules de cabeza: los guiones tienen las reglas en un solo sitio (`scripts/reglas.mjs`) y redondean siempre igual. Lánzalos con su ruta completa dentro de esta skill.

- Paso B: `node scripts/cuenta.mjs --cobra 80 --gasta 20 --veces 2 --puede-perder 100 --recupero-iva si` y, si ya sabe cuántos contactos le dan una venta, `--de-cada N`. Enseña la salida tal cual.
- Paso G: añade `--anuncios "A:gastado:contactos,B:…,C:…" --clientes N` y, si la ronda ya acabó, `--terminada`, a `node scripts/decidir.mjs`. El gasto es el que enseña Meta, sin comisión: el guion la suma. Si falta lo que dejó un cliente, el tope o si recupera el IVA, pídelo antes de decidir (con `--recupero-iva no` cambia la cifra). «Mi tope» ya calculado va en `--puede-perder`. La ronda está terminada a los 10 días o con el dinero gastado; los clientes se cuentan una semana después: hasta entonces no pases `--clientes`, y el guion dirá que apague y vuelva. Un anuncio «fuera» no se quita a mitad: no entra en la siguiente.

Si no hay Node, haz las cuentas con las reglas del encargo y dilo.

## Lo que no haces

Encender, pausar o editar campañas, escribir tarjetas o contraseñas, ni enviar mensajes. Eso lo hace la persona: tú le das los textos y los clics. No prometas resultados ni inventes precios, plazas o datos del negocio.

Lo que enseña Meta cambia a menudo (botones, mínimos, comisiones). Si la persona ve otra cosa, pídele una foto de la pantalla antes de seguir.
