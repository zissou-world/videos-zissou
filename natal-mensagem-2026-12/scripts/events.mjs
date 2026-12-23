// Exporta os tempos do filme (cenas e palavras) para audio/events.json, usado pelo mix.
import { build } from 'esbuild'; import fs from 'node:fs';
const src = fs.readFileSync('src/Filme.jsx', 'utf8') + '\nexport { W1, B2, B3, X3, X4, D2, X5, E2, X6, F2, X7, X8, X9, WORDS };\n';
fs.writeFileSync('src/_ev.jsx', src);
await build({ entryPoints: ['src/_ev.jsx'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/_ev.mjs', loader: { '.jsx': 'jsx' }, jsx: 'automatic', logLevel: 'error',
  plugins: [{ name: 'stub', setup(b) { b.onResolve({ filter: /^(remotion|@remotion\/three|@react-three\/fiber|three.*|react.*)$/ }, a => ({ path: a.path, namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'const P = new Proxy(function(){}, { get: () => P, apply: () => P, construct: () => P }); export default P; export const useState=P,useEffect=P,AbsoluteFill=P,Audio=P,Img=P,OffthreadVideo=P,Sequence=P,staticFile=P,useCurrentFrame=P,delayRender=P,continueRender=P,ThreeCanvas=P,useThree=P,RoomEnvironment=P,RoundedBoxGeometry=P,jsx=P,jsxs=P,Fragment=P; export const PerspectiveCamera=P,Vector3=P,Color=P;', loader: 'js' })); } }] });
fs.unlinkSync('src/_ev.jsx');
const E = await import(process.cwd() + '/out/_ev.mjs?' + Date.now());
const { WORDS, ...T } = E; delete T.Filme; delete T.FilmeMudo; delete T.D;
fs.writeFileSync('audio/events.json', JSON.stringify({ T: Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number')), WORDS }, null, 1));
console.log(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  '));
