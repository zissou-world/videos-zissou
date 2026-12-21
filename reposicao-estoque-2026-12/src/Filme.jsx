import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import TM from './timing.json';
import r1 from './vo/r1.json';
import r2 from './vo/r2.json';
import r3 from './vo/r3.json';
import r4 from './vo/r4.json';
import r5 from './vo/r5.json';
import r6 from './vo/r6.json';
import r7 from './vo/r7.json';
import r8 from './vo/r8.json';
import r9 from './vo/r9.json';
import r10 from './vo/r10.json';
import r11 from './vo/r11.json';
import r12 from './vo/r12.json';
import r13 from './vo/r13.json';
import r14 from './vo/r14.json';

// "Reposição de estoque" (treinamento de líderes, roteiro v3, 16:9). Mundo escuro: abertura, capítulos e o resumo final, com o ícone 3D.
// Mundo claro: as telas do Painel do Líder recriadas em código, com os dados de exemplo do roteiro (loja Itaim). O ícone é a porta entre os dois.
const VO = { r1, r2, r3, r4, r5, r6, r7, r8, r9, r10, r11, r12, r13, r14 };
export const LS = TM.LS;
const dur = k => VO[k].character_end_times_seconds[VO[k].character_end_times_seconds.length - 1];
const cue = (k, ph, n = 1, end = false) => { let i = -1; for (let j = 0; j < n; j++) { i = VO[k].text.indexOf(ph, i + 1); if (i < 0) throw new Error(`cue ${k} ${ph}`); }
  return LS[k] + (end ? VO[k].character_end_times_seconds[i + ph.length - 1] : VO[k].character_start_times_seconds[i]); };
