# Casillas del documento

### A1 🔴 La portada y los títulos dicen qué consigues
Juez: uso
¿La portada nombra la cosa que te llevas y cada título dice qué se hace y con qué?
Cómo se mira: en la lista de títulos, apunta para cada uno acción y objeto. Falla una portada que nombra un trabajo («Cómo…», «Monta…», «Conecta…») o hace un juego de palabras, una promesa del título que ninguna página cumple, o dos cifras de lo mismo (antes y después, ×2 o más) sin el «×N» en grande.
No es un fallo: el título que dictó el dueño.

### A2 🟡 Parece un regalo, no un informe
Juez: uso
¿La portada promete algo grande, la pág. 2 da algo que llevarse y se habla de tú?
Cómo se mira: texto de las págs. 1 y 2. Falla una pág. 2 que es índice o mapa de uso (en un manual corto vale la vista global dibujada), o títulos de informe.

### A3 🔴 Es de una sola cosa
Juez: uso
¿El resultado del manual se dice en una frase sin «y» ni lista, y todas las partes llevan a él?
Cómo se mira: escribe la frase y cruza cada título con ella. Si sale «todo lo que aprendimos», son varios manuales.

### B1a 🔴 Cada dato está en su fuente y dice lo mismo
Juez: fuentes
¿Cada cifra, hora, duración, cita, nombre y «quién hizo qué» coincide con su fuente?
Cómo se mira: lo que hará la herramienta del lector se coteja con el paquete que se baja, no con el proyecto de origen; en `afirmaciones.json`, abre cada `fuente` y comprueba `literal`, sujeto y objeto incluidos; recalcula restas, cuentas y multiplicadores. Una nota que resume no vale si existe el dictado o el `git log`. Recorre el texto: el dato que no esté en la lista se busca igual. Lo de clase `ejemplo` no lleva fuente: falla si el lector lo toma por algo que pasó. Falla también la herramienta llamada de otra forma que en el dato de origen.
No es un fallo: que una nota diga otra cosa si el dato de origen da la razón al PDF.

### B1b 🔴 Nada se cuenta como hecho si no lo está
Juez: fuentes
¿Todo lo contado como pasado, resuelto o prometido está hecho, y cada ausencia o absoluto tiene búsqueda o fuente?
Cómo se mira: busca en la fuente cada atasco, «ya», «nunca», «siempre», «todo», «nadie», «no hay», ahorro o mejora. Falla lo que allí está en condicional, pendiente o solo probado en local; un consejo o una frecuencia que la fuente no tiene; y una promesa de portada o cierre («sin tocar nada») que un paso desmiente.

### B2 🔴 Lo que dice que sirve, sirve
Juez: fuentes
¿Puede el lector fiarse al repetirlo, sin que el PDF afirme de más ni hable de sus pruebas?
Cómo se mira: falla cualquier «probado» o «sin probar» fuera del encargo; algo de `notas-para-el-dueno.md` sin probar que una página da por visto; que algo vale en Mac y Windows sin prueba en cada uno ni documentación oficial; y el aviso del guion de pantalla ajena dibujada sin «dibujo de lo que debes ver».

### B3 🟡 Explica el proceso, no solo los efectos
Juez: uso
¿Se ve cómo se llega del principio al resultado, con qué se decide por el camino?
Cómo se mira: cuenta el proceso de corrido con las páginas; apunta el salto donde algo aparece hecho sin decir cómo.

### C1 🔴 De lo global a los pasos, desde cero
Juez: uso
¿Un lector sin saber nada recibe cada cosa antes de necesitarla?
Cómo se mira: (1) antes del primer método, para quién, qué problema tiene y qué cambia; (2) antes del paso 1, todos los pasos con su página y un ejemplo real tuyo del resultado; (3) cada término técnico se explica, con palabras para un niño de 11 años, antes de usarlo, y antes de cada paso técnico, para qué; (4) cada paso abre con su vista y cierra con lo que te llevas; (5) al final, resumen o checklist. En un manual corto comparten página.

### C2 🔴 El cómo está entero y en orden
Juez: uso
¿Puedes hacer cada paso y cada método que promete el título solo con lo que dice su página?
Cómo se mira: pasos numerados y en orden. Para cada uno, intenta la primera acción: qué haces o dices palabra por palabra, a quién o dónde, qué esperas. Falla si algo lo tienes que inventar («escribe a tus contactos» sin el mensaje).

### C3 🟡 Una idea con nombre que se recuerda
Juez: uso
¿Hay una idea central con nombre propio que vuelve en el documento y en el cierre?
Cómo se mira: escribe el nombre y sus páginas.

### C4 🟡 Ni sobra ni falta, y se lee como un libro de Hormozi
Juez: uso
¿Está cada cosa que el lector necesita y nada más, en frases cortas, con un ejemplo por concepto y de una a tres cosas resaltadas por página?
Cómo se mira: **sobra** la página o el trozo que, quitado o juntado, deja al lector hacer lo mismo y saber qué consigue, qué necesita, el primer paso, si ha salido y qué hacer si falla (también el código dentro del encargo, lo que Claude hace solo y la historia de cómo se hizo); **falta** si una entrada de «## Tamaño» (`ficha.md`) no tiene sitio o dos ideas van apretadas. Más los avisos del guion (frases largas, nada resaltado).
No es un fallo: frases largas o nada resaltado en el texto que se pega en Claude; las capturas ni las páginas fijas de lead magnet.

