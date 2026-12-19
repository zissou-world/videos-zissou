import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import TM from './timing.json';
import s1 from './vo/s1.json'; import s2 from './vo/s2.json'; import s3 from './vo/s3.json'; import s4 from './vo/s4.json'; import s5 from './vo/s5.json';
import s6 from './vo/s6.json'; import s7 from './vo/s7.json'; import s8 from './vo/s8.json'; import s9 from './vo/s9.json';

// "Orçamento sem erro: do pedido à entrega" (treinamento de vendas, 16:9). Mundo escuro: abertura, capítulos e as três perguntas finais,
// com o ícone 3D. Mundo claro: as telas do orçamento recriadas em código (dados de demonstração das capturas). O ícone é a porta entre os dois.
const VO = { s1, s2, s3, s4, s5, s6, s7, s8, s9 };
export const LS = TM.LS;
const dur = k => VO[k].character_end_times_seconds[VO[k].character_end_times_seconds.length - 1];
const cue = (k, ph, n = 1, end = false) => { let i = -1; for (let j = 0; j < n; j++) { i = VO[k].text.indexOf(ph, i + 1); if (i < 0) throw new Error(`cue ${k} ${ph}`); }
  return LS[k] + (end ? VO[k].character_end_times_seconds[i + ph.length - 1] : VO[k].character_start_times_seconds[i]); };
export const K = {
  s1open: cue('s1', 'abra Novo Orçamento'), s1esc: cue('s1', 'escolha o atendimento'), s1click: cue('s1', 'atendimento certo', 1, true), s1nome: cue('s1', 'o nome do cliente'), s1loja: cue('s1', 'e a loja'),
  s2conf: cue('s2', 'de onde sai'), s2marq: cue('s2', 'Marque Envio'), s2click: cue('s2', 'Envio pelo CD', 1, true), s2centro: cue('s2', 'centro de distribuição'), s2colch: cue('s2', 'Colchões e bases'), s2bloq: cue('s2', 'o sistema bloqueia'),
  s3esc: cue('s3', 'escolha Retirada'), s3click: cue('s3', 'Envio pela Loja', 1, true), s3busc: cue('s3', 'vier buscar'), s3entr: cue('s3', 'a loja fizer a entrega'), s3conf: cue('s3', 'Confira a loja de saída'),
  s4add: cue('s4', 'adicione os produtos'), s4mod: cue('s4', 'o modelo'), s4var: cue('s4', 'a variação'), s4qtd: cue('s4', 'a quantidade'), s4pre: cue('s4', 'o preço'), s4orig: cue('s4', 'A escolha da origem'),
  s5bloq: cue('s5', 'o sistema bloqueia'), s5out: cue('s5', 'Se outros produtos'), s5dois: cue('s5', 'faça dois orçamentos'), s5prim: cue('s5', 'No primeiro'), s5seg: cue('s5', 'No segundo'), s5links: cue('s5', 'dois links'),
  s6nao: cue('s6', 'O aviso não impede'), s6transf: cue('s6', 'uma transferência'), s6prom: cue('s6', 'não prometa'), s6regra: cue('s6', 'Isso não muda'),
  s7lala: cue('s7', 'solicitar Lalamuvi'), s7end: cue('s7', 'Confirme o endereço'), s7comb: cue('s7', 'combine a entrega'), s7transp: cue('s7', 'escolha um transporte'), s7acomp: cue('s7', 'acompanhe o recebimento'),
  s7rap: cue('s7', 'receber mais rápido'), s7cust: cue('s7', 'reduzir etapas'), s7hora: cue('s7', 'Só prometa o horário'),
  s8cli: cue('s8', 'cliente,'), s8loja: cue('s8', 'loja de saída'), s8prod: cue('s8', 'produtos,'), s8qtd: cue('s8', 'quantidades'), s8val: cue('s8', 'valores'), s8cond: cue('s8', 'condição de entrega'),
  s8salvar: cue('s8', 'use Salvar e enviar'), s8dois: cue('s8', 'Se você fez dois'), s8apos: cue('s8', 'Após o pagamento'), s8shop: cue('s8', 'Shopify processado'), s8nota: cue('s8', 'nota emitida'), s8est: cue('s8', 'estoque baixado'), s8naosig: cue('s8', 'Nota emitida não'),
  s9c1: cue('s9', 'escolha a origem'), s9c2: cue('s9', 'separe os orçamentos'), s9c3: cue('s9', 'combine a entrega'), s9big: cue('s9', 'Produto da loja'), s9big2: cue('s9', 'Colchão e base'), s9fim: cue('s9', 'Assim'),
};
const TEND = TM.TEND, WEND = TM.WEND;
export const D = TM.D;

const C = { night: '#101725', navy: '#16233F', ink: '#141B26', blue: '#5A7196', blueD: '#3F5677', blueL: '#E3E9F3', blueB: '#8FB0F0', coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', cream: '#F6EADF' };
const ui = { text: '#1D2129', sub: '#4A505A', muted: '#8A9099', line: '#E2E5EA', soft: '#F5F6F8', black: '#15171A', amber: '#DD8F1F', amberL: '#FFF8E1', green: '#2E9B6A', greenL: '#E7F5EE', red: '#D24E45', brick: '#A65A4A', brickL: '#FBEDEA' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, p) => a + (b - a) * p;
const env = (t, a, b, fi = .4, fo = .4) => (t < a || t > b) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));
const up = (t, a, d = .35) => eo5(pr(t, a, d));
const F = (size, w = 600, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, ...extra });
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;

// ---------- capítulos e passagens entre os mundos ----------
const CH = [
  { ...TM.CH[0], eye: 'Parte 1', title: 'Cliente e origem' },
  { ...TM.CH[1], eye: 'Parte 2', title: 'Produtos e regras' },
  { ...TM.CH[2], eye: 'Parte 3', title: 'Entrega e revisão' },
];
// win: o ícone 3D voa até a câmera e vira janela para as telas · wipe: a tela some para dentro do ícone e revela o mundo escuro
const TR = [
  ...CH.map(c => ({ k: 'win', t0: c.b - 1.05, tm: c.b - .5, t1: c.b + .1, to: 'light' })),
  ...CH.slice(1).map(c => ({ k: 'wipe', tm: c.a - .1, t1: c.a + .55, to: 'dark' })),
  { k: 'wipe', tm: WEND, t1: WEND + .65, to: 'dark' },
].sort((a, b) => a.tm - b.tm);
function worldAt(t) { let base = 'dark';
  for (const tr of TR) { if (t >= tr.t1) base = tr.to; else if (t >= tr.tm) return { base, over: tr.to, pm: pr(t, tr.tm, tr.t1 - tr.tm), tr }; else break; }
  return { base }; }

