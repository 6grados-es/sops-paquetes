// Llama a tu Claude Code («claude -p») con tu plan. Sin clave: para clientes se usa la web publicada, con clave de API.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

function donde() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  const win = process.platform === 'win32';
  const carpetas = [...(process.env.PATH || '').split(delimiter), join(homedir(), '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin'];
  for (const n of win ? ['claude.exe', 'claude.cmd'] : ['claude']) for (const c of carpetas) if (c && existsSync(join(c, n))) return join(c, n);
  return null;
}

// En Windows, si Claude se instaló con npm es un .cmd: hay que pasar por la consola, con cada argumento entre comillas.
function lanzar(bin, args, cwd, env) {
  if (/\.(cmd|bat)$/i.test(bin)) {
    const q = (a) => `"${String(a).replace(/"/g, '')}"`;
    return spawn([q(bin), ...args.map(q)].join(' '), { cwd, env, shell: true });
  }
  if (/\.(mjs|js)$/i.test(bin)) return spawn(process.execPath, [bin, ...args], { cwd, env });
  return spawn(bin, args, { cwd, env });
}

export function claude({ sistema, entrada, imagenes, cwd, modelo, herramientas = '', alEvento, senal, espera = 240000 }) {
  return new Promise((ok, mal) => {
    const bin = donde();
    if (!bin) return mal(new Error('No encuentro Claude Code. Instálalo (https://code.claude.com/docs/en/setup) y abre una vez «claude» para entrar en tu cuenta.'));
    const env = { ...process.env };
    // Fuera las claves del entorno: aquí se usa tu plan, no una clave que te cobre aparte.
    for (const k of Object.keys(env)) if (/^(CLAUDECODE$|CLAUDE_CODE_(?!OAUTH_TOKEN|GIT_BASH_PATH)|ANTHROPIC_)/.test(k)) delete env[k];
    const tmp = mkdtempSync(join(tmpdir(), 'mi-ia-'));
    const fichero = join(tmp, 'encargo.txt');
    writeFileSync(fichero, sistema);
    const args = ['-p', '--model', modelo, '--tools', herramientas, '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence',
      '--system-prompt-file', fichero, '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--max-turns', '8'];
    // Sin --allowedTools: Read, Grep y Glob ya pueden leer la carpeta de trabajo, y con «dontAsk» todo lo de fuera se niega.
    if (herramientas) args.push('--permission-mode', 'dontAsk');
    if (imagenes) args.push('--input-format', 'stream-json');
    const p = lanzar(bin, args, cwd || tmp, env);
    let resto = '', err = '', vivo = '', fin = null, busquedas = 0;
    const reloj = setTimeout(() => p.kill(), espera);
    senal?.addEventListener('abort', () => p.kill());
    const acabar = () => { clearTimeout(reloj); rmSync(tmp, { recursive: true, force: true }); };
    p.stderr.on('data', (d) => { err += d; });
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (d) => {
      resto += d;
      const lineas = resto.split('\n'); resto = lineas.pop();
      for (const l of lineas) {
        let e; try { e = JSON.parse(l); } catch { continue; }
        const x = e.event;
        if (x?.type === 'content_block_delta' && x.delta?.type === 'text_delta') { vivo += x.delta.text; alEvento?.({ tipo: 'texto', trozo: x.delta.text }); }
        if (x?.type === 'content_block_start' && x.content_block?.type === 'tool_use') { busquedas++; vivo = ''; alEvento?.({ tipo: 'busca' }); }
        if (e.type === 'result') fin = e;
      }
    });
    p.on('error', (e) => { acabar(); mal(e); });
    p.stdin.on('error', () => {});
    p.on('close', (c) => {
      acabar();
      const texto = (fin?.result || vivo || '').trim();
      if (!fin || fin.is_error || !texto) {
        const m = (texto || err || `Claude se ha cerrado (código ${c})`).slice(0, 300);
        return mal(new Error(/ECONN|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|connection|network/i.test(m) ? `No hay conexión con Claude. Revisa internet y vuelve a probar. (${m})` : /limit/i.test(m) ? `Tu plan de Claude ha llegado a su límite. Vuelve a probar cuando se renueve. (${m})` : /log ?in|auth/i.test(m) ? `Claude no tiene tu sesión: abre «claude» en una terminal y entra. (${m})` : m));
      }
      ok({ texto, busquedas, coste: fin.total_cost_usd ?? null });
    });
    p.stdin.end(imagenes ? JSON.stringify({ type: 'user', message: { role: 'user', content: [...imagenes, { type: 'text', text: entrada }] } }) + '\n' : entrada);
  });
}
