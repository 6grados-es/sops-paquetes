// Instala las dos skills, el agente que juzga, lo que hace falta y el sistema. No borra ni pisa tu marca, tus manuales ni lo que tus skills han aprendido.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync, copyFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

// Copia a mano: cpSync se cae en Windows con Node 22 si la ruta lleva tildes o ñ.
function copiar(de, a, vale = () => true) {
  if (!vale(de)) return;
  if (!statSync(de).isDirectory()) { mkdirSync(dirname(a), { recursive: true }); copyFileSync(de, a); return; }
  mkdirSync(a, { recursive: true });
  for (const x of readdirSync(de)) copiar(join(de, x), join(a, x), vale);
}

const para = (m) => { console.error(`\nNO SE HA PODIDO: ${m}`); process.exit(1); };
if (Number(process.versions.node.split(".")[0]) < 18) para("hace falta Node 18 o más nuevo: https://nodejs.org");
const win = process.platform === "win32";
const aqui = dirname(fileURLToPath(import.meta.url));
const casa = join(homedir(), "Manuales"), origen = join(aqui, "sistema");
// no basta con que no dé error: en Windows el alias de la Microsoft Store «existe» y sale mal (pdftotext -v sale con 99 en versiones viejas)
const hay = (orden, args = ["--version"], bien = [0]) => { const r = spawnSync(orden, args, { stdio: "ignore" }); return !r.error && bien.includes(r.status); };
const corre = (orden, args) => spawnSync(orden, args, { stdio: "inherit", shell: win }).status === 0;