// ---------- estado da tela do orçamento ----------
const H = 940, OY = 160, FH = 130;
const T_PROD = K.s4add + .35 + 24 / 22 + .2;   // fim da digitação: o item entra na lista
function S(t) {
  const kb = up(t, LS.s5 + .8, .5) * (1 - up(t, LS.s6 - .7, .5));                  // colchão no orçamento: loja bloqueada
  const wcd = clamp(up(t, K.s2click) - up(t, K.s3click) + up(t, LS.s5 + .8) - up(t, LS.s6 - .7));
  const wloja = clamp(up(t, K.s3click) - up(t, LS.s5 + .8) + up(t, LS.s6 - .7));
  const OH = 250 + 110 * kb;
  const ak = t >= CH[2].a + .6 ? 0 : up(t, LS.s6 + .15, .5);                           // aviso de estoque
  const AY = OY + OH + 18, ARY = AY + 110 * ak, PY = ARY + 22;
  return { kb, wcd, wloja, OH, ak, AY, ARY, PY, pk: up(t, T_PROD, .5), fk: up(t, T_PROD + .25, .6) };
}
const CK = { x: 830, y: 500, w: 600 };
const R = {
  newbtn: () => [1180, 52, 220, 46], lead: () => [484, 390, 472, 62],
  cname: () => [244, 22, 440, 72], cloja: () => [776, 22, 250, 66],
  origin: s => [260, OY, 1140, s.OH], optcd: () => [284, OY + 62, 534, 62], optloja: () => [842, OY + 62, 534, 62],
  info: () => [276, OY + 134, 600, 54], block: () => [284, OY + 136, 1092, 100],
  search: s => [260, s.PY + 32, 1140, 48], pname: s => [334, s.PY + 110, 300, 30], pvar: s => [334, s.PY + 142, 268, 26],
  pqty: s => [278, s.PY + 182, 262, 38], pprice: s => [1236, s.PY + 114, 146, 32],
  alert: s => [260, s.AY, 1140, 92], alert3: s => [292, s.AY + 62, 760, 22],
  ftotal: () => [241, H - FH + 28, 196, 76], fpay: () => [450, H - FH + 8, 672, 114], fsend: () => [1262, H - FH + 41, 164, 48],
  ...Object.fromEntries([0, 1, 2, 3, 4].map(i => [`ck${i}`, () => [CK.x + 16, CK.y + 84 + i * 60, CK.w - 32, 52]])),
};
const RINGS = [
  [K.s1open - .2, K.s1open + .35, 'newbtn'], [K.s1esc, K.s1click + .1, 'lead'], [K.s1nome, K.s1loja, 'cname'], [K.s1loja, LS.s2 - .3, 'cloja'],
  [K.s2conf, K.s2marq, 'origin'], [K.s2marq, K.s2centro, 'optcd'], [K.s2centro, K.s2bloq, 'info'], [K.s2bloq, LS.s3 - .3, 'optloja'],
  [K.s3esc, K.s3conf, 'optloja'], [K.s3conf, CH[1].a - .2, 'info'],
  [K.s4add, K.s4mod, 'search'], [K.s4mod, K.s4var, 'pname'], [K.s4var, K.s4qtd, 'pvar'], [K.s4qtd, K.s4pre, 'pqty'], [K.s4pre, K.s4orig, 'pprice'], [K.s4orig, LS.s5 - .3, 'origin'],
  [LS.s5 + 1.0, K.s5dois, 'optloja'], [K.s5dois, K.s5prim, 'block'], [K.s5prim, K.s5seg, 'optcd'],
  [LS.s6 + .4, K.s6transf, 'alert'], [K.s6transf, K.s6prom, 'alert3'], [K.s6prom, CH[2].a - .2, 'alert'],
  [LS.s7 - .1, K.s7end - .3, 'optloja'],
  [K.s8cli, K.s8salvar, 'cname'], [K.s8loja, K.s8salvar, 'info'], [K.s8prod, K.s8salvar, 'pname'], [K.s8qtd, K.s8salvar, 'pqty'], [K.s8val, K.s8salvar, 'ftotal'], [K.s8cond, K.s8salvar, 'optloja'],
  [K.s8salvar, K.s8dois, 'fsend'], [K.s8dois, K.s8apos + .5, 'fpay'],
];
const CKT = [LS.s7 + .7, K.s7end + .2, K.s7transp + .2, K.s7hora + .3, K.s7acomp + .2];
[0, 1, 2, 3, 4].forEach(i => { const order = [0, 1, 2, 4, 3]; const a = CKT[i], nx = [...CKT].sort((p, q) => p - q).find(x => x > a); RINGS.push([a - .25, nx ? nx - .25 : LS.s8 - .6, `ck${i}`]); void order; });
const CAM = [
  { t: 0, d: 0, z: .56, cx: 720, cy: 500, ry: -20, rx: 9 },
  { t: K.s1open - .3, d: 2.2, z: .92, cx: 800, cy: 400, ry: -11, rx: 4 },
  { t: K.s1open + .9, d: 1.0, z: 1.12, cx: 720, cy: 380, ry: -8, rx: 3 },
  { t: K.s1click - .25, d: .9, z: 1.32, cx: 720, cy: 420, ry: -8, rx: 3 },
  { t: K.s1nome + .3, d: 1.0, z: 1.3, cx: 700, cy: 80, ry: -8, rx: 3 },
  { t: K.s1loja + .4, d: .8, z: 1.3, cx: 1000, cy: 80, ry: -7, rx: 3 },
  { t: K.s2conf + .4, d: 1.2, z: 1.15, cx: 830, cy: 270, ry: -8, rx: 3 },
  { t: K.s2click - .1, d: .9, z: 1.38, cx: 620, cy: 265, ry: -8, rx: 3 },
  { t: K.s2bloq + .1, d: 1.0, z: 1.25, cx: 1000, cy: 265, ry: -7, rx: 3 },
  { t: K.s3esc - .2, d: 1.0, z: 1.38, cx: 1060, cy: 265, ry: -7, rx: 3 },
  { t: K.s3conf + .1, d: 1.0, z: 1.25, cx: 540, cy: 320, ry: -8, rx: 3 },
  { t: CH[1].b - .2, d: 0, z: 1.1, cx: 830, cy: 520, ry: -9, rx: 3 },
  { t: K.s4mod + .2, d: .9, z: 1.38, cx: 640, cy: 580, ry: -8, rx: 3 },
  { t: K.s4pre + .2, d: .8, z: 1.38, cx: 1100, cy: 580, ry: -7, rx: 3 },
  { t: K.s4orig + .3, d: 1.0, z: 1.0, cx: 830, cy: 400, ry: -8, rx: 3 },
  { t: LS.s5 + .4, d: 1.0, z: 1.08, cx: 830, cy: 420, ry: -8, rx: 3 },
  { t: K.s5bloq + .4, d: 1.0, z: 1.12, cx: 930, cy: 290, ry: -8, rx: 3 },
  { t: K.s5dois + 1.5, d: 1.6, z: 1.0, cx: 830, cy: 390, ry: -8, rx: 3 },
  { t: LS.s6 + .7, d: 1.0, z: 1.28, cx: 830, cy: 470, ry: -8, rx: 3 },
  { t: K.s6prom + .2, d: 1.2, z: 1.12, cx: 830, cy: 450, ry: -8, rx: 3 },
  { t: CH[2].b - .2, d: 0, z: 1.0, cx: 940, cy: 420, ry: -9, rx: 3 },
  { t: K.s7lala + .2, d: 1.0, z: 1.12, cx: 1060, cy: 640, ry: -8, rx: 3 },
  { t: K.s7transp, d: 1.0, z: 1.22, cx: 1080, cy: 720, ry: -7, rx: 3 },
  { t: LS.s8 + .2, d: 1.3, z: .8, cx: 830, cy: 470, ry: -8, rx: 3 },
  { t: K.s8salvar + .1, d: 1.0, z: 1.38, cx: 1200, cy: 875, ry: -7, rx: 3 },
  { t: K.s8dois + .4, d: 1.0, z: 1.12, cx: 860, cy: 870, ry: -7, rx: 3 },
  { t: K.s8apos + .6, d: 1.4, z: .86, cx: 830, cy: 470, ry: -8, rx: 3 },
];
function camAt(t) { let v = { ...CAM[0] };
  for (const k of CAM.slice(1)) { const p = eio(pr(t, k.t - k.d, k.d)); if (p <= 0) break; for (const f of ['z', 'cx', 'cy', 'ry', 'rx']) v[f] = lerp(v[f], k[f], p); }
  v.ry += Math.sin(t * .23) * .8; v.rx += Math.cos(t * .19) * .5; return v; }
const BASES = [[-1, 'home'], [K.s1click + .25, 'quote']];
const WHIPS = [K.s1click + .25];
// cursor: trechos com pontos [tempo, x, y] e cliques
const CUR = [
  { a: K.s1open - 1.1, b: K.s1click + .7, pts: [[K.s1open - 1.1, 1000, 330], [K.s1open + .22, 1290, 75], [K.s1click - .08, 720, 421]], clicks: [K.s1open + .28, K.s1click - .02] },
  { a: K.s2marq - .9, b: K.s2click + .8, pts: [[K.s2marq - .9, 760, 520], [K.s2click - .08, 430, OY + 95]], clicks: [K.s2click - .02] },
  { a: K.s3esc - .8, b: K.s3click + .8, pts: [[K.s3esc - .8, 560, 470], [K.s3click - .08, 1000, OY + 95]], clicks: [K.s3click - .02] },
  { a: K.s4add - .7, b: K.s4add + .9, pts: [[K.s4add - .7, 900, 520], [K.s4add + .12, 560, 494]], clicks: [K.s4add + .18] },
  { a: K.s8salvar - 1.0, b: K.s8dois + .4, pts: [[K.s8salvar - 1.0, 1000, 880], [K.s8salvar + .1, 1330, H - FH + 68]], clicks: [] },
];
const TYPE = { prod: [K.s4add + .35, 'Travesseiro Zissou Cloud', 22] };
const typed = (t, key) => { const [t0, s, cps] = TYPE[key]; return t < t0 ? '' : s.slice(0, Math.floor((t - t0) * cps) + 1); };
const typing = (t, key) => { const [t0, s, cps] = TYPE[key]; return t >= t0 - .3 && t < t0 + s.length / cps + .3; };

// ---------- peças de interface ----------
const Abs = ({ x, y, w, h, style, children }) => <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>;
const Caret = ({ t }) => <span style={{ display: 'inline-block', width: 2, height: 18, background: ui.text, marginLeft: 2, verticalAlign: 'middle', opacity: Math.floor(t * 2.4) % 2 ? .1 : 1 }} />;
const Btn = ({ x, y, w, h = 46, children, press = 0, dark = true, style }) =>
  <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 12, background: dark ? ui.black : '#fff', border: dark ? 'none' : `1.5px solid ${ui.line}`, color: dark ? '#fff' : ui.text, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(15, 700), transform: `scale(${1 - .04 * press})`, ...style }}>{children}</Abs>;
