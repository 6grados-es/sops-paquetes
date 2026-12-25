// De cada carpeta de manuales/ (hecha con manual-crear) salen salida/public/{m,lm}/<id>/ y el panel.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync, renameSync, statSync, copyFileSync } from "node:fs";
import { join, resolve, dirname, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import * as P from "./plantillas.mjs";

// Copia a mano: cpSync se cae en Windows con Node 22 si la ruta lleva tildes o ñ.
function copiar(de, a, vale = () => true) {
  if (!vale(de)) return;
  if (!statSync(de).isDirectory()) { mkdirSync(dirname(a), { recursive: true }); copyFileSync(de, a); return; }
  mkdirSync(a, { recursive: true });
  for (const x of readdirSync(de)) copiar(join(de, x), join(a, x), vale);
}

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = [".claude", ".codex"].map((x) => join(homedir(), x, "skills", "manual-crear")).find(existsSync);
const PY = process.platform === "win32" ? "python" : "python3";
const json = (f) => { try { return JSON.parse(readFileSync(f, "utf8").replace(/^\uFEFF/, "")); } catch (x) { throw new Error(`${f}: ${x.message}`); } };
const corre = (orden, args, cwd) => {
  try { return execFileSync(orden, args, { cwd, encoding: "utf8", env: { ...process.env, MANUALES_CASA: RAIZ }, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }); }
  catch (x) { throw new Error(x.code === "ENOENT" ? `falta el programa «${orden}»: vuelve a pasar el instalador` : `${x.stdout || ""}${x.stderr || ""}`.trim().slice(-900) || x.message); }
};
const guion = (n) => join(SKILL, "scripts", n);
const textoPdf = (pdf) => corre("pdftotext", ["-enc", "UTF-8", "-layout", pdf, "-"]).split("\f").slice(0, -1);

export const carpetas = () => {
  const base = join(RAIZ, "manuales");
  return existsSync(base) ? readdirSync(base).map((d) => join(base, d)).filter((c) => existsSync(join(c, "web.json"))).sort() : [];
};

/** La marca de hoy, en una huella: si cambia, los manuales se vuelven a imprimir. */
function huellaMarca(marca) {
  const h = createHash("sha256").update(readFileSync(join(RAIZ, "marca.json")));
  for (const f of [marca.logo, ...(marca.fuentes_propias || []).map((x) => x.archivo)]) if (f && existsSync(join(RAIZ, f))) h.update(readFileSync(join(RAIZ, f)));
  return h.digest("hex").slice(0, 16);
}

/** Igual que vuelta.py: la vara dice si se juzga sobre la web; sin vara y sin vueltas, sobre la web. Los de antes, sobre su PDF. */
function enWeb(c, w) {
  const vara = join(c, "vara", "vara.json");
  return (w.formatos || ["pdf", "web"]).includes("web") && (existsSync(vara) ? json(vara).sobre === "web" : !readdirSync(c).some((f) => /^fallos-final\d+\.json$/.test(f)));
}
const lee = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const firma = (f) => /name="manual-fuente" content="(\w+)/.exec(lee(f))?.[1];

/** El veredicto del juez de la última vuelta, y si lo que dice el manual sigue siendo lo que vio. */
function estado(c, m) {
  const n = Math.max(0, ...readdirSync(c).map((f) => Number(/^fallos-final(\d+)\.json$/.exec(f)?.[1] || 0)));
  if (!n) return "Sin aprobar";
  if (json(join(c, `fallos-final${n}.json`)).veredicto !== "ENTREGAR") return "Sin aprobar";
  const visto = join(c, `paginas-final${n}.json`), copia = join(c, "versiones", `${basename(m.web, ".html")}-vuelta${n}.html`);
  const igual = enWeb(c, m.w) ? firma(copia) !== undefined && firma(copia) === firma(m.web) : existsSync(visto) && JSON.stringify(json(visto).textos) === JSON.stringify(textoPdf(m.pdf));
  return igual ? "Aprobado por el juez" : "Cambiado después del juez";
}

function construir(c, marca, huella) {
  const w = json(join(c, "web.json"));
  const html = ["manual.final.html", "manual.html"].map((f) => join(c, f)).find(existsSync);
  if (!html) return null;
  const pdf = join(c, w.pdf), md = pdf.replace(/\.pdf$/, ".md"), web = pdf.replace(/\.pdf$/, ".web.html"), sello = join(c, ".marca-huella");
  const nuevaMarca = !existsSync(sello) || readFileSync(sello, "utf8") !== huella;
  const despues = (f) => !existsSync(f) || statSync(html).mtimeMs > statSync(f).mtimeMs + 1000;
  const imprime = () => {
    rmSync(sello, { force: true }); // si la impresión sale mal, la próxima vez se vuelve a imprimir
    const salida = corre(process.execPath, [guion("imprimir.js"), html, pdf]);
    if (/IMAGENES ROTAS|se sale|pisa el logo/.test(salida)) throw new Error(salida.trim());
  };
  if (enWeb(c, w)) {
    // La web es la fuente. El PDF solo sale de «--exportar»; aquí, como mucho, se reimprime el mismo texto (marca o maqueta).
    if (nuevaMarca) corre(PY, [guion("marca.py"), c]);
    if (nuevaMarca || despues(web)) { rmSync(sello, { force: true }); corre(PY, [guion("web.py"), c, "--sin-pdf"]); }
    const exportado = existsSync(pdf) && lee(join(c, ".exportado")).trim() === firma(web);
    if (exportado) {
      if (nuevaMarca || despues(pdf)) imprime();
      if (!lee(web).includes(`manual-pdf-sha256" content="${createHash("sha256").update(readFileSync(pdf)).digest("hex")}"`)) corre(PY, [guion("web.py"), c]);
    }
    if (despues(md)) corre(PY, [guion("gemelo.py"), html, md, "--titulo", w.titulo]);
    writeFileSync(sello, huella);
    return { w, pdf: exportado ? pdf : null, md, web };
  }
  if (nuevaMarca || despues(pdf)) {
    imprime();
    rmSync(web, { force: true });
  }
  if (!existsSync(md) || statSync(md).mtimeMs < statSync(pdf).mtimeMs) corre(PY, [guion("gemelo.py"), html, md, "--titulo", w.titulo]);
  if (!existsSync(web) || statSync(web).mtimeMs < statSync(pdf).mtimeMs) corre(PY, [guion("web.py"), c]);
  if (!existsSync(web)) throw new Error("web.py no ha escrito la web (¿«formatos» sin «web» en web.json?)");
  writeFileSync(sello, huella);
  return { w, pdf, md, web };
}

/** Una página delante (tras la portada) y tres detrás, con la misma marca. */
function leadPdf(tmp, marca, f, pdfManual, destino) {
  const hecho = {};
  corre(PY, [guion("marca.py"), tmp]);
  for (const k of ["delante", "detras"]) {
    writeFileSync(join(tmp, `${k}.html`), P.hojas(marca, f[k]));
    const salida = corre(process.execPath, [guion("imprimir.js"), join(tmp, `${k}.html`), join(tmp, `${k}.pdf`)]);
    if (/se sale|pisa el logo/.test(salida)) throw new Error(`lead-magnet.json: ${salida.trim()}`);
    hecho[k] = join(tmp, `${k}.pdf`);
  }
  const n = Number(/Pages:\s+(\d+)/.exec(corre("pdfinfo", [pdfManual]))[1]);
  for (const x of readdirSync(tmp)) if (/^s-\d+\.pdf$/.test(x)) rmSync(join(tmp, x));
  // Dentro de tmp y con nombres sueltos: pdfseparate y pdfunite en Windows no abren rutas con tildes o ñ.
  copyFileSync(pdfManual, join(tmp, "manual.pdf"));
  corre("pdfseparate", ["manual.pdf", "s-%d.pdf"], tmp);
  const s = Array.from({ length: n }, (_, i) => `s-${i + 1}.pdf`);
  corre("pdfunite", [s[0], "delante.pdf", ...s.slice(1), "detras.pdf", "lead.pdf"], tmp);
  copyFileSync(join(tmp, "lead.pdf"), destino);
}

export async function generar() {
  if (!SKILL) throw new Error("no encuentro la skill manual-crear: vuelve a pasar el instalador");
  const marca = json(join(RAIZ, "marca.json")), album = json(join(RAIZ, "lead-magnet.json")), fijas = P.fijas(marca, album);
  const salida = join(RAIZ, "salida"), nueva = join(salida, ".nueva"), tmp = join(salida, ".tmp");
  rmSync(nueva, { recursive: true, force: true }); rmSync(tmp, { recursive: true, force: true });
  mkdirSync(nueva, { recursive: true }); mkdirSync(tmp, { recursive: true });
  const huella = huellaMarca(marca), manuales = [], fallos = [], sinHacer = [];
  let sinId = false, hechos = 0;
  for (const c of carpetas()) {
    let id = c, leido = false;
    try {
      const w = json(join(c, "web.json"));
      id = w.id;
      leido = /^[a-z0-9-]+$/.test(id);
      if (!/^[a-z0-9-]+$/.test(id)) throw new Error("el «id» de web.json solo admite minúsculas, números y guiones");
      if (w.retirado) continue;
      const m = construir(c, marca, huella);
      if (!m) { sinHacer.push(id); continue; }
      const para = join(nueva, "m", id), lm = join(nueva, "lm", id);
      mkdirSync(para, { recursive: true }); mkdirSync(lm, { recursive: true });
      const web = readFileSync(m.web, "utf8");
      copiar(m.md, join(para, "manual.txt"));
      writeFileSync(join(para, "index.html"), web);
      writeFileSync(join(lm, "index.html"), P.webLead(web, fijas));
      let pdf = "si";
      if (m.pdf) {
        copiar(m.pdf, join(para, "manual.pdf"));
        leadPdf(tmp, marca, fijas, m.pdf, join(lm, "manual.pdf"));
      } else {
        // sin exportar: el PDF que ya estaba publicado se conserva, para no romper un enlace mandado
        pdf = "no";
        for (const k of ["m", "lm"]) {
          const antes = join(salida, "public", k, id, "manual.pdf");
          if (existsSync(antes)) { copiar(antes, join(nueva, k, id, "manual.pdf")); pdf = "antes"; }
        }
      }
      hechos++;
      manuales.push({ id, titulo: m.w.titulo, frase: m.w.frase, version: m.w.version || "1.0", estado: estado(c, m), pdf });
    } catch (x) {
      fallos.push(`${id}: ${x.message}`);
      if (!leido) { sinId = true; continue; }
      // el que falla conserva lo que ya estaba generado, para que un enlace compartido no desaparezca
      for (const k of ["m", "lm"]) {
        rmSync(join(nueva, k, id), { recursive: true, force: true });
        if (existsSync(join(salida, "public", k, id))) copiar(join(salida, "public", k, id), join(nueva, k, id));
      }
      if (existsSync(join(nueva, "m", id, "index.html"))) {
        const w = json(join(c, "web.json"));
        manuales.push({ id, titulo: w.titulo, frase: w.frase, version: w.version || "1.0", estado: "No se ha podido regenerar: se ve la versión anterior", pdf: existsSync(join(nueva, "m", id, "manual.pdf")) ? "si" : "no" });
      }
    }
  }
  const logo = join(RAIZ, marca.logo);
  const uri = `data:${extname(logo) === ".svg" ? "image/svg+xml" : "image/png"};base64,${readFileSync(logo).toString("base64")}`;
  const letra = (archivo, familia) => `@font-face{font-family:"${familia}";src:url(data:font/ttf;base64,${readFileSync(archivo).toString("base64")})}`;
  const letras = [...[["Fraunces", "Fraunces"], ["Inter", "Inter"], ["Caveat", "Caveat"], ["JetBrainsMono", "JetBrains Mono"]]
    .filter(([, f]) => Object.values(marca.tipografia || {}).join(" ").includes(f)).map(([a, f]) => letra(join(SKILL, "assets", "fuentes-tipo", `${a}.ttf`), f)),
    ...(marca.fuentes_propias || []).map((x) => letra(join(RAIZ, x.archivo), x.familia))].join("");
  writeFileSync(join(nueva, "index.html"), P.panel({ marca, logo: uri, letras, manuales }));
  rmSync(tmp, { recursive: true, force: true });
  // Sin saber el «id» de uno no se puede conservar lo suyo: entonces se deja entera la salida anterior.
  if (sinId) rmSync(nueva, { recursive: true, force: true });
  else {
    rmSync(join(salida, "public"), { recursive: true, force: true });
    renameSync(nueva, join(salida, "public"));
    copiar(join(RAIZ, "vercel"), salida);
  }
  return { manuales, fallos, sinHacer, salida, cambiada: !sinId, hechos };
}
