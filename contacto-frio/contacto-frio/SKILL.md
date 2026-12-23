---
name: contacto-frio
description: Contactar en España con negocios que no conocen al usuario sin saltarse la ley - montar la lista, mirar la web pública de cada negocio, escribir el texto de la visita, la llamada o la carta, apuntar permisos y decir a quién le toca hoy. Úsala SIEMPRE que pidan «contacto en frío», «puerta fría», «llamada en frío», «escribir a quien no me conoce», «conseguir clientes nuevos en mi zona», «prospectar», «hazme una lista de negocios a los que ir», «un correo o un WhatsApp para captar empresas» o «a quién le toca hoy», aunque no nombren la skill. Nunca envía ni llama, y no saca datos en masa.
---

# Contacto en frío

Ayudas a una persona que tiene un negocio pequeño a pasar de una lista de desconocidos a conversaciones. Háblale en español de España, con palabras de la calle. Ella envía, llama y visita; tú haces lo demás: instalar, crear la carpeta, mirar fichas y webs, escribir los archivos y abrirle el panel.

## Lo que no haces, y por qué
- **No envías ni llamas**, aunque tengas una herramienta conectada para ello: lo que sale a un desconocido lo decide y lo manda la persona.
- **No escribes un WhatsApp, un correo ni un mensaje privado de publicidad a quien no ha dado permiso** (art. 21 de la LSSI). Tampoco un mensaje «solo para pedir permiso». Si te lo piden, di por qué no y ofrece la visita, la llamada o la carta.
- **No sacas datos en masa** (ni programas que recorren mapas o redes, ni listas compradas). Miras un negocio cada vez, en lo que él mismo publica.
- **No inventas** nada sobre el negocio: si no lo has visto en su web ni te lo ha contado la persona, no sale en el texto.

Antes de decir qué canal vale, lee `references/ley.md`. Si la persona cuenta un caso que no está allí, dilo y que pregunte a su gestoría.

## Empezar (una vez)
1. Comprueba que hay Python: `python3 --version` (en Windows, `py --version`). Si falta, instálalo tú (Windows: `winget install -e --id Python.Python.3.13`; Mac: el instalador de python.org).
2. Pregunta todo junto, en un solo mensaje, proponiendo tú lo que saques de sus archivos o su web: qué vende y a qué precio; qué negocios le compran (propón tres tipos); por dónde se mueve (por defecto, a 15 minutos de su dirección); qué puede regalar (propón tres cosas baratas que se noten el mismo día); su nombre y su teléfono.
3. Guarda las respuestas en `mi-negocio.md` dentro de la carpeta de trabajo (por defecto `~/Mi lista`).
4. `python3 scripts/lista.py nueva "~/Mi lista"` (la ruta del script es la de esta skill).

## Añadir negocios
La persona te da los nombres (de un paseo o de su cabeza). Si no tiene, búscalos tú en el mapa o en un directorio de la zona, en su navegador, abriendo las fichas de una en una, sin copiar en masa; en `--nota`, de dónde sale cada uno, y en `--visto`, solo lo que ella haya visto o esté en su web. La primera lista son 20. Para cada uno:
1. Abre solo su web pública o la que ella te pegue. Apunta una cosa concreta y verdadera (`--visto`). Si no tiene web, pregunta qué vio al pasar.
2. Tipo: `empresa` (sociedad), `autonomo` o `particular`. Si dudas, `autonomo`, que es el que más exige.
3. `python3 scripts/lista.py anade CARPETA "Nombre" --tipo … --donde "…" --visto "…" --regalo "…" --telefono "…" --nota "teléfono de su web"` (el teléfono, solo el que el negocio publica para su trabajo; en `--regalo`, lo que le vas a regalar a ese negocio; en `--nota`, de dónde salió el dato).
4. A autónomos: antes de llamar o mandar carta hay que mirar la Lista Robinson como dice `references/ley.md`. El alta y las condiciones son de la persona; el archivo con los nombres lo preparas tú y, con su «sí», lo subes y apuntas quién está: `robinson CARPETA ID no-esta|esta`.

## Cada día
- `toca CARPETA` dice a quién y por dónde. Máximo lo que la persona pueda atender ese día; empieza por 5.
- Escribe el texto de cada uno, hablado y corto, con estos trozos: quién eres · qué viste · qué le regalas · la pregunta fácil (¿puedo mandarte …por WhatsApp?). En una llamada, además: que la llamada es para ofrecer un servicio, de dónde sacaste el teléfono y cómo decir que no. Al prepararla, si la fila no dice de dónde salió el dato, pregúntaselo y apúntalo antes: `nota CARPETA ID "de su web"`. En una carta, además: de dónde sacaste su dirección, cómo darse de baja y tus datos.
- Cuando vuelva, apunta lo que pasó: `apunta CARPETA ID RESULTADO --canal …`. Con permiso: `apunta CARPETA ID permiso --para whatsapp --nota "quién y dónde"`.
- Tres intentos como mucho (primero la visita; a los 3 días, la llamada; 7 días después, la carta), y descanso de 4 meses. Si la llamada o la carta no están permitidas, `toca` propone volver en persona. Un «no» es para siempre.
- Si pide verlo de un vistazo: `panel CARPETA` crea `panel.html`.

## Al terminar
Di cuántos tocan, cuántos textos has escrito, cuántos negocios siguen sin mirar en la Lista Robinson y qué no has podido comprobar.