const Dot = ({ c, s = 8 }) => <span style={{ display: 'inline-block', width: s, height: s, borderRadius: s, background: c, marginRight: 8, verticalAlign: 'middle' }} />;
const Check = ({ c = ui.green, s = 16 }) => <svg width={s} height={s} viewBox="0 0 16 16" style={{ verticalAlign: 'middle', marginRight: 6 }}><circle cx="8" cy="8" r="7" fill="none" stroke={c} strokeWidth="1.5" /><path d="M4.8 8.2l2.1 2.1 4.3-4.5" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Skel = ({ x, y, w, h, rows = 3 }) => <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}` }}>
  {Array.from({ length: rows }, (_, i) => <div key={i} style={{ position: 'absolute', left: 24, top: 26 + i * 26, width: i ? w * .55 - i * 30 : w * .35, height: i ? 10 : 14, borderRadius: 6, background: i ? '#EEF0F3' : '#E6E9EE' }} />)}</Abs>;
const Ico = ({ d, s = 20, c = ui.text, w = 1.6 }) => <svg width={s} height={s} viewBox="0 0 20 20" style={{ flex: 'none' }}><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const I = {
  truck: 'M2 5.5h10v8H2z M12 8.5h3.2l2.8 3v2H12z M5.5 16.2a1.6 1.6 0 1 0 0-.01 M14.5 16.2a1.6 1.6 0 1 0 0-.01',
  store: 'M3 8l1.4-4.5h11.2L17 8 M3 8h14 M3 8a2.3 2.3 0 0 0 4.7 0 a2.3 2.3 0 0 0 4.6 0 a2.3 2.3 0 0 0 4.7 0 M4.5 10.2V17h11v-6.8 M8.5 17v-4h3v4',
  doc: 'M5 2.5h7l3.5 3.5v11.5H5z M12 2.5V6h3.5 M7.5 10h5 M7.5 13h5',
  box: 'M10 2.5l7 3.5v8L10 17.5 3 14V6z M3 6l7 3.5L17 6 M10 9.5v8',
  search: 'M8.5 3.5a5 5 0 1 0 0 10a5 5 0 1 0 0-10 M12.3 12.3L16.5 16.5',
  user: 'M8 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M2.5 17c.6-3 3-4.6 5.5-4.6s4.9 1.6 5.5 4.6 M15.5 6v5 M13 8.5h5',
  warn: 'M10 2.8l7.6 13.4H2.4z M10 8v3.8 M10 14v.1',
  card: 'M2.5 5h15v10h-15z M2.5 8.5h15',
  pix: 'M10 2.5l3 3-3 3-3-3z M10 11.5l3 3-3 3-3-3z M2.5 10l3-3 3 3-3 3z M11.5 10l3-3 3 3-3 3z',
  lock: 'M5 9h10v8H5z M7 9V6.5a3 3 0 0 1 6 0V9',
  bed: 'M2.5 15V5 M2.5 11h15v4 M17.5 11V9a2 2 0 0 0-2-2H9v4 M5.5 9.2a1.2 1.2 0 1 0 0-.01',
  spark: 'M10 3l1.4 4.1L15.5 8.5l-4.1 1.4L10 14l-1.4-4.1L4.5 8.5l4.1-1.4z M15.5 13.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z',
  phone: 'M4.5 3h3l1.2 3.4-1.8 1.2a9 9 0 0 0 4.5 4.5l1.2-1.8L16 11.5v3a1.5 1.5 0 0 1-1.5 1.5A12.5 12.5 0 0 1 3 4.5 1.5 1.5 0 0 1 4.5 3z',
  mail: 'M2.5 5h15v10h-15z M2.5 5.5l7.5 5.5 7.5-5.5',
  pen: 'M12.5 4l3.5 3.5L7.5 16H4v-3.5z M11 5.5l3.5 3.5',
  info: 'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M10 9v4.5 M10 6.4v.1',
};
let ICON_PATH = null;
const IconMark = ({ s = 26, c = C.blue }) => ICON_PATH ? <svg width={s} height={s * ICON_PATH.ar} viewBox={ICON_PATH.vb}><path d={ICON_PATH.d} fill={c} /></svg> : null;
const AppWindow = ({ children, h = H }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: h, borderRadius: 22, background: '#FBFBFC', overflow: 'hidden', boxShadow: '0 60px 140px rgba(20,27,38,.22), 0 16px 40px rgba(20,27,38,.12), 0 0 0 1px rgba(20,27,38,.06)' }}>
  <div style={{ position: 'absolute', left: 0, top: 0, width: 220, height: h, background: '#F3F5F8', borderRight: `1px solid ${ui.line}` }}>
    <div style={{ position: 'absolute', left: 28, top: 30 }}><IconMark s={34} /></div>
    {[0, 1, 2, 3, 4, 5].map(i => <div key={i} style={{ position: 'absolute', left: 28, top: 104 + i * 44, width: i === 2 ? 140 : 110 - (i % 3) * 14, height: 12, borderRadius: 6, background: i === 2 ? '#D9DFE8' : '#E4E8EE' }} />)}
  </div>{children}</div>;

const HomePage = ({ t }) => <>
  <Abs x={260} y={56} w={600} style={{ ...F(30, 700), color: ui.text }}>Orçamentos</Abs>
  <Btn x={1180} y={52} w={220} press={Math.exp(-Math.pow((t - K.s1open - .28) / .08, 2))}>+&nbsp;&nbsp;Novo orçamento</Btn>
  {[0, 1, 2, 3, 4, 5].map(i => <Skel key={i} x={260} y={140 + i * 118} w={1140} h={100} rows={3} />)}
</>;
const LEADS = [['MA', 'Marina Alcântara', '18/12/2026', '(11) 98812-4477', 'Em negociação', '#FFF1E4', '#C9773A', '#F6D2B2'], ['RT', 'Rafael Toledo', '17/12/2026', '(11) 99640-1182', 'Proposta enviada', '#F5EAFB', '#9B4FC4', '#E2C6F2'], ['BC', 'Beatriz Camargo', '16/12/2026', '(11) 97733-9021', 'Novo', '#E8F0FD', '#3E73D6', '#C5D8F8']];
const LeadModal = ({ t, k }) => <div style={{ position: 'absolute', left: 460, top: 110, width: 520, height: 520, borderRadius: 20, background: '#FCFCFD', overflow: 'hidden', boxShadow: '0 40px 90px rgba(20,27,38,.28), 0 0 0 1px rgba(20,27,38,.06)', opacity: k, transform: `translateY(${(1 - k) * 22}px) scale(${.965 + .035 * k})`, transformOrigin: '50% 40%' }}>
  <Abs x={24} y={22} w={44} h={44} style={{ borderRadius: 12, background: '#EEF0F3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.doc} /></Abs>
  <Abs x={80} y={22} w={380} style={{ ...F(20, 700), color: ui.text }}>Novo orçamento</Abs>
  <Abs x={80} y={48} w={400} style={{ ...F(13.5, 600), color: ui.sub }}>Selecione um lead ou cadastre um novo cliente</Abs>
  <Abs x={478} y={20} w={20} style={{ ...F(22, 600), color: ui.muted }}>×</Abs>
  <div style={{ position: 'absolute', left: 0, top: 92, width: 520, height: 1, background: ui.line }} />
  <Abs x={24} y={110} w={472} h={48} style={{ borderRadius: 12, border: `2px solid ${ui.black}`, display: 'flex', alignItems: 'center', padding: '0 14px', boxSizing: 'border-box', gap: 10, ...F(14.5, 600), color: '#9AA0A8' }}><Ico d={I.search} s={18} c={ui.sub} />Buscar por nome, telefone ou e-mail...</Abs>
  <Btn x={24} y={170} w={472} h={44}>+&nbsp;&nbsp;Cadastrar novo cliente</Btn>
  <div style={{ position: 'absolute', left: 0, top: 232, width: 520, height: 1, background: ui.line }} />
  <Abs x={24} y={250} w={200} style={{ ...F(11.5, 700), color: ui.sub, letterSpacing: '.06em' }}>LEADS RECENTES</Abs>
  <Abs x={296} y={250} w={200} style={{ ...F(12, 600), color: ui.sub, textAlign: 'right' }}>Últimos 90 dias</Abs>
  {LEADS.map(([ini, n, d, ph, st, bg, fg, bd], i) => { const press = i === 0 ? Math.exp(-Math.pow((t - K.s1click) / .09, 2)) : 0;
    return <Abs key={n} x={24} y={280 + i * 72} w={472} h={62} style={{ borderRadius: 14, border: `1px solid ${ui.line}`, background: i === 0 && t > K.s1esc ? '#F7F8FA' : '#fff', transform: `scale(${1 - .02 * press})` }}>
      <Abs x={12} y={11} w={40} h={40} style={{ borderRadius: 20, background: '#ECEEF1', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(12.5, 700), color: ui.sub }}>{ini}</Abs>
      <Abs x={64} y={10} w={260} style={{ ...F(15.5, 700), color: ui.text }}>{n}</Abs>
      <Abs x={64} y={35} w={260} style={{ ...F(12, 600), color: ui.muted }}>{d}&nbsp;&nbsp;&nbsp;&nbsp;{ph}</Abs>
      <Abs x={300} y={20} w={118} style={{ display: 'flex', justifyContent: 'flex-end' }}><span style={{ ...F(11.5, 600), color: fg, background: bg, border: `1px solid ${bd}`, borderRadius: 20, padding: '3px 9px' }}>{st}</span></Abs>
      <Abs x={426} y={15} w={32} h={32} style={{ borderRadius: 16, background: '#EEF0F3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.spark} s={16} /></Abs>
    </Abs>; })}
</div>;
// opção "De onde sai o produto?"
const BR = { bg: '#F7EFEC', bd: '#C99787', ck: '#9C543D', ic: '#A8634F' };
const Opt = ({ x, y, icon, title, sel, dis }) => <Abs x={x} y={y} w={534} h={62} style={{ borderRadius: 14, background: dis > .5 ? '#FAFAFB' : sel > 0 ? `rgba(247,239,236,${sel})` : '#fff', border: `1.5px solid ${dis > .5 ? '#E8EAED' : sel > .5 ? BR.bd : '#D9DCE1'}`, boxSizing: 'border-box' }}>
  <Abs x={20} y={19} w={22}><Ico d={icon} c={dis > .5 ? '#A4A9B0' : sel > .5 ? BR.ic : ui.text} /></Abs>
  <Abs x={56} y={18} w={420} style={{ ...F(16.5, 700), color: dis > .5 ? '#9AA0A8' : ui.text }}>{title}</Abs>
  <Abs x={490} y={19} w={24} h={24} style={{ borderRadius: 12, border: `1.5px solid ${sel > .5 ? 'transparent' : dis > .5 ? '#D2D5DA' : '#A9AEB6'}`, boxSizing: 'border-box' }} />
  {sel > 0 && <Abs x={490} y={19} w={24} h={24} style={{ borderRadius: 12, background: BR.ck, transform: `scale(${backO(sel)})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></Abs>}
