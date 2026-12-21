// Exporta os tempos do filme (cues, eventos, cliques, destaques) para a mixagem: node scripts/events.mjs -> audio/events.json
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const src = path.resolve('src/Filme.jsx'), tmp = path.resolve('src/_ev.jsx'), out = path.resolve('audio/_ev.mjs'), entry = path.resolve('audio/_entry.mjs');
fs.writeFileSync(tmp, fs.readFileSync(src, 'utf8') + '\nexport { CAM, RINGS, CUR, EV, TYPE, CH, MODALS, FIN };\n');
fs.writeFileSync(entry, `import * as F from ${JSON.stringify(tmp)}; import fs from 'node:fs';
fs.writeFileSync('audio/events.json', JSON.stringify({ K: F.K, EV: F.EV, RINGS: F.RINGS.map(r => r[0]), CLICKS: F.CUR.flatMap(c => c.clicks), TYPE: Object.values(F.TYPE).map(([t, s, c]) => [t, s.length / c]), MODALS: F.MODALS.map(m => [m[1], m[2]]), FIN: F.FIN.map(f => f[3]) }, null, 1));`);
try { execFileSync('npx', ['esbuild', entry, '--bundle', '--platform=node', '--format=esm', '--loader:.jsx=jsx', '--jsx=automatic', `--outfile=${out}`, '--log-level=error'], { stdio: 'inherit' }); execFileSync('node', [out], { stdio: 'inherit' }); }
finally { for (const f of [tmp, out, entry]) fs.rmSync(f, { force: true }); }
console.log('events ok');
