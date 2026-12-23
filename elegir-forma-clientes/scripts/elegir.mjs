// Por cuál de las cuatro formas empezar. Sigue el orden de la guía (1, 2, 3, 4) y solo salta lo que algo descarta.
// Uso: node elegir.mjs --horas 4 --dinero 0 --conocidos 60 --objetivo clientes|negocios|que-me-encuentren|mas-gente
//      --gusta-sin-pagar no --politica no [--hechas 1,2]
const a = process.argv.slice(2), v = (k) => { const i = a.indexOf(`--${k}`); return i < 0 ? undefined : a[i + 1]; };
const faltan = ["horas", "dinero", "conocidos", "objetivo"].filter((k) => v(k) === undefined);
const horas = Number(v("horas")), dinero = Number(v("dinero")), conocidos = Number(v("conocidos"));
const metas = { clientes: 1, negocios: 2, "que-me-encuentren": 3, "mas-gente": 4 };
const meta = metas[v("objetivo")];
if (faltan.length || [horas, dinero, conocidos].some(Number.isNaN) || !meta) {
  console.log("Faltan datos. Uso: node elegir.mjs --horas N --dinero N --conocidos N --objetivo clientes|negocios|que-me-encuentren|mas-gente [--gusta-sin-pagar si|no] [--politica si|no] [--hechas 1,2]");
  process.exit(2);
}
const hechas = (v("hechas") || "").split(",").map(Number).filter(Boolean);
const formas = [
  { n: 1, nombre: "Boca a boca", cuesta: "0 € y tu tiempo", da: "clientes entre quienes ya se fían de ti", ritmo: "100 personas, diez al día",
    no: conocidos === 0 ? "no conoces todavía a nadie a quien contárselo" : "" },
  { n: 2, nombre: "Contacto frío", cuesta: "0 € y tu tiempo", da: "negocios que ya tienen dentro a tu cliente", ritmo: "diez negocios, lunes, miércoles y viernes", no: "" },
  { n: 3, nombre: "Contenido", cuesta: "0 €; pide práctica", da: "gente que te encuentra", ritmo: "15 vídeos en días distintos", no: "" },
  { n: 4, nombre: "Anuncios", cuesta: "se paga: 25 € para unos cuatro días", da: "llegar a más gente", ritmo: "un anuncio y contestar el mismo día",
    no: dinero < 25 ? "no llegas a los 25 € de la primera prueba" : v("gusta-sin-pagar") !== "si" ? "solo cuando algo tuyo ya guste sin pagar" : "" },
];
for (const f of formas) {
  const estado = hechas.includes(f.n) ? "ya la tienes en marcha" : f.no ? `descartada: ${f.no}` : "posible";
  console.log(`${f.n}. ${f.nombre} · cuesta ${f.cuesta} · te da ${f.da} · ${f.ritmo} · ${estado}`);
}
const elegida = formas.find((f) => !hechas.includes(f.n) && !f.no);
if (!elegida) { console.log("Empiezo por: ninguna nueva. Sigue con las que ya tienes en marcha."); process.exit(0); }
console.log(`Empiezo por: la ${elegida.n}, ${elegida.nombre}.`);
if (meta > elegida.n) console.log(`Tu objetivo apunta a la ${meta}; la guía manda ir en orden, así que antes va la ${elegida.n}.`);
if (meta === 4 && formas[3].no) console.log(`Para llegar a la 4 te falta: ${formas[3].no}.`);
if (elegida.n === 4 && v("politica") !== "si") console.log("Antes de la campaña hay que publicar tu política de privacidad.");
console.log(horas > 0
  ? `Horas a la semana: ${horas}. Haz una sola forma a la vez y repite su ritmo hasta donde te quepa.`
  : "Sin un rato a la semana no arranca ninguna: busca primero ese rato.");