</Abs>;
const InfoLine = ({ b, s, o, y = 0 }) => <div style={{ position: 'absolute', left: 24, top: y, right: 24, opacity: o }}><div style={{ ...F(16, 700), color: ui.text }}>{b}</div><div style={{ ...F(15, 500), color: ui.sub, marginTop: 6 }}>{s}</div></div>;
const Origin = ({ s }) => { const by = 136 + 110 * s.kb;
  return <Abs x={260} y={OY} w={1140} h={s.OH} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}`, overflow: 'hidden' }}>
    <Abs x={24} y={22} w={600} style={{ ...F(19, 700), color: ui.text }}>De onde sai o produto?</Abs>
    <Opt x={24} y={62} icon={I.truck} title="Envio pelo CD" sel={s.wcd} dis={0} />
    <Opt x={582} y={62} icon={I.store} title="Retirada na Loja ou Envio pela Loja" sel={s.wloja} dis={s.kb} />
    <Abs x={24} y={136} w={1092} h={98} style={{ borderRadius: 12, background: '#F3F4F6', border: '1px solid #D5D8DE', opacity: s.kb, padding: '14px 18px', boxSizing: 'border-box' }}>
      <div style={{ ...F(16, 700), color: ui.text }}>Colchões e bases precisam de Envio pelo CD</div>
      <div style={{ ...F(14.5, 500), color: ui.sub, marginTop: 6, lineHeight: 1.4 }}>Este orçamento tem colchão ou base e não pode usar Retirada na Loja ou Envio pela Loja. Para entregar outros produtos pela loja, divida em dois orçamentos: colchões e bases com Envio pelo CD, demais produtos com saída pela loja.</div>
    </Abs>
    <InfoLine y={by} o={s.wcd} b="Origem selecionada: Centro de distribuição" s="O produto sai do CD, sem usar o estoque da loja." />
    <InfoLine y={by} o={s.wloja} b="Loja de saída: Itaim Bibi" s="Produto, nota fiscal e baixa de estoque pela loja Itaim Bibi." />
    <Abs x={24} y={by + 72} w={400} style={{ ...F(14.5, 500), color: ui.sub, display: 'flex', alignItems: 'center', gap: 8, opacity: Math.max(s.wcd, s.wloja) }}><span style={{ fontSize: 11, color: ui.text }}>▶</span>Saiba mais sobre a origem</Abs>
  </Abs>; };
const Alert = ({ s }) => s.ak <= 0 ? null : <Abs x={260} y={s.AY} w={1140} h={92} style={{ borderRadius: 14, background: '#FFFBEB', border: '1.5px solid #F0D98C', opacity: s.ak, transform: `translateY(${(1 - s.ak) * -10}px)` }}>
  <Abs x={18} y={14} w={22}><Ico d={I.warn} s={18} c="#8A5A0E" /></Abs>
  <Abs x={46} y={14} w={1060} style={{ ...F(14.5, 700), color: '#7A4A12' }}>Você selecionou Retirada na Loja ou Envio pela Loja, mas há itens sem estoque confirmado na loja Itaim Bibi.</Abs>
  <Abs x={46} y={40} w={1060} style={{ ...F(13, 600), color: '#8A6A2E' }}><b style={{ fontWeight: 700, color: '#7A5210' }}>Travesseiro Zissou Cloud Padrão (T120):</b> Não foi possível confirmar o estoque nesta loja.</Abs>
  <Abs x={46} y={64} w={1060} style={{ ...F(12.5, 600), color: '#9A7A3E' }}>É só um aviso. O cliente pode pagar normalmente e você pode pedir a transferência de outra unidade.</Abs>
</Abs>;
const Products = ({ t, s }) => { const q = typed(t, 'prod'), on = typing(t, 'prod') && s.pk < .5;
  return <>
    <Abs x={260} y={s.PY} w={1140} h={24} style={{ display: 'flex', alignItems: 'center', gap: 10, ...F(16, 700), color: ui.text }}><Ico d={I.box} s={18} />Produtos<div style={{ flex: 1, height: 1, background: ui.line, marginLeft: 10 }} /></Abs>
    <Abs x={260} y={s.PY + 32} w={1140} h={48} style={{ borderRadius: 12, border: `1.5px solid ${on ? ui.black : ui.line}`, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 14px', boxSizing: 'border-box', gap: 10, ...F(15, 600), color: on || (q && s.pk < .5) ? ui.text : '#9AA0A8' }}>
      <Ico d={I.search} s={18} c={ui.sub} />{s.pk < .5 && q ? <>{q}{on && <Caret t={t} />}</> : 'Buscar produto ou digite a SKU...'}</Abs>
    {s.pk > 0 && <Abs x={260} y={s.PY + 96} w={1140} h={132} style={{ borderRadius: 18, border: `1.5px solid #D6D9DE`, background: '#fff', opacity: s.pk, transform: `translateY(${(1 - s.pk) * 16}px)` }}>
      <Abs x={18} y={18} w={48} h={48} style={{ borderRadius: 12, background: '#EEF0F3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.box} /></Abs>
      <Abs x={80} y={16} w={600} style={{ ...F(18, 500), color: ui.text }}>Travesseiro Zissou Cloud</Abs>
      <Abs x={80} y={46} w={600} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ ...F(12, 700), color: ui.text, border: `1.5px solid ${ui.text}`, borderRadius: 20, padding: '2px 9px' }}>Padrão</span>
        <span style={{ ...F(12, 500), color: ui.sub, border: '1px dashed #C3C7CE', borderRadius: 6, padding: '2px 9px' }}>+ Cômodo ⌄</span>
        <span style={{ ...F(12, 600), color: ui.muted }}>SKU: T120</span></Abs>
      <Abs x={980} y={22} w={140} style={{ ...F(18, 700), color: ui.text, textAlign: 'right' }}>R$ 590,00</Abs>
      <div style={{ position: 'absolute', left: 18, right: 18, top: 80, borderTop: '1.5px dashed #DADDE2' }} />
      <Abs x={18} y={88} w={262} h={36} style={{ borderRadius: 20, border: `1px solid ${ui.line}`, display: 'flex', alignItems: 'center', padding: '0 10px', gap: 14, boxSizing: 'border-box', ...F(14, 600), color: ui.text }}>
        <span style={{ width: 24, height: 24, borderRadius: 7, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: ui.sub }}>−</span><span style={{ ...F(15, 700) }}>1</span><span style={{ width: 24, height: 24, borderRadius: 7, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: ui.sub }}>+</span><span style={{ width: 1, height: 18, background: ui.line }} /><span style={{ ...F(12.5, 700), whiteSpace: 'nowrap' }}>R$ 590,00 cada</span></Abs>
      <Abs x={918} y={92} w={204} h={28} style={{ display: 'flex', gap: 4 }}>
        <span style={{ width: 26, height: 28, borderRadius: 6, background: ui.black, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(11, 700) }}>%</span>
        <span style={{ width: 30, height: 28, borderRadius: 6, border: `1px solid ${ui.line}`, color: ui.sub, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(11, 600) }}>R$</span>
        <span style={{ flex: 1, height: 28, borderRadius: 6, border: `1px solid ${ui.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(13, 600), color: ui.text }}>0</span></Abs>
    </Abs>}
  </>; };
const MiniOpts = ({ a, b, br, dimA }) => { const bd = br ? '#E6CABF' : ui.line, fg = br ? '#B0705C' : ui.sub;
  return <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{[a, b].map((v, i) => <span key={v} style={{ ...F(11, 500), color: i === 0 && dimA ? '#B4B9C0' : fg, border: `1px solid ${bd}`, background: '#fff', borderRadius: 6, padding: '4px 7px' }}>{v}</span>)}
  <span style={{ flex: 1, ...F(13, 500), color: ui.sub, border: `1px solid ${bd}`, background: '#fff', borderRadius: 6, padding: '3px 8px', display: 'flex', justifyContent: 'space-between' }}>Outro<b style={{ ...F(10.5, 700), color: br ? BR.ck : ui.text }}>OK</b></span></div>; };
const Footer = ({ s }) => s.fk <= 0 ? null : <div style={{ position: 'absolute', left: 221, top: H - FH, width: 1219, height: FH, background: '#FFFFFF', borderTop: `1px solid ${ui.line}`, transform: `translateY(${(1 - s.fk) * FH}px)` }}>
  <Abs x={30} y={40} w={200} style={{ ...F(11, 700), color: ui.sub, letterSpacing: '.05em' }}>TOTAL DO ORÇAMENTO ⓘ</Abs>
  <Abs x={30} y={60} w={200} style={{ ...F(28, 700), color: ui.text }}>R$ 590,00</Abs>
  <div style={{ position: 'absolute', left: 222, top: 30, width: 1, height: 70, background: ui.line }} />
  <Abs x={236} y={10} w={322} h={110} style={{ borderRadius: 12, border: `1px solid ${ui.line}`, background: '#fff', padding: '10px 12px', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, ...F(13, 600), color: ui.text }}><Ico d={I.card} s={15} />No cartão<b style={{ marginLeft: 'auto', ...F(16, 700) }}>R$ 590,00</b></div>
    <div style={{ marginTop: 7, height: 26, borderRadius: 7, border: `1px solid ${ui.line}`, background: '#FAFAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(12, 700), color: ui.text }}>Cartão igual ao valor do PIX</div>
    <MiniOpts a="R$ 590,00" b="R$ 500,00" dimA /></Abs>
  <Abs x={570} y={10} w={322} h={110} style={{ borderRadius: 12, border: `1px solid #E6CABF`, background: BR.bg, padding: '10px 12px', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, ...F(13, 600), color: ui.text }}><span style={{ width: 20, height: 20, borderRadius: 5, background: '#EBD6CE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.pix} s={13} c={BR.ck} /></span>No PIX<span style={{ ...F(10.5, 700), color: '#fff', background: '#A0563F', borderRadius: 4, padding: '1px 5px' }}>-7%</span><b style={{ marginLeft: 'auto', ...F(16, 700) }}>R$ 548,70</b></div>
    <MiniOpts a="R$ 540,00" b="R$ 500,00" br /></Abs>
  <div style={{ position: 'absolute', left: 906, top: 30, width: 1, height: 70, background: ui.line }} />
  <Abs x={914} y={54} w={124} style={{ ...F(14, 500), color: ui.text, textAlign: 'center', whiteSpace: 'nowrap' }}>Salvar rascunho</Abs>
  <Btn x={1041} y={41} w={164} h={48} style={{ gap: 8 }}><Ico d={I.doc} s={16} c="#fff" />Salvar e enviar</Btn>
</div>;
const QuotePage = ({ t }) => { const s = S(t);
  return <>
    <div style={{ position: 'absolute', left: 221, top: 0, width: 1219, height: 112, background: '#fff', borderBottom: '1.5px solid #D9DCEB' }}>
      <Abs x={30} y={30} w={52} h={52} style={{ borderRadius: 12, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(16, 700), color: ui.text }}>MA</Abs>
      <Abs x={100} y={26} w={300} style={{ ...F(15, 500), color: ui.sub }}>Novo Orçamento</Abs>
      <Abs x={100} y={50} w={360} style={{ ...F(24, 700), color: ui.text, display: 'flex', alignItems: 'center', gap: 12 }}>Marina Alcântara<Ico d={I.pen} s={18} /></Abs>
      <div style={{ position: 'absolute', left: 520, top: 28, width: 1, height: 58, background: ui.line }} />
      <Abs x={556} y={30} w={120} style={{ ...F(14, 500), color: ui.sub }}>Loja</Abs>
      <Abs x={556} y={54} w={120} style={{ ...F(17, 700), color: ui.text }}>Itaim Bibi</Abs>
      <Abs x={676} y={30} w={160} style={{ ...F(14, 500), color: ui.sub }}>Vendedor</Abs>
      <Abs x={676} y={54} w={160} style={{ ...F(17, 700), color: ui.text }}>Kevin Almeida</Abs>
      <Abs x={830} y={20} w={330} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 7, ...F(14, 500), color: ui.text }}><Ico d={I.phone} s={15} />(11) 98812-4477<span style={{ width: 10 }} /><Ico d={I.mail} s={15} />marina@email.com</Abs>
      <Abs x={1176} y={16} w={20} style={{ ...F(22, 500), color: ui.sub }}>×</Abs>
      <Abs x={950} y={52} w={208} h={42} style={{ borderRadius: 10, background: BR.bg, border: '1px solid #E3C3B8', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(15, 500), color: '#A0563F' }}><Ico d={I.user} s={18} c="#A0563F" />Adicionar arquiteto(a)</Abs>
    </div>
    <Origin s={s} />
    <Alert s={s} />
    <Products t={t} s={s} />
    {/* colchão entra no orçamento (exemplo) */}
    {(() => { const k = env(t, LS.s5 - .3, LS.s6 - .5, .5, .5); return k > 0 ? <Abs x={1150} y={s.PY - 8} w={250} h={40} style={{ opacity: k, transform: `translateY(${(1 - k) * 10}px)`, borderRadius: 20, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(14, 700), color: '#fff', boxShadow: '0 10px 24px rgba(228,121,111,.35)' }}><Ico d={I.bed} s={18} c="#fff" />Colchão adicionado</Abs> : null; })()}
    {(() => { const k = env(t, LS.s5 + 1.1, K.s5dois + .4, .5, .4); return k > 0 ? <Abs x={842} y={OY - 42} w={534} h={34} style={{ opacity: k, borderRadius: 18, background: ui.text, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(13.5, 700) }}><Ico d={I.lock} s={16} c="#fff" />Com colchão ou base, o sistema volta para Envio pelo CD</Abs> : null; })()}
    <Footer s={s} />
  </>; };