export const K = {
  r1painel: cue('r1', 'Tudo fica no Painel'), r1bot: cue('r1', 'no botão Reposição'), r1botE: cue('r1', 'no botão Reposição', 1, true), r1ped: cue('r1', 'pedir reposição'), r1acomp: cue('r1', 'acompanhar o pedido'), r1conf: cue('r1', 'confirmar quando'),
  r2tela: cue('r2', 'Esta é a tela'), r2data: cue('r2', 'a data do próximo'), r2hora: cue('r2', 'até que horas'), r2quad: cue('r2', 'Os quatro quadros'), r2ped: cue('r2', 'Para pedir produtos'), r2novaE: cue('r2', 'toque em Nova solicitação', 1, true),
  r3dig: cue('r3', 'Digite o nome'), r3lista: cue('r3', 'A lista mostra'), r3so: cue('r3', 'para você pedir só'), r3achou: cue('r3', 'Achou o produto'), r3addE: cue('r3', 'Toque em Adicionar', 1, true), r3rep: cue('r3', 'Repita para cada'),
  r4qtd: cue('r4', 'Agora informe'), r4obs: cue('r4', 'use Adicionar observação'), r4pri: cue('r4', 'escolha a prioridade'), r4urg: cue('r4', 'Use Urgente'), r4mot: cue('r4', 'escreva o motivo'),
  r5res: cue('r5', 'Confira o resumo'), r5envE: cue('r5', 'toque em Enviar solicitação', 1, true), r5num: cue('r5', 'O pedido recebe'), r5equipe: cue('r5', 'a equipe de reposição'), r5email: cue('r5', 'no painel e por e-mail'), r5nao: cue('r5', 'Você não precisa'),
  r6lista: cue('r6', 'O pedido aparece'), r6passa: cue('r6', 'Ele passa por análise'), r6prep: cue('r6', 'preparação'), r6env: cue('r6', 'e envio'), r6toque: cue('r6', 'Toque no pedido'), r6toqueE: cue('r6', 'Toque no pedido', 1, true),
  r6apr: cue('r6', 'quanto foi aprovado'), r6envi: cue('r6', 'quanto já foi enviado'), r6hist: cue('r6', 'o histórico completo'), r6parc: cue('r6', 'A aprovação pode'), r6mot: cue('r6', 'o motivo aparece'),
  r7env: cue('r7', 'Quando a equipe'), r7aviso: cue('r7', 'aparece este aviso'), r7chegou: cue('r7', 'Chegou?'), r7assim: cue('r7', 'Assim que a entrega'), r7confE: cue('r7', 'toque em Confirmar', 1, true),
  r8prod: cue('r8', 'Confira produto'), r8ordem: cue('r8', 'Em Chegaram em ordem'), r8certo: cue('r8', 'Se está tudo certo'), r8nao: cue('r8', 'Se a entrega não chegou'), r8chave: cue('r8', 'ligue a chave'),
  r9falt: cue('r9', 'Se faltou'), r9dim: cue('r9', 'diminua a quantidade'), r9perg: cue('r9', 'O sistema pergunta'), r9esc: cue('r9', 'Escolha a opção'), r9desc: cue('r9', 'descreva em poucas'), r9fotos: cue('r9', 'adicione fotos'),
  r9divE: cue('r9', 'toque em Confirmar com divergência', 1, true), r9eq: cue('r9', 'A equipe de reposição recebe'),
  r10gan: cue('r10', 'Para ganhar tempo'), r10sugE: cue('r10', 'use Sugestões de reposição', 1, true), r10olha: cue('r10', 'O sistema olha'), r10sug2: cue('r10', 'e sugere quanto'), r10aceita: cue('r10', 'Você aceita'), r10ajusta: cue('r10', 'ajusta'), r10fora: cue('r10', 'ou deixa de fora'),
  r10revE: cue('r10', 'toque em Revisar e solicitar', 1, true), r10env: cue('r10', 'confira e envie'),
  r11rec: cue('r11', 'Recapitulando'), r11peca: cue('r11', 'peça pelo Painel'), r11envie: cue('r11', 'envie,'), r11acomp: cue('r11', 'acompanhe pela lista'), r11conf: cue('r11', 'confirme quando'), r11sempre: cue('r11', 'Sempre confira'), r11reg: cue('r11', 'registre qualquer'), r11redis: cue('r11', 'sinalize para redistribuição'), r11com: cue('r11', 'Com isso'), r11bom: cue('r11', 'Bom trabalho'),
  r12contr: cue('r12', 'o caminho contrário'), r12nsai: cue('r12', 'um produto que não sai'), r12grande: cue('r12', 'um estoque grande demais'), r12outra: cue('r12', 'redistribuído para outra loja'),
  r12quadro: cue('r12', 'É neste quadro'), r12sinE: cue('r12', 'Toque em Sinalizar produto', 1, true),
  r13busq: cue('r13', 'Busque o produto'), r13toqE: cue('r13', 'toque nele', 1, true), r13mostra: cue('r13', 'O sistema mostra'), r13inf: cue('r13', 'Informe quantas podem sair'), r13deix: cue('r13', 'deixando na loja'),
  r13obs: cue('r13', 'Se quiser, explique'), r13sinE: cue('r13', 'toque em Sinalizar', 1, true), r13eq: cue('r13', 'A equipe de reposição'),
  r14lista: cue('r14', 'O produto fica na lista'), r14nao: cue('r14', 'Não envie nada'), r14quando: cue('r14', 'Quando a equipe'), r14saidas: cue('r14', 'em Saídas da sua loja'), r14volta: cue('r14', 'Se a loja voltar'),
  r14ret: cue('r14', 'toque em Retirar'), r14canc: cue('r14', 'a sinalização é cancelada'),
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
  { ...TM.CH[0], eye: 'Parte 1', title: 'Pedir reposição' },
  { ...TM.CH[1], eye: 'Parte 2', title: 'Acompanhar' },
  { ...TM.CH[2], eye: 'Parte 3', title: 'Receber e conferir' },
  { ...TM.CH[3], eye: 'Parte 4', title: 'Sugestões' },
  { ...TM.CH[4], eye: 'Parte 5', title: 'Redistribuir' },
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


// ---------- linha do tempo da tela (dados de exemplo do roteiro: loja Itaim, líder Ana Lima) ----------
const H = 1250, X0 = 260, MX = 660, MY = 60, MW = 600;
const EV = {
  tabRep: K.r1botE,                      // toca em Reposição
  nova: K.r2novaE,                       // abre Nova solicitação
  add1: K.r3addE + .1, add2: K.r3rep + 1.75,
  plus0: K.r4qtd + 1.2,                  // + até 10
  urg: K.r4urg + .25,
  send: K.r5envE,
  prep: K.r6prep, ship: K.r6env + .2,
  det: K.r6toqueE + .05,
  conf: K.r7confE,
  minus: K.r9dim + .55, div: K.r9perg, av: K.r9esc + .35, foto: K.r9fotos + .25, divOk: K.r9divE,
  sug: K.r10sugE, adj: K.r10ajusta + .15, rev: K.r10revE,
  sin: K.r12sinE, pick: K.r13toqE + .05, plus1: K.r13inf + .6, sinOk: K.r13sinE, sinClose: LS.r14 - .5,   // Parte 5: sinalizar produto parado
};
const TYPE = { q1: [K.r3dig + .35, 'travesseiro', 13], q2: [K.r3rep + .35, 'lençol 400', 14], mot: [K.r4mot + .25, 'Vitrine da campanha está vazia', 20], div: [K.r9desc + .2, 'Embalagem rasgada e produto manchado', 22],
  q3: [K.r13busq + .35, 'almofada', 12], obs3: [K.r13obs + .45, 'Cor que não gira nesta loja', 20] };
const typed = (t, key) => { const [t0, s, cps] = TYPE[key]; return t < t0 ? '' : s.slice(0, Math.floor((t - t0) * cps) + 1); };
const typing = (t, key) => { const [t0, s, cps] = TYPE[key]; return t >= t0 - .3 && t < t0 + s.length / cps + .3; };
const tap = (t, tc) => Math.exp(-Math.pow((t - tc) / .09, 2));
const pop = (t, tc) => tc == null ? 0 : Math.exp(-Math.pow((t - tc - .12) / .16, 2));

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
  trash: 'M4 5.5h12 M8 5.5V3.8h4v1.7 M5.5 5.5l.8 11h7.4l.8-11 M8.5 8.5v5.5 M11.5 8.5v5.5',
  info: 'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M10 9v4.5 M10 6.4v.1',
};
let ICON_PATH = null;
const IconMark = ({ s = 26, c = C.blue }) => ICON_PATH ? <svg width={s} height={s * ICON_PATH.ar} viewBox={ICON_PATH.vb}><path d={ICON_PATH.d} fill={c} /></svg> : null;
const AppWindow = ({ children, h = H, menu }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: h, borderRadius: 22, background: '#FBFBFC', overflow: 'hidden', boxShadow: '0 60px 140px rgba(20,27,38,.22), 0 16px 40px rgba(20,27,38,.12), 0 0 0 1px rgba(20,27,38,.06)' }}>
  <div style={{ position: 'absolute', left: 0, top: 0, width: 220, height: h, background: '#F3F5F8', borderRight: `1px solid ${ui.line}` }}>
    <div style={{ position: 'absolute', left: 28, top: 30 }}><IconMark s={34} /></div>
    {menu == null ? [0, 1, 2, 3, 4, 5].map(i => <div key={i} style={{ position: 'absolute', left: 28, top: 104 + i * 44, width: i === 2 ? 140 : 110 - (i % 3) * 14, height: 12, borderRadius: 6, background: i === 2 ? '#D9DFE8' : '#E4E8EE' }} />)
      : MENU.map(([l, ic], i) => <div key={l} style={{ position: 'absolute', left: 16, top: 100 + i * 48, width: 188, height: 40, borderRadius: 10, background: i === menu ? '#fff' : 'transparent', boxShadow: i === menu ? '0 1px 4px rgba(20,27,38,.1)' : 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', boxSizing: 'border-box', ...F(15, i === menu ? 700 : 500), color: i === menu ? ui.text : ui.sub }}><Ico d={ic} s={18} c={i === menu ? ui.text : ui.sub} />{l}</div>)}
  </div>{children}</div>;

const Seg3 = ({ x, y, items, sel, w }) => { const n = items.length, iw = (w - 8) / n;
  return <Abs x={x} y={y} w={w} h={40} style={{ borderRadius: 11, background: '#EEF0F3' }}>
    <Abs x={4 + sel * iw} y={4} w={iw} h={32} style={{ borderRadius: 8, background: '#fff', boxShadow: '0 1px 4px rgba(20,27,38,.12)' }} />
    {items.map((it, i) => <Abs key={it} x={4 + i * iw} y={4} w={iw} h={32} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(14, 500), color: Math.abs(sel - i) < .5 ? ui.text : ui.sub }}>{it}</Abs>)}</Abs>; };
I.eye = 'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z M10 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5';
I.chart = 'M3 17h14 M5.5 14V9 M10 14V5 M14.5 14v-3';
I.target = 'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M10 6.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7';
I.cal = 'M3 5h14v12H3z M3 8.5h14 M7 3v3.5 M13 3v3.5';
I.shield = 'M10 2.5l6 2.5v4.5c0 4-2.6 6.6-6 8-3.4-1.4-6-4-6-8V5z';
I.swap = 'M4 7h11l-3-3 M16 13H5l3 3';
I.users = 'M7.5 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M2 17c.5-3 2.8-4.5 5.5-4.5s5 1.5 5.5 4.5 M13 4.3a3 3 0 0 1 0 5.6 M14.5 12.7c2 .6 3.2 2 3.5 4.3';
I.cash = 'M2.5 5.5h15v9h-15z M10 8a2 2 0 1 0 0 4a2 2 0 1 0 0-4';
I.clip = 'M6 3.5h8v14H6z M8 3.5V2.5h4v1 M8 9l1.5 1.5L12.5 7.5';
I.tag = 'M3 3h7l7 7-7 7-7-7z M6.5 6.5v.1';
I.chev = 'M8 5l5 5-5 5';
I.x = 'M5 5l10 10 M15 5L5 15';
I.cam = 'M3 6.5h3l1.5-2h5l1.5 2h3v9.5H3z M10 8.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6';
I.send = 'M3 10l14-6.5-5 14-2.5-5.5z M9.5 12l7.5-8.5';
I.plus = 'M10 4v12 M4 10h12';
const P1 = [['Resumo', I.chart], ['Orçamentos', I.doc], ['Pipeline', I.target], ['Visitas', I.cal], ['Aprovações', I.shield], ['Transferências', I.swap]];
const P2 = [['Vendedores', I.users], ['Escala', I.cal], ['Caixinha', I.cash], ['Reposição', I.box], ['Inventário', I.clip], ['Etiquetas', I.tag]];
const pw = l => Math.round(52 + l.length * 8.6);
const pxs = row => { let x = X0; return row.map(([l]) => { const r = x; x += pw(l) + (l === 'Reposição' ? 26 : 0) + 10; return r; }); };
const PX1 = pxs(P1), PX2 = pxs(P2), REPX = PX2[3], REPW = pw('Reposição') + 26;
const KPI = [['Vendas hoje', 'R$ 18,4 mil', '4 pedidos, online e loja'], ['Vendas no mês', 'R$ 412,7 mil', '96 pedidos, online e loja'], ['Meta do mês', '78%', 'faltam R$ 115 mil, R$ 12,4 mil hoje'],
  ['Ticket médio', 'R$ 4,3 mil', 'mês atual'], ['Visitas hoje', '12', '240 no mês'], ['Orçamentos abertos', '37', 'R$ 221 mil']];
const ST = [['Em análise', '#3E73D6'], ['Em preparação', '#8B5CF6'], ['A caminho', '#4F46E5'], ['Com pendências', ui.red]];
// situação do pedido #1001 ao longo do filme
function ord(t) {
  if (t < EV.send + .2) return null;
  if (t < EV.prep) return { st: 0, chip: 'Solicitado', ck: '#3E73D6', tc: EV.send };
  if (t < EV.ship) return { st: 1, chip: 'Em preparação', ck: '#8B5CF6', tc: EV.prep };
  if (t < EV.divOk + .3) return { st: 2, chip: 'Enviado', ck: '#4F46E5', tc: EV.ship };
  return { st: 3, chip: 'Recebido com divergência', ck: ui.red, tc: EV.divOk + .3 };
}
const BAN = t => up(t, CH[2].a, .1) * (1 - up(t, EV.divOk + .3, .6));     // aviso "Chegou?" (Parte 3)
const L = t => { const kb = BAN(t), sy = 726 + 126 * kb; return { kb, sy, ly: sy + 124 }; };
// quadro Disponíveis para redistribuição (abaixo da lista) e o produto sinalizado na Parte 5
const RY = t => L(t).ly + lerp(150, 108, up(t, EV.send + .2, .5)) + 20;
const RROW = t => up(t, EV.sinClose + .15, .6), RH = t => 84 + 64 * RROW(t);
const SAI = t => up(t, K.r14quando + .5, .6);
const Pill = ({ x, y, l, ic, on, badge, press = 0 }) => <Abs x={x} y={y} w={pw(l) + (badge != null ? 26 : 0)} h={38} style={{ borderRadius: 19, border: on ? 'none' : `1.5px solid ${ui.line}`, background: on ? ui.black : '#fff', color: on ? '#fff' : ui.sub, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(15, 600), boxSizing: 'border-box', transform: `scale(${1 - .06 * press})` }}>
  <Ico d={ic} s={16} c={on ? '#fff' : ui.sub} />{l}{badge != null && <span style={{ width: 20, height: 20, borderRadius: 10, background: on ? '#fff' : ui.black, color: on ? ui.black : '#fff', ...F(12, 700), display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${badge})` }}>1</span>}</Abs>;
const Card = ({ x, y, w, h, children, style }) => <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 16, background: '#fff', border: `1px solid ${ui.line}`, boxSizing: 'border-box', ...style }}>{children}</Abs>;
const Num = ({ v, tc, t, size = 34 }) => <span style={{ display: 'inline-block', ...F(size, 700), color: ui.text, transform: `scale(${1 + .35 * pop(t, tc)})`, transformOrigin: '0 70%' }}>{v}</span>;
const Redist = ({ t }) => { const y = RY(t), kr = RROW(t), h = RH(t), ks = SAI(t), hov = env(t, K.r14ret - .1, WEND, .3, .3);
  return <>
    <Card x={X0} y={y} w={1156} h={h} style={{ overflow: 'hidden' }}>
      <Abs x={18} y={20} w={44} h={44} style={{ borderRadius: 12, background: '#F1F3F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.swap} s={22} /></Abs>
      <Abs x={78} y={17} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ ...F(17, 700), color: ui.text }}>Disponíveis para redistribuição</span>
        {kr > .01 && <span style={{ width: 22, height: 22, borderRadius: 11, background: ui.black, color: '#fff', ...F(12, 700), display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(kr)})` }}>1</span>}</Abs>
      <Abs x={78} y={45} style={{ ...F(14, 500), color: ui.sub, whiteSpace: 'nowrap' }}>Tem produto sobrando na loja? Sinalize para a equipe de reposição avaliar o envio para outra loja.</Abs>
      <Btn x={948} y={19} w={190} h={46} dark={false} press={tap(t, EV.sin)}><Ico d={I.plus} s={17} />&nbsp;&nbsp;Sinalizar produto</Btn>
      {kr > 0 && <div style={{ opacity: kr }}><div style={{ position: 'absolute', left: 0, top: 84, width: 1156, height: 1, background: ui.line }} />
        <Abs x={18} y={98} w={36} h={36} style={{ borderRadius: 10, background: '#F1F3F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.box} s={18} /></Abs>
        <Abs x={70} y={96} style={{ ...F(15, 700), color: ui.text }}>Almofada Cloud Cinza</Abs>
        <Abs x={70} y={119} style={{ ...F(13.5, 500), color: ui.sub }}><b style={{ ...F(13.5, 700), color: ui.text }}>8 unidades</b> disponíveis. Cor que não gira nesta loja</Abs>
        <Abs x={1040} y={100} w={96} h={32} style={{ borderRadius: 8, background: `rgba(21,23,26,${.06 * hov})`, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(15, 600), color: ui.text }}>Retirar</Abs></div>}
    </Card>
    {ks > 0 && <Card x={X0} y={y + h + 20} w={1156} h={76} style={{ border: '1.5px dashed #C9CFD8', background: 'rgba(255,255,255,.6)', opacity: ks, transform: `translateY(${(1 - ks) * 14}px)` }}>
      <Abs x={18} y={16} w={44} h={44} style={{ borderRadius: 12, background: '#EEF1F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.truck} s={22} c={ui.sub} /></Abs>
      <Abs x={78} y={14} style={{ ...F(16, 700), color: ui.sub }}>Saídas da sua loja</Abs>
      <Abs x={78} y={40} style={{ ...F(14, 500), color: ui.muted }}>Quando a equipe combinar a transferência, ela aparece aqui para você separar e enviar.</Abs></Card>}
  </>; };
const PainelPage = ({ t }) => { const rep = t >= EV.tabRep, kr = up(t, EV.tabRep + .05, .5), o = ord(t), { kb, sy, ly } = L(t), badge = t >= CH[2].a ? backO(pr(t, CH[2].a + .2, .5)) * (1 - up(t, EV.divOk + .3, .4)) : null;
  const cnt = i => o && (o.st === i || (i === 3 && o.st === 3)) ? 1 : 0;
  return <>
    <Abs x={X0} y={40} style={{ ...F(15, 600), color: ui.muted }}>Painel do Líder</Abs>
    <Abs x={X0} y={60} style={{ ...F(42, 700), color: ui.text, letterSpacing: '-.01em' }}>Loja Itaim</Abs>
    <Abs x={X0} y={116} style={{ ...F(16, 500), color: ui.sub }}>Ana Lima · segunda-feira, 21 de dezembro</Abs>
    <Abs x={1384} y={48}><Ico d={I.eye} s={24} c={ui.sub} /></Abs>
    {P1.map(([l, ic], i) => <Pill key={l} x={PX1[i]} y={158} l={l} ic={ic} on={i === 0 && !rep} />)}
    {P2.map(([l, ic], i) => <Pill key={l} x={PX2[i]} y={206} l={l} ic={ic} on={i === 3 && rep} press={i === 3 ? tap(t, EV.tabRep) : 0} badge={i === 3 && badge != null && badge > .01 ? badge : null} />)}
    <div style={{ position: 'absolute', left: X0, top: 268, width: 1156, height: 1, background: ui.line }} />
    {KPI.map(([a, b, c], i) => <Card key={a} x={X0 + (i % 3) * 392} y={290 + Math.floor(i / 3) * 122} w={372} h={104}>
      <Abs x={20} y={16} style={{ ...F(14, 600), color: ui.sub }}>{a}</Abs><Abs x={20} y={38} style={{ ...F(26, 700), color: ui.text }}>{b}</Abs>
      {i === 2 ? <Abs x={20} y={78} w={332} h={6} style={{ borderRadius: 3, background: '#EEF0F3' }}><div style={{ width: '78%', height: 6, borderRadius: 3, background: ui.green }} /></Abs> : <Abs x={20} y={74} style={{ ...F(13, 500), color: ui.muted }}>{c}</Abs>}
      {i !== 3 && <Abs x={340} y={18}><Ico d={I.chev} s={16} c={ui.muted} /></Abs>}</Card>)}
    {kr < 1 && <Card x={X0} y={540} w={1156} h={86} style={{ opacity: 1 - kr }}><Abs x={22} y={18} style={{ ...F(17, 700), color: ui.text }}>Tudo em dia</Abs><Abs x={22} y={46} style={{ ...F(14, 500), color: ui.sub }}>Nenhuma pendência esperando você neste momento.</Abs></Card>}
    {kr > 0 && <div style={{ opacity: kr, transform: `translateY(${(1 - kr) * 24}px)` }}>
      <Abs x={X0} y={548} style={{ ...F(30, 700), color: ui.text }}>Reposição de estoque</Abs>
      <Abs x={X0} y={592} w={470} style={{ ...F(15, 500), color: ui.sub, lineHeight: 1.4 }}>Peça produtos para a loja, acompanhe o andamento e confirme quando chegar.</Abs>
      <Btn x={900} y={570} w={250} h={50} dark={false} press={tap(t, EV.sug)}><Ico d={I.spark} s={18} />&nbsp;&nbsp;Sugestões de reposição</Btn>
      <Btn x={1166} y={570} w={250} h={50} press={tap(t, EV.nova)}><Ico d={I.plus} s={18} c="#fff" />&nbsp;&nbsp;Nova solicitação</Btn>
      <Card x={X0} y={652} w={1156} h={52} style={{ background: '#F6F7F9', border: 'none' }}><Abs x={20} y={15} style={{ ...F(16, 500), color: ui.text, whiteSpace: 'nowrap' }}>Próximo abastecimento: quarta, 23/12. Pedidos até 14:00 do dia. Chegada prevista 24/12.</Abs></Card>
      {kb > 0 && <div style={{ opacity: kb }}>
        <Abs x={X0} y={726} style={{ ...F(15, 600), color: ui.sub }}>Chegou? Confirme o recebimento</Abs>
        <Card x={X0} y={752} w={1156} h={80}>
          <Abs x={18} y={18} w={44} h={44} style={{ borderRadius: 12, background: '#F1F3F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.truck} s={22} /></Abs>
          <Abs x={78} y={16} style={{ ...F(17, 700), color: ui.text }}>Solicitação #1001</Abs><Abs x={78} y={44} style={{ ...F(14, 500), color: ui.sub }}>10 unidades a caminho, previsão 23/12</Abs>
          <Btn x={1018} y={19} w={118} h={42} press={tap(t, EV.conf)}>Confirmar</Btn></Card></div>}
      {ST.map(([l, c], i) => { const n = o ? (o.st === i ? 1 : 0) : 0, chg = o && o.st === i ? o.tc : null;
        return <Card key={l} x={X0 + i * 294} y={sy} w={274} h={100}><Abs x={18} y={16} style={{ ...F(14, 600), color: ui.sub }}><Dot c={c} s={8} />{l}</Abs><Abs x={18} y={42}><Num t={t} v={n} tc={chg} /></Abs></Card>; })}
      {o && <Card x={X0} y={ly} w={1156} h={108} style={{ opacity: up(t, EV.send + .2, .5) }}>
        <Abs x={22} y={16} style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ ...F(19, 700), color: ui.text }}>#1001</span><span style={{ ...F(14, 700), color: ui.red }}><Dot c={ui.red} s={7} />Urgente</span></Abs>
        <Abs x={22} y={46} style={{ ...F(15, 500), color: ui.sub }}>2 produtos, 11 unidades, {o.st >= 3 ? 'recebido hoje' : 'há menos de 1 hora'}</Abs>
        <Abs x={22} y={72} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ ...F(13, 700), color: o.ck, background: '#F3F4F7', borderRadius: 13, padding: '4px 12px', transform: `scale(${1 + .2 * pop(t, o.tc)})` }}><Dot c={o.ck} s={7} />{o.chip}</span>
          {o.st >= 1 && <span style={{ ...F(13, 600), color: ui.sub, border: `1.5px solid ${ui.line}`, borderRadius: 13, padding: '3px 11px' }}>Aprovação parcial</span>}
          {o.st === 2 && <span style={{ ...F(13, 600), color: ui.sub, marginLeft: 4 }}>Previsão 23/12</span>}</Abs>
        <Abs x={1110} y={42}><Ico d={I.chev} s={22} c={ui.sub} /></Abs></Card>}
      {t < EV.send + .8 && <Card x={X0} y={ly} w={1156} h={150} style={{ border: `1.5px dashed #D3D7DE`, background: 'transparent', opacity: 1 - up(t, EV.send + .1, .5) }}>
        <Abs x={556} y={24} w={44} h={44} style={{ borderRadius: 22, background: '#F1F3F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.box} s={20} /></Abs>
        <Abs x={0} y={80} w={1156} style={{ ...F(15, 600), color: ui.text, textAlign: 'center' }}>Nenhuma solicitação de reposição ainda.</Abs>
        <Abs x={0} y={104} w={1156} style={{ ...F(14, 500), color: ui.sub, textAlign: 'center' }}>Toque em Nova solicitação para pedir produtos para a loja.</Abs></Card>}
      <Redist t={t} />
    </div>}
  </>; };

// ---------- janelas (Nova solicitação, detalhe, confirmar recebimento, sugestões) ----------
const Modal = ({ k, h, children }) => k <= .001 ? null : <>
  <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: H, background: `rgba(20,27,38,${.3 * k})` }} />
  <Abs x={MX} y={MY + (1 - k) * 26} w={MW} h={h} style={{ borderRadius: 22, background: '#FCFCFD', overflow: 'hidden', opacity: k, transform: `scale(${.97 + .03 * k})`, transformOrigin: '50% 20%', boxShadow: '0 50px 110px rgba(20,27,38,.3), 0 0 0 1px rgba(20,27,38,.06)' }}>{children}</Abs></>;
const MHead = ({ eye, title, chip, sub }) => <>
  <Abs x={28} y={26} style={{ ...F(14, 600), color: ui.muted }}>{eye}</Abs>
  <Abs x={28} y={48} style={{ display: 'flex', alignItems: 'center', gap: 14 }}><span style={{ ...F(28, 700), color: ui.text }}>{title}</span>{chip}</Abs>
  <Abs x={548} y={28}><Ico d={I.x} s={22} c={ui.sub} /></Abs>{sub && <Abs x={28} y={90} style={{ ...F(14, 500), color: ui.muted }}>{sub}</Abs>}<div style={{ position: 'absolute', left: 0, top: sub ? 118 : 104, width: MW, height: 1, background: ui.line }} /></>;
const Lbl = ({ x = 28, y, children, c = ui.sub }) => <Abs x={x} y={y} style={{ ...F(14, 600), color: c }}>{children}</Abs>;
const Box = ({ x = 28, y, w = 544, h, children, style }) => <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 12, border: `1.5px solid ${ui.line}`, background: '#fff', boxSizing: 'border-box', ...style }}>{children}</Abs>;
const Step = ({ x, y, q, pm = 0, pp = 0, tc, t, w = 150 }) => <Abs x={x} y={y} w={w} h={40} style={{ borderRadius: 10, border: `1.5px solid ${ui.line}`, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px', boxSizing: 'border-box' }}>
  <span style={{ width: 30, height: 30, borderRadius: 8, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(18, 600), color: ui.sub, transform: `scale(${1 - .12 * pm})` }}>−</span>
  <span style={{ ...F(17, 700), color: ui.text, transform: `scale(${1 + .3 * pop(t, tc)})` }}>{q}</span>
  <span style={{ width: 30, height: 30, borderRadius: 8, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(18, 600), color: ui.sub, transform: `scale(${1 - .12 * pp})` }}>+</span></Abs>;
const PIcon = ({ x, y }) => <Abs x={x} y={y} w={44} h={44} style={{ borderRadius: 12, background: '#F1F3F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.box} s={22} /></Abs>;
const Foot = ({ h, left, children }) => <><div style={{ position: 'absolute', left: 0, top: h - 92, width: MW, height: 1, background: ui.line }} />
  <Abs x={28} y={h - 66} w={230} style={{ ...F(15, 600), color: ui.sub, lineHeight: 1.3 }}>{left}</Abs>{children}</>;
const Done = ({ k, title, text, btn }) => k <= 0 ? null : <div style={{ position: 'absolute', inset: 0, background: '#FCFCFD', opacity: k }}>
  <Abs x={MW / 2 - 40} y={250} w={80} h={80} style={{ borderRadius: 40, background: ui.greenL, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(k)})` }}><svg width="40" height="40" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke={ui.green} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></Abs>
  <Abs x={0} y={356} w={MW} style={{ ...F(32, 700), color: ui.text, textAlign: 'center' }}>{title}</Abs>
  <Abs x={70} y={410} w={MW - 140} style={{ ...F(17, 500), color: ui.sub, textAlign: 'center', lineHeight: 1.45 }}>{text}</Abs>
  {btn && <><Btn x={120} y={540} w={360} h={52}>{btn}</Btn><Abs x={0} y={614} w={MW} style={{ ...F(15, 600), color: ui.sub, textAlign: 'center' }}>Fechar</Abs></>}</div>;
// Nova solicitação: itens entram, quantidade, prioridade e motivo
const NSH = 1000, NIT = 108;
function nsState(t) { const a1 = up(t, EV.add1, .45), a2 = up(t, EV.add2, .45), q1on = typing(t, 'q1') || (t > TYPE.q1[0] && t < EV.add1), q2on = typing(t, 'q2') || (t > TYPE.q2[0] && t < EV.add2);
  const r1 = up(t, TYPE.q1[0] + 11 / 13 + .1, .3) * (1 - up(t, EV.add1 + .05, .25)), r2 = up(t, TYPE.q2[0] + 10 / 14 + .1, .3) * (1 - up(t, EV.add2 + .05, .25));
  const q = t < EV.plus0 ? 1 : Math.min(10, 1 + Math.floor((t - EV.plus0) / .13) + 1), ku = up(t, EV.urg + .1, .5);
  const n = (t >= EV.add1 ? 1 : 0) + (t >= EV.add2 ? 1 : 0), units = (t >= EV.add1 ? q : 0) + (t >= EV.add2 ? 1 : 0);
  const P = 342 + NIT * (a1 + a2);
  return { a1, a2, q1on, q2on, r1, r2, q, ku, n, units, P, ok: up(t, EV.send + .3, .5) }; }
const sumTxt = (n, u) => n === 0 ? 'Nenhum produto adicionado' : `${n} produto${n > 1 ? 's' : ''}, ${u} unidade${u > 1 ? 's' : ''}`;
const ItemRow = ({ y, k, name, sub, q, t, tc, pp, obsK = 0 }) => k <= .01 ? null : <Abs x={28} y={y} w={544} h={NIT - 8} style={{ borderRadius: 14, border: `1.5px solid ${ui.line}`, background: '#fff', opacity: k, transform: `translateY(${(1 - k) * -14}px)`, boxSizing: 'border-box' }}>
  <PIcon x={14} y={12} /><Abs x={72} y={12} style={{ ...F(16, 700), color: ui.text }}>{name}</Abs><Abs x={72} y={36} style={{ ...F(13, 500), color: ui.muted }}>{sub}</Abs>
  <Abs x={506} y={14}><Ico d={I.trash} s={20} c={ui.sub} /></Abs>
  <Step x={72} y={56} q={q} t={t} tc={tc} pp={pp} w={140} /><Abs x={372} y={68} w={150} style={{ ...F(13, 600), color: ui.sub, textDecoration: 'underline', textAlign: 'right' }}>Adicionar observação</Abs></Abs>;
const Res = ({ y, k, name, sku, stock, warn, press }) => k <= .01 ? null : <Abs x={28} y={y} w={544} h={96} style={{ borderRadius: 14, background: '#fff', boxShadow: '0 18px 40px rgba(20,27,38,.16), 0 0 0 1px rgba(20,27,38,.08)', opacity: k, transform: `translateY(${(1 - k) * -10}px)` }}>
  <PIcon x={14} y={24} /><Abs x={72} y={14} style={{ ...F(16, 700), color: ui.text }}>{name}</Abs><Abs x={72} y={38} style={{ ...F(13, 500), color: ui.muted }}>{sku}</Abs>
  <Abs x={72} y={58} w={330} style={{ ...F(13, 600), color: warn ? '#B45309' : ui.sub }}>{stock}</Abs><Btn x={420} y={28} w={108} h={40} dark={false} press={press}>Adicionar</Btn></Abs>;
const NovaModal = ({ t, k, rev }) => { const s = rev ? { a1: 1, a2: 1, q1on: false, q2on: false, r1: 0, r2: 0, q: 6, ku: 0, n: 2, units: 12, P: 342 + 2 * NIT, ok: 0 } : nsState(t);
  const q1 = s.q1on ? typed(t, 'q1') : s.q2on ? typed(t, 'q2') : '', caret = typing(t, 'q1') || typing(t, 'q2'), mot = typed(t, 'mot');
  return <Modal k={k} h={NSH}>
    <MHead eye="Reposição de estoque" title={rev ? 'Revisar solicitação' : 'Nova solicitação'} />
    <Lbl y={122}>Loja</Lbl><Box y={148} h={50} style={{ background: '#F6F7F9', border: 'none' }}><Abs x={16} y={14} style={{ ...F(16, 500), color: ui.muted }}>Itaim</Abs></Box>
    <Lbl y={222}>Adicionar produtos</Lbl>
    <Box y={248} h={54} style={{ border: `1.5px solid ${caret ? C.blue : ui.line}` }}><Abs x={16} y={15}><Ico d={I.search} s={20} c={ui.sub} /></Abs>
      <Abs x={48} y={15} style={{ ...F(16, 500), color: q1 ? ui.text : '#A9AEB6' }}>{q1 || 'Nome, SKU ou código de barras'}{caret && <Caret t={t} />}</Abs></Box>
    <ItemRow y={318} k={s.a1} name="Travesseiro Fluff Queen" sub={rev ? 'SKU TRV-FLUFF-Q · sugestão 7, ajustado para 6' : 'SKU TRV-FLUFF-Q · 3 disponíveis na loja'} q={s.q} t={t} tc={rev ? null : (s.q === 10 ? EV.plus0 + 1.04 : null)} pp={rev ? 0 : Math.max(...[...Array(9)].map((_, i) => tap(t, EV.plus0 + i * .13)))} />
    <ItemRow y={318 + NIT * s.a1} k={s.a2} name={rev ? 'Travesseiro Plush King' : 'Jogo de Lençol 400 fios Queen Branco'} sub={rev ? 'SKU TRV-PLUSH-K · sugestão 6' : 'SKU LEN-400-Q · estoque indisponível para consulta'} q={rev ? 6 : 1} t={t} />
    <Lbl y={s.P}>Prioridade</Lbl><Seg3 x={28} y={s.P + 26} w={260} items={['Normal', 'Urgente']} sel={s.ku} />
    {s.ku > 0 && <div style={{ opacity: s.ku }}><Lbl y={s.P + 90}>Por que é urgente</Lbl>
      <Box y={s.P + 116} h={70} style={{ border: `1.5px solid ${typing(t, 'mot') ? C.blue : ui.line}` }}><Abs x={16} y={14} style={{ ...F(16, 500), color: ui.text }}>{mot}{typing(t, 'mot') && <Caret t={t} />}</Abs></Box></div>}
    <Lbl y={s.P + 90 + 106 * s.ku}>Observação geral (opcional)</Lbl><Box y={s.P + 116 + 106 * s.ku} h={64} />
    <Res y={310} k={s.r1} name="Travesseiro Fluff Queen" sku="SKU TRV-FLUFF-Q" stock="3 disponíveis na loja, atualizado há 2 horas" press={tap(t, EV.add1)} />
    {s.r1 > .01 && <Abs x={28} y={402}><Res y={0} k={s.r1} name="Travesseiro Plush King" sku="SKU TRV-PLUSH-K" stock="0 disponíveis, atualizado há 3 dias. Pode estar desatualizado" warn /></Abs>}
    <Res y={310} k={s.r2} name="Jogo de Lençol 400 fios Queen Branco" sku="SKU LEN-400-Q" stock="Estoque indisponível para consulta" press={tap(t, EV.add2)} />
    <Foot h={NSH} left={sumTxt(s.n, s.units)}>
      <Btn x={262} y={NSH - 70} w={140} h={48} dark={false}>Salvar rascunho</Btn><Btn x={412} y={NSH - 70} w={160} h={48} press={rev ? 0 : tap(t, EV.send)}>Enviar solicitação</Btn></Foot>
    <Done k={s.ok} title="Solicitação #1001" text="A operação foi avisada no painel e por e-mail. Você acompanha cada etapa por aqui e confirma o recebimento quando a mercadoria chegar." btn="Acompanhar solicitação" />
  </Modal>; };
// detalhe do pedido #1001: aprovado, enviado, histórico e aprovação parcial
const STEPS = ['Solicitado', 'Em análise', 'Em preparação', 'A caminho', 'Recebido'];
const HIST = [['21/12 10:12', 'Solicitado por Ana Lima'], ['21/12 11:40', 'Aprovado parcialmente: 10 de 11 unidades'], ['21/12 13:05', 'Em preparação'], ['21/12 16:30', 'Enviado · remessa 1001-1, previsão 23/12']];
const DETH = 940;
const DetModal = ({ t, k }) => <Modal k={k} h={DETH}>
  <MHead eye="Reposição de estoque" title="Solicitação #1001" chip={<span style={{ ...F(14, 700), color: ui.red, background: ui.brickL, borderRadius: 14, padding: '5px 12px' }}>Urgente</span>} sub="2 produtos · enviada por Ana Lima em 21/12 às 10:12" />
  {STEPS.map((l, i) => { const done = i < 3, cur = i === 3, x = 28 + i * 128; return <div key={l}>
    {i < 4 && <div style={{ position: 'absolute', left: x + 30, top: 145, width: 112, height: 3, borderRadius: 2, background: i < 3 ? ui.green : ui.line }} />}
    <Abs x={x + 2} y={132} w={30} h={30} style={{ borderRadius: 15, background: done ? ui.green : cur ? '#4F46E5' : '#fff', border: done || cur ? 'none' : `2px solid ${ui.line}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {done ? <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg> : cur ? <Ico d={I.truck} s={16} c="#fff" w={1.8} /> : null}</Abs>
    <Abs x={x - 36} y={170} w={106} style={{ ...F(12.5, cur ? 700 : 600), color: cur ? ui.text : ui.sub, textAlign: 'center' }}>{l}</Abs></div>; })}
  {[['Pedido', '11'], ['Aprovado', '10'], ['Enviado', '10']].map(([l, v], i) => <Box key={l} x={28 + i * 186} y={214} w={172} h={84} style={{ background: '#F6F7F9', border: 'none' }}>
    <Abs x={16} y={12} style={{ ...F(14, 600), color: ui.sub }}>{l}</Abs><Abs x={16} y={34} style={{ ...F(28, 700), color: ui.text }}>{v} <span style={{ ...F(14, 600), color: ui.muted }}>un.</span></Abs></Box>)}
  <Lbl y={322} c={ui.text}>Produtos</Lbl>
  <Box y={350} h={84}><PIcon x={14} y={20} /><Abs x={72} y={16} style={{ ...F(16, 700), color: ui.text }}>Travesseiro Fluff Queen</Abs><Abs x={72} y={42} style={{ ...F(14, 500), color: ui.sub }}>Pedido 10 · Aprovado 10 · Enviado 10</Abs>
    <Abs x={436} y={28} style={{ ...F(13, 700), color: ui.green, background: ui.greenL, borderRadius: 13, padding: '4px 12px' }}>Enviado</Abs></Box>
  <Box y={446} h={150}><PIcon x={14} y={20} /><Abs x={72} y={16} style={{ ...F(16, 700), color: ui.text }}>Jogo de Lençol 400 fios Queen Branco</Abs><Abs x={72} y={42} style={{ ...F(14, 500), color: ui.sub }}>Pedido 1 · Aprovado 0 · Enviado 0</Abs>
    <Abs x={14} y={80} w={512} h={54} style={{ borderRadius: 10, background: ui.amberL, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', boxSizing: 'border-box', ...F(14, 600), color: '#92400E' }}><Ico d={I.warn} s={18} c="#B45309" />Aprovação parcial: sem saldo para envio nesta remessa.</Abs></Box>
  <Lbl y={618} c={ui.text}>Histórico</Lbl>
  {HIST.map(([d, s], i) => <Abs key={d} x={28} y={650 + i * 38} style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 9, height: 9, borderRadius: 5, background: i === 3 ? '#4F46E5' : '#B9C0CC' }} /><span style={{ ...F(14, 700), color: ui.text, width: 96 }}>{d}</span><span style={{ ...F(14, 500), color: ui.sub }}>{s}</span></Abs>)}
  <Box y={820} h={56}><Abs x={16} y={17} style={{ ...F(15, 500), color: '#A9AEB6' }}>Escreva um comentário para a equipe de reposição</Abs><Abs x={506} y={16}><Ico d={I.send} s={22} c={ui.sub} /></Abs></Box>
</Modal>;
// confirmar recebimento da remessa 1001-1 (com divergência)
const CB = 290;
function cfState(t) { const kd = up(t, EV.div + .1, .6), q = t >= EV.minus ? 9 : 10; return { kd, q, h: 740 + CB * kd, ok: up(t, EV.divOk + .3, .5) }; }
const ConfModal = ({ t, k }) => { const s = cfState(t), hc = 172 + CB * s.kd, av = up(t, EV.av - .02, .25), fk = up(t, EV.foto + .35, .4), dv = typed(t, 'div');
  return <Modal k={k} h={s.h}>
    <Abs x={28} y={20} style={{ ...F(14, 600), color: ui.muted }}>Solicitação #1001 · remessa 1001-1</Abs>
    <Abs x={28} y={40} style={{ ...F(26, 700), color: ui.text }}>Confirmar recebimento</Abs>
    <Abs x={28} y={76} w={530} style={{ ...F(14.5, 500), color: ui.sub, whiteSpace: 'nowrap' }}>Enviada de Martins. Confira e informe quantas unidades chegaram em ordem.</Abs><Abs x={548} y={28}><Ico d={I.x} s={22} c={ui.sub} /></Abs>
    <Box y={104} h={54} style={{ background: '#F6F7F9', border: 'none' }}><Abs x={16} y={16} style={{ ...F(15, 600), color: ui.text }}>A entrega não chegou</Abs>
      <Abs x={482} y={14} w={46} h={26} style={{ borderRadius: 13, background: '#D5D9E0' }}><div style={{ position: 'absolute', left: 3, top: 3, width: 20, height: 20, borderRadius: 10, background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,.2)' }} /></Abs></Box>
    <Box y={176} h={hc}><PIcon x={14} y={14} /><Abs x={72} y={14} style={{ ...F(16, 700), color: ui.text }}>Travesseiro Fluff Queen</Abs><Abs x={72} y={38} style={{ ...F(13, 500), color: ui.muted }}>Enviado: 10 unidades</Abs>
      <Abs x={16} y={92} style={{ ...F(15, 600), color: ui.text }}>Chegaram em ordem</Abs><Step x={378} y={80} q={s.q} t={t} tc={t >= EV.minus ? EV.minus : null} pm={tap(t, EV.minus)} />
      {s.kd > 0 && <Abs x={14} y={132} w={512} h={CB - 16} style={{ borderRadius: 12, background: '#F8F9FB', opacity: s.kd, overflow: 'hidden' }}>
        <Abs x={14} y={12} style={{ display: 'flex', alignItems: 'center', gap: 8, ...F(13.5, 600), color: '#B45309' }}><Ico d={I.warn} s={17} c="#B45309" />O que houve com as unidades não aceitas</Abs><Abs x={478} y={12}><Ico d={I.trash} s={18} c={ui.sub} /></Abs>
        <Seg3 x={14} y={42} w={484} items={['Falta', 'Avaria', 'Produto incorreto']} sel={av} /><Abs x={300} y={190} style={{ ...F(13.5, 600), color: ui.sub }}>Quantidade</Abs><Step x={384} y={178} q={1} t={t} w={114} />
        <Abs x={14} y={94} w={484} h={70} style={{ borderRadius: 10, border: `1.5px solid ${typing(t, 'div') ? C.blue : ui.line}`, background: '#fff', boxSizing: 'border-box', padding: '12px 14px', ...F(15, 500), color: ui.text }}>{dv}{typing(t, 'div') && <Caret t={t} />}</Abs>
        <Abs x={14} y={178} w={156} h={40} style={{ borderRadius: 10, border: `1.5px solid ${ui.line}`, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(14, 600), color: ui.text, transform: `scale(${1 - .05 * tap(t, EV.foto)})` }}><Ico d={I.cam} s={17} />Adicionar fotos</Abs>
        {fk > 0 && <Abs x={182} y={172} w={52} h={52} style={{ borderRadius: 10, overflow: 'hidden', opacity: fk, transform: `scale(${backO(fk)})`, background: 'linear-gradient(135deg, #E9E1D6, #CDBFAE)', boxShadow: '0 4px 10px rgba(0,0,0,.15)' }}><div style={{ position: 'absolute', left: 12, top: 14, width: 30, height: 22, borderRadius: 4, background: '#F7F3EE', transform: 'rotate(-8deg)' }} /><div style={{ position: 'absolute', left: 24, top: 22, width: 12, height: 8, borderRadius: 4, background: '#B89A7A', opacity: .7 }} /></Abs>}
        <Abs x={14} y={240} style={{ display: 'flex', gap: 24, ...F(13, 600), color: ui.sub }}><span>+&nbsp;&nbsp;Separar em outro problema</span><span>+&nbsp;&nbsp;Chegou a mais</span></Abs></Abs>}
      <Abs x={16} y={136} style={{ ...F(13, 600), color: ui.sub, opacity: 1 - s.kd }}>+&nbsp;&nbsp;Chegou a mais</Abs></Box>
    <Lbl y={176 + hc + 20}>Observação (opcional)</Lbl><Box y={176 + hc + 46} h={60} />
    <Abs x={28} y={176 + hc + 120} w={540} style={{ ...F(13, 500), color: ui.muted }}>Produtos avariados ou incorretos não entram como recebidos e ficam com a operação para resolver.</Abs>
    <Foot h={s.h} left="">
      <Abs x={270} y={s.h - 56} style={{ ...F(15, 600), color: ui.sub }}>Voltar</Abs>
      <Btn x={352} y={s.h - 70} w={220} h={48} press={tap(t, EV.divOk)}><span style={{ position: 'absolute', opacity: 1 - s.kd }}>Confirmar recebimento</span><span style={{ opacity: s.kd }}>Confirmar com divergência</span></Btn></Foot>
    <Done k={s.ok} title="Recebimento registrado" text="9 unidades entraram no estoque da loja. A avaria foi enviada para a equipe de reposição, que vai resolver com você." />
  </Modal>; };
// sugestões de reposição
const SGH = 1000;
const SugItem = ({ y, name, chip, cc, cob, line, q, t, pm, tc, chk = 1 }) => <Box y={y} h={176}>
  <Abs x={16} y={22} w={24} h={24} style={{ borderRadius: 6, background: chk ? ui.black : '#fff', border: chk ? 'none' : `2px solid #B9BEC6`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{chk ? <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}</Abs>
  <PIcon x={52} y={12} /><Abs x={110} y={12} style={{ ...F(16, 700), color: ui.text }}>{name}</Abs>
  <Abs x={110} y={38} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ ...F(12.5, 700), color: ui.text, background: '#F3F4F7', borderRadius: 12, padding: '3px 10px' }}><Dot c={cc} s={7} />{chip}</span><span style={{ ...F(13, 500), color: ui.sub }}>{cob}</span></Abs>
  <Abs x={110} y={70} w={410} style={{ ...F(13.5, 500), color: ui.sub, lineHeight: 1.4 }}>{line}</Abs>
  <Step x={110} y={120} q={q} t={t} tc={tc} pm={pm} w={140} /></Box>;
const SugModal = ({ t, k }) => { const q = t >= EV.adj ? 6 : 7;
  return <Modal k={k} h={SGH}>
    <MHead eye="Itaim" title="Sugestões de reposição" />
    <Abs x={28} y={122} w={544} style={{ ...F(14.5, 500), color: ui.sub, lineHeight: 1.45 }}>Sugestão calculada pelo estoque da loja, pelas vendas e pelas reposições já confirmadas. Você aceita, ajusta ou deixa de fora. Próximo abastecimento: quarta, 23/12. Pedidos até 14:00 do dia.</Abs>
    <Box y={236} h={62} style={{ background: '#FFF6EC', border: 'none' }}><Abs x={16} y={11} w={510} style={{ ...F(14, 600), color: '#C2410C', lineHeight: 1.35 }}>Parte do estoque não é conferida há mais de três dias. Confira a prateleira antes de pedir.</Abs></Box>
    <SugItem y={318} name="Travesseiro Fluff Queen" chip="Risco de ruptura" cc="#F59E0B" cob="Cobertura de 4 dias" line="Disponível: 3 unidades. Reposição confirmada: 2. Estoque-alvo: 12. Sugestão: 7 unidades." q={q} t={t} pm={tap(t, EV.adj)} tc={t >= EV.adj ? EV.adj : null} />
    <SugItem y={506} name="Travesseiro Plush King" chip="Esgotado" cc={ui.red} cob="Cobertura de 0 dias" line="Disponível: 0 unidades. Reposição confirmada: 0. Estoque-alvo: 6. Sugestão: 6 unidades. Saldo sem conferência recente." q={6} t={t} />
    <Foot h={SGH} left={`2 produtos, ${6 + q} unidades`}><Btn x={362} y={SGH - 70} w={210} h={48} press={tap(t, EV.rev)}>Revisar e solicitar</Btn></Foot>
  </Modal>; };

// sinalizar produto disponível (Parte 5)
const SNH = 660;
function snState(t) { const kp = up(t, EV.pick, .4), on = typing(t, 'q3') || (t > TYPE.q3[0] && t < EV.pick), rk = up(t, TYPE.q3[0] + 8 / 12 + .1, .3) * (1 - up(t, EV.pick + .05, .25));
  const q = t < EV.plus1 ? 1 : Math.min(8, 2 + Math.floor((t - EV.plus1) / .14)); return { kp, on, rk, q, ok: up(t, EV.sinOk + .3, .5) }; }
const SinModal = ({ t, k }) => { const s = snState(t), q3 = typed(t, 'q3'), ob = typed(t, 'obs3'), ct = typing(t, 'q3'), co = typing(t, 'obs3');
  return <Modal k={k} h={SNH}>
    <Abs x={28} y={30} style={{ ...F(26, 700), color: ui.text }}>Sinalizar produto disponível</Abs><Abs x={548} y={32}><Ico d={I.x} s={22} c={ui.sub} /></Abs>
    <Abs x={28} y={74} w={530} style={{ ...F(15, 500), color: ui.sub, lineHeight: 1.45 }}>A sinalização não movimenta estoque. A equipe de reposição avalia e combina a transferência.</Abs>
    <div style={{ position: 'absolute', left: 0, top: 136, width: MW, height: 1, background: ui.line }} />
    {s.kp < 1 && <div style={{ opacity: 1 - s.kp }}><Lbl y={156}>Produto</Lbl>
      <Box y={182} h={54} style={{ border: `1.5px solid ${ct ? C.blue : ui.line}` }}><Abs x={16} y={15}><Ico d={I.search} s={20} c={ui.sub} /></Abs>
        <Abs x={48} y={15} style={{ ...F(16, 500), color: q3 ? ui.text : '#A9AEB6' }}>{q3 || 'Nome, SKU ou código de barras'}{ct && <Caret t={t} />}</Abs></Box></div>}
    {s.kp > 0 && <Box y={156} h={90} style={{ opacity: s.kp, transform: `scale(${.97 + .03 * s.kp})` }}><PIcon x={16} y={22} />
      <Abs x={74} y={20} style={{ ...F(17, 700), color: ui.text }}>Almofada Cloud Cinza</Abs><Abs x={74} y={48} style={{ ...F(14, 500), color: ui.sub }}>18 na loja</Abs>
      <Abs x={470} y={34} style={{ ...F(14, 600), color: ui.sub, textDecoration: 'underline' }}>Trocar</Abs></Box>}
    <div style={{ opacity: .4 + .6 * s.kp }}><Lbl y={270}>Quantidade que pode sair</Lbl>
      <Step x={28} y={296} q={s.q} t={t} w={170} tc={s.q === 8 ? EV.plus1 + .84 : null} pp={Math.max(...[...Array(7)].map((_, i) => tap(t, EV.plus1 + i * .14)))} />
      <Lbl y={362}>Observação (opcional)</Lbl><Box y={388} h={60} style={{ border: `1.5px solid ${co ? C.blue : ui.line}` }}><Abs x={16} y={18} style={{ ...F(16, 500), color: ui.text }}>{ob}{co && <Caret t={t} />}</Abs></Box>
      <Abs x={28} y={466} w={540} style={{ ...F(13.5, 500), color: ui.muted, opacity: 1 - s.rk }}>Deixe na loja o que você precisa para vender e para o mostruário.</Abs></div>
    {s.rk > .01 && <Abs x={28} y={244} w={544} h={144} style={{ borderRadius: 14, background: '#fff', boxShadow: '0 18px 40px rgba(20,27,38,.16), 0 0 0 1px rgba(20,27,38,.08)', opacity: s.rk, transform: `translateY(${(1 - s.rk) * -10}px)`, overflow: 'hidden' }}>
      {[['Almofada Cloud Cinza', 'SKU ALM-CLD-CZ · 18 na loja'], ['Almofada Cloud Areia', 'SKU ALM-CLD-AR · 4 na loja']].map(([n, d], i) => <div key={n}>
        {i === 0 && <div style={{ position: 'absolute', left: 0, top: 0, width: 544, height: 72, background: `rgba(90,113,150,${.08 * tap(t, EV.pick) + .03})` }} />}
        <PIcon x={14} y={14 + i * 72} /><Abs x={72} y={14 + i * 72} style={{ ...F(16, 700), color: ui.text }}>{n}</Abs><Abs x={72} y={38 + i * 72} style={{ ...F(13, 500), color: ui.sub }}>{d}</Abs>
        {i === 0 && <div style={{ position: 'absolute', left: 14, top: 72, width: 516, height: 1, background: ui.line }} />}</div>)}</Abs>}
    <Foot h={SNH} left=""><Abs x={318} y={SNH - 56} style={{ ...F(15, 600), color: ui.sub }}>Voltar</Abs><Btn x={412} y={SNH - 70} w={160} h={48} press={tap(t, EV.sinOk)}>Sinalizar</Btn></Foot>
    <Done k={s.ok} title="Produto sinalizado" text="A equipe de reposição foi avisada no painel e por e-mail. O estoque só se movimenta quando a transferência for combinada." />
  </Modal>; };

// ---------- palco ----------
const MODALS = [['nova', EV.nova + .1, EV.send + 2.6], ['det', EV.det + .1, CH[2].a - .2], ['conf', EV.conf + .1, EV.divOk + 3.2], ['sug', EV.sug + .1, EV.rev + .35], ['rev', EV.rev + .3, CH[4].a - .6], ['sin', EV.sin + .1, EV.sinClose]];
const mk = (t, a, b) => t < a || t > b + .5 ? 0 : eo5(pr(t, a, .45)) * (1 - eio(pr(t, b, .45)));
const Screen = ({ name, t }) => <AppWindow h={H}><PainelPage t={t} />
  {t < CH[1].a && <NovaModal t={t} k={mk(t, MODALS[0][1], MODALS[0][2])} />}
  {t > CH[1].a && t < CH[2].a && <DetModal t={t} k={mk(t, MODALS[1][1], MODALS[1][2])} />}
  {t > CH[2].a && t < CH[3].a && <ConfModal t={t} k={mk(t, MODALS[2][1], MODALS[2][2])} />}
  {t > CH[3].a && t < EV.rev + 1.2 && <SugModal t={t} k={mk(t, MODALS[3][1], MODALS[3][2])} />}
  {t > EV.rev && t < CH[4].a && <NovaModal t={t} rev k={mk(t, MODALS[4][1], MODALS[4][2])} />}
  {t > CH[4].a && t < LS.r14 + .5 && <SinModal t={t} k={mk(t, MODALS[5][1], MODALS[5][2])} />}
</AppWindow>;
const BASES = [[-1, 'painel']];
const WHIPS = [];
const S = () => null;

// destaques (retângulos no espaço da tela)
const M = (x, y, w, h) => () => [MX + x, MY + y, w, h];
const R = {
  pills: () => [X0, 158, 880, 86], rep: () => [REPX, 206, REPW, 38], kpi: () => [X0, 290, 1156, 226],
  abast: () => [X0, 652, 1156, 52], quad: t => [X0, L(t).sy, 1156, 100], nova: () => [1166, 570, 250, 50], sugb: () => [900, 570, 250, 50],
  item: t => [X0, L(t).ly, 1156, 108], banner: () => [X0, 752, 1156, 80],
  search: M(28, 248, 544, 54), res1: M(28, 310, 544, 96), stock1: M(100, 366, 330, 22), it1: M(28, 318, 544, 100), step1: M(100, 374, 140, 40), obs1: M(398, 382, 150, 24),
  prio: t => { const s = nsState(t); return [MX + 28, MY + s.P + 26, 260, 40]; }, mot: t => { const s = nsState(t); return [MX + 28, MY + s.P + 116, 544, 70]; },
  nsfoot: () => [MX + 20, MY + NSH - 80, 560, 64], nsok: M(40, 350, 520, 150),
  dtot: M(28, 214, 544, 84), dapr: M(214, 214, 172, 84), denv: M(400, 214, 172, 84), dhist: M(20, 612, 560, 190), dparc: M(42, 526, 516, 58), dstep: M(20, 126, 560, 66),
  cprod: M(28, 176, 544, 172), cord: M(16 + 28, 176 + 80, 520, 40), cnao: M(28, 104, 544, 54), cbtn: t => { const h = cfState(t).h; return [MX + 352, MY + h - 70, 220, 48]; },
  cstep: M(406, 256, 150, 40), cdiv: M(42, 308, 512, 64), cseg: M(42, 350, 484, 40), ctxt: M(42, 402, 484, 70), cfoto: M(42, 480, 230, 60),
  redist: t => [X0, RY(t), 1156, RH(t)], sinb: t => [X0 + 948, RY(t) + 19, 190, 46], redrow: t => [X0, RY(t) + 84, 1156, 64], retirar: t => [X0 + 1040, RY(t) + 100, 96, 32],
  saidas: t => [X0, RY(t) + RH(t) + 20, 1156, 76],
  snsearch: M(28, 182, 544, 54), snres: M(28, 244, 544, 72), snstock: M(100, 202, 120, 26), snqty: M(28, 296, 170, 40), snobs: M(28, 388, 544, 60), snbtn: () => [MX + 412, MY + SNH - 70, 160, 48], snok: M(40, 350, 520, 130),
  sline: M(138, 388, 410, 44), sstep: M(138, 438, 140, 40), schk: M(44, 340, 24, 24), schk2: M(44, 528, 24, 24), sfoot: () => [MX + 352, MY + SGH - 70, 220, 48],
};
const RINGS = [
  [K.r1painel + .4, K.r1bot - .1, 'pills'], [K.r1bot - .1, EV.tabRep + .4, 'rep'],
  [K.r2data - .1, K.r2quad, 'abast'], [K.r2quad, K.r2ped, 'quad'], [K.r2ped, EV.nova + .2, 'nova'],
  [K.r3dig, TYPE.q1[0] + 1.2, 'search'], [K.r3lista, K.r3achou, 'stock1'], [K.r3achou, EV.add1, 'res1'],
  [K.r4qtd + .2, EV.plus0 + 1.6, 'step1'], [K.r4obs - .1, K.r4pri, 'obs1'], [K.r4pri, K.r4mot, 'prio'], [K.r4mot, LS.r5 - .3, 'mot'],
  [K.r5res, EV.send + .1, 'nsfoot'], [K.r5num, K.r5nao + 1.2, 'nsok'],
  [K.r6passa, K.r6toque - .2, 'quad'], [K.r6toque - .2, EV.det + .2, 'item'], [K.r6apr, K.r6envi, 'dapr'], [K.r6envi, K.r6hist, 'denv'], [K.r6hist, K.r6parc, 'dhist'], [K.r6parc, CH[2].a - .3, 'dparc'],
  [K.r7aviso, EV.conf + .2, 'banner'],
  [K.r8prod, K.r8ordem, 'cprod'], [K.r8ordem, K.r8certo, 'cord'], [K.r8certo, K.r8nao, 'cbtn'], [K.r8nao, LS.r9 - .3, 'cnao'],
  [K.r9dim, EV.minus + .5, 'cstep'], [K.r9perg + .5, K.r9esc, 'cdiv'], [K.r9esc, K.r9desc, 'cseg'], [K.r9desc, K.r9fotos, 'ctxt'], [K.r9fotos, EV.foto + 1.0, 'cfoto'], [EV.foto + 1.0, EV.divOk + .2, 'cbtn'],
  [K.r10gan, EV.sug + .2, 'sugb'], [K.r10olha, K.r10sug2 + .8, 'sline'], [K.r10sug2 + .8, K.r10aceita, 'sstep'], [K.r10aceita, K.r10ajusta, 'schk'], [K.r10ajusta, K.r10fora, 'sstep'], [K.r10fora, K.r10fora + 1.0, 'schk2'], [K.r10fora + 1.0, EV.rev + .2, 'sfoot'],
  [K.r10env, CH[4].a - .3, 'nsfoot'],
  [K.r12contr + .3, K.r12quadro + 1.6, 'redist'], [K.r12quadro + 1.6, EV.sin + .2, 'sinb'],
  [K.r13busq, TYPE.q3[0] + 1.0, 'snsearch'], [TYPE.q3[0] + 1.0, EV.pick + .1, 'snres'], [K.r13mostra, K.r13inf, 'snstock'], [K.r13inf, K.r13obs - .1, 'snqty'], [K.r13obs, K.r13sinE - 1.0, 'snobs'],
  [K.r13sinE - 1.0, EV.sinOk + .2, 'snbtn'], [K.r13eq, EV.sinClose - .1, 'snok'],
  [K.r14lista + .2, K.r14quando + .3, 'redrow'], [K.r14quando + .6, K.r14volta, 'saidas'], [K.r14ret - .3, WEND - .3, 'retirar'],
];
// câmera
const CAM = [
  { t: 0, d: 0, z: .56, cx: 720, cy: 500, ry: -20, rx: 9 },
  { t: LS.r1 + 1.4, d: 2.6, z: .78, cx: 650, cy: 330 },
  { t: K.r1painel + .4, d: 1.1, z: 1.0, cx: 560, cy: 220 },
  { t: LS.r2 + .4, d: 1.3, z: .8, cx: 640, cy: 690 },
  { t: K.r2data + .2, d: .9, z: 1.0, cx: 560, cy: 680 },
  { t: K.r2quad + .2, d: .9, z: .8, cx: 640, cy: 760 },
  { t: K.r2ped + .3, d: .9, z: 1.05, cx: 1010, cy: 610 },
  { t: K.r3dig + .3, d: 1.4, z: 1.12, cx: 935, cy: 380 },
  { t: LS.r4 + .1, d: 1.0, z: 1.05, cx: 940, cy: 520 },
  { t: K.r4pri + .2, d: .9, z: 1.05, cx: 940, cy: 680 },
  { t: K.r5res + .3, d: 1.0, z: 1.08, cx: 935, cy: 880 },
  { t: EV.send + .9, d: 1.1, z: 1.0, cx: 945, cy: 470 },
  { t: CH[1].b - .2, d: 0, z: .8, cx: 640, cy: 730 },
  { t: K.r6passa + .2, d: 1.0, z: .84, cx: 640, cy: 790 },
  { t: EV.det + 1.0, d: 1.1, z: 1.1, cx: 935, cy: 330 },
  { t: K.r6hist + .2, d: .9, z: 1.05, cx: 940, cy: 680 },
  { t: K.r6parc + .2, d: .8, z: 1.1, cx: 935, cy: 580 },
  { t: CH[2].b - .2, d: 0, z: .82, cx: 650, cy: 760 },
  { t: K.r8prod + .3, d: 1.3, z: 1.1, cx: 935, cy: 300 },
  { t: K.r8certo + .1, d: .9, z: 1.0, cx: 945, cy: 560 },
  { t: K.r8nao + .1, d: .9, z: 1.1, cx: 935, cy: 260 },
  { t: K.r9dim + .1, d: .8, z: 1.12, cx: 935, cy: 300 },
  { t: K.r9perg + .5, d: 1.0, z: 1.0, cx: 945, cy: 470 },
  { t: K.r9desc + .1, d: .8, z: 1.1, cx: 935, cy: 470 },
  { t: EV.foto + 1.1, d: 1.0, z: 1.0, cx: 945, cy: 760 },
  { t: EV.divOk + .9, d: 1.0, z: 1.0, cx: 945, cy: 520 },
  { t: CH[3].b - .2, d: 0, z: .84, cx: 760, cy: 640 },
  { t: K.r10gan + .3, d: .75, z: 1.05, cx: 1000, cy: 610 },
  { t: EV.sug + 1.2, d: 1.1, z: 1.1, cx: 935, cy: 470 },
  { t: K.r10fora + 1.0, d: .9, z: 1.05, cx: 940, cy: 820 },
  { t: EV.rev + 1.2, d: 1.0, z: 1.0, cx: 945, cy: 600 },
  { t: CH[4].b - .2, d: 0, z: .78, cx: 690, cy: 930 },
  { t: K.r12contr + .3, d: 1.4, z: .8, cx: 690, cy: 1000 },
  { t: K.r12quadro + 1.8, d: 1.0, z: 1.05, cx: 1080, cy: 1000 },
  { t: EV.sin + 1.0, d: 1.0, z: 1.05, cx: 940, cy: 380 },
  { t: K.r13inf + .2, d: .9, z: 1.1, cx: 935, cy: 360 },
  { t: K.r13obs + .2, d: .9, z: 1.05, cx: 940, cy: 470 },
  { t: LS.r14 + .3, d: 1.2, z: .8, cx: 690, cy: 1050 },
  { t: K.r14ret - .2, d: 1.0, z: 1.0, cx: 1000, cy: 1070 },
].map(k => ({ ry: -8, rx: 3, ...k }));
function camAt(t) { let v = { ...CAM[0] };
  for (const k of CAM.slice(1)) { const p = eio(pr(t, k.t - k.d, k.d)); if (p <= 0) break; for (const f of ['z', 'cx', 'cy', 'ry', 'rx']) v[f] = lerp(v[f], k[f], p); }
  v.ry += Math.sin(t * .23) * .8; v.rx += Math.cos(t * .19) * .5; return v; }
// cursor: trechos com pontos [tempo, x, y] e cliques
const NFX = MX + 28, NFY = MY + 318;
const CUR = [
  { a: K.r1bot - 1.2, b: EV.tabRep + .7, pts: [[K.r1bot - 1.2, 900, 420], [EV.tabRep - .08, REPX + REPW / 2, 225]], clicks: [EV.tabRep - .02] },
  { a: EV.nova - 1.2, b: EV.nova + .6, pts: [[EV.nova - 1.2, 1100, 760], [EV.nova - .08, 1291, 595]], clicks: [EV.nova - .02] },
  { a: TYPE.q1[0] - 1.1, b: EV.add2 + .6, pts: [[TYPE.q1[0] - 1.1, 1000, 520], [TYPE.q1[0] - .3, MX + 300, MY + 275], [EV.add1 - .8, MX + 300, MY + 275], [EV.add1 - .08, MX + 502, MY + 358], [TYPE.q2[0] - .5, MX + 502, MY + 358], [TYPE.q2[0] - .2, MX + 300, MY + 275], [EV.add2 - .8, MX + 300, MY + 275], [EV.add2 - .08, MX + 502, MY + 358]], clicks: [TYPE.q1[0] - .25, EV.add1 - .02, TYPE.q2[0] - .15, EV.add2 - .02] },
  { a: EV.plus0 - 1.0, b: EV.urg + .7, pts: [[EV.plus0 - 1.0, MX + 300, MY + 520], [EV.plus0 - .08, NFX + 72 + 122, NFY + 76], [EV.plus0 + 1.4, NFX + 72 + 122, NFY + 76], [EV.urg - .08, MX + 28 + 196, MY + 342 + 2 * NIT + 46]], clicks: [...[...Array(9)].map((_, i) => EV.plus0 + i * .13 - .02), EV.urg - .02] },
  { a: EV.send - 1.1, b: EV.send + .6, pts: [[EV.send - 1.1, MX + 380, MY + 820], [EV.send - .08, MX + 492, MY + NSH - 46]], clicks: [EV.send - .02] },
  { a: EV.det - 1.1, b: EV.det + .6, pts: [[EV.det - 1.1, 1100, 700], [EV.det - .08, 1372, 726 + 124 + 52]], clicks: [EV.det - .02] },
  { a: EV.conf - 1.1, b: EV.conf + .6, pts: [[EV.conf - 1.1, 1100, 650], [EV.conf - .08, X0 + 1018 + 59, 752 + 40]], clicks: [EV.conf - .02] },
  { a: EV.minus - 1.0, b: EV.minus + .6, pts: [[EV.minus - 1.0, MX + 300, MY + 300], [EV.minus - .08, MX + 28 + 378 + 21, MY + 176 + 100]], clicks: [EV.minus - .02] },
  { a: EV.av - 1.0, b: EV.foto + .6, pts: [[EV.av - 1.0, MX + 420, MY + 300], [EV.av - .08, MX + 42 + 260, MY + 308 + 62], [EV.foto - .9, MX + 42 + 165, MY + 308 + 62], [EV.foto - .08, MX + 42 + 78, MY + 308 + 198]], clicks: [EV.av - .02, EV.foto - .02] },
  { a: EV.divOk - 1.1, b: EV.divOk + .6, pts: [[EV.divOk - 1.1, MX + 300, MY + 900], [EV.divOk - .08, MX + 462, MY + cfState(EV.divOk).h - 46]], clicks: [EV.divOk - .02] },
  { a: EV.sug - 1.1, b: EV.sug + .6, pts: [[EV.sug - 1.1, 1100, 760], [EV.sug - .08, 1025, 595]], clicks: [EV.sug - .02] },
  { a: EV.sin - 1.1, b: EV.sin + .6, pts: [[EV.sin - 1.1, 1000, 900], [EV.sin - .08, X0 + 948 + 95, RY(EV.sin) + 42]], clicks: [EV.sin - .02] },
  { a: TYPE.q3[0] - 1.0, b: EV.pick + .6, pts: [[TYPE.q3[0] - 1.0, MX + 300, MY + 420], [TYPE.q3[0] - .3, MX + 300, MY + 209], [EV.pick - .8, MX + 300, MY + 209], [EV.pick - .08, MX + 300, MY + 280]], clicks: [TYPE.q3[0] - .25, EV.pick - .02] },
  { a: EV.plus1 - 1.0, b: EV.sinOk + .6, pts: [[EV.plus1 - 1.0, MX + 300, MY + 300], [EV.plus1 - .08, MX + 177, MY + 316], [EV.plus1 + 1.0, MX + 177, MY + 316], [TYPE.obs3[0] - .3, MX + 300, MY + 418], [EV.sinOk - 1.0, MX + 300, MY + 418], [EV.sinOk - .08, MX + 492, MY + SNH - 46]],
    clicks: [...[...Array(7)].map((_, i) => EV.plus1 + i * .14 - .02), TYPE.obs3[0] - .25, EV.sinOk - .02] },
  { a: K.r14ret - 1.2, b: WEND - .2, pts: [[K.r14ret - 1.2, 1000, 900], [K.r14ret - .1, X0 + 1088, RY(K.r14ret) + 122]], clicks: [] },
  { a: EV.adj - 1.0, b: EV.rev + .6, pts: [[EV.adj - 1.0, MX + 400, MY + 520], [EV.adj - .08, MX + 28 + 110 + 21, MY + 318 + 140], [EV.rev - 1.0, MX + 28 + 110 + 21, MY + 318 + 140], [EV.rev - .08, MX + 462, MY + SGH - 46]], clicks: [EV.adj - .02, EV.rev - .02] },
];

const Ring = ({ t, a, b, r }) => { const k = env(t, a, b, .35, .3); if (k <= 0) return null; const [x, y, w, h] = R[r](t), p = .5 + .5 * Math.sin((t - a) * 5), g = 8;
  return <div style={{ position: 'absolute', left: x - g, top: y - g, width: w + 2 * g, height: h + 2 * g, borderRadius: 16, border: `3px solid ${C.coral}`, boxShadow: `0 0 ${18 + 10 * p}px rgba(228,121,111,${.45 * k}), inset 0 0 0 1px rgba(255,255,255,.6)`, opacity: k, transform: `scale(${1.08 - .08 * eo5(pr(t, a, .45))})`, pointerEvents: 'none' }} />; };
const Cursor = ({ t, z }) => <>{CUR.map((c, i) => { if (t < c.a || t > c.b) return null; const o = env(t, c.a, c.b, .3, .3);
  let [, x, y] = c.pts[0]; for (let j = 1; j < c.pts.length; j++) { const [t0] = c.pts[j - 1], [t1, px, py] = c.pts[j]; const p = eio(pr(t, t0 + .12, t1 - t0 - .12)); x = lerp(x, px, p); y = lerp(y, py, p); }
  const clk = c.clicks.find(tc => t >= tc && t < tc + .5), cp = clk ? pr(t, clk, .5) : 0, s = 1 / z, press = c.clicks.some(tc => Math.abs(t - tc) < .09) ? .86 : 1;
  return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `scale(${s})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
    {clk && <div style={{ position: 'absolute', left: -30, top: -30, width: 60, height: 60, borderRadius: 30, border: `3px solid ${C.coral}`, opacity: 1 - cp, transform: `scale(${.3 + 1.2 * eo(cp)})` }} />}
    <svg width="34" height="40" viewBox="0 0 34 40" style={{ position: 'absolute', left: -4, top: -3, transform: `scale(${press})`, transformOrigin: '4px 3px', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.28))' }}>
      <path d="M5 3 L5 31 L12 24.5 L17 36 L22 33.8 L17 22.5 L26.5 22.5 Z" fill="#fff" stroke="#15171A" strokeWidth="2" strokeLinejoin="round" /></svg></div>; })}</>;


// ---------- palco das telas ----------
const SX = 1235, SY = 540;
const UIStage = ({ t }) => { const cam = camAt(t); let cur = 0; for (let i = 0; i < BASES.length; i++) if (t >= BASES[i][0]) cur = i;
  const prev = cur > 0 && t < BASES[cur][0] + .3 ? cur - 1 : -1, xf = prev >= 0 ? eio(pr(t, BASES[cur][0], .3)) : 1;
  const wb = Math.max(0, ...WHIPS.map(w => 1 - Math.abs(t - w) / .3));
  const foc = RINGS.map(([a, b, r]) => [env(t, a, b, .35, .3), r]).filter(([k]) => k > .002), fk = Math.max(0, ...foc.map(f => f[0]));
  const screens = <>{prev >= 0 && <div style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - xf }}><Screen name={BASES[prev][1]} t={t} /></div>}
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: xf }}><Screen name={BASES[cur][1]} t={t} /></div></>;
  return <AbsoluteFill style={{ perspective: '2600px', perspectiveOrigin: `${SX}px ${SY}px` }}>
    <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${SX}px, ${SY + Math.sin(t * .5) * 4}px) rotateY(${cam.ry}deg) rotateX(${cam.rx}deg) scale(${cam.z}) translate(${-cam.cx}px, ${-cam.cy}px)`, filter: wb > .02 ? `blur(${wb * 10}px)` : 'none' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 1300, filter: fk > .01 ? `blur(${2.6 * fk}px) brightness(${1 - .14 * fk}) saturate(${1 - .3 * fk})` : 'none' }}>{screens}</div>
      {foc.map(([k, r], i) => { const [x, y, w, h] = R[r](t), g = 10;
        return <div key={'f' + i} style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 1300, opacity: clamp(k * 1.6), clipPath: `inset(${y - g}px ${1440 - x - w - g}px ${1300 - y - h - g}px ${x - g}px round 16px)` }}>{screens}</div>; })}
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
const Col = ({ t, a, b, eye, lines, size = 64, children }) => { if (t < a - .05 || t > b + .05) return null; const ko = ei(pr(t, b - .35, .35));
  return <div style={{ position: 'absolute', left: 120, top: 0, width: 680, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: 1 - ko, transform: `translateX(${-ko * 40}px) scale(${1 + .04 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
    <div style={{ ...F(21, 700), color: C.coral, letterSpacing: '.2em', textTransform: 'uppercase', marginBottom: 22, opacity: eo(pr(t, a, .5)) }}>{eye}</div>
    {lines.map(([tt, s], i) => <Words key={i} t={t} t0={tt ?? a + .1 + i * .12} text={s} size={size} />)}
    <div style={{ marginTop: 16 }}>{children}</div></div>; };
const LeftCols = ({ t }) => <>
  <Col t={t} a={7.2} b={LS.r2 - .35} eye="Painel do Líder" size={60} lines={[[null, 'Tudo começa'], [null, 'no Painel do Líder.']]}>
    <Callout t={t} t0={K.r1ped} text="Pedir reposição para a loja" icon="check" /><Callout t={t} t0={K.r1acomp} text="Acompanhar o pedido" icon="check" />
    <Callout t={t} t0={K.r1conf} text="Confirmar quando chegar" icon="check" /><Callout t={t} t0={K.r1bot} text="Toque em Reposição" icon="info" strong /></Col>
  <Col t={t} a={LS.r2 - .3} b={LS.r3 - .35} eye="Passo 1 · Tela de Reposição" size={58} lines={[[null, 'Próximo'], [null, 'abastecimento'], [null, 'e etapas.']]}>
    <Callout t={t} t0={K.r2data} text="Data e horário limite para pedir" icon="dot" /><Callout t={t} t0={K.r2hora + .9} text="Aparece com a rotina da loja cadastrada" icon="info" /><Callout t={t} t0={K.r2quad} text="Quatro quadros: a etapa de cada pedido" icon="dot" />
    <Callout t={t} t0={K.r2ped} text="Toque em Nova solicitação" icon="check" strong /></Col>
  <Col t={t} a={LS.r3 - .3} b={LS.r4 - .35} eye="Passo 2 · Buscar o produto" size={58} lines={[[null, 'Nome, SKU ou'], [null, 'código de barras.']]}>
    <Callout t={t} t0={K.r3lista} text="Veja quanto a loja tem hoje" icon="check" /><Callout t={t} t0={K.r3so + .6} text="Saldo desatualizado? Confira a prateleira" icon="info" />
    <Callout t={t} t0={K.r3achou} text="Adicionar, um produto de cada vez" icon="check" strong /></Col>
  <Col t={t} a={LS.r4 - .3} b={LS.r5 - .35} eye="Passo 3 · Quantidade e prioridade" size={58} lines={[[null, 'Quantas unidades'], [null, 'de cada produto?']]}>
    <Callout t={t} t0={K.r4obs} text="Observação no item, se precisar" icon="dot" /><Callout t={t} t0={K.r4pri} text="Prioridade: Normal ou Urgente" icon="check" />
    <Callout t={t} t0={K.r4urg} text="Urgente só quando for de verdade" icon="info" /><Callout t={t} t0={K.r4mot} text="Urgente pede o motivo" icon="check" strong />
    <Callout t={t} t0={K.r4mot + 1.2} text="Não terminou? Salvar rascunho" icon="dot" /></Col>
  <Col t={t} a={LS.r5 - .3} b={CH[1].a + .05} eye="Passo 4 · Enviar" size={60} lines={[[null, 'Enviou.'], [null, 'Equipe avisada.']]}>
    <Callout t={t} t0={K.r5res} text="Confira o resumo no rodapé" icon="check" /><Callout t={t} t0={K.r5num} text="O pedido recebe um número" icon="check" />
    <Callout t={t} t0={K.r5email} text="Aviso no painel e por e-mail" icon="check" /><Callout t={t} t0={K.r5nao} text="Não precisa mandar mensagem" icon="x" strong />
    <Callout t={t} t0={K.r5nao + 1.3} text="Produto já em outro pedido? Explique" icon="info" /></Col>
  <Col t={t} a={CH[1].b - .1} b={CH[2].a + .05} eye="Passo 5 · Acompanhar" size={60} lines={[[null, 'Análise,'], [null, 'preparação'], [null, 'e envio.']]}>
    <Callout t={t} t0={K.r6toque} text="Toque no pedido para ver tudo" icon="check" /><Callout t={t} t0={K.r6apr} text="Aprovado, enviado e histórico" icon="dot" />
    <Callout t={t} t0={K.r6parc} text="Aprovação parcial mostra o motivo" icon="info" strong /><Callout t={t} t0={K.r6mot + 1.0} text="Dúvida? Comente no próprio pedido" icon="dot" /></Col>
  <Col t={t} a={CH[2].b - .1} b={LS.r8 - .35} eye="Passo 6 · Chegou" size={60} lines={[[null, 'Chegou?'], [null, 'Confirme o'], [null, 'recebimento.']]}>
    <Callout t={t} t0={K.r7aviso} text="O aviso aparece no topo" icon="check" /><Callout t={t} t0={K.r7assim} text="Entrega na loja: toque em Confirmar" icon="check" strong />
    <Callout t={t} t0={K.r7assim + 2.4} text="O número no menu mostra o que espera você" icon="info" /></Col>
  <Col t={t} a={LS.r8 - .3} b={LS.r9 - .35} eye="Passo 7 · Conferir" size={60} lines={[[null, 'Mercadoria'], [null, 'na mão.']]}>
    <Callout t={t} t0={K.r8prod} text="Produto por produto" icon="check" /><Callout t={t} t0={K.r8ordem} text="Chegaram em ordem: em perfeito estado" icon="check" />
    <Callout t={t} t0={K.r8nao} text="Não chegou? Ligue a chave" icon="info" /><Callout t={t} t0={K.r8chave + .8} text="Só confirme o que chegou de verdade" icon="x" strong /></Col>
  <Col t={t} a={LS.r9 - .3} b={CH[3].a + .05} eye="Passo 8 · Algo veio errado" size={58} lines={[[null, 'Falta, avaria'], [null, 'ou produto'], [null, 'incorreto.']]}>
    <Callout t={t} t0={K.r9dim} text="Diminua a quantidade em ordem" icon="check" /><Callout t={t} t0={K.r9esc} text="Escolha, descreva e adicione fotos" icon="check" />
    <Callout t={t} t0={EV.divOk} text="Confirmar com divergência" icon="check" strong /><Callout t={t} t0={K.r9eq} text="Avaria não entra como recebido" icon="info" />
    <Callout t={t} t0={K.r9eq + 1.4} text="Veio a mais? Use Chegou a mais" icon="dot" /></Col>
  <Col t={t} a={CH[3].b - .1} b={CH[4].a + .05} eye="Passo 9 · Sugestões" size={60} lines={[[null, 'O sistema sugere.'], [null, 'Você decide.']]}>
    <Callout t={t} t0={K.r10olha} text="Estoque, vendas e o que está a caminho" icon="dot" /><Callout t={t} t0={K.r10olha + 2.4} text="Para os produtos do mix da loja" icon="dot" />
    <Callout t={t} t0={K.r10aceita} text="Aceite, ajuste ou deixe de fora" icon="check" />
    <Callout t={t} t0={K.r10fora + .9} text="Acima da sugestão pede explicação" icon="info" /><Callout t={t} t0={EV.rev} text="Revisar e solicitar" icon="check" strong /></Col>
  <Col t={t} a={CH[4].b - .1} b={LS.r13 - .35} eye="Passo 10 · Produto parado" size={60} lines={[[null, 'Sobrou na loja?'], [null, 'Redistribua.']]}>
    <Callout t={t} t0={K.r12nsai} text="Produto, cor ou tamanho que não gira" icon="dot" /><Callout t={t} t0={K.r12grande} text="Estoque acima do que a loja vende" icon="dot" />
    <Callout t={t} t0={K.r12outra} text="Vai para outra loja" icon="check" /><Callout t={t} t0={K.r12quadro + 1.6} text="Toque em Sinalizar produto" icon="check" strong /></Col>
  <Col t={t} a={LS.r13 - .3} b={LS.r14 - .35} eye="Passo 11 · Sinalizar" size={60} lines={[[null, 'Quanto pode'], [null, 'sair da loja?']]}>
    <Callout t={t} t0={K.r13mostra} text="O sistema mostra o saldo da loja" icon="dot" /><Callout t={t} t0={K.r13deix} text="Deixe o que precisa para vender e expor" icon="check" />
    <Callout t={t} t0={K.r13obs} text="Motivo na observação, se quiser" icon="dot" /><Callout t={t} t0={K.r13sinE + .2} text="Sinalizar não movimenta o estoque" icon="info" strong />
    <Callout t={t} t0={K.r13eq} text="Equipe avisada no painel e por e-mail" icon="check" /></Col>
  <Col t={t} a={LS.r14 - .3} b={WEND + .05} eye="Passo 12 · Depois de sinalizar" size={60} lines={[[null, 'Aguarde a'], [null, 'transferência.']]}>
    <Callout t={t} t0={K.r14lista} text="Fica na lista com a quantidade liberada" icon="check" /><Callout t={t} t0={K.r14nao} text="Não envie nada por conta própria" icon="x" strong />
    <Callout t={t} t0={K.r14saidas} text="Combinou? Aparece em Saídas da sua loja" icon="dot" /><Callout t={t} t0={K.r14ret} text="Precisa de volta? Toque em Retirar" icon="check" />
    <Callout t={t} t0={K.r14canc + .9} text="Até lá, o produto segue à venda na loja" icon="info" /></Col>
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
const DLine = ({ t, t0, text, icon = 'check', strong }) => { const k = eo5(pr(t, t0, .6));
  return <div style={{ display: 'flex', alignItems: 'center', marginTop: 16, opacity: k, transform: `translateX(${(1 - k) * -24}px)` }}><Icon k={icon} /><span style={{ ...F(28, strong ? 700 : 600), color: strong ? '#F3A59C' : '#DCE4F2', lineHeight: 1.25 }}>{text}</span></div>; };
const FIN = [[1, 'Peça', 'Painel do Líder, Reposição, Nova solicitação', K.r11peca], [2, 'Envie', 'Prioridade certa e Enviar solicitação', K.r11envie], [3, 'Acompanhe', 'Situação na lista e detalhes do pedido', K.r11acomp], [4, 'Confirme', 'Mercadoria na mão. Problema? Foto.', K.r11conf], [5, 'Redistribua', 'Produto parado? Sinalizar produto', K.r11redis]];
const DarkTexts = ({ t }) => <>
  <At y={478}><DWords t={t} t0={1.5} t1={4.35} text="TREINAMENTO DE LÍDERES" size={24} color={C.coral} ls=".24em" /></At>
  <At y={522}><DWords t={t} t0={1.7} t1={4.35} text="Reposição de estoque." size={110} /></At>
  <At y={680}><DWords t={t} t0={2.4} t1={4.35} text="Peça, acompanhe, confirme e redistribua." size={50} color={C.coral} w={600} ls="0" /></At>
  {CH.map((c, i) => <div key={i}>
    <At y={548}><DWords t={t} t0={c.a + .45} t1={c.b - .75} text={c.eye.toUpperCase()} size={24} color={C.coral} ls=".24em" /></At>
    <At y={592}><DWords t={t} t0={c.a + .6} t1={c.b - .75} text={c.title} size={104} /></At></div>)}
  <At y={286}><DWords t={t} t0={WEND + .7} t1={TEND} text="RECAPITULANDO" size={22} color={C.coral} ls=".24em" /></At>
  <At y={322}><DWords t={t} t0={WEND + .85} t1={TEND} text="Do pedido à prateleira." size={72} /></At>
  <div style={{ position: 'absolute', left: 184, top: 466, width: 1552, display: 'flex', gap: 20 }}>{FIN.map(([n, title, sub, t0]) => { const k = eo5(pr(t, t0 - .15, .7)), ko = ei(pr(t, TEND - .35, .35));
    return <div key={n} style={{ width: 294.4, height: 244, boxSizing: 'border-box', padding: '26px 24px', borderRadius: 26, background: 'rgba(255,255,255,.075)', border: '1.5px solid rgba(255,255,255,.16)', boxShadow: '0 30px 60px rgba(0,0,0,.25)', opacity: k * (1 - ko), transform: `translateY(${(1 - k) * 40}px) scale(${1 + .05 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
      <span style={{ width: 56, height: 56, borderRadius: 28, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(26, 700), color: '#fff', transform: `scale(${backO(pr(t, t0, .5))})` }}>{n}</span>
      <div style={{ ...F(32, 700), color: '#fff', marginTop: 18 }}>{title}</div><div style={{ ...F(19, 600), color: '#C9D3E6', marginTop: 8, lineHeight: 1.3 }}>{sub}</div></div>; })}</div>
  <div style={{ position: 'absolute', left: 0, width: 1920, top: 760, display: 'flex', justifyContent: 'center', gap: 60, opacity: 1 - ei(pr(t, TEND - .35, .35)) }}>
    <DLine t={t} t0={K.r11sempre} text="Confira antes de confirmar" /><DLine t={t} t0={K.r11reg} text="Problema? Registre com foto" icon="info" strong /><DLine t={t} t0={K.r11redis} text="Parado ou sobrando? Sinalize" icon="info" /></div>
</>;


// ---------- 3D ----------
function Env() { const { gl, scene } = useThree(); useMemo(() => { gl.localClippingEnabled = true; const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .55; }, [gl, scene]); return null; }
function buildModels(shape) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, sheen: .8, sheenRoughness: .5, sheenColor: '#cfdaf2', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 14, curveSegments: 32 }); g.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(g, mat)); icon.userData.w = 1.667 + .22;
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .4, clearcoat: .6, clearcoatRoughness: .25, ...o });
  const cardboard = (body, tape, w = 1.1, h = .76, d = .86) => { const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, .07), new THREE.MeshPhysicalMaterial({ color: body, roughness: .55, clearcoat: .25, clearcoatRoughness: .5, sheen: .4 })));
    const tm = phys(tape, { roughness: .3, clearcoat: .8, clearcoatRoughness: .2 });
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(w + .018, .02, d * .23), tm); t1.position.y = h / 2 + .005; grp.add(t1);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(.02, h * .53, d * .23), tm); t2.position.set(w / 2 + .006, h * .26, 0); grp.add(t2);
    const t3 = t2.clone(); t3.position.x = -w / 2 - .006; grp.add(t3);
    return grp; };
  const boxes = [['#EADBC8', '#E4796F'], ['#E4796F', '#FFFFFF'], ['#5A7196', '#EADBC8']].map(([b, tp]) => cardboard(b, tp));
  // Parte 2 (acompanhar): caminhão de entrega com as rodas girando
  const truck = new THREE.Group(), tb = new THREE.Group(); truck.add(tb);
  const cargo = new THREE.Mesh(new RoundedBoxGeometry(1.75, 1.05, 1.0, 6, .1), mat.clone()); cargo.position.set(-.35, .2, 0); tb.add(cargo);
  tb.children[0].material.transparent = false;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.5, .12, 1.02), phys(C.coral)); stripe.position.set(-.35, -.05, 0); tb.add(stripe);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(.72, .8, .96, 6, .14), phys(C.coral)); cab.position.set(.92, .07, 0); tb.add(cab);
  const win = new THREE.Mesh(new RoundedBoxGeometry(.3, .3, .98, 3, .06), phys('#1D2846', { metalness: .3, roughness: .2, clearcoat: 1 })); win.position.set(1.13, .24, 0); tb.add(win);
  const chas = new THREE.Mesh(new THREE.BoxGeometry(2.4, .1, .8), phys('#1D2846')); chas.position.set(.1, -.37, 0); tb.add(chas);
  const tyre = phys('#141B26', { roughness: .7, clearcoat: .1 }), hub = phys('#D9E0EC', { metalness: .5 }), wheels = [];
  [[-.75, .5], [-.75, -.5], [.9, .5], [.9, -.5]].forEach(([x, z]) => { const wg = new THREE.Group(); const ty = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .16, 32), tyre); ty.rotation.x = Math.PI / 2; wg.add(ty);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .17, 6), hub); hb.rotation.x = Math.PI / 2; wg.add(hb); wg.position.set(x, -.45, z); tb.add(wg); wheels.push(wg); });
  tb.position.x = -.08;
  truck.userData = { w: 2.7, anim: (p, t) => { wheels.forEach(w => { w.rotation.z = -t * 6; }); tb.position.y = Math.abs(Math.sin(t * 9)) * .025; } };
  // Parte 3 (receber e conferir): caixa da remessa com selo de conferido
  const recv = new THREE.Group(); const cb = cardboard('#EADBC8', C.coral, 1.5, 1.05, 1.15); recv.add(cb);
  const badge = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .12, 64), phys(ui.green)); disc.rotation.x = Math.PI / 2; badge.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.45, .035, 16, 64), phys('#F1F3F7')); badge.add(ring);
  const ck = new THREE.Shape([[-.46, .02], [-.3, .18], [-.12, 0], [.34, .46], [.5, .3], [-.12, -.32]].map(([x, y]) => new THREE.Vector2(x * .48, y * .48)));
  const ckm = new THREE.Mesh(new THREE.ExtrudeGeometry(ck, { depth: .06, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 3 }), phys('#FFFFFF')); ckm.position.z = .06; badge.add(ckm);
  badge.position.set(.62, -.3, .66); recv.add(badge);
  recv.userData = { w: 2.2, anim: p => { badge.scale.setScalar(Math.max(.001, backO(clamp(p * 1.3)))); badge.rotation.z = (1 - clamp(p * 1.3)) * -1.2; } };
  // Parte 4 (sugestões): barras subindo com a seta de tendência
  const chart = new THREE.Group(); const base = new THREE.Mesh(new RoundedBoxGeometry(2.3, .1, .9, 3, .04), mat.clone()); base.material.transparent = false; base.position.y = -.75; chart.add(base);
  const bars = [[.55, '#8FA3C4'], [.85, '#6F87B0'], [1.15, C.blue], [1.55, C.coral]].map(([h, c], i) => { const bg = new THREE.Group(); const bm = new THREE.Mesh(new RoundedBoxGeometry(.36, h, .4, 4, .06), phys(c)); bm.position.y = h / 2; bg.add(bm);
    bg.position.set(-.78 + i * .52, -.7, 0); chart.add(bg); return bg; });
  const arr = new THREE.Group(), am = phys(C.coralD); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.9, 16), am); shaft.rotation.z = -Math.PI / 2 + .55; arr.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(.12, .26, 24), am); head.position.set(.92 * Math.cos(.55), .92 * Math.sin(.55), 0); head.rotation.z = -Math.PI / 2 + .55; arr.add(head); arr.position.set(-.1, .15, .3); chart.add(arr);
  chart.userData = { w: 2.5, anim: p => { bars.forEach((b, i) => { b.scale.y = Math.max(.02, backO(clamp(p * 1.6 - i * .18))); }); arr.scale.setScalar(Math.max(.001, eo(clamp(p * 1.5 - .5)))); } };
  // Parte 5 (redistribuir): duas caixas trocam de lugar dentro de um círculo de setas
  const redis = new THREE.Group(), bA = cardboard('#EADBC8', C.coral, .78, .54, .6), bB = cardboard('#5A7196', '#EADBC8', .78, .54, .6); redis.add(bA, bB);
  const am2 = phys(C.coral), arrows = new THREE.Group(); redis.add(arrows);
  [[20, 160], [200, 340]].forEach(([a0, a1]) => { const arc = new THREE.Mesh(new THREE.TorusGeometry(1.12, .055, 14, 64, (a1 - a0) * Math.PI / 180), am2); arc.rotation.z = a0 * Math.PI / 180; arrows.add(arc);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(.15, .32, 28), am2), a = a1 * Math.PI / 180; hd.position.set(1.12 * Math.cos(a), 1.12 * Math.sin(a), 0); hd.rotation.z = a; arrows.add(hd); });
  arrows.position.z = -.25;
  redis.userData = { w: 2.6, anim: (p, t) => { const th = Math.PI * eio(p); bA.position.set(.62 * Math.cos(Math.PI + th), .3 * Math.sin(Math.PI + th), .25 * Math.sin(th)); bB.position.set(.62 * Math.cos(th), .3 * Math.sin(th), -.25 * Math.sin(th));
    bA.rotation.set(.35, .5 + th * .5, 0); bB.rotation.set(.35, -.4 - th * .5, 0); arrows.rotation.z = -th * .5; } };
  return { icon, boxes, objs: [null, truck, recv, chart, redis] };
}
function iconState(t) {
  if (t < CH[0].b - 1.05) { const k = eo5(pr(t, .3, 2.6)), upk = eio(pr(t, 1.2, 1.4)), ch = eio(pr(t, 4.0, 1.0));
    return { x: 960, y: lerp(540 - 220 * upk, 330, ch), z: 0, w: lerp(lerp(360, 210, upk), 200, ch), ry: -.6 * (1 - k) + Math.sin(t * .5) * .1, rx: .1, op: clamp(pr(t, .2, .6)), key: eo(pr(t, .2, 2.8)) }; }
  for (const c of CH) {
    if (c !== CH[0] && t >= c.a + .2 && t < c.b - 1.05) { if (t < c.b - 1.32) return { x: 960, y: 330, z: 0, w: 0, ry: 0, rx: .1, op: 0, key: eo5(pr(t, c.a + .2, .8)) }; const k = backO(pr(t, c.b - 1.32, .27)); return { x: 960, y: 330, z: 0, w: 200 * clamp(k, 0, 1.2), ry: (1 - clamp(k)) * 2.5, rx: .1, op: clamp(pr(t, c.b - 1.32, .08)), key: 1 }; }
    if (t >= c.b - 1.05 && t < c.b - .5) { const p = pr(t, c.b - 1.05, .55), e = eio(p); return { x: 960, y: lerp(330, 540, e), z: 0, w: lerp(200, 300, e), ry: Math.PI * 2 * e, rx: .1 * (1 - e), op: 1, key: 1, still: 1 }; }
  }
  if (t >= WEND + .2) { const k = eo5(pr(t, WEND + .2, .9)), e = eio(pr(t, TEND, 1.2));
    return { x: 960, y: lerp(170, 400, e), z: -4 * (1 - k), w: lerp(130, 190, e), ry: (1 - k) * -1.2 + Math.sin(t * .6) * .1, rx: .1, op: k, key: 1 }; }
  return null;
}
function objState(t) { for (let i = 1; i < CH.length; i++) { const c = CH[i]; if (t >= c.a + .15 && t < c.b - 1.05) { const ki = eo5(pr(t, c.a + .15, .9)), ko = eio(pr(t, c.b - 1.42, .3));
    return { i, x: 960, y: 330 + 40 * (1 - ki), z: -3 * (1 - ki), w: 300 * (.4 + .6 * ki) * (1 - ko), ry: (1 - ki) * -1.4 + ko * 3 + Math.sin(t * .7) * .22 - .35, rx: .22 + Math.sin(t * .5) * .05, p: eio(pr(t, c.a + .6, 1.2)), op: ki * (1 - ko) }; } } return null; }