// En Windows lo que acaba de instalar winget no está en el PATH de este proceso: se relee del registro.
const relee = () => {
  const r = spawnSync("powershell", ["-NoProfile", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8; [Environment]::GetEnvironmentVariable('Path','Machine')+';'+[Environment]::GetEnvironmentVariable('Path','User')"], { encoding: "utf8" });
  if (r.status === 0 && r.stdout.trim()) process.env.PATH = `${r.stdout.trim()};${process.env.PATH}`;
};

// 1 · Python y poppler (pdftotext y compañía)
// poppler entero: Git para Windows trae su propio pdftotext sin pdfinfo, pdftoppm, pdfseparate ni pdfunite
const poppler = () => ["pdftotext", "pdfinfo", "pdftoppm", "pdfseparate", "pdfunite"].every((x) => hay(x, ["-v"], [0, 99]));
const faltan = () => [!hay(win ? "python" : "python3") && "python", !poppler() && "poppler"].filter(Boolean);
if (faltan().length) {
  console.log(`Falta: ${faltan().join(" y ")}. Lo instalo.`);
  if (win) for (const x of faltan()) corre("winget", ["install", "-e", "--id", x === "python" ? "Python.Python.3.13" : "oschwartz10612.Poppler", "--source", "winget"]);
  else if (process.platform === "darwin" && hay("brew")) corre("brew", ["install", ...faltan()]);
  if (win) relee();
  if (faltan().length) para(`falta ${faltan().join(" y ")}. Instálalo y vuelve a pasar el instalador:\n  Mac: brew install python poppler   (Homebrew: https://brew.sh)\n  Windows: winget install -e --id Python.Python.3.13 --source winget; winget install -e --id oschwartz10612.Poppler --source winget   (y abre otra ventana)\n  Linux: sudo apt install python3 poppler-utils`);
}

// 1 bis · tesseract con español e inglés: lee lo que hay dentro de las capturas para que no se cuele un dato privado
const dirTess = join(process.env.ProgramFiles || "C:\\Program Files", "Tesseract-OCR"), propios = join(casa, "tessdata");
const tess = () => {
  const enWin = join(dirTess, "tesseract.exe"), propio = existsSync(join(propios, "spa.traineddata")); // ruta suelta: desde Manuales
  const r = spawnSync(win && existsSync(enWin) ? enWin : "tesseract", [...(propio ? ["--tessdata-dir", "tessdata"] : []), "--list-langs"], { encoding: "utf8", cwd: propio ? casa : undefined });
  const l = `${r.stdout || ""}\n${r.stderr || ""}`;
  return /^spa\r?$/m.test(l) && /^eng\r?$/m.test(l);
};
if (!tess()) {
  console.log("Falta Tesseract (con español). Lo instalo.");
  if (win) corre("winget", ["install", "-e", "--id", "UB-Mannheim.TesseractOCR", "--source", "winget"]);
  else if (process.platform === "darwin" && hay("brew")) corre("brew", ["install", "tesseract", "tesseract-lang"]);
  // En Windows el instalador de Tesseract trae solo inglés y en Program Files no se puede escribir: el español va en Manuales/tessdata.
  if (win && !tess() && existsSync(join(dirTess, "tessdata", "eng.traineddata"))) {
    try {
      const r = await fetch("https://github.com/tesseract-ocr/tessdata_fast/raw/main/spa.traineddata");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      mkdirSync(propios, { recursive: true });
      for (const x of ["eng.traineddata", "osd.traineddata"]) if (existsSync(join(dirTess, "tessdata", x))) copyFileSync(join(dirTess, "tessdata", x), join(propios, x));
      writeFileSync(join(propios, "spa.traineddata"), Buffer.from(await r.arrayBuffer()));
    } catch (x) { console.log(`No he podido bajar el español de Tesseract: ${x.message}`); }
  }
  if (!tess()) console.log("AVISO: sin Tesseract con spa y eng, el juez no aprobará un manual con capturas.\n  Mac: brew install tesseract tesseract-lang\n  Windows: winget install -e --id UB-Mannheim.TesseractOCR --source winget   (y vuelve a pasar el instalador: baja el español)\n  Linux: sudo apt install tesseract-ocr tesseract-ocr-spa");
}

// 2 · las skills y el agente
const destinos = [join(homedir(), ".claude")];
if (existsSync(join(homedir(), ".codex"))) destinos.push(join(homedir(), ".codex"));
// Los ficheros de una carpeta, con su ruta relativa.
const ficheros = (d, r = "") => !existsSync(join(d, r)) ? [] : readdirSync(join(d, r), { withFileTypes: true })
  .filter((x) => x.name !== "__pycache__" && x.name !== ".candado" && x.name !== ".DS_Store")
  .flatMap((x) => (x.isDirectory() ? ficheros(d, join(r, x.name)) : [join(r, x.name)]));
const lee = (f) => (existsSync(f) ? readFileSync(f) : null);
const igual = (a, b) => (a === null || b === null ? a === b : a.equals(b));
const pon = (f, x) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, x); };
// En estos escribe lo que se aprende: sin saber qué se instaló la otra vez, se conserva lo que haya.
const APRENDE = /^(references|assets[\\/]piezas)[\\/]|^SKILL\.md$|^scripts[\\/](medir\.js|ordenes\.py)$/;
const REGISTRO = join("references", "lecciones.json");

// El registro de lo aprendido lleva la huella de cada regla y casilla: la que tú no has tocado sigue a la del paquete.
function registro(mio, antes, nuevo) {
  const [m, a, n] = [mio, antes, nuevo].map((x) => JSON.parse(x.toString("utf8")));
  for (const k of ["reglas", "casillas"]) for (const id of Object.keys({ ...a[k], ...n[k] }))
    if (m[k]?.[id]?.h === a[k]?.[id]?.h) { if (n[k]?.[id]) (m[k] ||= {})[id] = n[k][id]; else delete m[k]?.[id]; }
  return Buffer.from(JSON.stringify(m, null, 1) + "\n");
}

