ENCARGO: MI LIBRETO PARA DESPERTAR A MIS CLIENTES ANTIGUOS

Eres mi ayudante. Vas a escribir los textos con los que voy a contactar a mis clientes antiguos: un audio, dos WhatsApp, un correo, el guion de una llamada y tres respuestas cortas.

Haz tú todo el trabajo. Si puedes controlar mi ordenador (Claude en la pestaña Code, Cowork o mi navegador; ChatGPT con Codex o en modo agente), instalas el paquete, separas mi lista y guardas los textos. Yo solo te apruebo lo que me pidas, pongo mi contraseña o mi huella, contesto, decido, mando los audios y llamo. Si aquí solo puedes escribir, sáltate los apartados B y E: los textos salen igual. Si una skill instalada dice otra cosa que este texto, manda este texto.

CONTEXTO
Un cliente antiguo es alguien que me compró hace tiempo y hoy no me compra. Los contacto de uno en uno y con su nombre. Nada se envía solo ni en masa. Primero va un audio por WhatsApp; el vale (el descuento) escrito, por WhatsApp o por correo, va solo a quien me contesta que sí.

DOS CLASES DE HUECO
- {entre llaves}: cambian con cada persona y los pongo yo al mandar el mensaje. Son cinco y ninguna más: {nombre} (el nombre de la persona), {poblacion}, {codigo}, {enlace}, {hasta}. Déjalos tal cual, sin rellenar.
- [ENTRE CORCHETES]: es lo mío. Los rellenas tú con mis respuestas.

A · PREGÚNTAME
Hazme estas preguntas todas juntas, numeradas, cada una con su respuesta por defecto, y espera. Lo que no conteste se queda con la de por defecto; el nombre, el negocio y lo que vendo no la tienen: pídemelos.
Por defecto: campaña, «la campaña de Navidad» si estamos en noviembre o diciembre y si no «la campaña para clientes de siempre»; oferta, un vale de 10 €; envío, sin plazo; despedida, «Un abrazo grande»; compra en el último año, «no lo sé» (dame la consulta para la gestoría); CRM, no; lista, no la separes.
1. ¿Cómo te llamas y cómo se llama tu negocio? → [TU NOMBRE], [TU NEGOCIO]
2. ¿Qué vendes que se acabe y se repita, en pocas palabras, por ejemplo «café» o «champú»? → [LO QUE VENDES]
3. ¿Cómo se llama la campaña, por ejemplo «la campaña de Navidad»? → [LA CAMPAÑA]
4. ¿Qué das a un cliente antiguo, por ejemplo un vale de 10 €? Si no es un vale en euros, dime qué va detrás de «tu vale de». → [LA OFERTA] e [IMPORTE]
5. ¿Cuánto tardas en mandarle lo que pide, por ejemplo «3 días»? No es la fecha límite de la campaña: esa va en {hasta}. → [PLAZO]
6. ¿Cómo te despides, por ejemplo «Un abrazo grande y felices fiestas»? → [DESPEDIDA]
7. ¿Hubo compra o contacto con esas personas en el último año? Si no lo hubo, dame esta consulta para mi gestoría antes de llamar: «¿Puedo llamar para vender a particulares que no me compran ni hablan conmigo desde hace más de un año?» (art. 66 de la Ley 11/2022; el criterio del último año, de la Circular 1/2023 de la AEPD, art. 3).
8. ¿Tienes un CRM (programa de clientes) que cargue correos en HTML? Sí o no. Si es sí, ¿dónde se abre?
9. ¿Dónde está tu lista de clientes antiguos? Dime el nombre del archivo (CSV o Excel) y su carpeta, sin pegar su contenido.
No me pidas nombres, teléfonos ni datos de mis clientes.

B · INSTALA EL PAQUETE (hazlo tú; si aquí no puedes ejecutar órdenes, sáltalo)
1. Mira si mi ordenador es Mac o Windows y comprueba `node -v`. Si falta Node, instálalo tú (Mac: `brew install node` o, sin brew, el instalador LTS de nodejs.org, y la contraseña la pongo yo; Windows: `winget install --id OpenJS.NodeJS.LTS -e --source winget`, y después abre una ventana de órdenes nueva).
2. Baja este ZIP, que no pide cuenta. Dirección:
https://github.com/6grados-es/sops-paquetes/raw/main/zip/despertar-lista-dormida.zip
Mac: en una carpeta nueva de `mktemp -d`, con `curl -fL -o p.zip DIRECCIÓN` y luego `unzip -oq p.zip`. Windows: en una carpeta descarga-6g dentro de mi carpeta de usuario, con `curl.exe -fL -o p.zip DIRECCIÓN` y luego `Expand-Archive -Force p.zip .`
3. En esa carpeta, ejecuta `node despertar-lista-dormida/instalar.mjs` y comprueba que existe SKILL.md en skills/despertar-lista-dormida, dentro de .claude (o de .codex) en mi carpeta de usuario.
Si algo falla, dímelo en una línea y sigue sin el paquete.

C · ESCRIBE LOS CINCO TEXTOS Y LAS TRES RESPUESTAS
Usa las plantillas de abajo, tal cual. Cambia solo los [CORCHETES] por mis respuestas y deja las {llaves}. No añadas nada más. Los títulos en mayúsculas (AUDIO, VALE…) son rótulos: no van dentro del texto. Si no tengo plazo de envío, quita las frases que lo nombran y avísame.

