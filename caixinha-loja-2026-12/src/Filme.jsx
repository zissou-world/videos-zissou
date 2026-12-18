import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import TM from './timing.json';
import s1 from './vo/s1.json'; import s2 from './vo/s2.json'; import s3 from './vo/s3.json'; import s4 from './vo/s4.json'; import s5 from './vo/s5.json';
import s6 from './vo/s6.json'; import s7 from './vo/s7.json'; import s8 from './vo/s8.json'; import sf from './vo/sf.json'; import s9 from './vo/s9.json';

// "Caixinha da Loja": treinamento dos líderes (16:9). Dois mundos: o escuro (abertura, capítulos, fechamento, com o ícone 3D)
// e o claro (as telas do sistema, recriadas em código a partir das capturas de demonstração). O ícone é sempre a porta entre os dois.
const VO = { s1, s2, s3, s4, s5, s6, s7, s8, sf, s9 };
export const LS = TM.LS;
// tempos fixos escritos para a 1ª versão: o que vem depois da fala 7 anda junto com as falas novas
const T = x => x < 88.8 ? x : x < 121.9 ? x + TM.SH1 : x + TM.SH2;
const dur = k => VO[k].character_end_times_seconds[VO[k].character_end_times_seconds.length - 1];
const cue = (k, ph, n = 1, end = false) => { let i = -1; for (let j = 0; j < n; j++) { i = VO[k].text.indexOf(ph, i + 1); if (i < 0) throw new Error(`cue ${k} ${ph}`); }
  return LS[k] + (end ? VO[k].character_end_times_seconds[i + ph.length - 1] : VO[k].character_start_times_seconds[i]); };
export const K = {
  s1card: cue('s1', 'Registre na Caixinha'), s1acomp: cue('s1', 'acompanha o valor'), s1fin: cue('s1', 'Financeiro consegue'),
  s2clq: cue('s2', 'clique em'), s2click: cue('s2', 'Registrar recebimento', 1, true), s2loja: cue('s2', 'a loja'), s2ped: cue('s2', 'o pedido'), s2val: cue('s2', 'o valor em dinheiro'), s2data: cue('s2', 'a data do pagamento'),
  s3loja: cue('s3', 'Confira a loja'), s3dig: cue('s3', 'digite o número'), s3sis: cue('s3', 'Se o sistema'), s3nao: cue('s3', 'Se não encontrar'),
  s4mil: cue('s4', 'mil e quinhentos'), s4seis: cue('s4', 'seiscentos em dinheiro'), s4reg: cue('s4', 'Registre apenas'), s4nao: cue('s4', 'não o total'),
  s5data: cue('s5', 'Confira a data'), s5hoje: cue('s5', 'data de hoje'), s5dia: cue('s5', 'dia correto'), s5obs: cue('s5', 'A observação'),
  s6conf: cue('s6', 'confira tudo'), s6uma: cue('s6', 'clique uma vez'), s6click: cue('s6', 'Registrar recebimento', 1, true), s6agu: cue('s6', 'aguarde a confirmação'), s6not: cue('s6', 'O Financeiro é notificado'), s6pend: cue('s6', 'aguardando depósito'),
  s7resp: cue('s7', 'responsabilidade do líder'), s7fin: cue('s7', 'O Financeiro só verifica'), s7em: cue('s7', 'Em Ver lançamentos'), s7ver: cue('s7', 'Ver lançamentos', 1, true), s7agu: cue('s7', 'Aguardando depósito significa'), s7nao: cue('s7', 'ainda não confirmou'), s7prev: cue('s7', 'A previsão'), s7quando: cue('s7', 'Quando o Financeiro'), s7conf: cue('s7', 'Depósito confirmado'),
  s8abra: cue('s8', 'Abra o lançamento'), s8corr: cue('s8', 'clique em Corrigir', 1, true), s8mot: cue('s8', 'explique o motivo'), s8aviso: cue('s8', 'Se aparecer'), s8confira: cue('s8', 'confira o lançamento'), s8nao: cue('s8', 'Não registre'),
  sfnao: cue('sf', 'Ele não faz'), sfprev: cue('sf', 'informar a previsão'), sfint: cue('sf', 'Quando o valor integral'), sfdata: cue('sf', 'confirma com a data'), sfcorr: cue('sf', 'Se houver correção'),
  s9a: cue('s9', 'Recebeu'), s9b: cue('s9', 'Registre'), s9dep: cue('s9', 'faça o depósito'), s9c: cue('s9', 'Acompanhe'), s9d: cue('s9', 'o Financeiro verifica'),
};
const TEND = LS.s9 + dur('s9') + .35; // fim da última fala
export const D = TEND + 4.4;

const C = { night: '#101725', navy: '#16233F', ink: '#141B26', blue: '#5A7196', blueD: '#3F5677', blueL: '#E3E9F3', blueB: '#8FB0F0', coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', cream: '#F6EADF', white: '#FFFFFF' };
const ui = { text: '#1D2129', sub: '#4A505A', muted: '#8A9099', line: '#E2E5EA', soft: '#F5F6F8', black: '#15171A', amber: '#DD8F1F', amberL: '#FFF4E2', green: '#2E9B6A', greenL: '#E7F5EE', red: '#D24E45' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, p) => a + (b - a) * p;
const env = (t, a, b, fi = .4, fo = .4) => (t < a || t > b) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));
const F = (size, w = 600, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, ...extra });
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;

// ---------- capítulos e passagens entre os mundos ----------
const CH = [
  { a: 4.4, b: 7.3, eye: 'Parte 1', title: 'Abrir e preencher' },
  { a: 36.9, b: 39.5, eye: 'Parte 2', title: 'Registrar sem erro' },
  { a: 72.0, b: 74.5, eye: 'Parte 3', title: 'Acompanhar e corrigir' },
  { a: TM.CHF, b: TM.CHF + 2.2, eye: 'Etapa do Financeiro', title: 'Quem confirma o depósito' },
];
// win: o ícone 3D voa até a câmera e vira janela para as telas · wipe: a tela some para dentro do ícone e revela o mundo escuro
const TR = [
  ...CH.map(c => ({ k: 'win', t0: c.b - 1.05, tm: c.b - .5, t1: c.b + .1, to: 'light' })),
  ...CH.slice(1).map(c => ({ k: 'wipe', tm: c.a - .1, t1: c.a + .55, to: 'dark' })),
  { k: 'wipe', tm: TM.WEND, t1: TM.WEND + .65, to: 'dark' },
].sort((a, b) => a.tm - b.tm);
function worldAt(t) { let base = 'dark';
  for (const tr of TR) { if (t >= tr.t1) base = tr.to; else if (t >= tr.tm) return { base, over: tr.to, pm: pr(t, tr.tm, tr.t1 - tr.tm), tr }; else break; }
  return { base }; }