const Checklist = ({ t }) => { const k = env(t, LS.s7 - .2, LS.s8 - .3, .6, .5); if (k <= 0) return null;
  const items = ['Produto disponível, separado e protegido.', 'Endereço e contato conferidos com o cliente.', 'Aplicativo habilitado pela Zissou e veículo adequado.', 'Prazo e custo combinados, sem promessa não confirmada.', 'Acompanhar a entrega e guardar a confirmação do recebimento.'];
  return <div style={{ position: 'absolute', left: CK.x, top: CK.y, width: CK.w, height: 84 + 5 * 60 + 14, borderRadius: 22, background: '#fff', boxShadow: '0 40px 90px rgba(20,27,38,.24), 0 0 0 1px rgba(20,27,38,.06)', opacity: k, transform: `translateX(${(1 - k) * 60}px)` }}>
    <Abs x={22} y={20} w={44} h={44} style={{ borderRadius: 12, background: C.coralL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.truck} s={22} c={C.coralD} /></Abs>
    <Abs x={80} y={20} w={480} style={{ ...F(19, 700), color: ui.text }}>Antes de chamar o transporte</Abs>
    <Abs x={80} y={46} w={480} style={{ ...F(13, 600), color: ui.muted }}>Entrega feita pela loja</Abs>
    {items.map((it, i) => { const c = up(t, CKT[i], .45);
      return <Abs key={i} x={16} y={84 + i * 60} w={CK.w - 32} h={52} style={{ borderRadius: 12, background: c > .5 ? '#F3FBF7' : ui.soft, display: 'flex', alignItems: 'center', padding: '0 14px', gap: 12, boxSizing: 'border-box' }}>
        <span style={{ position: 'relative', width: 24, height: 24, flex: 'none', borderRadius: 12, border: `1.5px solid ${c > .5 ? 'transparent' : '#B9BEC6'}`, boxSizing: 'border-box' }}>
          {c > 0 && <span style={{ position: 'absolute', inset: -1.5, borderRadius: 12, background: ui.green, transform: `scale(${backO(c)})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="13" height="13" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}</span>
        <span style={{ ...F(14.5, 600), color: c > .5 ? ui.text : ui.sub }}>{it}</span></Abs>; })}
  </div>; };

// destaque coral no elemento explicado
const Ring = ({ t, a, b, r }) => { const k = env(t, a, b, .35, .3); if (k <= 0) return null; const [x, y, w, h] = R[r](S(t)), p = .5 + .5 * Math.sin((t - a) * 5), g = 8;
  return <div style={{ position: 'absolute', left: x - g, top: y - g, width: w + 2 * g, height: h + 2 * g, borderRadius: 16, border: `3px solid ${C.coral}`, boxShadow: `0 0 ${18 + 10 * p}px rgba(228,121,111,${.45 * k}), inset 0 0 0 1px rgba(255,255,255,.6)`, opacity: k, transform: `scale(${1.08 - .08 * eo5(pr(t, a, .45))})`, pointerEvents: 'none' }} />; };
const Cursor = ({ t, z }) => <>{CUR.map((c, i) => { if (t < c.a || t > c.b) return null; const o = env(t, c.a, c.b, .3, .3);
  let [, x, y] = c.pts[0]; for (let j = 1; j < c.pts.length; j++) { const [t0] = c.pts[j - 1], [t1, px, py] = c.pts[j]; const p = eio(pr(t, t0 + .12, t1 - t0 - .12)); x = lerp(x, px, p); y = lerp(y, py, p); }
  const clk = c.clicks.find(tc => t >= tc && t < tc + .5), cp = clk ? pr(t, clk, .5) : 0, s = 1 / z, press = c.clicks.some(tc => Math.abs(t - tc) < .09) ? .86 : 1;
  return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `scale(${s})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
    {clk && <div style={{ position: 'absolute', left: -30, top: -30, width: 60, height: 60, borderRadius: 30, border: `3px solid ${C.coral}`, opacity: 1 - cp, transform: `scale(${.3 + 1.2 * eo(cp)})` }} />}
    <svg width="34" height="40" viewBox="0 0 34 40" style={{ position: 'absolute', left: -4, top: -3, transform: `scale(${press})`, transformOrigin: '4px 3px', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.28))' }}>
      <path d="M5 3 L5 31 L12 24.5 L17 36 L22 33.8 L17 22.5 L26.5 22.5 Z" fill="#fff" stroke="#15171A" strokeWidth="2" strokeLinejoin="round" /></svg></div>; })}</>;

// ---------- palco das telas ----------
const Screen = ({ name, t }) => {
  if (name === 'quote') return <AppWindow><QuotePage t={t} /></AppWindow>;
  const mk = t >= K.s1open + .35 ? eo5(pr(t, K.s1open + .35, .5)) * (1 - eo5(pr(t, K.s1click + .2, .3))) : 0;
  return <AppWindow><HomePage t={t} />{mk > 0 && <><div style={{ position: 'absolute', inset: 0, background: `rgba(20,27,38,${.26 * mk})` }} /><LeadModal t={t} k={mk} /></>}</AppWindow>;
};
const SX = 1235, SY = 540;
const UIStage = ({ t }) => { const cam = camAt(t); let cur = 0; for (let i = 0; i < BASES.length; i++) if (t >= BASES[i][0]) cur = i;
  const prev = cur > 0 && t < BASES[cur][0] + .3 ? cur - 1 : -1, xf = prev >= 0 ? eio(pr(t, BASES[cur][0], .3)) : 1;
  const wb = Math.max(0, ...WHIPS.map(w => 1 - Math.abs(t - w) / .3));
  return <AbsoluteFill style={{ perspective: '2600px', perspectiveOrigin: `${SX}px ${SY}px` }}>
    <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${SX}px, ${SY + Math.sin(t * .5) * 4}px) rotateY(${cam.ry}deg) rotateX(${cam.rx}deg) scale(${cam.z}) translate(${-cam.cx}px, ${-cam.cy}px)`, filter: wb > .02 ? `blur(${wb * 10}px)` : 'none' }}>
      {prev >= 0 && <div style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - xf }}><Screen name={BASES[prev][1]} t={t} /></div>}
      <div style={{ position: 'absolute', left: 0, top: 0, opacity: xf }}><Screen name={BASES[cur][1]} t={t} /></div>
      <Checklist t={t} />
      {RINGS.map(([a, b, r], i) => <Ring key={i} t={t} a={a} b={b} r={r} />)}
      <Cursor t={t} z={cam.z} />
    </div></AbsoluteFill>; };

// ---------- coluna de texto ----------
const Words = ({ t, t0, text, size, color = C.navy, w = 700 }) => { const ws = text.split(' ');
  return <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: size * .26 }}>{ws.map((x, i) => { const k = eo5(pr(t, t0 + i * .05, .65));
    return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * .14, marginBottom: -size * .14 }}><span style={{ display: 'inline-block', ...F(size, w), color, letterSpacing: '-.02em', lineHeight: 1.08, transform: `translateY(${(1 - k) * 135}%)` }}>{x}</span></span>; })}</div>; };
const Icon = ({ k }) => { const m = { check: [ui.green, 'M5 10.5l3.4 3.4L15 7'], x: [C.coral, 'M6 6l8 8M14 6l-8 8'], dot: [C.blue, null], info: [C.blue, 'M10 9v5M10 6.3v.1'], lock: [C.coral, 'M6.5 9.5h7v5.5h-7z M8 9.5V8a2 2 0 0 1 4 0v1.5'] }[k] || [C.blue, null];
  return <svg width="30" height="30" viewBox="0 0 20 20" style={{ flex: 'none', marginRight: 14 }}><circle cx="10" cy="10" r="9.2" fill={m[0]} opacity=".13" />{m[1] ? <path d={m[1]} fill="none" stroke={m[0]} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /> : <circle cx="10" cy="10" r="3.4" fill={m[0]} />}</svg>; };
const Callout = ({ t, t0, text, icon = 'dot', strong }) => { const k = eo5(pr(t, t0, .6));
  return <div style={{ display: 'flex', alignItems: 'center', marginTop: 16, opacity: k, transform: `translateX(${(1 - k) * -24}px)` }}><Icon k={icon} /><span style={{ ...F(26, strong ? 700 : 600), color: strong ? C.coralD : C.blueD, lineHeight: 1.25 }}>{text}</span></div>; };
const Pill = ({ t, t0, children, bg = '#fff', fg = C.navy, bd = ui.line }) => { const k = backO(pr(t, t0, .5));
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, ...F(22, 700), color: fg, background: bg, border: `1.5px solid ${bd}`, borderRadius: 40, padding: '10px 20px', marginRight: 10, marginTop: 12, transform: `scale(${clamp(k, 0, 1.2)})`, opacity: clamp(pr(t, t0, .25)), boxShadow: '0 8px 20px rgba(20,27,38,.08)', whiteSpace: 'nowrap' }}>{children}</span>; };
const Col = ({ t, a, b, eye, lines, size = 64, children }) => { if (t < a - .05 || t > b + .05) return null; const ko = ei(pr(t, b - .35, .35));
  return <div style={{ position: 'absolute', left: 120, top: 0, width: 680, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: 1 - ko, transform: `translateX(${-ko * 40}px) scale(${1 + .04 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
    <div style={{ ...F(21, 700), color: C.coral, letterSpacing: '.2em', textTransform: 'uppercase', marginBottom: 22, opacity: eo(pr(t, a, .5)) }}>{eye}</div>
    {lines.map(([tt, s], i) => <Words key={i} t={t} t0={tt ?? a + .1 + i * .12} text={s} size={size} />)}
    <div style={{ marginTop: 16 }}>{children}</div></div>; };
// compra mista: um colchão e dois travesseiros viram dois orçamentos
const Split = ({ t }) => { const k0 = eo5(pr(t, K.s5out - .2, .6)), k1 = eo5(pr(t, K.s5dois + .2, .7)), h1 = env(t, K.s5prim, K.s5seg, .3, .3), h2 = env(t, K.s5seg, K.s5links, .3, .3), kl = eo5(pr(t, K.s5links, .6)), kn = eo5(pr(t, K.s5links + 2.4, .6));
  const Card = ({ n, what, sub, icon, badge, col, colL, h, dx }) => <div style={{ width: 318, padding: '18px 20px', boxSizing: 'border-box', borderRadius: 22, background: '#fff', border: `2px solid ${h > .3 ? col : 'rgba(0,0,0,0)'}`, boxShadow: `0 ${16 + 14 * h}px ${36 + 20 * h}px rgba(20,27,38,${.08 + .08 * h})`, opacity: k1, transform: `translateX(${(1 - k1) * dx}px) scale(${1 + .04 * h})` }}>
    <div style={{ ...F(15, 700), color: col, letterSpacing: '.12em' }}>ORÇAMENTO {n}</div>
    <div style={{ ...F(24, 700), color: C.navy, marginTop: 8 }}>{what}</div>
    <div style={{ ...F(17, 600), color: '#6B7688', marginTop: 2, minHeight: 22 }}>{sub}</div>
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 12, ...F(16, 700), color: col, background: colL, borderRadius: 12, padding: '9px 12px', lineHeight: 1.25 }}><Ico d={icon} s={20} c={col} />{badge}</div></div>;
  return <div style={{ marginTop: 18 }}>
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, opacity: k0, transform: `translateY(${(1 - k0) * 14}px)`, ...F(22, 700), color: C.navy, background: '#fff', borderRadius: 40, padding: '10px 20px', boxShadow: '0 8px 20px rgba(20,27,38,.08)' }}>
      <Ico d={I.bed} s={22} c={C.coralD} />Exemplo: 1 colchão + 2 travesseiros</div>
    <div style={{ display: 'flex', gap: 20, marginTop: 18 }}>
      <Card n={1} what="Colchão ou base" sub="" icon={I.truck} badge="Envio pelo CD" col={C.blueD} colL={C.blueL} h={h1} dx={-30} />
      <Card n={2} what="Demais produtos" sub="2 travesseiros" icon={I.store} badge="Retirada na Loja ou Envio pela Loja" col={C.coralD} colL={C.coralL} h={h2} dx={30} /></div>
    <div style={{ display: 'flex', flexWrap: 'wrap', opacity: kl }}><Pill t={t} t0={K.s5links}>2 links de pagamento</Pill><Pill t={t} t0={K.s5links + .5}>Entregas combinadas à parte</Pill></div>
    <div style={{ ...F(19, 600), color: '#6B7688', marginTop: 16, opacity: kn }}>Tudo sai pelo CD? Então é um orçamento só.</div>
  </div>; };
const Formula = ({ t }) => { const P = ({ t0, children }) => <Pill t={t} t0={t0} bg={C.navy} fg="#fff" bd={C.navy}>{children}</Pill>;
  const Plus = ({ t0 }) => <span style={{ ...F(28, 700), color: C.coral, marginRight: 10, marginTop: 12, opacity: clamp(pr(t, t0, .3)) }}>+</span>;
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}><P t0={LS.s7 + .2}>Produto disponível</P><Plus t0={K.s7lala - .2} /><P t0={K.s7lala}>Transporte autorizado</P><Plus t0={K.s7comb - .2} /><P t0={K.s7comb}>Entrega combinada</P></div>; };
const Tracker = ({ t }) => { const k0 = eo5(pr(t, K.s8apos - .1, .6)); const st = [['Shopify', 'processado', K.s8shop], ['Nota', 'emitida', K.s8nota], ['Estoque', 'baixado', K.s8est]];
  return <div style={{ marginTop: 20, opacity: k0, transform: `translateY(${(1 - k0) * 16}px)` }}>
    <div style={{ ...F(17, 700), color: '#6B7688', letterSpacing: '.08em' }}>APÓS O PAGAMENTO · SAÍDA PELA LOJA</div>
    <div style={{ display: 'flex', alignItems: 'center', marginTop: 12 }}>{st.map(([a, b, tc], i) => { const c = up(t, tc, .5);
      return <div key={a} style={{ display: 'flex', alignItems: 'center' }}>
        {i > 0 && <div style={{ width: 34, height: 3, borderRadius: 2, background: `linear-gradient(90deg, ${ui.green} ${c * 100}%, #CBD2DC ${c * 100}%)`, margin: '0 8px' }} />}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 18, background: '#fff', boxShadow: `0 ${8 + 8 * c}px ${20 + 10 * c}px rgba(20,27,38,.08)`, border: `1.5px solid ${c > .5 ? '#A9E3C6' : 'rgba(0,0,0,0)'}` }}>
          <span style={{ width: 30, height: 30, borderRadius: 15, background: c > .5 ? ui.green : '#E3E7ED', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${.85 + .15 * backO(c)})` }}><svg width="15" height="15" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          <span style={{ ...F(18, 700), color: c > .5 ? C.navy : '#8A93A3', lineHeight: 1.1 }}>{a}<br />{b}</span></div></div>; })}</div></div>; };
const LeftCols = ({ t }) => <>
  <Col t={t} a={7.2} b={LS.s2 - .35} eye="Passo 1 · Cliente" lines={[[null, 'Cliente certo.'], [null, 'Loja certa.']]}>
    <Callout t={t} t0={K.s1open} text="Abra Novo Orçamento" icon="dot" /><Callout t={t} t0={K.s1esc} text="Escolha o atendimento certo" icon="check" /><Callout t={t} t0={K.s1nome} text="Confira o nome do cliente e a loja" icon="check" /></Col>
  <Col t={t} a={LS.s2 - .3} b={LS.s3 - .35} eye="Passo 2 · Origem" lines={[[null, 'Colchão e base:'], [null, 'Envio pelo CD.']]}>
    <Callout t={t} t0={K.s2centro} text="Sai do centro de distribuição" icon="dot" /><Callout t={t} t0={K.s2colch} text="Colchões e bases seguem por aqui" icon="check" /><Callout t={t} t0={K.s2bloq} text="Com esses itens, a loja fica bloqueada" icon="lock" strong /></Col>
  <Col t={t} a={LS.s3 - .3} b={CH[1].a + .05} eye="Passo 3 · Origem" lines={[[null, 'O produto sai'], [null, 'da loja indicada.']]}>
    <Callout t={t} t0={K.s3busc} text="Cliente busca na loja" icon="check" /><Callout t={t} t0={K.s3entr} text="Ou a loja faz a entrega" icon="check" /><Callout t={t} t0={K.s3conf} text="Loja de saída = unidade que entrega" icon="info" strong /></Col>
  <Col t={t} a={CH[1].b - .1} b={LS.s5 - .35} eye="Passo 4 · Produtos" size={60} lines={[[null, 'Confira produto,'], [null, 'variação e quantidade.']]}>
    <div style={{ display: 'flex', flexWrap: 'wrap' }}><Pill t={t} t0={K.s4mod}>Modelo</Pill><Pill t={t} t0={K.s4var}>Variação</Pill><Pill t={t} t0={K.s4qtd}>Quantidade</Pill><Pill t={t} t0={K.s4pre}>Preço</Pill></div>
    <Callout t={t} t0={K.s4orig} text="A origem combina com os itens" icon="check" /></Col>
  <Col t={t} a={LS.s5 - .3} b={LS.s6 - .35} eye="Regra do sistema" size={54} lines={[[null, 'Compra mista?'], [null, 'Faça dois orçamentos.']]}><Split t={t} /></Col>
  <Col t={t} a={LS.s6 - .3} b={CH[2].a + .05} eye="Passo 5 · Estoque" size={58} lines={[[null, 'Aviso de estoque:'], [null, 'confira antes'], [null, 'de prometer.']]}>
    <Callout t={t} t0={K.s6nao} text="Não impede o pagamento" icon="check" /><Callout t={t} t0={K.s6transf} text="Dá para pedir transferência de outra unidade" icon="info" />
    <Callout t={t} t0={K.s6prom} text="Não prometa entrega rápida sem confirmar" icon="x" strong /><Callout t={t} t0={K.s6regra} text="Colchão e base continuam pelo CD" icon="dot" /></Col>
  <Col t={t} a={CH[2].b - .1} b={LS.s8 - .35} eye="Passo 6 · Entrega pela loja" size={58} lines={[[null, 'A loja pode'], [null, 'entregar ao cliente.']]}>
    <Formula t={t} /><Callout t={t} t0={K.s7rap} text="Cliente recebe mais rápido" icon="check" /><Callout t={t} t0={K.s7cust} text="Menos etapas e custos para a Zissou" icon="check" />
    <Callout t={t} t0={K.s7hora} text="Horário só depois de conferir o transporte" icon="x" strong /></Col>
  <Col t={t} a={LS.s8 - .3} b={WEND + .05} eye="Passo 7 · Revisão" size={54} lines={[[null, 'Revise a origem.'], [null, 'Confira os dois'], [null, 'pagamentos, se houver.']]}>
    <Callout t={t} t0={K.s8dois} text="Dois orçamentos = dois links" icon="info" /><Callout t={t} t0={K.s8naosig} text="Nota emitida não é estoque conferido" icon="x" strong /></Col>
</>;

// ---------- mundo claro ----------
const LightWorld = ({ t }) => <AbsoluteFill style={{ background: '#EDF1F6', overflow: 'hidden' }}>
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 80% at ${22 + Math.sin(t * .1) * 4}% 30%, #FFFFFF 0%, rgba(255,255,255,0) 60%), radial-gradient(ellipse 60% 70% at 85% 85%, rgba(90,113,150,.22), rgba(90,113,150,0) 70%), radial-gradient(ellipse 40% 40% at 95% 10%, rgba(228,121,111,.12), rgba(228,121,111,0) 70%)` }} />
  <UIStage t={t} />
  <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(237,241,246,.99) 0%, rgba(237,241,246,.985) 39%, rgba(237,241,246,0) 48%)' }} />
  <LeftCols t={t} />
</AbsoluteFill>;

// ---------- mundo escuro ----------
const Aurora = ({ t }) => <AbsoluteFill>{[[.26, .32, 950, '#22386A', .95], [.76, .66, 1050, '#2B4A86', .8], [.5, .98, 850, C.blue, .5], [.88, .08, 600, '#7A4A5E', .32]].map(([x, y, r, col, a], i) => {
  const cx = 1920 * x + Math.sin(t * .13 + i * 2) * 140, cy = 1080 * y + Math.cos(t * .11 + i) * 90;
  return <div key={i} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, ${col}, rgba(0,0,0,0))`, opacity: a, filter: 'blur(40px)' }} />; })}</AbsoluteFill>;
const DWords = ({ t, t0, t1, text, size, color = '#fff', w = 700, ls = '-.02em' }) => { if (t < t0 - .05 || t > t1 + .05) return null; const ko = ei(pr(t, t1 - .35, .35));
  return <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', columnGap: size * .26, opacity: 1 - ko, transform: `scale(${1 + .4 * ko})`, filter: ko > .01 ? `blur(${ko * 16}px)` : 'none' }}>
    {text.split(' ').map((x, i) => { const k = eo5(pr(t, t0 + i * .07, .8)); return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * .14, marginBottom: -size * .14 }}><span style={{ display: 'inline-block', ...F(size, w), color, letterSpacing: ls, transform: `translateY(${(1 - k) * 135}%)` }}>{x}</span></span>; })}</div>; };
const At = ({ y, children }) => <div style={{ position: 'absolute', left: 0, width: 1920, top: y }}>{children}</div>;
const Q = [['De onde sai?', 'CD ou a loja indicada no orçamento.', K.s9c1], ['Tem colchão ou base?', 'Esses itens pelo CD. Se os outros saírem da loja, faça dois orçamentos.', K.s9c2], ['A entrega está combinada?', 'Confira estoque, endereço e transporte habilitado antes de prometer o horário.', K.s9c3]];
const DarkTexts = ({ t }) => <>
  <At y={478}><DWords t={t} t0={1.5} t1={4.35} text="TREINAMENTO DE VENDAS" size={24} color={C.coral} ls=".24em" /></At>
  <At y={522}><DWords t={t} t0={1.7} t1={4.35} text="Orçamento sem erro" size={120} /></At>
  <At y={690}><DWords t={t} t0={2.4} t1={4.35} text="do pedido à entrega" size={50} color={C.coral} w={600} ls="0" /></At>
  {CH.map((c, i) => <div key={i}>
    <At y={548}><DWords t={t} t0={c.a + .45} t1={c.b - .75} text={c.eye.toUpperCase()} size={24} color={C.coral} ls=".24em" /></At>
    <At y={592}><DWords t={t} t0={c.a + .6} t1={c.b - .75} text={c.title} size={104} /></At></div>)}
  <At y={300}><DWords t={t} t0={WEND + .7} t1={K.s9big - .3} text="ENCERRAMENTO" size={22} color={C.coral} ls=".24em" /></At>
  <At y={338}><DWords t={t} t0={WEND + .85} t1={K.s9big - .3} text="Três perguntas antes de enviar" size={68} /></At>
  <div style={{ position: 'absolute', left: 170, top: 480, width: 1580, display: 'flex', gap: 40 }}>{Q.map(([q, a, t0], i) => {
    const k = eo5(pr(t, t0 - .15, .7)), ko = ei(pr(t, K.s9big - .65, .4)); if (k <= 0 || ko >= 1) return <div key={i} style={{ width: 500 }} />;
    return <div key={i} style={{ width: 500, height: 236, boxSizing: 'border-box', padding: '28px 30px', borderRadius: 28, background: 'rgba(255,255,255,.075)', border: '1.5px solid rgba(255,255,255,.16)', boxShadow: '0 30px 60px rgba(0,0,0,.25)', opacity: k * (1 - ko), transform: `translateY(${(1 - k) * 40 - ko * 20}px) scale(${1 + .05 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><span style={{ width: 52, height: 52, borderRadius: 26, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(26, 700), color: '#fff', flex: 'none' }}>{i + 1}</span>
        <span style={{ ...F(32, 700), color: '#fff', lineHeight: 1.1 }}>{q}</span></div>
      <div style={{ ...F(22, 600), color: '#C9D3E6', marginTop: 20, lineHeight: 1.35 }}>{a}</div></div>; })}</div>
  <At y={430}><DWords t={t} t0={K.s9big - .1} t1={TEND} text="Produto da loja, loja certa." size={92} /></At>
  <At y={556}><DWords t={t} t0={K.s9big2 - .1} t1={TEND} text="Colchão e base, CD." size={92} color={C.coral} /></At>
  <At y={720}><DWords t={t} t0={K.s9fim} t1={TEND} text="Assim, o cliente entende a compra e a operação segue organizada." size={34} color={C.blueL} w={600} ls="0" /></At>
</>;
// ícone 3D branco acetinado e caixas de entrega da abertura
function Env() { const { gl, scene } = useThree(); useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .55; }, [gl, scene]); return null; }
function buildModels(shape) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, sheen: .8, sheenRoughness: .5, sheenColor: '#cfdaf2', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 14, curveSegments: 32 }); g.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(g, mat)); icon.userData.w = 1.667 + .22;
  const boxes = [['#EADBC8', '#E4796F'], ['#E4796F', '#FFFFFF'], ['#5A7196', '#EADBC8']].map(([body, tape]) => {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new RoundedBoxGeometry(1.1, .76, .86, 5, .07), new THREE.MeshPhysicalMaterial({ color: body, roughness: .55, clearcoat: .25, clearcoatRoughness: .5, sheen: .4 })));
    const tm = new THREE.MeshPhysicalMaterial({ color: tape, roughness: .3, clearcoat: .8, clearcoatRoughness: .2 });
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(1.118, .02, .2), tm); t1.position.y = .385; grp.add(t1);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(.02, .4, .2), tm); t2.position.set(.556, .2, 0); grp.add(t2);
    const t3 = t2.clone(); t3.position.x = -.556; grp.add(t3);
    return grp; });
  return { icon, boxes };
}
function iconState(t) {
  if (t < CH[0].b - 1.05) { const k = eo5(pr(t, .3, 2.6)), upk = eio(pr(t, 1.2, 1.4)), ch = eio(pr(t, 4.0, 1.0));
    return { x: 960, y: lerp(540 - 220 * upk, 330, ch), z: 0, w: lerp(lerp(360, 210, upk), 200, ch), ry: -.6 * (1 - k) + Math.sin(t * .5) * .1, rx: .1, op: clamp(pr(t, .2, .6)), key: eo(pr(t, .2, 2.8)) }; }
  for (const c of CH) {
    if (c !== CH[0] && t >= c.a + .2 && t < c.b - 1.05) { const k = eo5(pr(t, c.a + .2, .8)); return { x: 960, y: 330 + 30 * (1 - k), z: -4 * (1 - k), w: 200, ry: (1 - k) * -1 + Math.sin(t * .5) * .1, rx: .1, op: k, key: 1 }; }
    if (t >= c.b - 1.05 && t < c.b - .5) { const p = pr(t, c.b - 1.05, .55), e = eio(p); return { x: 960, y: lerp(330, 540, e), z: 0, w: lerp(200, 300, e), ry: Math.PI * 2 * e, rx: .1 * (1 - e), op: 1, key: 1, still: 1 }; }
  }
  if (t >= WEND + .2) { const k = eo5(pr(t, WEND + .2, .9)), e = eio(pr(t, TEND, 1.2));
    return { x: 960, y: lerp(178, 400, e), z: -4 * (1 - k), w: lerp(140, 190, e), ry: (1 - k) * -1.2 + Math.sin(t * .6) * .1, rx: .1, op: k, key: 1 }; }
  return null;
}
function Scene3D({ t, m }) {
  const s = iconState(t), icon = m.icon;
  if (!s || s.op < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s.x), wy(s.y + (s.still ? 0 : Math.sin(t * 1.1) * 4)), s.z); icon.rotation.set(s.rx, s.ry, 0); icon.scale.setScalar(s.w * U / icon.userData.w); icon.children[0].material.opacity = s.op; }
  [[-700, .9, -2, .85], [700, 1.4, 1.0, 1.05], [-930, 2.0, -5.5, .8]].forEach(([x0, t0, z, sp], i) => { const c = m.boxes[i], p = (t - t0) / 3.6;
    if (t > 4.6 || p < 0 || p > 1) { c.visible = false; return; } c.visible = true;
    c.position.set(wx(960 + x0 + Math.sin(p * 3 + i) * 40), wy(1260 - p * 1500 * sp), z); c.rotation.set(.5 + p * 1.6 * (i % 2 ? 1 : -1), .6 + p * 1.2, .2 + p * 1.1 * (i ? -1 : 1)); c.scale.setScalar(1.05); });
  const k = s ? s.key : 1, kx = -6 + 9 * k;
  return (<><Env /><ambientLight intensity={.12 + .1 * k} /><directionalLight position={[kx, 4, 7]} intensity={2.6 * k} /><directionalLight position={[-7, 3, -6]} intensity={3.2 * k} color={C.blueB} /><directionalLight position={[7, -3, -5]} intensity={1.6 * k} color="#B9C8EA" />
    <primitive object={icon} />{m.boxes.map((c, i) => <primitive key={i} object={c} />)}</>);
}
const Flare = ({ y = 540, k }) => k < .01 ? null : <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
  <div style={{ position: 'absolute', left: 0, width: 1920, top: y - 3, height: 6, background: 'linear-gradient(90deg, rgba(120,160,255,0), rgba(150,185,255,.95) 50%, rgba(120,160,255,0))', filter: 'blur(1.5px)', opacity: k, transform: `scaleX(${.3 + .7 * k})` }} />
  <div style={{ position: 'absolute', left: 960 - 260, top: y - 260, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(230,238,255,.85), rgba(140,175,255,.22) 40%, rgba(0,0,0,0))', opacity: k * .7 }} /></AbsoluteFill>;
const DarkWorld = ({ t, m, style }) => { const logoK = eo5(pr(t, TEND + .5, 1.3)), sweep = -30 + 160 * eio(pr(t, TEND + .8, 1.5));
  return <AbsoluteFill style={{ background: C.night, overflow: 'hidden', ...style }}>
    <Aurora t={t} />
    <div style={{ position: 'absolute', left: 260, top: -160, width: 1400, height: 1400, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(180,200,240,.26), rgba(0,0,0,0))', opacity: eo(pr(t, 0, 1.6)) * (1 - pr(t, 4.0, .6)), transform: `scale(${.2 + .8 * eo(pr(t, 0, 2.5))})` }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.42) 100%)' }} />
    <AbsoluteFill><ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 200 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}><Scene3D t={t} m={m} /></ThreeCanvas></AbsoluteFill>
    <DarkTexts t={t} />
    {t > TEND + .4 && <div style={{ position: 'absolute', left: 960 - 300, top: 560 + 26 * (1 - logoK), width: 600, height: 183, opacity: logoK, filter: `blur(${(1 - logoK) * 8}px)` }}>
      <Img src={staticFile('logo.png')} style={{ width: 600, height: 183 }} />
      <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: `linear-gradient(105deg, rgba(255,255,255,0) ${sweep - 12}%, rgba(190,210,255,.95) ${sweep}%, rgba(255,255,255,0) ${sweep + 12}%)` }} /></div>}
  </AbsoluteFill>; };