// Fichero a fichero, contra lo que se instaló la otra vez: se queda lo que tú cambiaste y entra lo demás del paquete.
function fusiona(skill, vieja, base, nueva, aparte) {
  const choques = [];
  for (const f of new Set([...ficheros(vieja), ...ficheros(nueva), ...ficheros(base)])) {
    const mio = lee(join(vieja, f)), antes = lee(join(base, f)), nuevo = lee(join(nueva, f)), sinBase = !existsSync(base);
    let queda = nuevo;
    if (sinBase) { if (mio !== null && (nuevo === null || APRENDE.test(f))) queda = mio; }
    else if (!igual(mio, antes)) {
      queda = mio;
      if (f === REGISTRO && mio && antes && nuevo) queda = registro(mio, antes, nuevo);
      else if (!igual(nuevo, antes) && !igual(nuevo, mio)) { choques.push(f); if (nuevo !== null) pon(join(aparte, f), nuevo); }
    }
    if (sinBase && queda === mio && nuevo !== null && !igual(mio, nuevo)) { choques.push(f); pon(join(aparte, f), nuevo); }
    if (queda === null) rmSync(join(skill, f), { force: true });
    else if (!igual(queda, nuevo)) pon(join(skill, f), queda);
  }
  return choques;
}

for (const base of destinos) for (const nombre of ["manual-crear", "manual-juez"]) {
  const skill = join(base, "skills", nombre), delPaquete = join(aqui, "skills", nombre), deAntes = join(base, "skills-base", nombre);
  let vieja;
  if (existsSync(skill)) {
    vieja = join(base, "skills-anteriores", `${nombre}-${Date.now()}`);
    mkdirSync(dirname(vieja), { recursive: true });
    renameSync(skill, vieja);
    console.log(`Ya la tenías: la anterior queda en ${vieja}`);
  }
  copiar(delPaquete, skill);
  let pendientes = [];
  // lo aprendido es tuyo y lo que no has tocado se actualiza
  if (vieja) {
    const aparte = join(base, "skills-nuevo", nombre);
    rmSync(aparte, { recursive: true, force: true });
    const choques = fusiona(skill, vieja, deAntes, delPaquete, aparte);
    // lo que choca no avanza su base: así se vuelve a avisar hasta que lo juntes
    pendientes = choques.filter((f) => f !== REGISTRO).map((f) => [f, lee(join(deAntes, f))]);
    if (choques.length) console.log(`AVISO ${nombre}: estos los has cambiado tú y también vienen distintos en el paquete. Se queda el tuyo; el nuevo está en ${aparte}:\n  ${choques.join("\n  ")}`);
  }
  rmSync(deAntes, { recursive: true, force: true });
  copiar(delPaquete, deAntes);
  for (const [f, x] of pendientes) if (x === null) rmSync(join(deAntes, f), { force: true }); else pon(join(deAntes, f), x);
  console.log(`Skill instalada: ${skill}`);
}
mkdirSync(join(homedir(), ".claude", "agents"), { recursive: true });
copiar(join(homedir(), ".claude", "skills", "manual-juez", "agentes", "manual-mirar.md"), join(homedir(), ".claude", "agents", "manual-mirar.md"));

// 3 · el sistema
mkdirSync(casa, { recursive: true });
for (const x of ["motor", "vercel"]) copiar(join(origen, x), join(casa, x)); // el programa se actualiza
for (const x of ["marca.json", "logo.svg", "lead-magnet.json", "manuales"]) // lo tuyo, solo si no está
  if (!existsSync(join(casa, x)) && existsSync(join(origen, x))) copiar(join(origen, x), join(casa, x));
console.log(`Sistema en: ${casa}`);

// 4 · Playwright (usa tu Chrome o tu Edge; no descarga navegador)
if (!existsSync(join(casa, "node_modules", "playwright-core")) && !corre("npm", ["install", "--no-fund", "--no-audit", "--no-update-notifier", "--prefix", win ? `"${casa}"` : casa, "playwright-core"]))
  para(`no se ha instalado playwright-core. Prueba: npm install --prefix "${casa}" playwright-core`);

const r = spawnSync(process.execPath, [join(casa, "motor", "manual.mjs"), "generar"], { stdio: "inherit" });
if (r.status === 2) console.log("AVISO: algún manual tuyo no se ha podido regenerar (arriba dice cuál y por qué). Lo demás está instalado.");
else if (r.status) para("instalado, pero no he podido generar el ejemplo. Lee el mensaje de arriba (¿tienes Chrome o Edge?).");
console.log("\nListo. Abre un chat nuevo en Claude y di: «Quiero hacer un manual».");