function Scene3D({ t, m }) {
  const s = iconState(t), icon = m.icon;
  if (!s || s.op < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s.x), wy(s.y + (s.still ? 0 : Math.sin(t * 1.1) * 4)), s.z); icon.rotation.set(s.rx, s.ry, 0); icon.scale.setScalar(s.w * U / icon.userData.w); icon.children[0].material.opacity = s.op; }
  [[-700, .9, -2, .85], [700, 1.4, 1.0, 1.05], [-930, 2.0, -5.5, .8]].forEach(([x0, t0, z, sp], i) => { const c = m.boxes[i], p = (t - t0) / 3.6;
    if (t > 4.6 || p < 0 || p > 1) { c.visible = false; return; } c.visible = true;
    c.position.set(wx(960 + x0 + Math.sin(p * 3 + i) * 40), wy(1260 - p * 1500 * sp), z); c.rotation.set(.5 + p * 1.6 * (i % 2 ? 1 : -1), .6 + p * 1.2, .2 + p * 1.1 * (i ? -1 : 1)); c.scale.setScalar(1.05); });
  const os = objState(t);
  m.objs.forEach((o, i) => { if (!o) return; if (!os || os.i !== i || os.w < 2) { o.visible = false; return; } o.visible = true;
    o.position.set(wx(os.x), wy(os.y + Math.sin(t * 1.1) * 5), os.z); o.rotation.set(os.rx, os.ry, 0); o.scale.setScalar(os.w * U / o.userData.w); o.userData.anim && o.userData.anim(os.p, t); });
  const k = s ? s.key : 1, kx = -6 + 9 * k;
  return (<><Env /><ambientLight intensity={.12 + .1 * k} /><directionalLight position={[kx, 4, 7]} intensity={2.6 * k} /><directionalLight position={[-7, 3, -6]} intensity={3.2 * k} color={C.blueB} /><directionalLight position={[7, -3, -5]} intensity={1.6 * k} color="#B9C8EA" />
    <primitive object={icon} />{m.boxes.map((c, i) => <primitive key={i} object={c} />)}
    {m.objs.map((o, i) => o && <primitive key={'o' + i} object={o} />)}</>);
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