// ---------- máscara no formato do ícone ----------
function iconSvg(shape) { const xs = shape.pts.map(p => p[0]), ys = shape.pts.map(p => p[1]); const x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys);
  const d = 'M' + shape.pts.map(p => `${((p[0] - x0) * 1000).toFixed(1)} ${((y1 - p[1]) * 1000).toFixed(1)}`).join(' L') + ' Z', vb = `0 0 ${(w * 1000).toFixed(0)} ${(h * 1000).toFixed(0)}`;
  return { d, vb, ar: h / w, url: `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}'><path d='${d}' fill='white'/></svg>`)}")` }; }
const maskStyle = (w) => ({ WebkitMaskImage: ICON_PATH.url, WebkitMaskSize: `${w}px ${w * ICON_PATH.ar}px`, WebkitMaskPosition: `${960 - w / 2}px ${540 - w * ICON_PATH.ar / 2}px`, WebkitMaskRepeat: 'no-repeat' });

export const Filme = ({ mudo = false }) => {
  const frame = useCurrentFrame(), t = frame / 30;
  const [m, setM] = useState(null); const [h] = useState(() => delayRender('fontes e 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shp = await (await fetch(staticFile('icon_shape.json'))).json(); ICON_PATH = iconSvg(shp); setM(buildModels(shp)); continueRender(h);
  })(); }, [h]);
  if (!m) return null;
  const wd = worldAt(t);
  const World = ({ name, style }) => name === 'dark' ? <DarkWorld t={t} m={m} style={style} /> : <LightWorld t={t} />;
  let over = null;
  if (wd.over) { const pm = wd.pm, W = wd.tr.k === 'win' ? 265 * Math.pow(36, pm * pm * (3 - 2 * pm) * .55 + pm * .45) : 26 * Math.pow(400, pm * pm * (3 - 2 * pm) * .6 + pm * .4);
    over = <>
      <AbsoluteFill style={{ ...maskStyle(W * 1.07), background: wd.tr.k === 'win' ? 'linear-gradient(180deg, #FFFFFF, #B9CCF5)' : `linear-gradient(180deg, ${C.coral}, #F3B2A9)`, filter: 'blur(5px)', opacity: 1 - pm }} />
      <AbsoluteFill style={maskStyle(W)}><World name={wd.over} /></AbsoluteFill></>; }
  const flash = (t0, w = .1) => Math.exp(-Math.pow((t - t0) / w, 2));
  const fl = Math.max(0, ...TR.filter(x => x.k === 'win').map(x => flash(x.tm + .02, .12)));
  return <AbsoluteFill style={{ background: C.night }}>
    <World name={wd.base} />
    {over}
    <Flare k={fl * .8} />
    <Flare y={651} k={flash(TEND + 1.3, .35) * .5} />
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .04, overflow: 'hidden' }}>
      <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>
    {!mudo && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;
