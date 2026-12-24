// Una pregunta en tu ordenador: el buscador elige páginas, Claude redacta y se comprueba que cada cita exista.
import { NO_LO_SE, cargar, contexto, encargo, comprobarCitas } from './comun.mjs';
import { claude } from './claude.mjs';
import { ajustes, indice, ruta } from './base.mjs';

let cache;
const base = () => (cache ||= cargar(indice().docs));

export async function preguntar(pregunta, historia = [], alEvento, senal) {
  const b = base(), a = ajustes();
  const { trozos, texto } = contexto(b, pregunta, historia);
  const sistema = `${encargo(a, b.docs)}\n\nCómo buscas: te doy los trozos que más se parecen. Si bastan, contesta ya. Si no, busca con Grep (sin distinguir mayúsculas, con sinónimos) en la carpeta actual y lee con Read. No escribas nada mientras buscas.`;
  const pide = (extra) => claude({ sistema, entrada: texto + extra, modelo: a.modelo, herramientas: 'Read,Grep,Glob', cwd: ruta('corpus'), alEvento, senal });
  let r = await pide('');
  // «No lo sé» sin haber buscado: una segunda vuelta obligando a buscar.
  if (r.texto.startsWith(NO_LO_SE) && !r.busquedas) {
    alEvento?.({ tipo: 'busca' });
    const otra = await pide('\n\n(Antes de decir que no está, busca con Grep con otras palabras y sinónimos.)');
    r = { ...otra, coste: (r.coste || 0) + (otra.coste || 0) };
  }
  return { ...r, citas: comprobarCitas(r.texto, b.docs), trozos: trozos.map((d) => d.id) };
}