// ---------- câmera nas telas (coordenadas do "mundo" de cada tela) ----------
const SX = 1235, SY = 540;
const M0 = { x: 485, y: 95 }; // modal Registrar recebimento sobre o painel
const DUP = 78; // o aviso de duplicidade empurra os campos para baixo
const R = {
  card: [260, 300, 760, 214], stats: [272, 384, 736, 58], btn: [284, 450, 230, 42], link: [842, 316, 160, 28],
  loja: [513, 245, 414, 46], pedido: [513, 333, 414, 46], valor: [513, 423, 200, 46], data: [727, 423, 200, 46], obs: [513, 537, 414, 86], save: [727, 643, 200, 46],
  status1: [820, 364, 210, 64], pill: [1026, 98, 214, 34], prevdep: [1026, 436, 388, 112], corrbtn: [1028, 640, 180, 44],
  motivo: [513, 570, 414, 80], alert: [513, 397, 414, 62],
  fprev: [26, 436, 408, 54], fbox: [26, 562, 408, 262], fhist: [26, 838, 408, 150],
};
const CAM = [
  { t: 0, d: 0, z: .56, cx: 720, cy: 450, ry: -20, rx: 9 },
  { t: K.s1card + .5, d: 2.4, z: .98, cx: 640, cy: 407, ry: -11, rx: 4 },
  { t: K.s1acomp + .9, d: 1.4, z: 1.14, cx: 600, cy: 420, ry: -9, rx: 4 },
  { t: K.s2click - .1, d: 1.7, z: 1.32, cx: 470, cy: 450, ry: -8, rx: 3 },
  { t: K.s2click + 1.35, d: 1.15, z: 1.2, cx: 720, cy: 410, ry: -7, rx: 3 },
  { t: K.s3loja + .7, d: 1.2, z: 1.72, cx: 720, cy: 312, ry: -8, rx: 3 },
  { t: 38.9, d: 0, z: 1.9, cx: 660, cy: 470, ry: -9, rx: 3 },
  { t: K.s5data + .6, d: 1.1, z: 1.9, cx: 800, cy: 446, ry: -8, rx: 3 },
  { t: K.s5obs + .6, d: 1.0, z: 1.6, cx: 720, cy: 575, ry: -8, rx: 3 },
  { t: K.s6conf - .1, d: 1.2, z: 1.2, cx: 720, cy: 410, ry: -7, rx: 3 },
  { t: K.s6click - .3, d: 1.0, z: 1.38, cx: 760, cy: 560, ry: -7, rx: 3 },
  { t: K.s6agu + .2, d: 1.0, z: 1.08, cx: 720, cy: 370, ry: -7, rx: 3 },
  { t: 73.6, d: 0, z: 1.45, cx: 650, cy: 410, ry: -9, rx: 3 },
  { t: K.s7em + .5, d: .9, z: 1.6, cx: 900, cy: 345, ry: -9, rx: 3 },
  { t: K.s7ver + .95, d: .65, z: .9, cx: 800, cy: 370, ry: -8, rx: 3 },
  { t: K.s7nao + 1.0, d: 1.0, z: 1.28, cx: 1170, cy: 330, ry: -7, rx: 3 },
  { t: K.s7prev + .6, d: 1.0, z: 1.45, cx: 1210, cy: 480, ry: -7, rx: 3 },
  { t: K.s8abra + .5, d: 1.0, z: 1.35, cx: 1180, cy: 590, ry: -7, rx: 3 },
  { t: K.s8corr + 1.1, d: 1.0, z: 1.12, cx: 720, cy: 400, ry: -6, rx: 3 },
  { t: K.s8mot + .6, d: 1.0, z: 1.55, cx: 720, cy: 560, ry: -7, rx: 3 },
  { t: K.s8aviso + .45, d: .55, z: 1.55, cx: 720, cy: 360, ry: -8, rx: 3 },
  { t: T(105.3), d: 0, z: 1.18, cx: 230, cy: 300, ry: -9, rx: 3 },
  { t: K.sfprev + .5, d: 1.1, z: 1.32, cx: 230, cy: 450, ry: -8, rx: 3 },
  { t: K.sfint + .5, d: 1.2, z: 1.32, cx: 230, cy: 690, ry: -8, rx: 3 },
  { t: K.sfcorr + .5, d: 1.2, z: 1.38, cx: 230, cy: 900, ry: -8, rx: 3 },
];
function camAt(t) { let v = { ...CAM[0] };
  for (const k of CAM.slice(1)) { const p = eio(pr(t, k.t - k.d, k.d)); if (p <= 0) break; for (const f of ['z', 'cx', 'cy', 'ry', 'rx']) v[f] = lerp(v[f], k[f], p); }
  v.ry += Math.sin(t * .23) * .8; v.rx += Math.cos(t * .19) * .5; return v; }
const BASES = [[-1, 'dash'], [K.s7ver + .25, 'list'], [K.s8aviso, 'dash'], [T(105.5), 'fin']];
const WHIPS = [K.s7ver + .25, K.s8aviso];
const RINGS = [
  [K.s1card, K.s1acomp, 'card'], [K.s1acomp, K.s2clq - .2, 'stats'], [K.s2clq - .2, K.s2click + .1, 'btn'],
  [K.s2loja, K.s2ped, 'loja'], [K.s2ped, K.s2val, 'pedido'], [K.s2val, K.s2data, 'valor'], [K.s2data, LS.s3 - .3, 'data'],
  [K.s3loja, K.s3dig, 'loja'], [K.s3dig, 37.0, 'pedido'],
  [38.9, 50.3, 'valor'], [K.s5data, K.s5obs, 'data'], [K.s5obs, 61.5, 'obs'], [K.s6uma, K.s6click + .35, 'save'],
  [73.6, K.s7em, 'stats'], [K.s7em, K.s7ver + .2, 'link'], [K.s7agu, K.s7nao + .1, 'status1'], [K.s7nao + .6, K.s7prev, 'pill'], [K.s7prev, K.s7quando + 2.2, 'prevdep'],
  [K.s8abra + .6, K.s8corr + .1, 'corrbtn'], [K.s8mot, K.s8aviso, 'motivo'], [K.s8aviso + .3, T(104.6), 'alert'],
  [K.sfprev, K.sfint, 'fprev'], [K.sfint, K.sfcorr, 'fbox'], [K.sfcorr, T(122.5), 'fhist'],
];
// cursor: trechos com pontos [tempo, x, y] e cliques
const CUR = [
  { a: K.s2clq - .9, b: K.s2click + .9, pts: [[K.s2clq - .9, 760, 640], [K.s2click - .08, 399, 471]], clicks: [K.s2click - .02] },
  { a: K.s6uma - 1.0, b: K.s6click + 1.1, pts: [[K.s6uma - 1.0, 600, 590], [K.s6click - .08, 827, 666]], clicks: [K.s6click - .02] },
  { a: K.s7em + .1, b: K.s7ver + .3, pts: [[K.s7em + .1, 1010, 440], [K.s7ver - .12, 922, 330]], clicks: [K.s7ver - .06] },
  { a: K.s7ver + .5, b: K.s7nao + .7, pts: [[K.s7ver + .5, 900, 620], [K.s7nao - .08, 1372, 396]], clicks: [K.s7nao - .02] },
  { a: K.s8abra + .2, b: K.s8corr + .6, pts: [[K.s8abra + .2, 1260, 770], [K.s8corr - .1, 1118, 662]], clicks: [K.s8corr - .04] },
  { a: K.s8aviso + .6, b: K.s8nao + 1.0, pts: [[K.s8aviso + .6, 700, 560], [K.s8confira, 866, 428]], clicks: [] },
  { a: K.sfdata + .1, b: K.sfdata + 2.8, pts: [[K.sfdata + .1, 180, 900], [K.sfdata + 1.55, 334, 790]], clicks: [K.sfdata + 1.6] },
];
const TYPE = { pedido: [K.s3dig + .55, '39401', 7], valor: [K.s4reg + .15, '600,00', 9], obs: [K.s5obs + 1.0, 'Parte do pedido recebida em dinheiro.', 20],
  motivo: [K.s8mot + .4, 'Valor digitado errado. Conferido com o recebimento.', 22] };
const typed = (t, key) => { const [t0, s, cps] = TYPE[key]; return t < t0 ? '' : s.slice(0, Math.floor((t - t0) * cps) + 1); };
const typing = (t, key) => { const [t0, s, cps] = TYPE[key]; return t >= t0 - .3 && t < t0 + s.length / cps + .6; };

// ---------- peças de interface (mesmos rótulos e dados de demonstração das capturas) ----------
const Abs = ({ x, y, w, h, style, children }) => <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>;
const Caret = ({ t }) => <span style={{ display: 'inline-block', width: 2, height: 18, background: ui.text, marginLeft: 2, verticalAlign: 'middle', opacity: Math.floor(t * 2.4) % 2 ? .1 : 1 }} />;
const Label = ({ x, y, w = 420, children }) => <Abs x={x} y={y} w={w} style={{ ...F(14, 600), color: ui.sub, lineHeight: 1.35 }}>{children}</Abs>;
const Field = ({ x, y, w, h = 46, children, dis, prefix, bold, multi, focus, cal }) =>
  <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 12, border: `1.5px solid ${focus ? ui.black : ui.line}`, background: dis ? ui.soft : '#fff', boxShadow: focus ? '0 0 0 4px rgba(21,23,26,.07)' : 'none', display: 'flex', alignItems: multi ? 'flex-start' : 'center', padding: multi ? '12px 14px' : '0 14px', boxSizing: 'border-box', ...F(15, bold ? 700 : 600), color: dis ? '#A3A9B1' : ui.text, lineHeight: 1.35 }}>
    {prefix && <span style={{ color: ui.muted, marginRight: 8, fontWeight: 600 }}>{prefix}</span>}<span style={{ flex: 1 }}>{children}</span>
    {cal && <svg width="16" height="16" viewBox="0 0 16 16"><rect x="1.5" y="3" width="13" height="11.5" rx="2" fill="none" stroke={ui.text} strokeWidth="1.5" /><path d="M1.5 6.5h13M5 1.5v3M11 1.5v3" stroke={ui.text} strokeWidth="1.5" /></svg>}
  </Abs>;