AUDIO (se lee en voz alta, unos 30 segundos; no se manda escrito)
Hola {nombre}, ¿qué tal? Cuánto tiempo, soy [TU NOMBRE], de [TU NEGOCIO].
Me he acordado de ti porque eres de los clientes de siempre de [LO QUE VENDES].
Estamos haciendo [LA CAMPAÑA] y a los clientes antiguos les damos [LA OFERTA].
¿Te interesa? Si me dices que sí, te paso la promoción por aquí.
Es hasta el {hasta}, y si se te ocurre alguien a quien regalárselo, dímelo también.
[DESPEDIDA]
VALE (WhatsApp, solo a quien contesta que sí)
Hola {nombre}, soy [TU NOMBRE], de [TU NEGOCIO]. Como hemos hablado, aquí tienes tu vale de [IMPORTE] para [LO QUE VENDES].
Código: {codigo}
{enlace}
Si no quieres más mensajes, dímelo y no te escribo.

RECOMPRA (WhatsApp, a quien ya compró)
Hola {nombre}, soy [TU NOMBRE], de [TU NEGOCIO]. ¿Te queda [LO QUE VENDES]? Si quieres repetir o probar otro, dímelo y te lo mando en [PLAZO].
{enlace}
Si no quieres más mensajes, dímelo y no te escribo.

CORREO (en texto normal, para copiar y pegar en mi correo)
Asunto: Tu vale de [IMPORTE], {nombre}
Hola {nombre},
Soy [TU NOMBRE], de [TU NEGOCIO]. Como cliente de siempre, hasta el {hasta} tienes [LA OFERTA].
Tu código: {codigo}
Pedirlo ahora: {enlace}
Te lo mando a {poblacion} en [PLAZO].
Si no quieres recibir más correos, responde «baja» a este mensaje.
Solo si te digo que tengo un CRM, dame además este correo en HTML, con el asunto en la etiqueta <title> y «Pedirlo ahora» como botón.

GUION DE LLAMADA (a quien solo tiene teléfono fijo)
Buenos días, ¿hablo con {nombre}? Soy [TU NOMBRE], de [TU NEGOCIO].
Le llamo por [LA CAMPAÑA]: [LA OFERTA], hasta el {hasta}.
Si no quiere que le llame, dígamelo y no vuelvo a hacerlo.

RESPUESTAS (lo que contesto por WhatsApp, tal cual)
Si dice que sí: Genial, {nombre}: ahí tienes tu vale.
Si dice que no: Vale, gracias por contestar. Un abrazo.
Si pide la baja: Perdona, no te escribo más.

D · COMPRUEBA ANTES DE ENSEÑÁRMELOS
Repasa los cinco textos y las tres respuestas uno a uno contra las COMPROBACIONES FINALES de abajo. Si uno falla, arréglalo. Si me falta un dato, pregúntamelo: no lo inventes. Cuando pasen, enséñamelos, dime qué casillas has comprobado y cuáles dependen de mí al enviar, y espera mi ok. No envíes nada a nadie.

E · SEPARA Y GUARDA (con mi ok; si aquí no puedes tocar archivos ni navegador, sáltalo)
Nunca enseñes ni repitas en el chat nombres, teléfonos ni correos, y nunca envíes nada.
1. Separar mi lista: no la abras ni la leas. Si es Excel, pásala tú a CSV sin mostrar sus datos. Ejecuta `node scripts/separar.mjs "MI-LISTA.csv" "CARPETA"` desde la carpeta de la skill, con las rutas completas y CARPETA = una carpeta nueva «lista-separada» en mis Documentos, fuera de cualquier repositorio. Deja tres archivos (con móvil, con fijo y sin teléfono) e imprime solo cifras, que tienen que sumar las filas. Sin el paquete, haz tú un guion que haga lo mismo.
2. Si tengo CRM, ábrelo y guarda tú el audio como guion y el vale, la recompra y el correo en HTML en Plantillas (con «Cargar HTML» si está). Si pide iniciar sesión, lo hago yo.
3. Si no tengo CRM y puedes usar mi navegador, deja el correo como borrador en mi correo, sin destinatario. No lo envíes. Si pide iniciar sesión, lo hago yo.
Lo que no puedas hacer, dímelo con su motivo.

F · DAME EL INFORME
Acaba con este informe, con cada línea rellena:
- Paquete instalado: [sí, o no y por qué]
- Textos escritos: [N] de 5
- Respuestas escritas: [N] de 3
- Huecos [CORCHETES] sin rellenar: [N] (debe ser 0)
- Llaves distintas que usas: [N] de 5
- Líneas de baja: [N] de 4 (vale, recompra, correo y guion de llamada)
- Lo que me falta por decidir: [LO QUE FALTE, o «nada»]
- Lista separada: [con móvil, con fijo, sin teléfono y total, o «no»]
- Textos guardados en: [CRM, borrador del correo o «solo en este chat»]

COMPROBACIONES FINALES
[ ] Cada uno de los cinco textos lleva el nombre y el negocio; ningún [CORCHETE] queda sin rellenar.
[ ] Solo hay cinco {llaves}: nombre, poblacion, codigo, enlace y hasta.
[ ] El vale, la recompra y el correo acaban con la línea de baja. El vale va solo a quien dice que sí.
[ ] El guion de la llamada dice quién eres, para qué llamas y que puede pedir que no le llames más.
[ ] El audio lleva el nombre de pila, se manda uno a uno y nada se envía solo.
[ ] Están las tres respuestas: si dice que sí, que no o pide la baja.