### E1 🔴 Un encargo completo que lo hace todo la IA
Juez: uso
¿Hay un atajo al principio a un encargo que se copia limpio y deja el trabajo hecho?
Cómo se mira: atajo en portada o pág. 2. Lee el encargo solo: dónde se pega, qué hace falta y qué pedirá. Falla lo que manda hacer a la persona pudiendo la IA por terminal, navegador o controlando el ordenador; lo que enseñan las páginas y el encargo no pide; más ramas que `main` y `devel`; uno distinto del de `encargo.txt`.
No es un fallo: que la persona apruebe, ponga huella o contraseña, inicie sesión, lea un QR, pague, acepte, decida o dé el sí a lo que sale a otros.

### E2a 🔴 Órdenes y encargo funcionan en limpio, en Mac y Windows
Juez: uso
¿Todo lo que se copia funciona en un ordenador limpio de cada sistema, en el orden del PDF?
Cómo se mira: cada orden y fase del encargo contra `prueba-ordenes.md`: error, orden sin probar, hueco sin ejemplo, paso que modifica sin copia previa. Con git: carpeta vacía, proyecto sin subir y ya subido; nada de `.env` ni `node_modules` dentro. Cada paso tiene su forma en Windows y en Mac (terminal, teclas con símbolo y nombre), salvo fuente de que allí no existe: el arreglo nunca es quitar un sistema.

### E2b 🔴 Lo que hace falta se pide antes
Juez: uso
¿Cada programa, cuenta, clave, permiso, carpeta y sesión sale antes del paso que lo usa, con cómo conseguirlo?
Cómo se mira: por cada orden y fase, lista qué necesita y la página anterior que lo dice; también descarga, preguntas del primer arranque y qué contestar, sin prometer que siempre o nunca pedirá permiso. El encargo dice qué Claude, en qué carpeta y con qué programas.

### E2c 🟡 Cada paso dice cómo va y qué hacer si no
Juez: uso
¿Cada paso dice cómo se sabe que ha salido y qué hacer si no?
Cómo se mira: una línea por paso: su «Hecho cuando» y su «Si no sale», con el mensaje de error tal como sale en `prueba-ordenes.md`. Cada tropiezo de un paso que hace la IA está también en el encargo.

### E3 🔴 Trae su paquete y enlaza lo que ya lo hace
Juez: uso
¿El lector puede bajarse lo que lo deja hecho e ir a cada cosa propia que se nombra?
Cómo se mira: junto al encargo, nombre del paquete (skill, repositorio o prompt), enlace directo al ZIP sin cuenta ni invitación y cómo se instala (una frase o el propio encargo); lo que promete coincide con lo que se dice de él. Cada manual, herramienta o web propia necesaria lleva enlace.
No es un fallo: no llevar paquete si `ficha.md` dice por qué.

### H1 🔴 Los ejemplos son literales, no inventados
Juez: fuentes
¿Cada ejemplo y cada frase puesta en boca de alguien es real y es de quien se dice?
Cómo se mira: cada cita existe literal, es de quien se dice y acompaña la misma versión o pantalla de la que hablaba. Lo inventado va rotulado «ejemplo inventado». Las cifras y pasos de servicios ajenos casan con «Investigación» de `ficha.md`.

### H2 🟡 Ninguna cita suelta
Juez: fuentes
¿Cada cita dice qué pasaba en ese momento?
Cómo se mira: lee cada cita solo con su página.

### J2 🔴 El documento no se contradice
Juez: uso
¿Cada cosa se dice igual en todas partes: nombre, cifra, número de elementos y referencia?
Cómo se mira: cada «pág. N» lleva al título que promete; cada «los ocho pasos» casa con lo enumerado; las listas de la guía y del encargo, elemento a elemento; un solo nombre por cosa, y el título de un paso igual en índice, página y encargo.

### K1 🟡 Está a la altura del ejemplo
Juez: paginas
¿Junto al ejemplo (el listón) gana o empata?
Cómo se mira: hojas de contacto de los dos (`ejemplo.webp` del expediente). Falla: plano, sin la tinta y el color de acento de la marca; sin un objeto real que lo distinga o un hilo que diga dónde vas; ejemplos más feos que los del listón; un símbolo donde cabe la miniatura real. Di el cambio que lo haría ganar. El listón marca la calidad, no la extensión: tener más o menos páginas no es fallo.

### L1 🔴 Un lector nuevo lo entiende
Juez: lector
¿Quien solo tiene el PDF contesta bien las cinco preguntas de `comprension.json`?
Cómo se mira: lo corrige el guion: cada cita está en la página que da y esa página es una de las del autor. 5 de 5 pasa.