const Btn = ({ x, y, w, h = 46, children, press = 0, dark = true, style }) =>
  <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 12, background: dark ? ui.black : '#fff', border: dark ? 'none' : `1.5px solid ${ui.line}`, color: dark ? '#fff' : ui.text, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(15, 700), transform: `scale(${1 - .04 * press})`, ...style }}>{children}</Abs>;
const Dot = ({ c, s = 8 }) => <span style={{ display: 'inline-block', width: s, height: s, borderRadius: s, background: c, marginRight: 8, verticalAlign: 'middle' }} />;
const Check = ({ c = ui.green, s = 16 }) => <svg width={s} height={s} viewBox="0 0 16 16" style={{ verticalAlign: 'middle', marginRight: 6 }}><circle cx="8" cy="8" r="7" fill="none" stroke={c} strokeWidth="1.5" /><path d="M4.8 8.2l2.1 2.1 4.3-4.5" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Skel = ({ x, y, w, h, rows = 3 }) => <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}` }}>
  {Array.from({ length: rows }, (_, i) => <div key={i} style={{ position: 'absolute', left: 24, top: 26 + i * 26, width: i ? w * .55 - i * 30 : w * .35, height: i ? 10 : 14, borderRadius: 6, background: i ? '#EEF0F3' : '#E6E9EE' }} />)}</Abs>;
let ICON_PATH = null;
const IconMark = ({ s = 26, c = C.blue }) => ICON_PATH ? <svg width={s} height={s * ICON_PATH.ar} viewBox={ICON_PATH.vb}><path d={ICON_PATH.d} fill={c} /></svg> : null;
const AppWindow = ({ children, h = 900 }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: h, borderRadius: 22, background: '#FBFBFC', overflow: 'hidden', boxShadow: '0 60px 140px rgba(20,27,38,.22), 0 16px 40px rgba(20,27,38,.12), 0 0 0 1px rgba(20,27,38,.06)' }}>
  <div style={{ position: 'absolute', left: 0, top: 0, width: 220, height: h, background: '#F3F5F8', borderRight: `1px solid ${ui.line}` }}>
    <div style={{ position: 'absolute', left: 28, top: 30 }}><IconMark s={34} /></div>
    {[0, 1, 2, 3, 4, 5].map(i => <div key={i} style={{ position: 'absolute', left: 28, top: 104 + i * 44, width: i === 1 ? 140 : 110 - (i % 3) * 14, height: 12, borderRadius: 6, background: i === 1 ? '#D9DFE8' : '#E4E8EE' }} />)}
  </div>{children}</div>;

const DashPage = () => <>
  <Abs x={260} y={64} w={800} style={{ ...F(30, 700), color: ui.text }}>Painel do Líder</Abs>
  <Abs x={260} y={108} w={800} style={{ ...F(16, 600), color: ui.muted }}>Itaim Bibi</Abs>
  <Skel x={260} y={160} w={366} h={110} /><Skel x={647} y={160} w={366} h={110} /><Skel x={1034} y={160} w={366} h={110} />
  <Abs x={260} y={300} w={760} h={214} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}`, boxShadow: '0 2px 6px rgba(20,27,38,.04)' }}>
    <Abs x={24} y={22} w={40} h={40} style={{ borderRadius: 10, background: ui.soft, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="20" height="14" viewBox="0 0 20 14"><rect x="1" y="1" width="18" height="12" rx="2" fill="none" stroke={ui.text} strokeWidth="1.6" /><circle cx="10" cy="7" r="2.4" fill="none" stroke={ui.text} strokeWidth="1.6" /></svg></Abs>
    <Abs x={78} y={22} w={500} style={{ ...F(19, 700), color: ui.text }}>Caixinha da Loja</Abs>
    <Abs x={78} y={48} w={560} style={{ ...F(13, 600), color: ui.muted }}>Dinheiro recebido na loja e depósito na conta da empresa.</Abs>
    <Abs x={560} y={22} w={176} style={{ ...F(14, 600), color: ui.text, textAlign: 'right' }}>Ver lançamentos ›</Abs>
    <Abs x={24} y={90} w={300} style={{ ...F(13, 600), color: ui.muted }}>Aguardando depósito</Abs>
    <Abs x={24} y={110} w={300} style={{ ...F(24, 700), color: ui.text }}>R$ 2.000,00</Abs>
    <Abs x={404} y={90} w={300} style={{ ...F(13, 600), color: ui.muted }}>Confirmado no mês</Abs>
    <Abs x={404} y={110} w={300} style={{ ...F(24, 700), color: ui.text }}>R$ 2.600,00</Abs>
  </Abs>
  <Skel x={1040} y={300} w={360} h={214} rows={4} /><Skel x={260} y={540} w={1140} h={330} rows={5} />
</>;
const RegModal = ({ t, k, dup }) => { const fy = dup ? DUP : 0, ped = dup ? '39215' : typed(t, 'pedido'), val = dup ? '' : typed(t, 'valor'), obs = dup ? '' : typed(t, 'obs');
  const load = !dup && t >= K.s6click && t < K.s6click + .75, done = !dup && t >= K.s6click + .75;
  const chk = i => !dup && t >= K.s6conf + i * .28 && t < 73.5 ? eo5(pr(t, K.s6conf + i * .28, .35)) : 0;
  const Tick = ({ i, x, y }) => { const c = chk(i); return c > 0 ? <Abs x={x} y={y} w={26} h={26} style={{ borderRadius: 13, background: ui.green, transform: `scale(${backO(c)})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(46,155,106,.35)' }}><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.4l2.6 2.6L11 4.4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></Abs> : null; };
  return <div style={{ position: 'absolute', left: M0.x, top: M0.y, width: 470, height: 622 + fy, borderRadius: 20, background: '#FCFCFD', boxShadow: '0 40px 90px rgba(20,27,38,.28), 0 0 0 1px rgba(20,27,38,.06)', opacity: k, transform: `translateY(${(1 - k) * 22}px) scale(${.965 + .035 * k})`, transformOrigin: '50% 40%' }}>
    <Abs x={28} y={28} w={380} style={{ ...F(24, 700), color: ui.text }}>Registrar recebimento</Abs>
    <Abs x={426} y={26} w={20} style={{ ...F(22, 600), color: ui.muted }}>×</Abs>
    <Abs x={28} y={66} w={400} style={{ ...F(15, 600), color: ui.muted, lineHeight: 1.4 }}>Dinheiro recebido na loja. O Financeiro confirma quando o valor entrar na conta.</Abs>
    <Label x={28} y={126}>Loja</Label><Field x={28} y={150} w={414} dis>Itaim Bibi</Field><Tick i={0} x={404} y={160} />
    <Label x={28} y={214}>Pedido</Label><Field x={28} y={238} w={414} focus={!dup && typing(t, 'pedido')}>{ped}{!dup && typing(t, 'pedido') && <Caret t={t} />}</Field><Tick i={1} x={404} y={248} />
    {dup && <Abs x={28} y={302} w={414} h={62} style={{ borderRadius: 12, background: ui.amberL, border: '1.5px solid #F1C27A', display: 'flex', alignItems: 'center', padding: '0 12px 0 16px', boxSizing: 'border-box' }}>
      <svg width="18" height="18" viewBox="0 0 18 18" style={{ marginRight: 10, flex: 'none' }}><path d="M9 2l7.5 13H1.5z" fill="none" stroke={ui.amber} strokeWidth="1.6" strokeLinejoin="round" /><path d="M9 7v3.6M9 12.6v.1" stroke={ui.amber} strokeWidth="1.8" strokeLinecap="round" /></svg>
      <span style={{ ...F(13.5, 600), color: '#7A5210', flex: 1, lineHeight: 1.3 }}>Este pedido já tem um registro na Caixinha.</span>
      <span style={{ ...F(13.5, 700), color: ui.text, background: '#fff', border: `1.5px solid ${ui.line}`, borderRadius: 10, padding: '8px 12px', flex: 'none' }}>Ver registro</span></Abs>}
    <Label x={28} y={302 + fy} w={200}>Valor recebido em espécie</Label><Field x={28} y={328 + fy} w={200} prefix="R$" bold focus={!dup && typing(t, 'valor')}>{val}{!dup && typing(t, 'valor') && <Caret t={t} />}</Field><Tick i={2} x={190} y={338} />
    <Label x={242} y={302 + fy} w={200}>Data do pagamento</Label><Field x={242} y={328 + fy} w={200} cal>18/12/2026</Field><Tick i={3} x={404} y={338} />
    <Label x={28} y={418 + fy}>Observação (opcional)</Label><Field x={28} y={442 + fy} w={414} h={86} multi focus={!dup && typing(t, 'obs')}>{obs}{!dup && typing(t, 'obs') && <Caret t={t} />}</Field>
    <Abs x={150} y={560 + fy} w={70} style={{ ...F(15, 600), color: ui.sub, textAlign: 'center' }}>Voltar</Abs>
    <Btn x={242} y={548 + fy} w={200} press={dup ? 0 : Math.exp(-Math.pow((t - K.s6click) / .08, 2))}>
      {load ? <svg width="20" height="20" viewBox="0 0 20 20" style={{ transform: `rotate(${t * 720}deg)` }}><circle cx="10" cy="10" r="7.5" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="2.2" /><path d="M10 2.5a7.5 7.5 0 0 1 7.5 7.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>
        : done ? <><svg width="16" height="16" viewBox="0 0 16 16" style={{ marginRight: 8 }}><path d="M3.5 8.4l3 3 6-6.4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>Registrado</> : 'Registrar recebimento'}</Btn>
  </div>; };
const ListPage = () => { const cols = [24, 150, 290, 430, 570, 780, 920];
  return <>
    <Abs x={260} y={64} w={700} style={{ ...F(30, 700), color: ui.text }}>Caixinha da Loja</Abs>
    <Abs x={260} y={108} w={800} style={{ ...F(15, 600), color: ui.muted }}>Registre o dinheiro recebido. O Financeiro confirma quando o depósito entrar na conta.</Abs>
    <Btn x={1160} y={66} w={240} h={46}>+&nbsp;&nbsp;Registrar recebimento</Btn>
    {[['Aguardando depósito', 'R$ 2.000,00', '1 lançamento', ui.amber, 260], ['Confirmado no mês', 'R$ 2.600,00', '1 depósito', ui.green, 840]].map(([l, v, s, c, x]) =>
      <Abs key={l} x={x} y={160} w={560} h={120} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}` }}>
        <Abs x={24} y={22} w={400} style={{ ...F(14, 600), color: ui.sub }}><Dot c={c} />{l}</Abs>
        <Abs x={24} y={46} w={400} style={{ ...F(30, 700), color: ui.text }}>{v}</Abs>
        <Abs x={24} y={88} w={400} style={{ ...F(13, 600), color: ui.muted }}>{s}</Abs></Abs>)}
    <Abs x={260} y={306} w={1140} h={200} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}`, overflow: 'hidden' }}>
      {['PEDIDO', 'VALOR', 'DATA DO PEDIDO', 'PAGAMENTO', 'SITUAÇÃO', 'PREVISÃO', 'DEPOSITADO EM'].map((h, i) => <Abs key={h} x={cols[i]} y={18} w={200} style={{ ...F(12, 600), color: ui.muted, letterSpacing: '.06em' }}>{h}</Abs>)}
      <div style={{ position: 'absolute', left: 0, top: 52, width: 1140, height: 1, background: ui.line }} />
      {[[52, '#39215', 'R$ 2.000,00', '27/11/2026', '13/12/2026', 'agu', '19/12/2026', ''], [128, '#38884', 'R$ 2.600,00', '27/11/2026', '06/12/2026', 'ok', '19/12/2026', '09/12/2026']].map(([y, p, v, d1, d2, st, pv, dp]) => <div key={p}>
        <Abs x={cols[0]} y={y + 26} w={120} style={{ ...F(15, 600), color: ui.sub }}>{p}</Abs>
        <Abs x={cols[1]} y={y + 26} w={120} style={{ ...F(15, 700), color: ui.text }}>{v}</Abs>
        <Abs x={cols[2]} y={y + 26} w={120} style={{ ...F(15, 600), color: ui.sub }}>{d1}</Abs>
        <Abs x={cols[3]} y={y + 26} w={120} style={{ ...F(15, 600), color: ui.sub }}>{d2}</Abs>
        <Abs x={cols[4]} y={y + (st === 'agu' ? 18 : 26)} w={200} style={{ ...F(14, 600), color: st === 'agu' ? ui.amber : ui.green }}>{st === 'agu' ? <><Dot c={ui.amber} />Aguardando depósito<div style={{ ...F(12, 600), color: ui.muted, marginTop: 4, marginLeft: 16 }}>há 5 dias</div></> : <><Check />Tudo certo</>}</Abs>
        <Abs x={cols[5]} y={y + 26} w={120} style={{ ...F(15, 600), color: ui.sub }}>{pv}</Abs>
        <Abs x={cols[6]} y={y + 26} w={120} style={{ ...F(15, 600), color: ui.sub }}>{dp}</Abs>
        <Abs x={1100} y={y + 22} w={20} style={{ ...F(20, 600), color: ui.muted }}>›</Abs>
        {y === 52 && <div style={{ position: 'absolute', left: 0, top: 128, width: 1140, height: 1, background: ui.line }} />}</div>)}
    </Abs>
  </>; };
const INFO = [['Loja', 'Itaim Bibi'], ['Pedido', '#39215'], ['Data do pedido', '27/11/2026'], ['Data do pagamento', '13/12/2026'], ['Registrado por', 'Kevin Almeida', '13/12/2026 às 14:40'],
  ['Observação', 'Cliente pagou a entrada em dinheiro.'], ['Previsão do depósito', '19/12/2026'], ['Data do depósito realizado', 'Ainda não depositado']];
const Detail = ({ fin, t }) => { let y = 0; const rows = INFO.map(([l, v, s]) => { const h = s || v.length > 22 ? 58 : 46; const r = { l, v, s, y, h }; y += h; return r; });
  return <>
    <Abs x={28} y={28} w={300} style={{ ...F(15, 600), color: ui.sub }}>Pedido #39215</Abs>
    <Abs x={404} y={24} w={24} h={24} style={{ borderRadius: 12, border: `1.5px solid ${ui.sub}`, ...F(14, 700), color: ui.sub, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</Abs>
    <Abs x={28} y={50} w={380} style={{ ...F(32, 700), color: ui.text }}>R$ 2.000,00</Abs>
    <Abs x={28} y={104} w={300} style={{ ...F(14, 600), color: ui.amber }}><Dot c={ui.amber} />Aguardando depósito</Abs>
    <Abs x={28} y={140} w={388} h={y + 8} style={{ borderRadius: 16, border: `1px solid ${ui.line}`, background: '#fff' }}>
      {rows.map((r, i) => <div key={r.l}>
        <Abs x={16} y={r.y + 14} w={190} style={{ ...F(14, 600), color: ui.sub }}>{r.l}</Abs>
        <Abs x={190} y={r.y + 14} w={182} style={{ ...F(14, 600), color: ui.text, textAlign: 'right', lineHeight: 1.3 }}>{r.v}{r.s && <div style={{ ...F(12, 600), color: ui.muted }}>{r.s}</div>}</Abs>
        {i < rows.length - 1 && <div style={{ position: 'absolute', left: 16, top: r.y + r.h, width: 356, height: 1, background: ui.line }} />}</div>)}
    </Abs>
    {!fin ? <>
      <Abs x={28} y={566} w={388} h={56} style={{ borderRadius: 12, background: ui.soft, padding: '10px 14px', boxSizing: 'border-box', ...F(12.5, 600), color: ui.sub, lineHeight: 1.4 }}>Depois que o dinheiro for depositado na conta da empresa, o Financeiro confirma por aqui.</Abs>
      <Btn x={28} y={640} w={180} h={44} dark={false} press={Math.exp(-Math.pow((t - K.s8corr) / .08, 2))}>Corrigir</Btn>
      <Abs x={232} y={652} w={180} style={{ ...F(14, 600), color: ui.red, textAlign: 'center' }}>Cancelar lançamento</Abs>
    </> : <Abs x={28} y={566} w={388} h={250} style={{ borderRadius: 16, border: `1px solid ${ui.line}`, background: '#fff' }}>
      <Abs x={18} y={18} w={300} style={{ ...F(15, 700), color: ui.text }}>Confirmar depósito</Abs>
      <Abs x={18} y={42} w={360} style={{ ...F(12.5, 600), color: ui.sub }}>A baixa vale para o valor integral, R$ 2.000,00.</Abs>
      <Abs x={18} y={72} w={300} style={{ ...F(13, 600), color: ui.sub }}>Data do depósito na conta</Abs>
      <Field x={18} y={92} w={352} h={42} cal focus={t > K.sfdata && t < K.sfdata + 1.5}>18/12/2026</Field>
      <Abs x={18} y={144} w={300} style={{ ...F(13, 600), color: ui.sub }}>Observação do Financeiro (opcional)</Abs>
      <Field x={18} y={164} w={352} h={34} multi>{''}</Field>
      <Abs x={60} y={216} w={100} style={{ ...F(14, 600), color: ui.sub, textAlign: 'center' }}>Voltar</Abs>
      <Btn x={210} y={206} w={160} h={36} press={Math.exp(-Math.pow((t - K.sfdata - 1.6) / .08, 2))} style={{ ...F(13.5, 700) }}>Confirmar depósito</Btn>
    </Abs>}
    {(() => { const hy = fin ? 838 : 708; return <>
      <Abs x={28} y={hy} w={200} style={{ ...F(12, 600), color: ui.muted, letterSpacing: '.08em' }}>HISTÓRICO</Abs>
      <div style={{ position: 'absolute', left: 33, top: hy + 30, width: 1.5, height: 104, background: ui.line }} />
      {[['Recebimento registrado', 'Kevin Almeida, 13/12/2026 às 14:40'], ['Lançamento corrigido', 'Kevin Almeida, 13/12/2026 às 17:04', 'Valor: de R$ 1.900,00 para R$ 2.000,00', 'Motivo: Valor digitado errado']].map((it, i) =>
        <Abs key={i} x={28} y={hy + 26 + i * 50} w={380}><Dot c="#C5CAD2" s={10} /><span style={{ ...F(14, 600), color: ui.text }}>{it[0]}</span>
          {it.slice(1).map((s, j) => <div key={j} style={{ ...F(12, 600), color: ui.muted, marginLeft: 18, marginTop: 3 }}>{s}</div>)}</Abs>)}
    </>; })()}
  </>; };
const Drawer = ({ t, k }) => <div style={{ position: 'absolute', left: 1000, top: 0, width: 440, height: 900, background: '#FCFCFD', borderLeft: `1px solid ${ui.line}`, boxShadow: '-30px 0 80px rgba(20,27,38,.16)', transform: `translateX(${(1 - k) * 120}px)`, opacity: clamp(k * 1.5) }}><Detail t={t} /></div>;
const CorrModal = ({ t, k }) => { const mot = typed(t, 'motivo'), on = typing(t, 'motivo');
  return <div style={{ position: 'absolute', left: 485, top: 40, width: 470, height: 708, borderRadius: 20, background: '#FCFCFD', boxShadow: '0 40px 90px rgba(20,27,38,.28), 0 0 0 1px rgba(20,27,38,.06)', opacity: k, transform: `translateY(${(1 - k) * 22}px) scale(${.965 + .035 * k})` }}>
    <Abs x={28} y={28} w={380} style={{ ...F(24, 700), color: ui.text }}>Corrigir lançamento</Abs><Abs x={426} y={26} w={20} style={{ ...F(22, 600), color: ui.muted }}>×</Abs>
    <Abs x={28} y={64} w={420} style={{ ...F(14.5, 600), color: ui.muted }}>A correção fica no histórico, com seu nome e o motivo.</Abs>
    <Label x={28} y={104}>Loja</Label><Field x={28} y={128} w={414} dis>Itaim Bibi</Field>
    <Label x={28} y={192}>Pedido</Label><Field x={28} y={216} w={414}>39215</Field>
    <Label x={28} y={280} w={200}>Valor recebido em espécie</Label><Field x={28} y={306} w={200} prefix="R$" bold>2.000,00</Field>
    <Label x={242} y={280} w={200}>Data do pagamento</Label><Field x={242} y={306} w={200} cal>13/12/2026</Field>
    <Label x={28} y={396}>Observação (opcional)</Label><Field x={28} y={420} w={414} h={70} multi>Cliente pagou a entrada em dinheiro.</Field>
    <Label x={28} y={506}>Motivo da correção</Label><Field x={28} y={530} w={414} h={80} multi focus={on}>{mot}{on && <Caret t={t} />}</Field>
    <Abs x={190} y={648} w={70} style={{ ...F(15, 600), color: ui.sub, textAlign: 'center' }}>Voltar</Abs><Btn x={282} y={636} w={160}>Salvar correção</Btn>
  </div>; };
const FinPanel = ({ t }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 460, height: 1010, borderRadius: 22, background: '#FCFCFD', boxShadow: '0 60px 140px rgba(20,27,38,.22), 0 16px 40px rgba(20,27,38,.12), 0 0 0 1px rgba(20,27,38,.06)' }}><Detail fin t={t} /></div>;

// destaque coral no campo explicado
const Ring = ({ t, a, b, r }) => { const k = env(t, a, b, .35, .3); if (k <= 0) return null; const [x, y, w, h] = R[r], p = .5 + .5 * Math.sin((t - a) * 5), g = 8;
  return <div style={{ position: 'absolute', left: x - g, top: y - g, width: w + 2 * g, height: h + 2 * g, borderRadius: 16, border: `3px solid ${C.coral}`, boxShadow: `0 0 ${18 + 10 * p}px rgba(228,121,111,${.45 * k}), inset 0 0 0 1px rgba(255,255,255,.6)`, opacity: k, transform: `scale(${1.08 - .08 * eo5(pr(t, a, .45))})`, pointerEvents: 'none' }} />; };
const Cursor = ({ t, z }) => <>{CUR.map((c, i) => { if (t < c.a || t > c.b) return null; const o = env(t, c.a, c.b, .3, .3);
  let [, x, y] = c.pts[0]; for (const [tk, px, py] of c.pts.slice(1)) { const p = eio(pr(t, c.a + .15, tk - c.a - .15)); x = lerp(x, px, p); y = lerp(y, py, p); }
  const clk = c.clicks.find(tc => t >= tc && t < tc + .5), cp = clk ? pr(t, clk, .5) : 0, s = 1 / z, press = c.clicks.some(tc => Math.abs(t - tc) < .09) ? .86 : 1;
  return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `scale(${s})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
    {clk && <div style={{ position: 'absolute', left: -30, top: -30, width: 60, height: 60, borderRadius: 30, border: `3px solid ${C.coral}`, opacity: 1 - cp, transform: `scale(${.3 + 1.2 * eo(cp)})` }} />}
    <svg width="34" height="40" viewBox="0 0 34 40" style={{ position: 'absolute', left: -4, top: -3, transform: `scale(${press})`, transformOrigin: '4px 3px', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.28))' }}>
      <path d="M5 3 L5 31 L12 24.5 L17 36 L22 33.8 L17 22.5 L26.5 22.5 Z" fill="#fff" stroke="#15171A" strokeWidth="2" strokeLinejoin="round" /></svg></div>; })}</>;

