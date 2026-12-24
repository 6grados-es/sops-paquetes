// Sustituye cpSync por una copia archivo a archivo en la COPIA del instalador que recibe.
import fs from 'node:fs';
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
s = s.replace(/\bcpSync,\s*/, '');
const copia = `import * as fsA from 'node:fs'; import { join as joinA, dirname as dirA } from 'node:path';
const cpSync = (de, a) => { if (fsA.statSync(de).isDirectory()) { fsA.mkdirSync(a, { recursive: true }); for (const n of fsA.readdirSync(de)) cpSync(joinA(de, n), joinA(a, n)); } else { fsA.mkdirSync(dirA(a), { recursive: true }); fsA.copyFileSync(de, a); } };
`;
fs.writeFileSync(f, s.replace(/^(?=import )/m, copia));