// ---------- palco das telas ----------
const Screen = ({ name, t }) => {
  if (name === 'fin') return <FinPanel t={t} />;
  if (name === 'list') { const dk = t >= K.s7nao + .1 && t < K.s8corr + .35 ? eo5(pr(t, K.s7nao + .1, .55)) * (1 - pr(t, K.s8corr + .15, .2)) : 0, ck = t >= K.s8corr + .15 ? eo5(pr(t, K.s8corr + .15, .5)) : 0;
    return <AppWindow><ListPage />{(dk > 0 || ck > 0) && <div style={{ position: 'absolute', inset: 0, background: `rgba(20,27,38,${.22 * Math.max(dk, ck)})` }} />}{dk > 0 && <Drawer t={t} k={dk} />}{ck > 0 && <CorrModal t={t} k={ck} />}</AppWindow>; }
  const dup = t >= K.s8aviso - .5, rk = dup ? 1 : t >= K.s2click + .15 && t < 73.5 ? eo5(pr(t, K.s2click + .15, .5)) : 0;
  return <AppWindow><DashPage />{rk > 0 && <><div style={{ position: 'absolute', inset: 0, background: `rgba(20,27,38,${.26 * rk})` }} /><RegModal t={t} k={rk} dup={dup} /></>}
    {/* aviso de recebimento registrado */}
    {!dup && t >= K.s6agu - .2 && t < 73.5 && (() => { const k = eo5(pr(t, K.s6agu - .2, .5)), k2 = eo5(pr(t, K.s6pend - .1, .5));
      return <Abs x={520} y={22 - (1 - k) * 30} w={400} h={56} style={{ opacity: k, borderRadius: 16, background: '#fff', boxShadow: '0 18px 40px rgba(20,27,38,.2), 0 0 0 1px rgba(20,27,38,.06)', display: 'flex', alignItems: 'center', padding: '0 18px', boxSizing: 'border-box', gap: 10 }}>
        <Check s={20} /><span style={{ ...F(16, 700), color: ui.text, flex: 1 }}>Recebimento registrado</span>
        <span style={{ ...F(12.5, 700), color: ui.amber, background: ui.amberL, borderRadius: 20, padding: '6px 10px', opacity: k2, transform: `scale(${.8 + .2 * backO(k2)})` }}><Dot c={ui.amber} s={7} />Aguardando depósito</span></Abs>; })()}
  </AppWindow>;
};
const UIStage = ({ t }) => { const cam = camAt(t); let cur = 0; for (let i = 0; i < BASES.length; i++) if (t >= BASES[i][0]) cur = i;
  const prev = cur > 0 && t < BASES[cur][0] + .3 ? cur - 1 : -1, xf = prev >= 0 ? eio(pr(t, BASES[cur][0], .3)) : 1;
  const wb = Math.max(0, ...WHIPS.map(w => 1 - Math.abs(t - w) / .3));
  return <AbsoluteFill style={{ perspective: '2600px', perspectiveOrigin: `${SX}px ${SY}px` }}>
    <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${SX}px, ${SY + Math.sin(t * .5) * 4}px) rotateY(${cam.ry}deg) rotateX(${cam.rx}deg) scale(${cam.z}) translate(${-cam.cx}px, ${-cam.cy}px)`, filter: wb > .02 ? `blur(${wb * 10}px)` : 'none' }}>
      {prev >= 0 && <div style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - xf }}><Screen name={BASES[prev][1]} t={t} /></div>}
      <div style={{ position: 'absolute', left: 0, top: 0, opacity: xf }}><Screen name={BASES[cur][1]} t={t} /></div>
      {RINGS.map(([a, b, r], i) => <Ring key={i} t={t} a={a} b={b} r={r} />)}
      <Cursor t={t} z={cam.z} />
    </div></AbsoluteFill>; };

// ---------- coluna de texto (a frase curta de cada passo) ----------
const Words = ({ t, t0, text, size, color = C.navy, w = 700 }) => { const ws = text.split(' ');
  return <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: size * .26 }}>{ws.map((x, i) => { const k = eo5(pr(t, t0 + i * .05, .65));
    return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * .14, marginBottom: -size * .14 }}><span style={{ display: 'inline-block', ...F(size, w), color, letterSpacing: '-.02em', lineHeight: 1.08, transform: `translateY(${(1 - k) * 135}%)` }}>{x}</span></span>; })}</div>; };
const Icon = ({ k }) => { const m = { check: [ui.green, 'M5 10.5l3.4 3.4L15 7'], x: [C.coral, 'M6 6l8 8M14 6l-8 8'], bell: [C.blue, 'M10 3a4.5 4.5 0 0 0-4.5 4.5V11L4 13.5h12L14.5 11V7.5A4.5 4.5 0 0 0 10 3zM8.3 15.5a1.8 1.8 0 0 0 3.4 0'], dot: [C.blue, null], info: [C.blue, 'M10 9v5M10 6.3v.1'] }[k] || [C.blue, null];
  return <svg width="30" height="30" viewBox="0 0 20 20" style={{ flex: 'none', marginRight: 14 }}><circle cx="10" cy="10" r="9.2" fill={m[0]} opacity=".13" />{m[1] ? <path d={m[1]} fill="none" stroke={m[0]} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /> : <circle cx="10" cy="10" r="3.4" fill={m[0]} />}</svg>; };
const Callout = ({ t, t0, text, icon = 'dot', strong }) => { const k = eo5(pr(t, t0, .6));
  return <div style={{ display: 'flex', alignItems: 'center', marginTop: 18, opacity: k, transform: `translateX(${(1 - k) * -24}px)` }}><Icon k={icon} /><span style={{ ...F(27, strong ? 700 : 600), color: strong ? C.coralD : C.blueD, lineHeight: 1.25 }}>{text}</span></div>; };
const Pill = ({ t, t0, children, bg = '#fff', fg = C.navy, bd = ui.line }) => { const k = backO(pr(t, t0, .5));
  return <span style={{ display: 'inline-flex', alignItems: 'center', ...F(23, 700), color: fg, background: bg, border: `1.5px solid ${bd}`, borderRadius: 40, padding: '10px 20px', marginRight: 12, marginTop: 12, transform: `scale(${clamp(k, 0, 1.2)})`, opacity: clamp(pr(t, t0, .25)), boxShadow: '0 8px 20px rgba(20,27,38,.08)' }}>{children}</span>; };
const Col = ({ t, a, b, eye, lines, size = 64, children }) => { if (t < a - .05 || t > b + .05) return null; const ko = ei(pr(t, b - .35, .35));
  return <div style={{ position: 'absolute', left: 120, top: 0, width: 660, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: 1 - ko, transform: `translateX(${-ko * 40}px) scale(${1 + .04 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
    <div style={{ ...F(21, 700), color: C.coral, letterSpacing: '.2em', textTransform: 'uppercase', marginBottom: 22, opacity: eo(pr(t, a, .5)) }}>{eye}</div>
    {lines.map(([tt, s], i) => <Words key={i} t={t} t0={tt ?? a + .1 + i * .12} text={s} size={size} />)}
    <div style={{ marginTop: 18 }}>{children}</div></div>; };
// exemplo: compra de R$ 1.500,00, R$ 600,00 em dinheiro
const Example = ({ t }) => { const k1 = eo5(pr(t, K.s4mil - .2, .6)), sp = eio(pr(t, K.s4seis, .9)), k3 = pr(t, K.s4reg, .55), st = eo(pr(t, K.s4nao, .5)); const W = 600;
  return <div style={{ marginTop: 26, width: W, opacity: k1, transform: `translateY(${(1 - k1) * 20}px)` }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', ...F(26, 700), color: C.navy }}><span>Compra</span>
      <span style={{ position: 'relative' }}>R$ 1.500,00<span style={{ position: 'absolute', left: -6, right: -6, top: '52%', height: 4, borderRadius: 2, background: C.coral, transform: `scaleX(${st})`, transformOrigin: '0 50%' }} /></span></div>
    <div style={{ position: 'relative', height: 22, marginTop: 14, borderRadius: 11, background: '#D3DAE5', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, height: 22, width: `${40 * sp}%`, background: `linear-gradient(90deg, ${C.coral}, #EE9A90)`, borderRadius: 11 }} />
      {sp > 0 && <div style={{ position: 'absolute', left: `${40 * sp}%`, top: 0, width: 4, height: 22, background: '#F4F6FA' }} />}</div>
    <div style={{ display: 'flex', marginTop: 12, opacity: sp }}>
      <div style={{ width: '40%' }}><div style={{ ...F(18, 600), color: C.coralD }}>Dinheiro</div><div style={{ ...F(26, 700), color: C.coralD }}>R$ 600,00</div></div>
      <div style={{ width: '60%', textAlign: 'right' }}><div style={{ ...F(18, 600), color: '#8A93A3' }}>Outro meio</div><div style={{ ...F(26, 700), color: '#8A93A3' }}>R$ 900,00</div></div></div>
    <div style={{ opacity: k3 > 0 ? 1 : 0, display: 'inline-flex', alignItems: 'center', marginTop: 26, background: C.coral, color: '#fff', ...F(30, 700), borderRadius: 50, padding: '14px 28px', transform: `scale(${backO(k3)})`, transformOrigin: '0 50%', boxShadow: '0 14px 34px rgba(228,121,111,.4)' }}>
      <svg width="26" height="26" viewBox="0 0 20 20" style={{ marginRight: 12 }}><path d="M4.5 10.5l3.6 3.6L15.5 6.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>Registre R$ 600,00</div>
  </div>; };
const DATES = [['Data do pedido', 'dia da compra'], ['Data do pagamento', 'dia em que a loja recebeu o dinheiro'], ['Previsão do depósito', 'dia planejado, informado pelo Financeiro'], ['Data do depósito realizado', 'dia em que o dinheiro entrou na conta']];
const Dates = ({ t }) => { const act = t < K.sfprev ? -1 : t < K.sfint ? 2 : t < K.sfcorr ? 3 : -1;
  return <div style={{ marginTop: 22 }}>{DATES.map(([a, b], i) => { const k = eo5(pr(t, LS.sf - .2 + i * .25, .6)), on = act === i;
    return <div key={a} style={{ display: 'flex', alignItems: 'center', marginTop: 12, padding: '14px 18px', borderRadius: 18, background: on ? '#fff' : 'rgba(255,255,255,0)', boxShadow: on ? '0 16px 36px rgba(20,27,38,.12)' : 'none', border: `1.5px solid ${on ? C.coral : 'rgba(0,0,0,0)'}`, opacity: k * (act < 0 || on ? 1 : .5), transform: `translateX(${(1 - k) * -24}px) scale(${on ? 1.03 : 1})`, transformOrigin: '0 50%' }}>
      <div style={{ width: 46, height: 46, borderRadius: 14, background: on ? C.coral : C.blueL, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 16, flex: 'none' }}>
        <svg width="24" height="24" viewBox="0 0 16 16"><rect x="1.5" y="3" width="13" height="11.5" rx="2" fill="none" stroke={on ? '#fff' : C.blue} strokeWidth="1.4" /><path d="M1.5 6.5h13M5 1.5v3M11 1.5v3" stroke={on ? '#fff' : C.blue} strokeWidth="1.4" /></svg></div>
      <div><div style={{ ...F(25, 700), color: C.navy }}>{a}</div><div style={{ ...F(19, 600), color: '#6B7688', marginTop: 2 }}>{b}</div></div></div>; })}</div>; };
const Roles = ({ t }) => <div style={{ marginTop: 16 }}>{[[K.s7resp, 'Líder da loja', 'Registra e faz o depósito na conta da empresa', C.coral, 'M3 8.5L10 3l7 5.5V17H3z M8 17v-5h4v5'], [K.s7fin, 'Financeiro', 'Verifica e confirma o depósito', C.blue, 'M5 10.5l3.4 3.4L15 7']].map(([t0, a, b, c, d]) => {
  const k = eo5(pr(t, t0 - .1, .6));
  return <div key={a} style={{ display: 'flex', alignItems: 'center', marginTop: 16, width: 620, padding: '18px 22px', boxSizing: 'border-box', borderRadius: 20, background: '#fff', boxShadow: '0 16px 36px rgba(20,27,38,.10)', borderLeft: `7px solid ${c}`, opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}>
    <div style={{ width: 54, height: 54, borderRadius: 16, background: c, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 18, flex: 'none' }}>
      <svg width="28" height="28" viewBox="0 0 20 20"><path d={d} fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
    <div><div style={{ ...F(28, 700), color: C.navy }}>{a}</div><div style={{ ...F(21, 600), color: '#5F6B7E', marginTop: 3 }}>{b}</div></div></div>; })}</div>;
const Flow = ({ t }) => { const k1 = eo5(pr(t, K.s7agu, .6)), k2 = eo5(pr(t, K.s7conf - .3, .7));
  return <div style={{ display: 'flex', alignItems: 'center', marginTop: 26, opacity: k1 }}>
    <span style={{ ...F(24, 700), color: ui.amber, background: ui.amberL, borderRadius: 40, padding: '12px 20px', whiteSpace: 'nowrap' }}><Dot c={ui.amber} s={10} />Aguardando depósito</span>
    <svg width="60" height="24" viewBox="0 0 60 24" style={{ margin: '0 10px', opacity: k2 }}><path d={`M4 12h${44 * k2}`} stroke={C.blue} strokeWidth="2.5" strokeLinecap="round" /><path d="M42 5l8 7-8 7" fill="none" stroke={C.blue} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity={k2} /></svg>
    <span style={{ ...F(24, 700), color: ui.green, background: ui.greenL, borderRadius: 40, padding: '12px 20px', whiteSpace: 'nowrap', opacity: k2, transform: `scale(${.8 + .2 * backO(k2)})` }}><Check s={20} />Depósito confirmado</span></div>; };
const Twice = ({ t }) => { const k = pr(t, K.s8nao - .1, .5);
  return <div style={{ display: 'flex', alignItems: 'center', marginTop: 28, opacity: clamp(k * 2) }}>
    <div style={{ position: 'relative', width: 76, height: 76, borderRadius: 22, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(34, 700), color: '#fff', transform: `scale(${backO(k)})`, boxShadow: '0 14px 30px rgba(228,121,111,.4)' }}>2x
      <div style={{ position: 'absolute', left: 10, top: 36, width: 56, height: 5, borderRadius: 3, background: '#fff', transform: `rotate(-35deg) scaleX(${eo(pr(t, K.s8nao + .3, .4))})` }} /></div>
    <span style={{ ...F(30, 700), color: C.coralD, marginLeft: 20 }}>Registre uma vez só.</span></div>; };
const LeftCols = ({ t }) => <>
  <Col t={t} a={7.2} b={16.25} eye="Caixinha da Loja" lines={[[null, 'Recebeu em dinheiro?'], [null, 'Registre na Caixinha.']]}>
    <Callout t={t} t0={K.s1acomp} text="Você acompanha o valor recebido" icon="check" /><Callout t={t} t0={K.s1fin} text="O Financeiro confere o depósito" icon="bell" /></Col>
  <Col t={t} a={16.3} b={26.35} eye="Passo 1" lines={[[null, 'Clique em'], [null, 'Registrar recebimento.']]}>
    <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 8 }}><Pill t={t} t0={K.s2loja}>Loja</Pill><Pill t={t} t0={K.s2ped}>Pedido</Pill><Pill t={t} t0={K.s2val}>Valor em dinheiro</Pill><Pill t={t} t0={K.s2data}>Data do pagamento</Pill></div></Col>
  <Col t={t} a={26.4} b={36.95} eye="Passo 2" lines={[[null, 'Confira a loja'], [null, 'e o número do pedido.']]}>
    <Callout t={t} t0={K.s3sis} text="Apareceram data e total? Confira." icon="info" /><Callout t={t} t0={K.s3nao} text="Não encontrou? Revise o número." icon="x" strong /></Col>
  <Col t={t} a={39.2} b={50.4} eye="Passo 3" lines={[[null, 'Registre só'], [null, 'o dinheiro.']]}><Example t={t} /></Col>
  <Col t={t} a={50.45} b={61.5} eye="Passo 4" size={58} lines={[[null, 'Data do pagamento ='], [null, 'dia em que recebeu'], [null, 'o dinheiro.']]}>
    <Callout t={t} t0={K.s5hoje} text="O campo começa com a data de hoje" icon="info" /><Callout t={t} t0={K.s5dia} text="Informe o dia correto" icon="x" strong /><Callout t={t} t0={K.s5obs} text="Observação: opcional" icon="dot" /></Col>
  <Col t={t} a={61.55} b={72.05} eye="Passo 5" lines={[[61.7, 'Revise.'], [K.s6uma - .2, 'Registre uma vez.'], [K.s6agu - .2, 'Aguarde a confirmação.']]}>
    <Callout t={t} t0={K.s6not} text="O Financeiro é notificado" icon="bell" /></Col>
  <Col t={t} a={74.3} b={K.s7em - .05} eye="Atenção" size={60} lines={[[null, 'O depósito é'], [null, 'responsabilidade'], [null, 'do líder da loja.']]}><Roles t={t} /></Col>
  <Col t={t} a={K.s7em - .05} b={T(89.2)} eye="Passo 6" size={60} lines={[[null, 'O líder deposita.'], [null, 'Só o Financeiro'], [null, 'confirma o depósito.']]}>
    <Flow t={t} /><Callout t={t} t0={K.s7prev} text="Previsão não é confirmação" icon="x" strong /></Col>
  <Col t={t} a={T(89.3)} b={K.s8aviso + .15} eye="Passo 7" lines={[[null, 'Erro?'], [null, 'Corrija com motivo.']]}><Callout t={t} t0={K.s8mot} text="A correção fica no histórico" icon="check" /></Col>
  <Col t={t} a={K.s8aviso} b={T(104.1)} eye="Passo 7" size={58} lines={[[null, 'Aviso de duplicidade?'], [null, 'Confira o registro.']]}><Twice t={t} /></Col>
  <Col t={t} a={T(105.9)} b={T(122.45)} eye="Financeiro" size={58} lines={[[null, 'Quatro datas,'], [null, 'quatro significados.']]}><Callout t={t} t0={K.sfnao} text="Não faz o depósito: verifica e confirma" icon="check" strong /><Dates t={t} /></Col>
</>;

// ---------- mundo claro ----------
const LightWorld = ({ t }) => <AbsoluteFill style={{ background: '#EDF1F6', overflow: 'hidden' }}>
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 80% at ${22 + Math.sin(t * .1) * 4}% 30%, #FFFFFF 0%, rgba(255,255,255,0) 60%), radial-gradient(ellipse 60% 70% at 85% 85%, rgba(90,113,150,.22), rgba(90,113,150,0) 70%), radial-gradient(ellipse 40% 40% at 95% 10%, rgba(228,121,111,.12), rgba(228,121,111,0) 70%)` }} />
  <UIStage t={t} />
  <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(237,241,246,.99) 0%, rgba(237,241,246,.985) 38%, rgba(237,241,246,0) 47%)' }} />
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
const DarkTexts = ({ t }) => <>
  <At y={520}><DWords t={t} t0={1.5} t1={4.35} text="TREINAMENTO DOS LÍDERES" size={24} color={C.coral} ls=".24em" /></At>
  <At y={566}><DWords t={t} t0={1.7} t1={4.35} text="Caixinha da Loja" size={128} /></At>
  <At y={738}><DWords t={t} t0={2.5} t1={4.35} text="Recebeu em dinheiro? Registre por aqui." size={40} color={C.blueL} w={600} ls="0" /></At>
  {CH.map((c, i) => <div key={i}>
    <At y={548}><DWords t={t} t0={c.a + .45} t1={c.b - .75} text={c.eye.toUpperCase()} size={24} color={C.coral} ls=".24em" /></At>
    <At y={592}><DWords t={t} t0={c.a + .6} t1={c.b - .75} text={c.title} size={104} /></At></div>)}
  <At y={560}><div style={{ display: 'flex', justifyContent: 'center', gap: 32 }}>{[[K.s9a, 'Recebeu.'], [K.s9b, 'Registrou.'], [K.s9dep, 'Depositou.'], [K.s9c, 'Acompanhou.']].map(([t0, w], i) => {
    if (t < t0 - .1 || t > TEND + .05) return null; const k = eo5(pr(t, t0 - .1, .7)), ko = ei(pr(t, TEND - .4, .4));
    return <span key={w} style={{ ...F(74, 700), color: i === 2 ? C.coral : '#fff', letterSpacing: '-.02em', opacity: k * (1 - ko), transform: `translateY(${(1 - k) * 40}px) scale(${1 + .3 * ko})`, filter: `blur(${(1 - k) * 10 + ko * 14}px)` }}>{w}</span>; })}</div></At>
  <At y={730}><DWords t={t} t0={K.s9d} t1={TEND} text="Você deposita. O Financeiro verifica e confirma." size={36} color={C.blueL} w={600} ls="0" /></At>
</>;
// ícone 3D branco acetinado e moedas da abertura
function Env() { const { gl, scene } = useThree(); useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .55; }, [gl, scene]); return null; }
function coinTex(col) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 206, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 190px Zona'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('R$', 256, 270);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function buildModels(shape) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, sheen: .8, sheenRoughness: .5, sheenColor: '#cfdaf2', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 14, curveSegments: 32 }); g.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(g, mat)); icon.userData.w = 1.667 + .22;
  const coins = [['#E4796F', '#F09A90'], ['#5A7196', '#7C93B8'], ['#E9D9C6', '#C9A886']].map(([a, b]) => { const face = new THREE.MeshPhysicalMaterial({ map: coinTex(a), roughness: .35, clearcoat: .7, clearcoatRoughness: .25, sheen: .3 });
    const side = new THREE.MeshPhysicalMaterial({ color: b, roughness: .3, metalness: .2, clearcoat: .6 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .1, 72), [side, face, face]); return m; });
  return { icon, coins };
}
// o ícone: abertura (0–4,4), capítulos, voo até a câmera (vira janela) e fechamento com o logo
function iconState(t) {
  if (t < CH[0].b - 1.05) { const k = eo5(pr(t, .3, 2.6)), up = eio(pr(t, 1.2, 1.4)), ch = eio(pr(t, 4.0, 1.0));
    return { x: 960, y: lerp(540 - 200 * up, 330, ch), z: 0, w: lerp(lerp(360, 230, up), 200, ch), ry: -.6 * (1 - k) + Math.sin(t * .5) * .1, rx: .1, op: clamp(pr(t, .2, .6)), key: eo(pr(t, .2, 2.8)) }; }
  for (const c of CH) {
    if (c !== CH[0] && t >= c.a + .2 && t < c.b - 1.05) { const k = eo5(pr(t, c.a + .2, .8)); return { x: 960, y: 330 + 30 * (1 - k), z: -4 * (1 - k), w: 200, ry: (1 - k) * -1 + Math.sin(t * .5) * .1, rx: .1, op: k, key: 1 }; }
    if (t >= c.b - 1.05 && t < c.b - .5) { const p = pr(t, c.b - 1.05, .55), e = eio(p); return { x: 960, y: lerp(330, 540, e), z: 0, w: lerp(200, 300, e), ry: Math.PI * 2 * e, rx: .1 * (1 - e), op: 1, key: 1, still: 1 }; }
  }
  if (t >= T(123.0)) { const k = eo5(pr(t, 123.0, .9)), e = eio(pr(t, TEND, 1.2));
    return { x: 960, y: lerp(330, 400, e), z: -4 * (1 - k), w: lerp(210, 190, e), ry: (1 - k) * -1.2 + Math.sin(t * .6) * .1, rx: .1, op: k, key: 1 }; }
  return null;
}
function Scene3D({ t, m }) {
  const s = iconState(t), icon = m.icon;
  if (!s || s.op < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s.x), wy(s.y + (s.still ? 0 : Math.sin(t * 1.1) * 4)), s.z); icon.rotation.set(s.rx, s.ry, 0); icon.scale.setScalar(s.w * U / icon.userData.w); icon.children[0].material.opacity = s.op; }
  [[-640, 1.0, -2, .9], [660, 1.5, 1.2, 1.1], [-900, 2.1, -5.5, .8]].forEach(([x0, t0, z, sp], i) => { const c = m.coins[i], p = (t - t0) / 3.4;
    if (t > 4.6 || p < 0 || p > 1) { c.visible = false; return; } c.visible = true;
    c.position.set(wx(960 + x0 + Math.sin(p * 3 + i) * 40), wy(-180 + p * 1440 * sp), z); c.rotation.set(1.2 + p * 2.2 * (i % 2 ? 1 : -1), p * 1.4, .3 + p * 1.7); c.scale.setScalar(1.15); });
  const k = s ? s.key : 1, kx = -6 + 9 * k;
  return (<><Env /><ambientLight intensity={.12 + .1 * k} /><directionalLight position={[kx, 4, 7]} intensity={2.6 * k} /><directionalLight position={[-7, 3, -6]} intensity={3.2 * k} color={C.blueB} /><directionalLight position={[7, -3, -5]} intensity={1.6 * k} color="#B9C8EA" />
    <primitive object={icon} />{m.coins.map((c, i) => <primitive key={i} object={c} />)}</>);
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
