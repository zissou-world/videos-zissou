import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import TL from './timeline.json';
import FALA from './fala.json';
import LB from './lb.json';
import SI from './sirene.json';
import DZ from './dz.json';
import MV from './mv.json';
import NPJ from './np.json';

// Protótipo do mascote Zissou: o ícone 3D ganha olhos, pálpebras, sobrancelhas, boca e bochechas,
// com um "rig" de expressões controlado por parâmetros (pose) e quadros-chave por reação.
const C = { coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', blush: '#FFD3CC', slate: '#5A7196', slateL: '#E3E9F3', navy: '#293C4D', bg: '#F7F5F2', dark: '#0E131C', gold: '#F2B45A' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;
const font = (size, w = 700, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, letterSpacing: -size * .02, lineHeight: 1.06, ...extra });
const pad = n => String(n).padStart(2, '0');

// ---------- linha do tempo ----------
const SEG = TL.seg, R0 = TL.intro, NR = TL.reactions.length, OUT = R0 + NR * SEG, D = OUT + TL.outro;
export const DURATION = D;

// ---------- pose neutra (todos os controles do rig) ----------
const N = {
  u: 1, l: 0, lt: 0, wl: 0, wr: 0, ew: 1,          // pálpebra superior (1 aberta), inferior (0 escondida), inclinação, piscadinha esq/dir, tamanho do olho
  gx: 0, gy: 0, pup: 1, heart: 0, arc: 0, arcD: 0,  // olhar, pupila, olhos de coração, olhos fechados de alegria (^ ^) e de sono (u u)
  by: 0, ba: 0, bl: 0, br: 0,                       // sobrancelhas: altura, ângulo (+ bravo / - triste), extra esquerda/direita
  mw: .07, mc: .028, mo: 0, mp: .8, mup: .15, mr: 0, mx: 0, // boca: meia largura, sorriso, abertura, forma, lábio de cima, giro, deslocamento
  blush: .22, hop: 0, rz: 0, rx: 0, ry: 0, sx: 1, sy: 1, zoom: 1,
  // mãos flutuantes (coordenadas do corpo): posição, profundidade, giro para fora, tamanho
  hlx: -1.13, hly: -.3, hlz: .15, hlr: .25, hrx: 1.13, hry: -.18, hrz: .15, hrr: .25, hs: 1, hf: .15, hfl: .15, hp: 0,
  drop: 0, cz: 1, cy: 0, jx: 0, jy: 0, q: 0, sir: 0, salert: 0, sh: 1, bjx: 0, bjy: 70, bcz: .9, hat: 0, bow: 0, bell: 0, ding: 0, swing: 1, sink: 0, // sir: sirene na cabeça (0 = sem sirene), salert: pulso de alerta da sirene
  // jx/jy: deslocamento e pulo (px), q: squash (+) e stretch (−) apoiado no chão; nenhum é amortecido no estilo adulto
  // entrada (px, sem amortecer) e câmera: aproximação e deslocamento vertical
};
const EASE = { i: eio, o: eo, b: backO, l: x => clamp(x) };
// quadros-chave: [t, {param: valor}, easing do trecho que termina nesta chave]
function track(keys, lt, len, holdEnd = false) {
  const P = { ...N };
  const params = new Set(keys.flatMap(k => Object.keys(k[1])));
  for (const p of params) {
    const ks = keys.filter(k => p in k[1]).map(k => [k[0], k[1][p], k[2] || 'i']);
    if (ks[0][0] > 0) ks.unshift([0, N[p], 'i']);
    if (!holdEnd && ks[ks.length - 1][0] < len) ks.push([len, N[p], 'i']);
    let v = ks[ks.length - 1][1];
    for (let i = 0; i < ks.length - 1; i++) { const [t0, v0] = ks[i], [t1, v1, e] = ks[i + 1]; if (lt <= t1) { v = v0 + (v1 - v0) * EASE[e]((lt - t0) / Math.max(1e-4, t1 - t0)); break; } }
    P[p] = v;
  }
  return P;
}
const hold = (a, b, o) => [[a, o], [b, o]];
const SMILE = { mw: .085, mc: .05 }, OPEN = { mw: .095, mc: .055, mo: .075, mp: .6, mup: .1 }, OH = { mw: .046, mc: 0, mo: .1, mp: .5, mup: .48 };
const bounce = (lt, a, b, hz, amp) => lt < a || lt > b ? 0 : amp * Math.abs(Math.sin(Math.PI * (lt - a) * hz)) * (1 - .35 * pr(lt, a, b - a));

// ---------- reações ----------
const REACT = {
  intro: { len: R0, blinks: [1.25, 1.5], keys: [
    [0, { hop: 900, u: 0, sy: 1.12, sx: .92 }], [.62, { hop: 0, sy: 1.1, sx: .93 }, 'l'], [.78, { sy: .8, sx: 1.14 }, 'o'], [1.05, { sy: 1.04, sx: .97 }], [1.25, { sy: 1, sx: 1 }],
    [.9, { u: 0 }], [1.15, { u: 1 }, 'b'], [1.6, { gx: 0 }], [1.85, { gx: -.75, gy: .1 }], [2.2, { gx: -.75, gy: .1 }], [2.45, { gx: .7, gy: .1 }], [2.75, { gx: .7 }], [2.95, { gx: 0, gy: 0 }],
    [2.6, { mc: .028, mw: .07 }], [3.0, SMILE],
  ] },
  outro: { len: TL.outro, blinks: [1.9, 3.1], keys: [
    [0, SMILE], ...hold(.35, 3.6, { ...OPEN, blush: .55, by: .025 }), [.25, { sy: .9, sx: 1.06 }], [.5, { hop: 70, sy: 1.07, sx: .95 }, 'o'], [.78, { hop: 0, sy: .9, sx: 1.06 }], [1.0, { sy: 1, sx: 1, rz: .07 }], [2.2, { rz: -.05 }], [3.2, { rz: 0 }],
    [3.6, { ...OPEN, blush: .55 }], [4.2, SMILE],
  ] },
  ola: { blinks: [3.25], keys: [
    [.25, { sy: .9, sx: 1.06 }], [.5, { hop: 95, sy: 1.08, sx: .95 }, 'o'], [.78, { hop: 0, sy: .9, sx: 1.07 }, 'l'], [1.0, { sy: 1, sx: 1 }],
    ...hold(.45, 3.0, { ...OPEN, blush: .55, by: .03 }), [1.0, { rz: .13 }], [2.3, { rz: .1 }], [2.9, { rz: 0 }],
    [1.5, { wr: 0 }], [1.68, { wr: 1 }], [2.1, { wr: 1 }], [2.28, { wr: 0 }], [1.5, { br: 0 }], [1.68, { br: -.03 }], [2.1, { br: -.03 }], [2.28, { br: 0 }],
  ] },
  feliz: { blinks: [], fx: (lt, P) => { const b = bounce(lt, .4, 3.0, 2.4, 42); P.hop += b; const c = 1 - Math.min(1, b / 14); P.sy -= .07 * c * pr(lt, .4, .2) * (1 - pr(lt, 2.9, .2)); P.sx += .04 * c * pr(lt, .4, .2) * (1 - pr(lt, 2.9, .2)); P.rz += .06 * Math.sin((lt - .4) * Math.PI * 1.2) * pr(lt, .4, .3) * (1 - pr(lt, 2.8, .3)); },
    keys: [...hold(.35, 3.05, { arc: 1, ...OPEN, mo: .085, blush: .95, by: .035 })] },
  surpreso: { blinks: [2.2], fx: (lt, P) => { const k = pr(lt, 1.0, 1.6) * (1 - pr(lt, 2.6, .3)); P.rz += .012 * Math.sin(lt * 70) * k; },
    keys: [[.2, { sy: .88, sx: 1.07, u: .7 }], [.45, { hop: 135, sy: 1.14, sx: .91, u: 1 }, 'o'], [.75, { hop: 0, sy: .86, sx: 1.1 }, 'l'], [1.0, { sy: 1, sx: 1 }],
      ...hold(.42, 2.75, { ew: 1.16, pup: .55, by: .07, ...OH, rx: -.12, blush: .1 }), [.2, { by: -.01 }]] },
  pensando: { blinks: [1.1], keys: [
    ...hold(.45, 2.1, { gx: .72, gy: .72, rz: -.1, br: .055, bl: -.012, ba: .04, mw: .042, mc: -.004, mx: .03, mr: .2, u: .86 }),
    [2.35, { gx: 0, gy: .05, rz: .04, by: .045, br: 0, bl: 0, ba: 0, ...OPEN, mo: .055, mx: 0, mr: 0, u: 1, ew: 1.1, blush: .5 }, 'b'], ...hold(2.35, 3.05, { gx: 0, gy: .05, by: .045, ...OPEN, mo: .055, ew: 1.1, blush: .5 }),
    [2.15, { sy: .9, sx: 1.05 }], [2.45, { hop: 55, sy: 1.06, sx: .96 }, 'o'], [2.7, { hop: 0, sy: .95, sx: 1.03 }], [2.9, { sy: 1, sx: 1, rz: 0 }],
  ] },
  confiante: { blinks: [2.5], keys: [
    ...hold(.4, 3.0, { ba: .26, by: -.012, u: .8, lt: .14, l: .12, mw: .075, mc: .04, mr: .2, mx: .012, rx: .14, zoom: 1.06 }),
    [1.05, { rx: .14 }], [1.3, { rx: .26 }], [1.6, { rx: .1 }], [1.85, { rx: .14 }],
  ] },
  apaixonado: { blinks: [], fx: (lt, P) => { P.rz += .085 * Math.sin((lt - .4) * Math.PI * .9) * pr(lt, .4, .4) * (1 - pr(lt, 2.8, .4)); P.hop += 14 * Math.sin((lt - .4) * Math.PI * .9 * 2) * pr(lt, .4, .4) * (1 - pr(lt, 2.8, .4)); },
    keys: [...hold(.4, 3.0, { heart: 1, ...OPEN, mo: .06, blush: 1, by: .03 }), [.2, { sy: .92, sx: 1.05 }], [.45, { sy: 1.05, sx: .97 }], [.7, { sy: 1, sx: 1 }]] },
  preocupado: { blinks: [1.6], fx: (lt, P) => { const k = pr(lt, 2.2, .4) * (1 - pr(lt, 2.75, .4)); P.sy -= .05 * k; P.sx += .025 * k; },
    keys: [...hold(.45, 3.0, { ba: -.3, by: .025, lt: -.18, u: .82, gx: -.35, gy: -.45, mw: .055, mc: -.035, sy: .965, sx: 1.015, rx: .1, rz: .05, blush: .05 })] },
  sonolento: { blinks: [], fx: (lt, P) => { const k = pr(lt, .3, .4) * (1 - pr(lt, 3.1, .4)); P.rz += .05 * Math.sin(lt * 2.2) * k; P.sy += .02 * Math.sin(lt * 2.6) * pr(lt, 2.3, .4) * (1 - pr(lt, 3.1, .4)); },
    keys: [[.45, { u: .38, lt: -.1, gy: -.3, by: -.01, mw: .05, mc: .005 }], [.95, { u: .32, mw: .05, mc: .005 }],
      [1.3, { u: 0, ...OH, mw: .05, mo: .11, sy: 1.06, sx: .97, by: .03, rx: -.1 }], [1.85, { u: 0, ...OH, mw: .05, mo: .11, sy: 1.06, sx: .97, by: .03, rx: -.1 }],
      [2.2, { u: .3, lt: -.1, gy: -.3, mw: .04, mc: .01, mo: 0, sy: 1, sx: 1, by: -.01, rx: .06 }], [2.6, { u: 0, arcD: 1, lt: -.1, mw: .028, mc: .004, mo: .022, mp: .5, mup: .5, rx: .12, by: -.015 }], [3.2, { u: 0, arcD: 1, mw: .028, mo: .022, mp: .5, mup: .5, rx: .12, by: -.015 }]] },
  celebrando: { blinks: [], fx: (lt, P) => { P.ry += Math.PI * 2 * eio(pr(lt, .32, .85)); const b = bounce(lt, 1.35, 3.0, 2.6, 30); P.hop += b; P.rz += .1 * Math.sin((lt - 1.35) * Math.PI * 2.6) * pr(lt, 1.35, .2) * (1 - pr(lt, 2.8, .3)); },
    keys: [[.22, { sy: .86, sx: 1.08 }], [.55, { hop: 190, sy: 1.12, sx: .92 }, 'o'], [1.0, { hop: 160, sy: 1.02, sx: .99 }], [1.2, { hop: 0, sy: .84, sx: 1.12 }, 'l'], [1.4, { sy: 1, sx: 1 }],
      ...hold(.3, 3.05, { arc: 1, ...OPEN, mo: .09, blush: .8, by: .04 })] },
};


// gestos das mãos por reação (quadros-chave próprios) e balanço procedural
const HZ = .52; // à frente do rosto (profundidade)
const WAVE = { hrx: 1.04, hry: .5, hrr: -.12, hf: 0 };
const HANDS = {
  intro: [[0, { hs: 0 }], [1.15, { hs: 0 }], [1.55, { hs: 1 }, 'l']],
  outro: [...hold(.45, 3.4, WAVE)],
  ola: [...hold(.35, 3.0, WAVE)],
  feliz: [...hold(.35, 3.0, { hlx: -1.12, hly: .42, hlr: .45, hrx: 1.1, hry: .55, hrr: .45 })],
  surpreso: [...hold(.42, 2.75, { hlx: -1.08, hly: .3, hlr: .75, hrx: 1.08, hry: .42, hrr: .75, hs: 1.08 })],
  pensando: [...hold(.5, 2.05, { hrx: .2, hry: -.46, hrz: HZ, hrr: -.35, hf: .7 }), ...hold(2.35, 3.05, { hrx: 1.04, hry: .74, hrr: -.08, hp: 1 })],
  confiante: [...hold(.45, 3.0, { hrx: 1.08, hry: .12, hrr: 1.57, hf: 1, hlx: -1.06, hly: -.24, hlr: -.55, hfl: .6 }), [1.2, { hry: .12 }], [1.35, { hry: .22 }, 'o'], [1.6, { hry: .12 }]],
  apaixonado: [...hold(.4, 3.0, { hlx: -.99, hly: .05, hlr: -.5, hrx: .99, hry: .15, hrr: -.5 })],
  preocupado: [...hold(.45, 3.0, { hlx: -.18, hly: -.5, hlz: HZ, hlr: -.6, hrx: .26, hry: -.52, hrz: HZ, hrr: -.6, hf: .55, hfl: .55 })],
  sonolento: [[.6, {}], ...hold(1.0, 1.85, { hrx: .32, hry: -.3, hrz: HZ, hrr: -.4 }), ...hold(2.3, 3.3, { hly: -.44, hry: -.36, hlr: .1, hrr: .1 })],
  celebrando: [...hold(.3, 3.05, { hlx: -1.05, hly: .76, hlr: .25, hrx: 1.05, hry: .86, hrr: .25, hf: .9, hfl: .9 })],
};
const win = (lt, a, b, f = .25) => pr(lt, a, f) * (1 - pr(lt, b - f, f));
const HFX = {
  outro: (lt, P) => { P.hrr += .38 * Math.sin((lt - .5) * 13) * win(lt, .5, 2.6); },
  ola: (lt, P) => { P.hrr += .38 * Math.sin((lt - .4) * 13) * win(lt, .4, 2.7); },
  feliz: (lt, P) => { P.hlr += .2 * Math.sin(lt * 15) * win(lt, .4, 3.0); P.hrr += .2 * Math.sin(lt * 15 + 1.3) * win(lt, .4, 3.0); },
  pensando: (lt, P) => { P.hry += .012 * Math.sin(lt * 11) * win(lt, .7, 2.0); },
  preocupado: (lt, P) => { P.hlr += .16 * Math.sin(lt * 9) * win(lt, .5, 3.0); P.hrr -= .16 * Math.sin(lt * 9 + 1) * win(lt, .5, 3.0); },
  celebrando: (lt, P) => { P.hly += .09 * Math.sin(lt * 15) * win(lt, 1.3, 3.0); P.hry += .09 * Math.sin(lt * 15 + Math.PI) * win(lt, 1.3, 3.0); },
};


// ---------- fala com sincronia labial ----------
// visemas por letra (português): abertura, largura, forma; o volume do áudio modula a abertura a cada quadro
const VIS = { a: { mo: .08, mw: .072, mp: .6, mup: .32, mc: .02 }, e: { mo: .04, mw: .088, mp: .7, mup: .25, mc: .035 }, i: { mo: .03, mw: .09, mp: .7, mup: .22, mc: .04 },
  o: { mo: .065, mw: .045, mp: .5, mup: .45, mc: 0 }, u: { mo: .045, mw: .035, mp: .5, mup: .48, mc: 0 }, m: { mo: 0, mw: .062, mc: .015 }, c: { mo: .028, mw: .07, mp: .7, mup: .3, mc: .02 } };
const visOf = ch => { const c = ch.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); if ('a'.includes(c)) return VIS.a; if ('e'.includes(c)) return VIS.e; if ('iy'.includes(c)) return VIS.i;
  if ('o'.includes(c)) return VIS.o; if ('u'.includes(c)) return VIS.u; if ('mbp'.includes(c)) return VIS.m; if (/[a-z]/.test(c)) return VIS.c; return null; };
function mkSpeech(F) {
  const keys = []; F.chars.forEach((ch, i) => { const a = F.start[i], b = F.end[i], v = visOf(ch); keys.push([F.t0 + a + (b - a) * .4, v || { mo: .006, mw: .068, mc: .03, mp: .7, mup: .3 }]); });
  return { F, keys, speak: [F.t0 - .05, F.t0 + F.end[F.end.length - 1] + .12] };
}
const SP_FALA = mkSpeech(FALA), SP_LB = mkSpeech(LB), SP_SI = mkSpeech(SI), SP_DZ = mkSpeech(DZ);
function lipSync(t, P, S) {
  const { F, keys, speak } = S;
  const w = pr(t, speak[0], .08) * (1 - pr(t, speak[1] - .1, .15)); if (w <= 0) return;
  let i = keys.findIndex(k => k[0] > t); if (i < 0) i = keys.length; const A = keys[Math.max(0, i - 1)], B = keys[Math.min(keys.length - 1, i)];
  const k = A === B ? 0 : eio((t - A[0]) / (B[0] - A[0])); const env = F.env[Math.min(F.env.length - 1, Math.max(0, Math.round((t - F.t0) * 30)))] ?? 0;
  for (const p of ['mo', 'mw', 'mc', 'mp', 'mup']) { const a = A[1][p] ?? N[p], b = B[1][p] ?? N[p]; let v = a + (b - a) * k; if (p === 'mo') v *= .55 + .75 * clamp(env * 1.4); P[p] = P[p] + (v - P[p]) * w; }
}
const W0 = FALA.t0;
const TA = W0 + FALA.start[FALA.chars.indexOf('A')], TT = W0 + FALA.start[FALA.chars.indexOf('T')], TE = W0 + FALA.end[FALA.end.length - 1];
REACT.fala = { len: FALA.dur, blinks: [.35, 3.55], keys: [
  [.45, { sy: .92, sx: 1.05 }], [.7, { hop: 40, sy: 1.05, sx: .97 }, 'o'], [.92, { hop: 0, sy: .95, sx: 1.03 }], [1.1, { sy: 1, sx: 1 }],
  [W0 - .1, { by: 0 }], [W0 + .05, { by: .035, ew: 1.04 }], [TA - .05, { by: .02, ew: 1 }], [TA, { rz: 0 }], [TA + .2, { rz: .08, l: .1 }], [TT - .1, { rz: .07, l: .1, by: .02 }],
  [TT + .1, { rz: -.05, by: .05, ew: 1.06, l: 0 }], [TE + .05, { rz: -.07, by: .055, ew: 1.06, rx: -.05 }], [TE + .5, { rz: -.04, by: .03, ew: 1, rx: 0, ...SMILE }],
  ...hold(TE + .75, 4.9, { ...SMILE, mw: .09, mc: .055, blush: .5, by: .02 }), [TE + 1.2, { rz: .04 }], [4.6, { rz: 0 }],
] };
HANDS.fala = [...hold(.75, 3.4, WAVE), [3.9, {}]];
HFX.fala = (lt, P) => { P.hrr += .38 * Math.sin((lt - .85) * 13) * win(lt, .85, 3.1); };

// estilo adulto (Pixar para gente grande): menos exagero, olhar calmo, olho que sorri junto, sem bochechas nem mãos
let ADULT = false;
function adultize(P, t) {
  P.hop *= .42; P.sx = 1 + (P.sx - 1) * .45; P.sy = 1 + (P.sy - 1) * .45; P.rz *= .75; P.rx *= .8; P.zoom = 1 + (P.zoom - 1) * .5;
  const wide = clamp((P.ew - 1) / .12); P.ew = 1 + (P.ew - 1) * .55;
  const joy = Math.max(P.arc, P.heart * .8, clamp((P.mc - .035) / .025) * .45);
  P.u *= (.74 + .26 * wide) * (1 - .1 * joy); P.l = Math.max(P.l, .3 * joy); P.pup *= 1.12 + .2 * P.heart;
  P.arc = 0; P.heart = 0; P.blush = 0; P.hs = 0;
  P.mw *= .86; P.mo *= .72; P.mc *= .9;
  P.gx += .05 * Math.sin(t * 1.7) * Math.sin(t * .37); P.gy += .03 * Math.sin(t * 1.3 + 1);
}
// ---------- Little Blue se apresenta ----------
const L0 = LB.t0, LW = w => { let k = 0, cur = ''; for (let i = 0; i < LB.chars.length; i++) { if (LB.chars[i] === ' ') { cur = ''; continue; } if (cur === '') { k = i; } cur += LB.chars[i]; if (cur.replace(/[.,!…]/g, '') === w) return L0 + LB.start[k]; } throw new Error('lb ' + w); };
const LEND = L0 + LB.end[LB.end.length - 1];
const BASE_Y = 770, BODY_W = 800, SQY = 250; // SQY: distância (px) do centro do corpo ao chão, para o squash ficar apoiado
const CZ = 1.45, CYZ = 470 - (BASE_Y - CZ * 268);
// entrada no espírito da animação de longa: espia pela borda, antecipa, dois pulos com squash e stretch, derrapa (overshoot), assenta e faz a "dupla olhada" para a câmera
const DE = LB.dur;
REACT.lb = { len: DE, blinks: [1.62, 3.42, L0 + 2.75, L0 + 5.6, DE - 1.3], keys: [
  [0, { jx: 1500 }], [1.0, { jx: 1500 }], [1.4, { jx: 830 }, 'o'], [1.95, { jx: 830 }], [2.12, { jx: 930 }, 'o'], [2.55, { jx: 470 }, 'l'], [2.98, { jx: 40 }, 'l'], [3.13, { jx: -50 }, 'o'], [3.45, { jx: 0 }, 'b'],
  [2.12, { jy: 0 }], [2.33, { jy: 175 }, 'o'], [2.55, { jy: 0 }, 'i'], [2.6, { jy: 0 }], [2.79, { jy: 115 }, 'o'], [2.98, { jy: 0 }, 'i'],
  [1.95, { q: 0 }], [2.12, { q: .2 }, 'o'], [2.2, { q: -.17 }], [2.45, { q: -.05 }], [2.55, { q: .24 }, 'i'], [2.62, { q: .04 }], [2.67, { q: -.13 }], [2.9, { q: -.04 }], [2.98, { q: .27 }, 'i'], [3.08, { q: -.07 }], [3.2, { q: .05 }], [3.34, { q: 0 }],
  [1.0, { rz: .4 }], [1.4, { rz: .27 }, 'o'], [1.75, { rz: .14 }], [2.12, { rz: -.08 }], [2.32, { rz: .24 }], [2.55, { rz: .05 }], [2.75, { rz: .22 }], [2.98, { rz: .26 }], [3.13, { rz: -.16 }], [3.3, { rz: .05 }], [3.45, { rz: 0 }],
  [2.12, { ry: 0 }], [2.35, { ry: -.5 }], [2.98, { ry: -.5 }], [3.22, { ry: .1 }], [3.45, { ry: 0 }],
  [1.0, { gx: -.85, gy: .1 }], [1.55, { gx: -.85, gy: .1 }], [1.72, { gx: 0, gy: 0 }], [1.98, { gx: 0 }], [2.1, { gx: -.75 }], [3.0, { gx: -.75 }], [3.1, { gx: 0, gy: 0 }], [3.16, { gx: 0 }], [3.22, { gx: -.45 }], [3.27, { gx: -.45 }], [3.34, { gx: 0 }],
  [1.0, { ew: 1.06, by: .02 }], [1.72, { ew: 1.04 }], [1.8, { ew: 1.14, by: .05 }], [2.05, { ew: 1, by: 0 }], [3.26, { ew: 1, by: 0 }], [3.36, { ew: 1.12, by: .05 }],
  [L0 - .1, { by: .05 }], [L0 + .12, { by: .045, ew: 1.08, rz: .08 }], [L0 + .6, { by: .02, ew: 1, rz: .04 }],
  [LW('Little') - .05, { rx: 0 }], [LW('Little') + .22, { rx: .13, rz: 0 }], [LW('Blue') + .3, { rx: 0 }],
  [LW('Ziçu') - .25, { gy: 0 }], [LW('Ziçu') + .1, { gy: .7, gx: .05, by: .03 }], [LW('Ziçu') + .6, { gy: .7, gx: .05, by: .03 }], [LW('Sou') - .05, { gy: 0, gx: 0, by: 0 }],
  [LW('Sou') + .05, { cz: 1, cy: 0 }], [LW('mesmo') + .1, { cz: CZ, cy: CYZ }], [LW('colchões') + .7, { cz: CZ, cy: CYZ }], [LW('deixar') + .2, { cz: 1, cy: 0 }],
  [LW('tecido') - .1, { gx: 0, gy: 0 }], [LW('tecido') + .15, { gx: -.5, gy: -.6, rz: .05 }], [LW('nossos'), { gx: -.5, gy: -.6, rz: .05 }], [LW('nossos') + .3, { gx: 0, gy: 0, rz: 0 }],
  [LW('mais'), { drop: 0 }], [LW('leve') + .25, { drop: -55, by: .03 }, 'o'], [LW('Prazer') + .4, { drop: 0, by: .02 }],
  [LW('Prazer') + .05, { rz: 0 }], [LW('Prazer') + .3, { rz: .06 }], [LW('Prazer') + .35, { wr: 0 }], [LW('Prazer') + .5, { wr: 1 }], [LW('Prazer') + .85, { wr: 1 }], [LW('Prazer') + 1.0, { wr: 0 }],
  ...hold(LEND + .2, DE - .6, { ...SMILE, mw: .09, mc: .055, by: .02 }), [LEND + .6, { rz: .03 }], [DE - .8, { rz: 0 }], [LEND + .3, { cy: 0 }], [LEND + 1.1, { cy: -40 }], ...hold(LEND + 1.1, DE, { cy: -40 }),
] };
// ---------- Little Blue de plantão: lembrete do desconto dos travesseiros ----------
const SC = SI.cues, SD = SI.dur, SEND = SI.t0 + SI.end[SI.end.length - 1];
const SW = raw => { const w = SI.words.find(w => w.raw.replace(/[.,!?:]/g, '') === raw); if (!w) throw new Error('sirene ' + raw); return w.a; };
const STERN = { ba: .22, lt: .16, u: .84, by: -.01, mw: .07, mc: .012 }, WORRY = { ba: -.3, by: .025, lt: -.18, u: .86, mw: .055, mc: -.03 }, CALM = { ba: 0, lt: 0, u: 1, by: 0 };
const CZ2 = 1.25, CYZ2 = 470 - (BASE_Y - CZ2 * 268) + 85, SIDE = -420; // close com folga para a cúpula no topo
const runHops = (a, b, h, n) => { const k = [], d = (b - a) / n; for (let i = 0; i < n; i++) { const t0 = a + i * d; k.push([t0, { jy: 0 }], [t0 + d * .5, { jy: h }, 'o'], [t0 + d, { jy: 0 }, 'i'], [t0 + d * .08, { q: -.09 }], [t0 + d * .9, { q: -.02 }], [t0 + d, { q: .1 }]); } return k; };
REACT.sirene = { len: SD, blinks: [3.9, SI.t0 + 2.6, SC.c1 + 1.6, SC.c2 + 2.2, SC.c4 + 2.4, SC.obrigado + 1.4, SD - 1.6], keys: [
  ...hold(0, SD, { sir: 1 }),
  // ronda no escuro (fora de quadro), arrancada, derrapada e virada para a câmera
  [0, { jx: -1650 }], [SC.dash, { jx: -1650 }], [SC.brake - .2, { jx: 40 }, 'l'], [SC.brake, { jx: 150 }, 'o'], [SC.brake + .45, { jx: 0 }, 'b'],
  ...runHops(SC.dash, SC.brake - .1, 48, 4), [SC.brake, { q: .24 }, 'i'], [SC.brake + .12, { q: -.08 }], [SC.brake + .26, { q: .05 }], [SC.brake + .42, { q: 0 }],
  [SC.dash, { ry: .55, rz: -.13 }], [SC.brake - .05, { ry: .55, rz: -.13 }], [SC.brake + .08, { rz: -.3 }], [SC.brake + .28, { rz: .14, ry: -.16 }], [SC.brake + .5, { rz: -.03, ry: .04 }], [SC.brake + .65, { rz: 0, ry: 0 }],
  [SC.dash, { gx: .8, gy: 0 }], [SC.brake + .2, { gx: .8 }], [SC.brake + .4, { gx: 0 }],
  // olhar de "policial" e o sorriso
  [SC.brake + .45, { ...CALM }], [SC.brake + .7, STERN], [SI.t0 - .35, STERN], [SI.t0 - .1, { ...CALM, by: .05 }],
  [SI.t0 - .3, { ...SMILE }], ...hold(SI.t0 - .05, SC.c3 - .2, { mw: .088, mc: .05 }),
  [SI.t0 - .05, { jy: 0 }], [SI.t0 + .15, { jy: 34 }, 'o'], [SI.t0 + .34, { jy: 0 }, 'i'], [SI.t0 + .34, { q: .1 }], [SI.t0 + .48, { q: 0 }],
  [SI.t0, { rz: 0 }], [SI.t0 + .25, { rz: .08 }], [SW('Prazer') - .2, { rz: 0 }],
  // apresentação: "Prazer" — vai para a esquerda e abre espaço para o nome; "Little Blue" — reverência; "por aqui" — piscadinha; "de plantão" — sirene pisca
  [SW('Prazer') - .15, { jx: 0 }], [SW('Prazer') + .7, { jx: SIDE }], ...runHops(SW('Prazer') - .15, SW('Prazer') + .7, 50, 2),
  [SW('Prazer') - .15, { ry: 0 }], [SW('Prazer') + .02, { ry: -.4 }], [SW('Prazer') + .45, { ry: -.4 }], [SW('Prazer') + .8, { ry: .1 }], [SW('Prazer') + 1.0, { ry: 0 }],
  [SW('Little') - .25, { rx: 0, by: .02 }], [SW('Little') + .1, { rx: .15, by: .06 }], [SW('Blue') + .7, { rx: 0, by: .03 }],
  [SW('Blue') + .75, { gx: 0, gy: 0 }], [SW('Blue') + .95, { gx: .7, gy: .05 }], [SW('A') - .1, { gx: .7, gy: .05 }], [SW('A') + .1, { gx: 0, gy: 0 }],
  [SW('muito') - .1, { rz: 0 }], [SW('aqui') - .05, { rz: .08 }], [SW('E') + .2, { rz: 0 }],
  [SW('aqui') - .1, { wr: 0 }], [SW('aqui') + .08, { wr: 1 }], [SW('aqui') + .45, { wr: 1 }], [SW('aqui') + .6, { wr: 0 }],
  [SW('plantão') - .1, { salert: 0 }], [SW('plantão') + .05, { salert: 1 }], [SW('plantão') + .9, { salert: 0 }],
  [SW('plantão') - .15, { ba: 0, lt: 0 }], [SW('plantão') + .05, { ba: .2, lt: .12 }], [SW('lembrar') + .1, { ba: .2, lt: .12 }], [SW('lembrar') + .35, { ba: 0, lt: 0 }],
  [SW('plantão') - .05, { jy: 0 }], [SW('plantão') + .14, { jy: 26 }, 'o'], [SW('plantão') + .3, { jy: 0 }, 'i'],
  // vai para a esquerda e abre espaço para os cards
  [SC.c1 - .2, { ry: 0 }], [SC.c1 + .15, { ry: .12 }], [SC.c1 + .4, { ry: 0 }],
  [SC.c1 - .1, { gx: 0, gy: 0 }], [SC.c1 + .15, { gx: .75, gy: .1 }], [SC.c1 + .8, { gx: .75, gy: .1 }], [SC.c1 + 1.05, { gx: 0, gy: 0 }],
  [SC.b25 + .1, { gx: 0 }], [SC.b25 + .3, { gx: .6 }], [SC.b25 + .8, { gx: .6 }], [SC.b25 + 1.0, { gx: 0 }],
  [SC.chk - .2, { gx: 0, by: .02 }], [SC.chk, { gx: .7, by: .05 }], [SC.chk + .7, { gx: .7, by: .05 }], [SC.chk + .95, { gx: 0, by: .02 }],
  // "não é necessário": sério, balança o corpo dizendo não, sirene em alerta
  [SC.c3 - .2, { ...CALM }], [SC.c3 + .1, STERN], [SC.c4 - .3, STERN], [SC.c4, { ...CALM }],
  [SC.c3 - .1, { mw: .088, mc: .05 }], [SC.c3 + .15, { mw: .07, mc: .005 }], [SC.c4 - .2, { mw: .07, mc: .005 }], [SC.c4 + .1, { mw: .08, mc: .03 }],
  [SC.c3, { ry: 0 }], [SC.c3 + .15, { ry: .16 }], [SC.c3 + .32, { ry: -.16 }], [SC.c3 + .49, { ry: .12 }], [SC.c3 + .66, { ry: -.06 }], [SC.c3 + .82, { ry: 0 }],
  [SC.c3 - .05, { salert: 0 }], [SC.c3 + .1, { salert: 1 }], [SC.c3 + 1.4, { salert: 1 }], [SC.c3 + 1.9, { salert: 0 }],
  // prejuízo: preocupado
  [SC.arrow - .3, { ...CALM, mw: .08, mc: .03 }], [SC.arrow + .05, WORRY], [SC.atentos - .3, WORRY],
  // "fiquem atentos": volta ao centro, câmera aproxima, inclina para frente
  [SC.atentos - .55, { jx: SIDE }], [SC.atentos + .15, { jx: 0 }], [SC.atentos - .55, { ry: 0 }], [SC.atentos - .35, { ry: .3 }], [SC.atentos, { ry: .3 }], [SC.atentos + .3, { ry: 0 }],
  [SC.atentos - .5, { cz: 1, cy: 0 }], [SC.atentos + .35, { cz: CZ2, cy: CYZ2 }], [SC.obrigado - .25, { cz: CZ2, cy: CYZ2 }], [SC.obrigado + .5, { cz: 1, cy: 0 }],
  [SC.atentos - .1, STERN], [SC.atentos + .1, { ...STERN, ba: .28, lt: .22 }], [SC.obrigado - .2, STERN], [SC.obrigado + .1, { ...CALM, by: .03 }],
  [SC.atentos, { rx: 0 }], [SC.atentos + .3, { rx: .16 }], [SC.obrigado - .2, { rx: .1 }], [SC.obrigado + .15, { rx: 0 }],
  [SC.atentos - .1, { salert: 0 }], [SC.atentos + .1, { salert: .7 }], [SC.atentos + .9, { salert: 0 }],
  [SC.atentos - .3, { mw: .055, mc: -.03 }], [SC.atentos, { mw: .07, mc: .005 }], [SC.obrigado - .2, { mw: .07, mc: .005 }], [SC.obrigado + .1, { mw: .09, mc: .055 }], ...hold(SC.obrigado + .1, SC.exit, { mw: .09, mc: .055 }),
  // obrigado: reverência; "em breve": piscadinha
  [SC.obrigado + .15, { rx: 0 }], [SC.obrigado + .45, { rx: .15 }], [SC.obrigado + 1.0, { rx: 0 }],
  [SW('breve') + .2, { wr: 0 }], [SW('breve') + .38, { wr: 1 }], [SW('breve') + .75, { wr: 1 }], [SW('breve') + .9, { wr: 0 }], [SW('breve') + .2, { rz: 0 }], [SW('breve') + .45, { rz: .07 }], [SEND, { rz: .04 }],
  // saída correndo pela direita
  [SC.exit - .3, { jx: 0, q: 0 }], [SC.exit, { jx: -60, q: .18, rz: .12 }, 'o'], [SC.exit + .5, { jx: 1500 }, 'i'], [SC.exit + .05, { q: -.07 }], [SC.exit + .5, { q: -.03 }],
  [SC.exit - .1, { ry: 0 }], [SC.exit + .1, { ry: .55 }], [SC.exit + .15, { rz: -.16 }], [SC.exit + .1, { gx: 0 }], [SC.exit + .25, { gx: .8 }],
  // espiada final na cartela
  [SC.card + 1.0, { jx: 1500 }], [SC.card + 1.4, { jx: 900, rz: .27 }, 'o'], ...hold(SC.card + 1.4, SD, { jx: 900 }),
  [SC.card + 1.0, { ry: 0, rz: .4, gx: -.85, gy: .05, q: 0 }], [SC.card + 1.4, { gx: -.85 }], [SC.card + 2.4, { gx: -.85 }], [SC.card + 2.6, { gx: 0, gy: 0 }], [SD - .9, { rz: .2 }],
  [SC.card + 2.7, { wr: 0 }], [SC.card + 2.85, { wr: 1 }], [SC.card + 3.15, { wr: 1 }], [SC.card + 3.3, { wr: 0 }],
] };
REACT.sirene.keys.sort((a, b) => a[0] - b[0]); // ordem cronológica por parâmetro (sort estável)
// ---------- recado importante (conceito): sobe atrás da bancada, sério e direto; resumo no fim ----------
const RD = 12, RJY = 132, RSIDE = -430;
REACT.recado = { len: RD, blinks: [2.9, 5.7, 8.1, 11.2], keys: [
  ...hold(0, RD, { zoom: .74 }), ...hold(1.8, RD, { jy: RJY }), ...hold(4.9, RD, { jx: RSIDE }), ...hold(9.6, RD, { ry: .12 }), ...hold(9.5, RD, { gx: .55, gy: .08 }), ...hold(10.0, RD, { ...SMILE }), ...hold(9.9, RD, { ...CALM, by: .03 }),
  [0, { jy: -460 }], [.9, { jy: -460 }], [1.5, { jy: RJY + 18 }, 'o'], [1.8, { jy: RJY }, 'i'],
  [0, { jx: 0 }], [4.0, { jx: 0 }], [4.9, { jx: RSIDE }],
  [1.4, { ...CALM }], [2.1, { ba: .12, lt: .08, by: -.005 }], [9.3, { ba: .12, lt: .08, by: -.005 }], [9.9, { ...CALM, by: .03 }],
  [1.8, { mw: .07, mc: .028 }], [2.1, { mw: .066, mc: .008 }], [6.1, { mw: .066, mc: .008, mo: 0 }], [6.35, { mo: .055, mp: .6, mw: .072 }], [6.75, { mo: .055 }], [7.0, { mo: 0, mw: .066 }], [9.6, { mw: .066, mc: .008 }], [10.0, { ...SMILE }],
  [2.0, { rx: 0 }], [2.4, { rx: .06 }], [3.8, { rx: .04 }], [4.6, { rx: 0 }],
  [4.0, { ry: 0 }], [4.3, { ry: -.25 }], [4.8, { ry: -.1 }], [5.1, { ry: 0 }], [9.2, { ry: 0 }], [9.6, { ry: .12 }],
  [4.9, { gx: 0, gy: 0 }], [5.2, { gx: .6, gy: .05 }], [5.9, { gx: .6, gy: .05 }], [6.1, { gx: 0, gy: 0 }], [9.2, { gx: 0, gy: 0 }], [9.5, { gx: .55, gy: .08 }],
] };
REACT.recado.keys.sort((a, b) => a[0] - b[0]);
// ---------- campanha de dezembro: o Little Blue apresenta; objetos 3D e textos na área da direita ----------
const DC = DZ.cues, DD_ = DZ.dur, DEND = DZ.t0 + DZ.end[DZ.end.length - 1];
const DW = (raw, n = 1) => { const h = DZ.words.filter(w => w.raw.replace(/[.,!?:]/g, '') === raw); if (!h[n - 1]) throw new Error('dz ' + raw); return h[n - 1].a; };
const DZ_DASH = 3.5, DZ_BRAKE = 4.15, DZCZ = 1.3, DZCYZ = 470 - (BASE_Y - DZCZ * 268) + 30;
const DZM = { oport: DW('oportunidade'), mesmo: DW('mesmo'), superior: DW('superior'), inferior: DW('inferior'), fiel: DW('fiel'), bem2: DW('bem', 2), unibes: DW('Uníbes'), comp: DW('compromete') };
REACT.dez = { len: DD_, blinks: [5.6, 9.8, 16.2, 22.6, 28.9, 34.6, 44.2, 49.1, 56.2, 61.3, 67.5, 72.8, 79.6, 86.9, 91.1, 97.5], keys: [
  // recado importante: luz de palco, sobe atrás da bancada e a câmera vai para a esquerda
  ...hold(0, DD_, { zoom: .74 }), [0, { jy: -460 }], [.9, { jy: -460 }], [1.5, { jy: RJY + 18 }, 'o'], [1.8, { jy: RJY }, 'i'], ...hold(1.8, DD_, { jy: RJY }),
  [0, { jx: 0 }], [1.9, { jx: 0 }], [2.7, { jx: RSIDE }], ...hold(2.7, DD_, { jx: RSIDE }),
  [1.9, { ry: 0 }], [2.1, { ry: -.25 }], [2.55, { ry: -.1 }], [2.85, { ry: 0 }],
  [1.4, { ...CALM }], [2.2, { ba: .1, lt: .06 }], [DC.recado + .5, { ba: .1, lt: .06 }], [DC.dezembro, { ...CALM }],
  [1.6, { mw: .07, mc: .028 }], [2.2, { mw: .068, mc: .012 }], [DC.dezembro - .3, { mw: .068, mc: .012 }], [DC.dezembro, { ...SMILE }], ...hold(DC.dezembro + .05, DC.atencao - .25, { mw: .088, mc: .05 }),
  [DC.recado - .05, { rx: 0 }], [DC.recado + .25, { rx: .08 }], [DC.dezembro, { rx: 0 }],
  [DC.dezembro - .05, { hop: 0 }], [DC.dezembro + .15, { hop: 60 }, 'o'], [DC.dezembro + .36, { hop: 0 }, 'i'],
  ...[DC.recado, DC.dezembro + 1.2, DC.melhor, DC.bem, DC.duas, DC.cA, DC.a15, DC.cB, DC.b50, DC.seis, DC.tres, DC.troca, DC.sp, DC.confianca, DC.carteiras, DC.card + .4].flatMap(a => [[a + .05, { gx: 0, gy: 0 }], [a + .25, { gx: .7, gy: .06 }], [a + .9, { gx: .7, gy: .06 }], [a + 1.15, { gx: 0, gy: 0 }]]),
  [DC.bem - .1, { rz: 0 }], [DC.bem + .2, { rz: .06 }], [DC.bora, { rz: 0 }],
  [DC.bora - .05, { hop: 0 }], [DC.bora + .15, { hop: 50 }, 'o'], [DC.bora + .36, { hop: 0 }, 'i'],
  [DC.atencao - .25, { ...CALM, mw: .088, mc: .05 }], [DC.atencao + .05, STERN], [DC.ex - .4, STERN], [DC.ex - .1, { ...CALM }], ...hold(DC.ex - .05, DC.ponto - .2, { mw: .085, mc: .045 }),
  [DC.nunca, { ry: 0 }], [DC.nunca + .15, { ry: .15 }], [DC.nunca + .32, { ry: -.15 }], [DC.nunca + .49, { ry: .1 }], [DC.nunca + .66, { ry: 0 }],
  [DC.atencao, { rx: 0 }], [DC.atencao + .3, { rx: .08 }], [DC.nunca + .8, { rx: .05 }], [DC.ex, { rx: 0 }],
  [DC.ponto - .2, { ...CALM, mw: .085, mc: .045 }], [DC.ponto + .1, STERN], [DC.logistica + 1.0, STERN], [DC.logistica + 1.3, { ...CALM }], ...hold(DC.logistica + 1.35, DD_, { mw: .088, mc: .05 }),
  [DC.ponto, { rx: 0 }], [DC.ponto + .35, { rx: .1 }], [DC.logistica + .9, { rx: .06 }], [DC.logistica + 1.3, { rx: 0 }],
  [DC.logistica, { ry: 0 }], [DC.logistica + .15, { ry: .12 }], [DC.logistica + .32, { ry: -.12 }], [DC.logistica + .5, { ry: 0 }],
  [DC.palavra - .1, { rx: 0, by: .02 }], [DC.palavra + .25, { rx: .13, by: .05 }], [DC.palavra + .9, { rx: 0, by: .02 }],
  [DC.conto, { rx: 0 }], [DC.conto + .3, { rx: .1 }], [DC.bora2 - .1, { rx: .06 }], [DC.bora2 + .1, { rx: 0 }],
  [DC.bora2, { hop: 0 }], [DC.bora2 + .2, { hop: 80 }, 'o'], [DC.bora2 + .45, { hop: 0 }, 'i'],
  [DC.bora2 + .55, { wr: 0 }], [DC.bora2 + .72, { wr: 1 }], [DC.bora2 + 1.05, { wr: 1 }], [DC.bora2 + 1.2, { wr: 0 }], [DC.bora2 + .5, { rz: 0 }], [DC.bora2 + .7, { rz: .06 }], [DC.card + .3, { rz: 0 }],
  [DD_ - 2.4, { rx: 0 }], [DD_ - 2.0, { rx: .12 }], [DD_ - 1.3, { rx: 0 }],
] };
REACT.dez.keys.sort((a, b) => a[0] - b[0]);
// ---------- Little Blue em movimento (conceito): faixa, corrida e musculação ----------
const FD = 12, FJX = -430;
const fitHops = (a, b, n, h) => { const k = [], d = (b - a) / n; for (let i = 0; i < n; i++) { const t0 = a + i * d; k.push([t0, { jy: 0 }, 'i'], [t0 + d * .45, { jy: h }, 'o'], [t0 + d, { jy: 0 }, 'i']); } return k; };
const RUN0 = 4.0, RUNP = .32, REP0 = 8.35, REPP = 1.75;
REACT.fit = { len: FD, blinks: [1.5, 3.7, 6.3, 9.25, 11.05], keys: [
  ...hold(0, FD, { zoom: .8, jx: FJX }),
  // 1) aquecimento: alonga para a esquerda e para a direita, dois pulinhos no lugar e fica pronto
  [0, { ...SMILE, ba: .08, ry: .12, rz: 0, gx: .1 }], [.7, { rz: 0 }], [1.15, { rz: .13 }, 'o'], [1.45, { rz: .13 }], [1.95, { rz: -.13 }], [2.25, { rz: -.13 }], [2.6, { rz: 0 }, 'o'],
  [1.0, { gx: -.35, gy: .1 }], [1.55, { gx: -.35, gy: .1 }], [1.8, { gx: .45, gy: .1 }], [2.35, { gx: .45, gy: .1 }], [2.6, { gx: .1, gy: 0 }],
  [2.65, { jy: 0 }], [2.85, { jy: 46 }, 'o'], [3.05, { jy: 0 }, 'i'], [3.25, { jy: 46 }, 'o'], [3.45, { jy: 0 }, 'i'],
  [3.3, { ...SMILE, ba: .08 }], [3.55, { ...SMILE, mc: .045, ba: .14, lt: .08 }], [3.95, { ...SMILE, mc: .045, ba: .14, lt: .08, ry: .12, rz: 0, gx: .1, gy: 0 }],
  // 2) corrida: de três quartos para a direita, inclinado, olhar firme à frente (o ciclo da passada é procedural, em fx)
  [4.0, { ry: .45, rz: -.16, rx: .05, gx: .55, gy: .02, mw: .064, mc: .022, ba: .16, lt: .1 }], [7.95, { ry: .45, rz: -.16, rx: .05, gx: .55, gy: .02, mw: .064, mc: .022, ba: .16, lt: .1 }],
  // 3) musculação: de frente, a barra apoiada no topo; repetições procedurais em fx
  [8.0, { ry: .06, rz: 0, rx: 0, gx: 0, gy: .06, ...SMILE, ba: .12, lt: .06 }], [12, { ry: .06, rz: 0, rx: 0, gx: 0, gy: .06, ...SMILE, ba: .12, lt: .06 }],
], fx: (lt, P) => {
  if (lt >= RUN0 && lt < 8) { const ph = (lt - RUN0) / RUNP, s = Math.sin(Math.PI * ph), ramp = clamp((lt - RUN0) / .25) * (1 - clamp((lt - 7.85) / .15));
    P.jy += ramp * 40 * Math.pow(Math.abs(s), .75);                    // um quique por passada
    P.rz += ramp * .05 * s; P.ry += ramp * .06 * s;                      // balanço de um lado para o outro, como pé esquerdo e pé direito
    P.rx += ramp * .03 * Math.cos(2 * Math.PI * ph);                     // leve "cabeceio" a cada pisada
    P.mo = ramp * (.018 + .022 * Math.max(0, Math.cos(2 * Math.PI * ph / 2))); P.mp = .55; P.mup = .3;  // respiração no ritmo
  }
  if (lt >= REP0 && lt < 12) { const k = (lt - REP0) % REPP, up = eio(clamp(k / .8)), down = eio(clamp((k - 1.05) / .6)), y = up * (1 - down), push = k < .85 ? 1 : 0, top = k >= .8 && k < 1.15 ? 1 : 0;
    P.jy += 50 * y;                                                        // empurra a barra para cima e desce controlado
    const ef = clamp(k / .25) * (1 - clamp((k - .8) / .2));               // esforço durante a subida
    P.ba += .18 * ef; P.lt += .14 * ef; P.u *= 1 - .22 * ef; P.mc += -.03 * ef; P.mw -= .008 * ef; P.by += -.01 * ef;
    const ex = clamp((k - .8) / .12) * (1 - clamp((k - 1.2) / .25));      // solta o ar no alto
    P.mo = Math.max(P.mo, .05 * ex); P.mw = P.mw * (1 - ex) + .045 * ex; P.mp = .5; P.mup = .45 * ex + P.mup * (1 - ex);
    P.rz += .012 * Math.sin(lt * 9) * ef;                                  // tremidinha de força
  }
} };
REACT.fit.keys.sort((a, b) => a[0] - b[0]);
// ---------- Little Blue de Natal: enrolado num fio de luzinhas que acendem e piscam (filme "Presentes que viram ritual") ----------
// t = 0 entra junto com "O presente fica mais especial..."; o pulinho de alegria cai no "Bora!" (NT_HOP)
const NT_D = 15.4, NT_ON = [.35, 1.9], NT_HOP = 5.3;
REACT.natal = { len: NT_D, blinks: [3.3, 8.2, 11.9, 14.3], keys: [
  ...hold(0, NT_D, { zoom: 1, jx: 0 }),
  // olha as luzinhas acendendo, uma a uma, e depois para a câmera, encantado
  [0, { gx: -.25, gy: -.55, rz: .05, rx: .08, ...SMILE, mc: .04, by: .01 }], [1.5, { gx: .3, gy: -.5, rz: -.04, rx: .08 }],
  [1.95, { gx: 0, gy: 0, rz: 0, rx: 0, ew: 1, by: .01 }], [2.2, { ew: 1.12, by: .05, mw: .092, mc: .06 }, 'o'], [3.0, { ew: 1.02, by: .02 }],
  // pulinho de alegria no "Bora!" (sem deformar: só sobe e desce)
  [NT_HOP - .12, { jy: 0, rz: 0 }], [NT_HOP + .14, { jy: 62, rz: .05 }, 'o'], [NT_HOP + .36, { jy: 0, rz: -.02 }, 'i'], [NT_HOP + .62, { rz: 0 }],
  [NT_HOP - .1, { mo: 0 }], [NT_HOP + .05, { ...OPEN, by: .05 }], [NT_HOP + .9, { ...OPEN, by: .05 }], [NT_HOP + 1.3, { mo: 0, mw: .09, mc: .058, by: .02 }],
  [NT_HOP + 1.4, { gx: 0, gy: 0 }], [NT_HOP + 2.2, { gx: -.3, gy: -.45 }], [NT_HOP + 3.4, { gx: -.3, gy: -.45 }], [NT_HOP + 3.8, { gx: 0, gy: 0 }],
  ...hold(NT_HOP + 1.3, NT_D, { mw: .09, mc: .058, by: .02 }),
], fx: (lt, P) => { const k = clamp((lt - 2.6) / 1); P.ry += k * .07 * Math.sin(lt * 1.1); P.rz += k * .018 * Math.sin(lt * .8 + 1); } };
REACT.natal.keys.sort((a, b) => a[0] - b[0]);
function buildNatal(M, shape) {
  const g = new THREE.Group(); M.bodyG.add(g);
  const poly = shape.pts, FZ = M.FZ, BEV = .12;
  // distância do ponto c até o contorno, na direção d (o contorno do ícone; o chanfro acrescenta BEV)
  const reach = (c, d) => { let best = 9; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) continue;
    const ax = a[0] - c[0], ay = a[1] - c[1], s = (ax * ey - ay * ex) / den, u = (ax * d[1] - ay * d[0]) / den; if (s > 0 && u >= 0 && u <= 1 && s < best) best = s; } return best; };
  const r2 = Math.SQRT1_2, D = [r2, r2], Nn = [-r2, r2], O = .028, PW = 3.2;
  const coil = (x0, x1, off, turns, ph) => { const pts = [], n = 260;
    for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, c = [x, x + off], rp = Math.min(.26, reach(c, Nn)), rm = Math.min(.26, reach(c, [-Nn[0], -Nn[1]]));
      const mid = [c[0] + Nn[0] * (rp - rm) / 2, c[1] + Nn[1] * (rp - rm) / 2], A = (rp + rm) / 2 + BEV * .55 + O, B = FZ + O, th = ph + (f * turns + .09 * Math.sin(f * 9.1 + ph * 3) + .05 * Math.sin(f * 23.7)) * Math.PI * 2;  // voltas com espaçamento irregular, como enrolado à mão
      const slack = .009 * Math.max(0, Math.sin(th * 2.7 + x * 9)) + .004, cs = Math.cos(th), sn = Math.sin(th), u = (A + slack) * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / PW), v = (B + slack) * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / PW);
      pts.push(new THREE.Vector3(mid[0] + Nn[0] * u, mid[1] + Nn[1] * u, v)); }
    return pts; };
  // duas espirais, uma em cada ponta do ícone (o rosto fica livre), ligadas por trás do corpo
  const L = coil(-.69, -.41, .49, 3.2, Math.PI * .5), R = coil(.41, .69, -.49, 3.2, Math.PI * .5);
  const back = [L[L.length - 1], new THREE.Vector3(-.1, .05, -FZ - O * 1.5), new THREE.Vector3(.1, -.05, -FZ - O * 1.5), R[0]];
  const path = [...L, ...back.slice(1, 3), ...R];
  // fio verde-escuro de dois condutores torcidos, como os pisca-piscas de verdade
  const curve = new THREE.CatmullRomCurve3(path), len = curve.getLength(), NS = 1400, fr = curve.computeFrenetFrames(NS, false);
  const wireM = new THREE.MeshPhysicalMaterial({ color: '#0B2013', roughness: .34, clearcoat: .9, clearcoatRoughness: .2, sheen: .35, sheenColor: '#4f7d5f' });
  // sombra de contato do fio no vinil: faixa escura e macia por baixo do fio (o fio aperta o corpo)
  for (const [rr, op] of [[.0105, .26], [.0155, .13], [.021, .06]]) { const aoM = new THREE.MeshBasicMaterial({ color: '#05080F', transparent: true, opacity: op, depthWrite: false });
    for (const seg of [L, R]) { const ao = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seg), 520, rr, 10, false), aoM); ao.renderOrder = 1; g.add(ao); } }
  for (const ph0 of [0, Math.PI]) { const pts = []; for (let i = 0; i <= NS; i++) { const f = i / NS, p = curve.getPointAt(f), ph = ph0 + f * len / .036 * Math.PI * 2, r = .0062;
      pts.push(p.clone().addScaledVector(fr.normals[i], Math.cos(ph) * r).addScaledVector(fr.binormals[i], Math.sin(ph) * r)); }
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), NS * 2, .0058, 7, false), wireM); w.castShadow = true; g.add(w); }
  // lâmpadas "mini" de vidro colorido com filamento, soquete verde e leve inclinação aleatória (nenhuma fica igual à outra)
  const COLS = ['#FFE2A6', '#FF3D2E', '#2FD27A', '#3F86FF', '#FFB01F'];
  const prof = [[0, 0], [.0112, 0], [.0145, .007], [.0172, .019], [.0176, .029], [.0158, .041], [.0116, .053], [.0062, .063], [.0022, .069], [0, .0705]].map(([x, y]) => new THREE.Vector2(x, y));
  const bulbG = new THREE.LatheGeometry(prof, 28), sockG = new THREE.CylinderGeometry(.0105, .0085, .02, 20), stemG = new THREE.CylinderGeometry(.0045, .0045, .016, 10), filG = new THREE.CapsuleGeometry(.0032, .016, 4, 10);
  const sockM = new THREE.MeshPhysicalMaterial({ color: '#1B3A26', roughness: .4, clearcoat: .7 });
  const haloT = radial([[0, 'rgba(255,255,255,1)'], [.06, 'rgba(255,255,255,.9)'], [.16, 'rgba(255,255,255,.42)'], [.38, 'rgba(255,255,255,.12)'], [.7, 'rgba(255,255,255,.03)'], [1, 'rgba(255,255,255,0)']]);
  const coreT = radial([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.85)'], [.6, 'rgba(255,255,255,.15)'], [1, 'rgba(255,255,255,0)']]);
  const poolT = radial([[0, 'rgba(255,255,255,.75)'], [.18, 'rgba(255,255,255,.45)'], [.45, 'rgba(255,255,255,.16)'], [.75, 'rgba(255,255,255,.04)'], [1, 'rgba(255,255,255,0)']]);
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const step = .088, bulbs = []; let k = 0;
  for (let s = step * .5; s < len; s += step) { const f = s / len, p = curve.getPointAt(f), tg = curve.getTangentAt(f);
    if (p.z < -FZ * .2 && Math.abs(p.x) < .38) continue;                  // trecho de ligação escondido atrás do corpo
    const out = new THREE.Vector3(p.x, p.y, p.z); const ax = Math.abs(p.x) > .3 ? (p.x < 0 ? [-.565, -.075] : [.565, .075]) : [0, 0]; out.x -= ax[0]; out.y -= ax[1]; if (ax[0]) { const dd = out.x * D[0] + out.y * D[1]; out.x -= dd * D[0]; out.y -= dd * D[1]; }
    out.sub(tg.clone().multiplyScalar(out.dot(tg))).normalize();
    // a lâmpada pende do fio: aponta para fora, tomba um pouco para o lado e para baixo (gravidade), sempre de um jeito diferente
    const dir = out.clone().addScaledVector(tg, (rnd(k, 1) - .5) * .9).add(new THREE.Vector3(0, -.25 - .2 * rnd(k, 2), 0)).normalize();
    const col = COLS[k % COLS.length], o = new THREE.Group(); o.position.copy(p).addScaledVector(out, .004); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); o.scale.setScalar(1.15); g.add(o);
    const stem = new THREE.Mesh(stemG, sockM); stem.position.y = .006; o.add(stem);
    const sock = new THREE.Mesh(sockG, sockM); sock.position.y = .022; o.add(sock);
    const glass = new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: .1, roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .82, toneMapped: false });
    const bulb = new THREE.Mesh(bulbG, glass); bulb.position.y = .031; o.add(bulb);
    const filM = new THREE.MeshBasicMaterial({ color: '#FFF6E0', transparent: true, opacity: 0, toneMapped: false }); const fil = new THREE.Mesh(filG, filM); fil.position.y = .05; o.add(fil);
    [stem, sock].forEach(m => { m.castShadow = true; });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, color: col, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, toneMapped: false })); halo.position.y = .045; o.add(halo);
    // miolo incandescente: quase branco, o vidro colorido em volta
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: coreT, color: new THREE.Color(col).lerp(new THREE.Color('#FFFFFF'), .7), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, toneMapped: false })); core.position.y = .045; o.add(core);
    // luz que a lâmpada joga no tecido logo abaixo dela
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: poolT, color: col, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    pool.material.color.copy(new THREE.Color(col)).offsetHSL(0, .25, -.12); pool.position.copy(p).addScaledVector(out, -.022).addScaledVector(dir, .02); pool.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), out); g.add(pool);
    bulbs.push({ glass, filM, halo, core, pool, i: k, base: new THREE.Color(col), gain: .85 + .3 * rnd(k, 3), fl: rnd(k, 4) * 6.28 }); k++; }
  // luz colorida das lâmpadas no corpo: pontos de luz (vermelho, verde, azul, âmbar) presos às espirais
  const pl = [['#FF4A3A', -.6, .1], ['#38D07E', -.5, -.1], ['#FFB347', .55, .12], ['#4A86FF', .62, -.08]].map(([c, x, y]) => { const l = new THREE.PointLight(c, 0, 1.1, 1.8); l.position.set(x, y, FZ + .16); g.add(l); return l; });
  return { g, bulbs, pl, n: bulbs.length, on: 0 };
}
const ntLevel = (b, t, n) => {   // 0 apagada … 1 acesa; o fio acende em sequência, depois pisca em grupos (acendendo e apagando) com a inércia de lâmpada incandescente
  const on = NT_ON[0] + (NT_ON[1] - NT_ON[0]) * (b.i / n); if (t < on) return 0;
  const warm = clamp((t - on) / .12), pop = 1 + .35 * Math.max(0, 1 - (t - on) / .3);
  if (t < NT_ON[1] + .4) return warm * pop;
  const rate = t < NT_HOP + 2.5 ? 1.7 : 1.1, ph = t * rate + (b.i % 3) / 3, x = ph - Math.floor(ph);
  const lit = x < .6 ? clamp(x / .08) * (1 - clamp((x - .52) / .08)) : 0, v = .1 + .9 * lit;
  const flash = Math.max(0, 1 - Math.abs(t - NT_HOP - .2) / .55);
  return Math.max(v, flash * 1.2) * (1 + .03 * Math.sin(t * 23 + b.fl));
};
function applyNatal(Nt, t) { let sum = 0;
  for (const b of Nt.bulbs) { const v = ntLevel(b, t, Nt.n) * b.gain, c = Math.min(1, v); sum += c;
    b.glass.emissiveIntensity = .06 + 2.4 * v; b.glass.color.copy(b.base).multiplyScalar(.35 + .65 * c); b.glass.opacity = .78 + .2 * c;
    b.filM.opacity = Math.min(1, 1.1 * v);
    b.halo.material.opacity = Math.min(1, .75 * v); b.halo.scale.setScalar(.17 + .11 * Math.min(1.25, v));
    b.core.material.opacity = Math.min(1, 1.1 * v); b.core.scale.setScalar(.032 + .014 * Math.min(1.2, v));
    b.pool.material.opacity = Math.min(.3, .24 * v); b.pool.scale.setScalar(.22 + .04 * c); }
  const avg = sum / Nt.n; Nt.on = clamp((t - NT_ON[0]) / (NT_ON[1] - NT_ON[0] + .3)); Nt.pl.forEach((l, i) => { l.intensity = 2.4 * avg * (1 + .25 * Math.sin(t * 1.7 + i * 2)); }); }
// ---------- Little Blue em movimento: o filme (30 a 45 s) ----------
// 7 cenas: acorda (cama vista de cima) · a faixa · corrida · força (com a piada das anilhas gigantes) · respiro no pôr do sol · deita (noite) · cartela
const MVC = MV.cues, MV_D = MV.dur, SP_MV = MV.phrases.map(p => mkSpeech(p));
const mvScene = t => t < MVC.s2 ? 1 : t < MVC.s3 ? 2 : t < MVC.s4 ? 3 : t < MVC.s5 ? 4 : t < MVC.s6 ? 5 : t < MVC.s7 ? 6 : 7;
const MV_REPS = [[MVC.s4 + .1, 1.45], [MVC.peso + 2.05, 1.45]], MV_GIANT = [MVC.peso - .06, MVC.peso + 1.5];
const MVB = { // enquadramento de cada cena (o ponto de vista "de cima" da cama é o mesmo personagem de frente, sobre o colchão)
  1: { jx: 0, jy: 70, zoom: .8, cz: .9, cy: 0, rx: 0, ry: 0, rz: -.05, sh: 0, bjx: 0, bjy: 70, bcz: .9 },
  2: { jx: 0, jy: 0, zoom: .8, cz: 1.32, cy: 30, rx: 0, ry: .05, rz: 0, sh: 1 },
  3: { jx: -380, jy: 0, zoom: .8, cz: 1.0, cy: 0, rx: .05, ry: .45, rz: -.16, sh: 1 },
  4: { jx: -300, jy: 0, zoom: .8, cz: .95, cy: 0, rx: 0, ry: .06, rz: 0, sh: 1 },
  5: { jx: -120, jy: 0, zoom: .8, cz: 1.0, cy: 0, rx: 0, ry: .1, rz: 0, sh: 1 },
  6: { jx: 0, jy: 70, zoom: .8, cz: .9, cy: 0, rx: 0, ry: 0, rz: .05, sh: 0, bjx: 0, bjy: 70, bcz: .9 },
};
const MV_T0 = [0, 0, MVC.s2, MVC.s3, MVC.s4, MVC.s5, MVC.s6, MVC.s7, MV_D];
const MV_SK = (() => { const S = {}; for (let n = 1; n <= 7; n++) S[n] = [];
  const neutral = { ...SMILE, ba: 0, lt: 0, by: 0, u: 1, wl: 0, wr: 0, gx: 0, gy: 0, mo: 0, ew: 1 };
  const add = (n, ...ks) => ks.forEach(([t, o, e]) => S[n].push([t - MV_T0[n], o, e]));
  for (let n = 1; n <= 6; n++) add(n, [MV_T0[n] - .001, { ...MVB[n], ...neutral }]);
  add(7, [MVC.s7 - .001, { ...MVB[6], ...neutral, u: 0, mc: .045, ba: -.04 }]);
  // 1) acorda: olhos fechados, o celular toca, abre um olho, depois os dois; sorri e "pula da cama" para a câmera
  add(1, [0, { ...neutral, u: 0, mc: .02, mw: .06 }], [.9, { u: 0, wl: 0 }], [1.15, { u: 1, wl: 1, gx: .45, gy: .35, ba: -.08 }, 'o'], [1.6, { u: 1, wl: 1 }], [1.85, { wl: 0, ba: .04 }, 'o'],
    [MVC.escolha - .3, { gx: .45, gy: .35 }], [MVC.escolha, { gx: .05, gy: 0, ...SMILE, mc: .04, ba: .1 }], [4.9, { gx: .05, gy: 0, mc: .04, ba: .1, lt: .05 }],
    [5.05, { cz: .9, jy: 70, rx: 0 }], [5.9 - .02, { cz: 1.9, jy: 40, rx: -.25 }, 'i']);
  // 2) a faixa: corte para o close; a faixa cai e encaixa; cara de determinação; pulinho no "mexer!"
  add(2, [MVC.s2, { ...neutral, gx: 0, gy: .35, ba: -.05 }], [MVC.s2 + .3, { gy: .35 }], [MVC.s2 + .45, { gy: 0, ba: .2, lt: .14, mc: .03, mw: .066 }, 'o'],
    [MVC.mexer - .1, { jy: 0 }], [MVC.mexer + .15, { jy: 54 }, 'o'], [MVC.mexer + .4, { jy: 0 }, 'i'], [MVC.s3 - .1, { ba: .2, lt: .14, mc: .03 }],
    [MVC.s2 + .9, { cz: 1.32 }], [MVC.s3 - .02, { cz: 1.42 }]);
  // 3) corrida (ciclo da passada em fx); câmera aproxima de leve
  add(3, [MVC.s3, { ...neutral, gx: .55, gy: .02, mw: .064, mc: .022, ba: .16, lt: .1 }], [MVC.s4 - .02, { gx: .55, gy: .02, ba: .16, lt: .1 }], [MVC.s3 + .1, { cz: 1.0 }], [MVC.s4 - .02, { cz: 1.08 }]);
  // 4) força: repetição, anilhas gigantes (susto), elas somem (alívio), repetição tranquila e piscadinha no "amanhã"
  const [g0, g1] = MV_GIANT;
  add(4, [MVC.s4, { ...neutral, ba: .12, lt: .06, gy: .06 }], [g0, { gy: .06, ba: .12, ew: 1 }], [g0 + .25, { gy: .55, gx: -.1, ...WORRY, ba: -.34, ew: 1.12, mw: .05, mc: -.035 }, 'o'], [g1 - .15, { gy: .55, gx: .1, ba: -.34, ew: 1.12, mc: -.035 }],
    [g1 + .2, { gy: 0, gx: 0, ...CALM, ew: 1, mw: .06, mc: .02 }, 'o'], [g1 + .45, { mo: .04, mw: .045 }], [g1 + .8, { mo: 0, ...SMILE }],
    [MVC.amanha - .1, { wr: 0, mc: .03 }], [MVC.amanha + .1, { wr: 1, mc: .05 }, 'o'], [MVC.amanha + .55, { wr: 1 }], [MVC.amanha + .75, { wr: 0 }], [MVC.s5 - .02, { ...SMILE, mc: .045 }],
    [MVC.s4 + .1, { cz: .95 }], [MVC.s5 - .02, { cz: 1.0 }]);
  // 5) respiro: olha a garrafinha, alonga para os dois lados, respira fundo de olhos fechados
  const r = MVC.resp;
  add(5, [MVC.s5, { ...neutral, mc: .04 }], [MVC.agua + .1, { gx: 0 }], [MVC.agua + .35, { gx: .6, gy: -.1 }, 'o'], [MVC.along - .1, { gx: .6, gy: -.1 }], [MVC.along + .1, { gx: 0, gy: 0 }],
    [MVC.along + .02, { rz: 0 }], [MVC.along + .42, { rz: .18 }, 'o'], [MVC.along + .58, { rz: .18 }], [MVC.along + .98, { rz: -.18 }, 'i'], [MVC.along + 1.12, { rz: -.18 }], [r + .02, { rz: 0 }, 'o'],
    [r + .05, { u: 1, jy: 0, mc: .04 }], [r + .45, { u: .04, mc: .05, lt: -.05 }], [r + 1.1, { jy: 18 }, 'i'], [r + 1.25, { jy: 18 }], [r + 1.9, { jy: 0, u: .04 }, 'i'], [r + 2.2, { u: 1, lt: 0, mc: .045 }],
    [MVC.s5 + .1, { cz: 1.0 }], [MVC.s6 - .02, { cz: 1.06 }]);
  // 6) noite: cai na cama (vindo da câmera), a coberta sobe, os olhos pesam e fecham no "noite"
  add(6, [MVC.s6, { ...neutral, cz: 1.55, jy: 40, rx: -.2, u: .75, mc: .04 }], [MVC.s6 + .72, { cz: .9, jy: 70, rx: 0 }, 'i'], [MVC.s6 + .86, { cz: .935 }, 'o'], [MVC.s6 + 1.05, { cz: .9 }, 'i'],
    [MVC.dorme, { u: .75 }], [MVC.dorme + .5, { u: .4 }], [MVC.noite, { u: .3, mc: .04 }], [MVC.noite + .45, { u: 0, mc: .045, ba: -.04 }, 'o'], [MVC.s7, { u: 0, mc: .045 }]);
  // 7) cartela: câmera recua e a cama vai para a esquerda; no "Se cuida, time!" ele abre um olho, sorri e volta a dormir
  const c7 = { jx: -430, bjx: -430, cz: .72, bcz: .72, jy: 52, bjy: 52 };
  add(7, [MVC.s7, { jx: 0, bjx: 0, cz: .9, bcz: .9, jy: 70, bjy: 70, sh: 0, rz: .05 }], [MVC.s7 + 1.9, c7], [MV_D, { ...c7, sh: 0, rz: .05 }],
    [MVC.cuida - .15, { u: 0, wl: 0 }], [MVC.cuida + .15, { u: 1, wl: 1, gx: -.15, mc: .05, ba: .06 }, 'o'], [MVC.time + .5, { u: 1, wl: 1, mc: .055 }], [MVC.time + .9, { u: 0, wl: 0, mc: .045 }], [MV_D, { u: 0, mc: .045 }]);
  for (let n = 1; n <= 7; n++) S[n].sort((a, b) => a[0] - b[0]); return S; })();

const MV_FX = {}; MV_FX.blinks = [3.2, 7.8, 11.4, 14.9, 23.3, 25.1, 29.6]; MV_FX.fx = (lt, P) => {
  const C = MVC;
  if (lt >= C.s3 && lt < C.s4) { const ph = (lt - C.s3) / .32, s = Math.sin(Math.PI * ph), ramp = clamp((lt - C.s3) / .2);
    P.jy += ramp * 40 * Math.pow(Math.abs(s), .75); P.rz += ramp * .05 * s; P.ry += ramp * .06 * s; P.rx += ramp * .03 * Math.cos(2 * Math.PI * ph);
    P.mo = ramp * (.018 + .022 * Math.max(0, Math.cos(Math.PI * ph))); P.mp = .55; P.mup = .3; }
  if (lt >= C.s4 && lt < C.s5) {
    for (const [r0, rp] of MV_REPS) { const k = lt - r0; if (k < 0 || k > rp) continue; const up = eio(clamp(k / .7)), down = eio(clamp((k - .95) / .5)), y = up * (1 - down);
      P.jy += 50 * y; const ef = clamp(k / .2) * (1 - clamp((k - .7) / .2)); P.ba += .18 * ef; P.lt += .14 * ef; P.u *= 1 - .2 * ef; P.mc += -.03 * ef;
      const ex = clamp((k - .7) / .12) * (1 - clamp((k - 1.1) / .25)); P.mo = Math.max(P.mo, .045 * ex); P.mw = P.mw * (1 - ex) + .045 * ex; P.mp = .5; P.mup = .45 * ex + P.mup * (1 - ex);
      P.rz += .012 * Math.sin(lt * 9) * ef; }
    const [g0, g1] = MV_GIANT, gk = clamp((lt - g0) / .12) * (1 - clamp((lt - g1) / .15)); P.rz += .02 * Math.sin(lt * 31) * gk; P.jx += 3 * Math.sin(lt * 27) * gk; }
  if (lt >= C.s6) { P.jy += 2.5 * Math.sin(lt * 1.3); }  // respiração de sono, lenta
};
// pose do quadro: qual cena, tempo local, piscadas, movimento de respiração por cima
// Nosso Padrão: atuação do Little Blue sobre a loja (plano aberto: em pé sobre a cama, à direita do Marcio), sincronizada com src/np.json
const NP_D = NPJ.dur, NPP = Object.fromEntries(NPJ.phrases.map(p => [p.id, p]));
const NA = id => NPP[id].a, NE = id => NPP[id].b;
const NW = (id, raw, n = 1) => { const h = NPJ.words.filter(w => w.id === id && w.raw.replace(/[.,!?:…]/g, '') === raw); if (!h[n - 1]) throw new Error('np ' + id + ' ' + raw); return h[n - 1].a; };
const NP_SP = NPJ.phrases.filter(p => p.who === 'L').map(mkSpeech);
const NPB = { jx: 490, cy: 164, sink: 9, cz: .7, hat: 1, bell: 0 };  // sem sininho na cama (bell: 0)
const NP_S0 = BODY_W / 1.9076 * NPB.cz;                     // px por unidade do corpo no plano aberto
// sininho fixo na cama, à esquerda dele. Para tocar, ele pula até o sininho e pousa a quina de baixo do losango da esquerda no botão
// (a quina fica ~.16 acima do colchão; o botão, ~.27: ele pousa inclinado para a direita e o botão afunda)
const BELL_X = -1.05, BELL_LIFT = 5;
const PRESS = { jx: NPB.jx + (BELL_X + .62) * NP_S0, rz: -.094, jy: 8, ry: 0 };
const LM = { gx: -.58, gy: .15, ry: -.44 }, LC = { gx: -.1, gy: .02, ry: -.24 };   // olhar para o Marcio / para o time (câmera)
const REST = { mw: .085, mc: .045, ba: 0, by: 0, lt: 0, ew: 1, u: 1, mo: 0 };
const NP_DINGS = [];
const NP_E0 = .15;  // entrada do Little Blue no plano de abertura (o mesmo valor está em scripts/np_mix.py)
const NPT = { pA: NW('l5', 'produto') - .1, st: NW('l5', 'apresenta') - .15, ghost: NW('l6', 'não') + .05, out: NW('l7', 'exposto') - .1, pB: NW('jl', 'precisa') - .05, coin: NW('jl', 'venda') - .2 };
const NP_KEYS = (() => { const K = [], k = (t, o, e) => K.push([t, o, e]);
  // pulinho alegre de ênfase (antes era o toque no sininho): sai de 'from', pico em t, pousa no lugar com o colchão afundando
  const ding = (t, from = NPB.jx) => { NP_DINGS.push(t);
    k(t - .36, { jx: from, jy: 0, rz: 0 }); k(t - .12, { jy: 110, rz: from > NPB.jx ? .08 : -.05 }, 'o'); k(t + .12, { jx: NPB.jx, jy: 0, rz: 0 }, 'i');
    k(t + .12, { sink: 9 }); k(t + .19, { sink: 15 }, 'o'); k(t + .4, { sink: 9 }, 'i'); k(t + .3, { rz: from > NPB.jx ? -.03 : .03 }, 'o'); k(t + .55, { rz: 0 }, 'i');
    k(t - .32, { ew: 1, by: 0 }); k(t - .12, { ew: 1.12, by: .05, mc: .06 }, 'o'); k(t + .55, { ew: 1, by: .02 }); };
  const nod = (t, a = .09) => { k(t - .05, { rx: 0 }); k(t + .14, { rx: a }, 'o'); k(t + .42, { rx: 0 }); };
  const blinkTo = (t, look, d = .32) => { k(t, {}); k(t + d, look); };
  const look = (t, o, d = .3) => { const keys = Object.keys(o); k(t, Object.fromEntries(keys.map(p => [p, null]))); k(t + d, o); };
  k(0, { ...NPB, ...REST, ...LC, jx: 1250, rx: 0, rz: 0, jy: 0, ding: 0 });
  // 1) abertura com gancho (plano aberto antes do "Olá, time!"): chega aos pulinhos vindo da direita e dá uma piscadinha para o time
  const e0 = NP_E0;
  k(e0, { jx: 1250, jy: 0, rz: 0 }); k(e0 + .2, { jy: 150, rz: .12 }, 'o'); k(e0 + .4, { jx: 830, jy: 0, rz: .04 }, 'l');
  k(e0 + .4, { sink: 9 }); k(e0 + .46, { sink: 15 }, 'o'); k(e0 + .62, { sink: 9 }, 'i');
  k(e0, { ew: 1.08, by: .04, mc: .055, mw: .09 });
  ding(e0 + .88, 830);
  { const w = e0 + 1.15; k(w, { wr: 0 }); k(w + .15, { wr: 1, mc: .06, by: .045 }, 'o'); k(w + .5, { wr: 1 }); k(w + .65, { wr: 0, by: .02 }); }
  k(NA('l1') - .1, { ...LC, by: .03 }); k(NW('l1', 'anfitrião'), { rx: 0 }); k(NW('l1', 'anfitrião') + .25, { rx: -.06, by: .04 }, 'o'); k(NW('l1', 'Ziçu') + .2, { rx: 0 });
  k(NW('l1', 'ao') - .05, { rx: 0 }); k(NW('l1', 'dispor') + .05, { rx: .15, gy: -.1 }, 'o'); k(NE('l1') + .2, { rx: .15, gy: -.1 }); k(NE('l1') + .55, { rx: 0, gy: LC.gy }, 'i');
  // Marcio fala com ele: vira para o Marcio e escuta, concordando
  look(NE('l1') + .25, { ...LM, by: 0 }, .4);
  nod(NW('m2', 'crescendo') + .1); nod(NW('m2', 'excelência') + .15, .07); nod(NW('m2', 'lojas') + .1, .06);
  // l2: animado, começa para o Marcio e termina para o time
  k(NA('l2') - .1, { by: .03, ew: 1.04 }); k(NA('l2') + .3, { by: .045, ew: 1.06 }, 'o');
  look(NW('l2', 'em') - .15, LC, .35); k(NW('l2', 'qualquer') - .05, { jy: 0 }); k(NW('l2', 'qualquer') + .15, { jy: 28 }, 'o'); k(NW('l2', 'qualquer') + .38, { jy: 0 }, 'i');
  k(NE('l2') + .05, { by: .045, ew: 1.06 }); k(NE('l2') + .4, { by: .02, ew: 1 });
  // "Exatamente." -> sorrisão e pulinho
  look(NE('l2') + .1, LM, .3); k(NA('m3'), { mc: .045 }); k(NA('m3') + .3, { mc: .06, mw: .092, by: .04 }, 'o'); k(NA('m3') + .32, { jy: 0 }); k(NA('m3') + .5, { jy: 32 }, 'o'); k(NA('m3') + .72, { jy: 0 }, 'i');
  // 2) sem graça: olha para baixo, sobrancelha triste, dá uma olhadinha para o Marcio no "eu ouvi"
  const WR = { ba: -.26, mc: -.008, mw: .062, lt: -.04, by: .01 };
  k(NA('l3') - .4, { mc: .06, mw: .092, by: .04, ba: 0, lt: 0 }); k(NA('l3') - .05, { ...WR }, 'o');
  look(NA('l3') - .35, { gx: -.32, gy: -.32, ry: -.18 }, .35); k(NA('l3') - .3, { rz: 0 }); k(NA('l3') + .2, { rz: .05 }); 
  look(NW('l3', 'eu') - .1, { gx: -.55, gy: .12 }, .2); look(NW('l3', 'coisas'), { gx: -.3, gy: -.28 }, .3); k(NE('l3') + .3, { rz: .05 });
  look(NE('l3') + .3, LM, .35); k(NE('l3') + .35, { rz: 0, ba: -.15, mc: 0 }, 'i');
  k(NW('m4', 'Little') - .05, { ew: 1 }); k(NW('m4', 'Little') + .15, { ew: 1.08, by: .03 }, 'o'); k(NW('m4', 'Blue') + .4, { ew: 1.02, ba: 0, mc: .03, mw: .08 });
  nod(NW('m4', 'dentro') + .05); nod(NW('m4', 'cliente') + .05, .07);
  // l4: tem a ideia -> olha para cima, sobrancelha sobe; no "problema" volta para o Marcio, esperando a resposta
  k(NA('l4') - .2, { by: .02, ba: 0, lt: 0 }); k(NA('l4') + .15, { by: .055, ew: 1.06, mc: .045 }, 'o'); look(NA('l4') - .15, { gx: -.2, gy: .38, ry: -.18 }, .3);
  look(NW('l4', 'problema') - .1, LM, .3); k(NE('l4') + .2, { by: .05, ew: 1.06 }); k(NE('l4') + 1.2, { by: .02, ew: 1 });
  // 3) orgulhoso: peito estufado, para o time
  k(NA('l5') - .5, { ...LM, rx: 0, by: .02 }); look(NA('l5') - .4, LC, .35); k(NA('l5') - .1, { rx: -.07, by: .045, mc: .05 }, 'o'); k(NE('l5'), { rx: -.07 }); k(NE('l5') + .4, { rx: 0 });
  look(NE('l5') + .15, LM, .35); k(NE('l5') + .5, { by: .02 });
  nod(NW('m6', 'marca') + .1, .06); nod(NW('m6', 'identidade') + .1, .06); nod(NW('m6', 'compromisso') + .15, .06);
  k(NW('m6', 'Ziçu') - .1, { jy: 0, mc: .045 }); k(NW('m6', 'Ziçu') + .12, { jy: 36, mc: .06, by: .05 }, 'o'); k(NW('m6', 'Ziçu') + .36, { jy: 0 }, 'i'); k(NW('m6', 'E') + .3, { by: .02, mc: .05 });
  nod(NW('m6', 'marca', 2) + .1, .07);
  // 4) encantado ("imagina... se encanta") e depois triste ("não tem")
  look(NA('l6') - .3, { gx: -.12, gy: .26, ry: -.12 }, .4); k(NA('l6') - .1, { ew: 1.04, by: .04, mc: .05, mw: .088 }, 'o');
  look(NW('l6', 'cliente'), LC, .4); k(NW('l6', 'encanta'), { u: 1, mc: .05 }); k(NW('l6', 'encanta') + .3, { u: .7, mc: .065, mw: .094, by: .05 }, 'o'); k(NW('l6', 'encanta') + .2, { rz: 0 }); k(NW('l6', 'encanta') + .6, { rz: -.05 }, 'o');
  k(NW('l6', 'e') - .05, { u: .7, rz: -.05 }); k(NW('l6', 'e') + .25, { u: 1, by: .02, mc: .03, rz: 0 }, 'i');
  k(NW('l6', 'não') - .1, { ba: 0, mc: .03, mw: .08, rx: 0 }); k(NW('l6', 'não') + .25, { ba: -.32, mc: -.03, mw: .06, lt: -.05, rx: .1, by: 0 }, 'o'); look(NW('l6', 'não') - .05, { gx: -.1, gy: -.32 }, .35);
  k(NE('l6') + .2, { ba: -.32, rx: .1 });
  // 5) a regra: plim! e fala para o time; coro "precisa estar à venda!" com pulinho no "venda"
  const d2 = NA('l7') - .42; k(d2 - .6, { ba: 0, mc: .05, mw: .085, lt: 0, rx: 0, ...LC });
  ding(d2);
  k(NA('l7') + .05, { by: .04 }); k(NW('l7', 'lembrar') + .1, { wr: 0 }); k(NW('l7', 'lembrar') + .25, { wr: 1 }, 'o'); k(NW('l7', 'lembrar') + .55, { wr: 1 }); k(NW('l7', 'lembrar') + .7, { wr: 0 });
  k(NW('l7', 'exposto') - .1, { by: .04 }); k(NW('l7', 'exposto') + .2, { by: .06, ew: 1.06 }, 'o');
  k(NW('jl', 'venda') - .1, { jy: 0 }); k(NW('jl', 'venda') + .12, { jy: 44, mc: .06 }, 'o'); k(NW('jl', 'venda') + .36, { jy: 0 }, 'i'); k(NE('jl') + .4, { by: .03, ew: 1, mc: .058, mw: .092 });
  // 6) "Pode contar comigo também!" + plim final + piscadinha
  k(NA('l8') - .3, { ...LC, by: .04, mc: .055 }); k(NA('l8') + .2, { rx: -.05 }, 'o'); k(NE('l8'), { rx: 0 });
  ding(NE('l8') + .55); const w8 = NE('l8') + 1.5; k(w8, { wr: 0 }); k(w8 + .15, { wr: 1, mc: .06 }, 'o'); k(w8 + .5, { wr: 1 }); k(w8 + .65, { wr: 0 });
  // piscadas: regulares + depois das viradas
  for (let b = 6.4; b < NP_D; b += 3.1 + (Math.round(b * 7) % 5) * .35) K.push([b, { __blink: 1 }]);
  return K.filter(x => !('__blink' in x[1])).map(x => [x[0], Object.fromEntries(Object.entries(x[1]).filter(([, v]) => v !== null)), x[2]]).filter(x => Object.keys(x[1]).length).sort((a, b) => a[0] - b[0]); })();
const NP_BLINKS = (() => { const B = []; for (let b = 6.4; b < NP_D; b += 3.1 + (Math.round(b * 7) % 5) * .35) B.push(b); return B; })();
function npPose(t) { const P = track(NP_KEYS, t, NP_D, true);
  for (const b of NP_BLINKS) { const k = 1 - Math.abs(t - b) / .1; if (k > 0) P.u *= 1 - eio(k); }
  P.jy += 2.5 * Math.sin(t * 2.4) * clamp(1 - P.jy / 20); P.ry += .02 * Math.sin(t * .7); return P; }
function poseAt(t, mode) {
  let id, lt, len;
  if (mode === 'mv') { const n = mvScene(t), t0 = MV_T0[n], t1 = MV_T0[n + 1] ?? MV_D, P = track(MV_SK[n], t - t0, t1 - t0, true); MV_FX.fx(t, P);
    for (const b of MV_FX.blinks) { const k = 1 - Math.abs(t - b) / .1; if (k > 0) P.u *= 1 - eio(k); }
    P.jy += 3 * Math.sin(t * 2.4); adultize(P, t);
    for (const S of SP_MV) if (t > S.speak[0] - .1 && t < S.speak[1] + .2) lipSync(t, P, S);
    return { P, id: 'mv', lt: t }; }
  if (mode === 'np') { const P = npPose(t), rz = P.rz, rx = P.rx; adultize(P, t); P.rz = rz; P.rx = rx; for (const S of NP_SP) if (t > S.speak[0] - .1 && t < S.speak[1] + .2) lipSync(t, P, S); return { P, id: 'np', lt: t }; }
  if (mode === 'fala') { id = 'fala'; lt = t; len = FALA.dur; }
  else if (mode === 'lb') { id = 'lb'; lt = t; len = LB.dur; }
  else if (mode === 'sirene') { id = 'sirene'; lt = t; len = SI.dur; }
  else if (mode === 'recado') { id = 'recado'; lt = t; len = RD; }
  else if (mode === 'dez') { id = 'dez'; lt = t; len = DZ.dur; }
  else if (mode === 'fit') { id = 'fit'; lt = t; len = FD; }
  else if (mode === 'natal') { id = 'natal'; lt = t; len = NT_D; }
  else if (t < R0) { id = 'intro'; lt = t; len = R0; }
  else if (t < OUT) { const i = Math.floor((t - R0) / SEG); id = TL.reactions[i].id; lt = t - R0 - i * SEG; len = SEG; }
  else { id = 'outro'; lt = t - OUT; len = TL.outro; }
  const r = REACT[id]; const P = track([...r.keys, ...(HANDS[id] || [])], lt, r.len || len);
  if (r.fx) r.fx(lt, P); if (HFX[id]) HFX[id](lt, P);
  for (const b of r.blinks || []) { const k = 1 - Math.abs(lt - b) / .1; if (k > 0) P.u *= 1 - eio(k); }
  P.jy += 3 * Math.sin(t * 2.4); // respiração: flutua, sem deformar P.ry += .05 * Math.sin(t * .7); P.rz += .012 * Math.sin(t * .9);
  if (ADULT) adultize(P, t);
  if (id === 'fala') lipSync(t, P, SP_FALA);
  if (id === 'lb') lipSync(t, P, SP_LB);
  if (id === 'sirene') lipSync(t, P, SP_SI);
  if (id === 'dez') lipSync(t, P, SP_DZ);
  return { P, id, lt };
}

// ---------- 3D ----------
function Env() { const { gl, scene } = useThree(); useMemo(() => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = ADULT ? .32 : .75; }, [gl, scene]); return null; }

const EX = .145, EY = .02, RE = .102, MX = .02, MY = -.13, BRY = .135, CHX = .205, CHY = -.05;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const radial = (stops) => canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [o, c] of stops) gr.addColorStop(o, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
let _npBlob = null; const npBlob = () => _npBlob || (_npBlob = canvasTex(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(.45, '#5c5c5c'); gr.addColorStop(.75, '#181818'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }));
function blushTex() { return radial([[0, 'rgba(255,92,105,1)'], [.45, 'rgba(255,92,105,.55)'], [1, 'rgba(255,92,105,0)']]); }
// íris: x = ângulo em volta, y = do centro (topo) até a borda (base); fibras radiais, anel âmbar perto da pupila e anel escuro na borda
function irisTex(deep = false) {
  return canvasTex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    (deep ? [[0, '#141a24'], [.28, '#5b4a33'], [.4, '#3e5677'], [.66, '#2f4566'], [.82, '#1c2b44'], [.92, '#101827'], [1, '#0a0f19']] : [[0, '#1a2436'], [.3, '#6b5a3c'], [.42, '#5f86b8'], [.68, '#4a6ea3'], [.84, '#2c4470'], [.93, '#18243a'], [1, '#0f1726']]).forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { const x = rnd() * w, y0 = h * (.32 + rnd() * .15), y1 = h * (.62 + rnd() * .28), lw = .6 + rnd() * 1.8;
      g.strokeStyle = rnd() < .55 ? `rgba(190,215,245,${.08 + rnd() * .22})` : `rgba(15,25,45,${.1 + rnd() * .25})`; g.lineWidth = lw;
      g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + (rnd() - .5) * 14, (y0 + y1) / 2, x + (rnd() - .5) * 14, (y0 + y1) / 2, x + (rnd() - .5) * 10, y1); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(10,18,32,${.15 + rnd() * .2})`; g.beginPath(); g.ellipse(rnd() * w, h * (.55 + rnd() * .3), 3 + rnd() * 8, 2 + rnd() * 5, 0, 0, Math.PI * 2); g.fill(); }
  });
}
// malha de tecido de colchão (relevo fino em "V", como jacquard), usada como bump no corpo de porcelana
function knitTex() {
  const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const cw = 16, ch = 22;
    for (let y = 0; y < h; y += ch) for (let x = 0; x < w; x += cw) { for (const [sx, d] of [[x, 1], [x + cw / 2, -1]]) { const gr = g.createLinearGradient(sx, 0, sx + cw / 2, 0);
      gr.addColorStop(0, d > 0 ? '#9a9a9a' : '#c8c8c8'); gr.addColorStop(1, d > 0 ? '#c8c8c8' : '#9a9a9a'); g.fillStyle = gr;
      g.beginPath(); g.ellipse(sx + cw / 4, y + ch / 2, cw / 4 - .5, ch / 2 - 1, d * .35, 0, Math.PI * 2); g.fill(); } } });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); return t;
}
// tecido do colchão Zissou: matelassê em grade alternada (gomos entre os pontos), marquinha cinza em zigue-zague em cada ponto e malha fina
function quiltTex() {
  const S = 512, nodes = [[128, 128], [384, 128], [0, 384], [256, 384], [512, 384], [128, 640], [384, 640], [0, -128], [256, -128], [512, -128]];
  const hc = document.createElement('canvas'); hc.width = hc.height = S; const hg = hc.getContext('2d'); const img = hg.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d2 = 1e9; for (const [nx, ny] of nodes) for (const ox of [-S, 0, S]) { const dx = x - nx - ox, dy = y - ny; d2 = Math.min(d2, dx * dx + dy * dy); }
    const puff = 1 - Math.exp(-d2 / (2 * 70 * 70)), knit = .5 + .5 * Math.sin(x * 1.6) * Math.sin(y * .9 + Math.sin(x * .8));
    const v = Math.round(255 * clamp(.12 + .74 * Math.pow(puff, .8) + .1 * knit)); const o = (y * S + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255; }
  hg.putImageData(img, 0, 0);
  const bump = new THREE.CanvasTexture(hc); bump.colorSpace = THREE.NoColorSpace;
  const map = canvasTex(S, S, (g) => { g.fillStyle = '#EFECE9'; g.fillRect(0, 0, S, S);
    for (const [nx, ny] of nodes) { const sh = g.createRadialGradient(nx, ny, 0, nx, ny, 70); sh.addColorStop(0, 'rgba(150,145,150,.22)'); sh.addColorStop(1, 'rgba(150,145,150,0)'); g.fillStyle = sh; g.fillRect(nx - 70, ny - 70, 140, 140);
      g.fillStyle = 'rgba(96,106,128,.78)'; const q = 7; // "Z" escalonado em pontos, como a marca bordada do tecido
      [[-2, -2], [-1, -2], [0, -2], [1, -2], [1, -1], [0, 0], [-1, 1], [-2, 2], [-1, 2], [0, 2], [1, 2]].forEach(([a, b]) => g.fillRect(nx + a * q - q / 2 + 3, ny + b * q - q / 2, q - 1.5, q - 1.5)); } });
  for (const t of [bump, map]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4.2, 4.2); t.anisotropy = 8; }
  return { map, bump };
}
// reflexo de softbox (janela arredondada) para o brilho dos olhos
function softboxTex() { return canvasTex(256, 256, (g) => { g.filter = 'blur(6px)'; g.fillStyle = '#fff'; const r = 46; g.beginPath(); g.roundRect(48, 60, 160, 136, r); g.fill(); }); }
function heartGeo() {
  const s = new THREE.Shape(); s.moveTo(5, 5); s.bezierCurveTo(5, 5, 4, 0, 0, 0); s.bezierCurveTo(-6, 0, -6, 7, -6, 7); s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7); s.bezierCurveTo(16, 7, 16, 0, 10, 0); s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.4, bevelSegments: 6, curveSegments: 24 }); g.center(); g.rotateZ(Math.PI);
  const k = RE * 2.25 / 24; g.scale(k, k, k * .7); return g;
}
function buildMascot(shape, skin = 'coral') {
  const A = skin === 'porcelana', W = skin === 'white' || A;
  // vinil acetinado de "designer toy": brilho macio, sheen quente nas bordas (efeito de luz atravessando o material)
  const Q = A ? quiltTex() : null;
  const body = A ? new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', map: Q.map, roughness: .62, clearcoat: .08, clearcoatRoughness: .5, sheen: .9, sheenRoughness: .6, sheenColor: '#F6F3F0', specularIntensity: .35, envMapIntensity: .8, bumpMap: Q.bump, bumpScale: 2.2 })
    : W ? new THREE.MeshPhysicalMaterial({ color: '#EEE9E5', roughness: .34, clearcoat: .7, clearcoatRoughness: .14, sheen: .7, sheenRoughness: .4, sheenColor: '#FFE9E2', specularIntensity: .6, envMapIntensity: .85 })
    : new THREE.MeshPhysicalMaterial({ color: '#E77A6F', roughness: .36, clearcoat: .6, clearcoatRoughness: .16, sheen: 1, sheenRoughness: .42, sheenColor: '#FFC7B8', specularIntensity: .7, envMapIntensity: 1.05 });
  const lidM = body.clone(); lidM.side = THREE.DoubleSide; if (A) { lidM.map = null; lidM.bumpMap = null; lidM.color = new THREE.Color('#EAE6E2'); }
  const handM = body.clone(); handM.color = new THREE.Color(W ? '#F1ECE8' : '#EC867B');
  const white = new THREE.MeshPhysicalMaterial({ color: A ? '#ECE7E1' : '#FBF7F2', roughness: .1, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.2 });
  const iris = new THREE.MeshPhysicalMaterial({ map: irisTex(A), roughness: .12, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.3 });
  const pupil = new THREE.MeshPhysicalMaterial({ color: '#0B0F18', roughness: .1, clearcoat: 1 });
  const navy = new THREE.MeshPhysicalMaterial({ color: '#2E4053', roughness: .42, clearcoat: .4, sheen: .6, sheenColor: '#7f93b3' });
  const browM = new THREE.MeshPhysicalMaterial({ color: A ? '#3A4452' : '#253447', roughness: .5, clearcoat: .3 });
  const mouthM = new THREE.MeshStandardMaterial({ color: '#3A1E26', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 });
  const tongueM = new THREE.MeshPhysicalMaterial({ color: '#E9767A', roughness: .35, clearcoat: .5, polygonOffset: true, polygonOffsetFactor: -4 });
  const teethM = new THREE.MeshPhysicalMaterial({ color: '#FFFBF5', roughness: .2, clearcoat: .8, polygonOffset: true, polygonOffsetFactor: -4 });
  const heartM = new THREE.MeshPhysicalMaterial({ color: '#E8434F', roughness: .18, clearcoat: 1, sheen: .6, sheenColor: '#ffb3b8' });
  const shineM = new THREE.MeshBasicMaterial({ map: softboxTex(), transparent: true, depthWrite: false, toneMapped: false });
  const dotM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const lash = new THREE.MeshPhysicalMaterial({ color: A ? '#4A505A' : W ? '#E4796F' : '#B94F46', roughness: .4, sheen: .5, sheenColor: '#ffb4a8' });
  const aoM = new THREE.MeshBasicMaterial({ map: (A ? radial([[0, 'rgba(30,36,52,.5)'], [.6, 'rgba(30,36,52,.4)'], [.8, 'rgba(30,36,52,.1)'], [1, 'rgba(30,36,52,0)']]) : W ? radial([[0, 'rgba(90,70,72,.4)'], [.62, 'rgba(90,70,72,.3)'], [.8, 'rgba(90,70,72,.08)'], [1, 'rgba(90,70,72,0)']]) : radial([[0, 'rgba(110,30,28,.55)'], [.62, 'rgba(110,30,28,.42)'], [.8, 'rgba(110,30,28,.12)'], [1, 'rgba(110,30,28,0)']])), transparent: true, depthWrite: false });

  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const ig = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 28, curveSegments: 48 }); ig.center(); ig.computeBoundingBox(); ig.computeVertexNormals();
  if (A) { const pa = ig.attributes.position, uv = ig.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i) + pa.getZ(i) * .15, pa.getY(i) + pa.getZ(i) * .15); uv.needsUpdate = true; } // projeção frontal: o tecido envolve as bordas sem emendas
  const FZ = ig.boundingBox.max.z, HH = ig.boundingBox.max.y;
  const root = new THREE.Group(), pivot = new THREE.Group(), bodyG = new THREE.Group(); root.add(pivot); pivot.add(bodyG); bodyG.position.y = HH;
  bodyG.add(new THREE.Mesh(ig, body));
  const face = new THREE.Group(); bodyG.add(face);

  const eyes = [-1, 1].map(side => {
    const g = new THREE.Group(); g.position.set(side * EX, EY, FZ); face.add(g);
    const open = new THREE.Group(); g.add(open); open.scale.z = A ? .42 : .6;
    open.add(new THREE.Mesh(new THREE.SphereGeometry(RE, 48, 32), white));
    const look = new THREE.Group(); open.add(look);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.006, 64, 16, 0, Math.PI * 2, 0, A ? .9 : .7), iris); ir.rotation.x = Math.PI / 2; look.add(ir);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.012, 48, 8, 0, Math.PI * 2, 0, .33), pupil); pu.rotation.x = Math.PI / 2; look.add(pu);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(RE * (A ? .42 : .62), RE * (A ? .42 : .62)), shineM); sh.position.copy(new THREE.Vector3(-.36, .42, .83).normalize().multiplyScalar(RE * 1.03)); sh.lookAt(sh.position.clone().multiplyScalar(3)); sh.rotation.z += .25; open.add(sh);
    const sh2 = new THREE.Mesh(new THREE.SphereGeometry(RE * .07, 12, 8), dotM); sh2.visible = !A; sh2.position.copy(new THREE.Vector3(.33, -.32, .88).normalize().multiplyScalar(RE * 1.02)); open.add(sh2);
    const ao = new THREE.Mesh(new THREE.CircleGeometry(RE * 1.6, 48), aoM.clone()); ao.position.set(0, -RE * .08, .0015); g.add(ao);
    const lids = new THREE.Group(); open.add(lids);
    const up = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.08, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM); lids.add(up);
    const lo = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.075, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM); lids.add(lo);
    for (const m of [up, lo]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(RE * 1.08, RE * (A ? .028 : .045), 8, 64), lash); rim.rotation.x = Math.PI / 2; m.add(rim); }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(RE * .62, RE * .17, 14, 40, Math.PI), navy); arc.position.set(side * EX, EY - RE * .3, FZ + .015); arc.scale.z = .5; face.add(arc);
    const arcD = new THREE.Mesh(new THREE.TorusGeometry(RE * .6, RE * .15, 14, 40, Math.PI), navy); arcD.rotation.z = Math.PI; arcD.position.set(side * EX, EY + RE * .18, FZ + .015); arcD.scale.z = .5; face.add(arcD);
    const ht = new THREE.Mesh(heartGeo(), heartM); ht.position.set(side * EX, EY, FZ + .05); face.add(ht);
    const brow = new THREE.Group(); face.add(brow);
    const bm = new THREE.Mesh(new THREE.TorusGeometry(.28, A ? .015 : .022, 16, 32, A ? .4 : .44), browM); bm.rotation.z = Math.PI / 2 - .22; bm.position.y = -.28; bm.scale.z = .9; brow.add(bm);
    const ck = new THREE.Mesh(new THREE.CircleGeometry(.062, 32), new THREE.MeshBasicMaterial({ map: blushTex(), transparent: true, depthWrite: false })); ck.position.set(side * CHX, CHY, FZ + .002); face.add(ck);
    // mão de desenho animado: palma, três dedos e polegar, cada um com articulação para fechar (punho, apontar, joinha)
    const hand = new THREE.Group(); bodyG.add(hand); hand.scale.x = side;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(.1, 40, 28), handM); palm.scale.set(1.02, .9, .64); hand.add(palm);
    const fingers = [[-.058, .13], [0, 0], [.058, -.14]].map(([x, a]) => { const pv = new THREE.Group(); pv.position.set(x, .05, .005); pv.rotation.z = a; hand.add(pv);
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(.033, .07, 8, 20), handM); f.position.y = .055; f.scale.z = .9; pv.add(f); return pv; });
    const tpv = new THREE.Group(); tpv.position.set(-.075, -.012, .018); tpv.rotation.z = .95; hand.add(tpv);
    const tm = new THREE.Mesh(new THREE.CapsuleGeometry(.034, .05, 8, 20), handM); tm.position.y = .045; tpv.add(tm);
    return { side, g, open, look, pu, lids, up, lo, arc, arcD, ht, brow, ck, hand, fingers, tpv, ao };
  });
  const mouth = new THREE.Group(); mouth.position.set(MX, MY, FZ + .003); face.add(mouth);
  const mMesh = new THREE.Mesh(new THREE.BufferGeometry(), mouthM), tMesh = new THREE.Mesh(new THREE.BufferGeometry(), tongueM); mouth.add(mMesh); mouth.add(tMesh); const teeth = new THREE.Mesh(new THREE.BufferGeometry(), teethM); mouth.add(teeth);
  const caps = [-1, 1].map(() => { const c = new THREE.Mesh(new THREE.CircleGeometry(.0068, 24), mouthM); mouth.add(c); return c; });
  root.traverse(o => { if (o.isMesh) { const basic = o.material.isMeshBasicMaterial; o.castShadow = !basic && o.material !== mouthM && o.material !== teethM && o.material !== tongueM; o.receiveShadow = !basic; } });
  // giroflex (cúpula giratória) no topo do losango da esquerda. A base de borracha é um cone a 45°, o mesmo ângulo do "telhado" do losango:
  // de frente ela nasce de dentro do corpo, bem encaixada. Cúpula com estrias de lente Fresnel, metade vermelha (esquerda) e metade azul (direita),
  // e por dentro uma lâmpada com refletor espelhado que gira.
  // sela sob medida: por baixo copia o contorno do corpo (o polígono do ícone deslocado pelo chanfro 3D), abraça a quina e desce pelos dois lados do "telhado";
  // por cima é plana, e a cúpula assenta nela. Extrudada ao longo da crista, como uma peça fabricada para ele.
  const pts = shape.pts, n = pts.length, top = pts.reduce((b, q, i) => q[1] > pts[b][1] ? i : b, 0), at = i => pts[(i + n) % n];
  const off = (i, d) => { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), e1 = [p1[0] - p0[0], p1[1] - p0[1]], e2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const n1 = [e1[1], -e1[0]], n2 = [e2[1], -e2[0]], l1 = Math.hypot(...n1), l2 = Math.hypot(...n2), a = [n1[0] / l1, n1[1] / l1], b = [n2[0] / l2, n2[1] / l2];
    const m = [a[0] + b[0], a[1] + b[1]], lm = Math.hypot(...m), u = [m[0] / lm, m[1] / lm], k = d / (u[0] * a[0] + u[1] * a[1]); return [p1[0] + u[0] * k, p1[1] + u[1] * k]; };
  let i0 = top, i1 = top; while (Math.hypot(at(i0)[0] - at(i0 - 1)[0], at(i0)[1] - at(i0 - 1)[1]) < .06) i0--; while (Math.hypot(at(i1)[0] - at(i1 + 1)[0], at(i1)[1] - at(i1 + 1)[1]) < .06) i1++;
  // perfil do "telhado" (contorno deslocado pelo chanfro): altura da superfície do corpo em função de x, perto da quina
  const OFF = .118, prof = []; for (let i = i0 - 1; i <= i1 + 1; i++) prof.push(off(i, OFF)); prof.sort((p, q) => p[0] - q[0]);
  const surfY = x => { for (let i = 0; i < prof.length - 1; i++) if (x >= prof[i][0] && x <= prof[i + 1][0]) { const k = (x - prof[i][0]) / (prof[i + 1][0] - prof[i][0]); return prof[i][1] + (prof[i + 1][1] - prof[i][1]) * k; } return prof[0][1]; };
  const x0 = at(top)[0], yTop = surfY(x0), RB = .2, BT = .045;                       // raio da base e quanto ela sobe acima da quina
  const sadM = new THREE.MeshPhysicalMaterial({ color: '#262D3B', roughness: .62, clearcoat: .35, clearcoatRoughness: .4, sheen: .7, sheenRoughness: .5, sheenColor: '#7d8db0' }); // borracha acetinada
  const saddle = new THREE.Group(); saddle.visible = false; bodyG.add(saddle);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(RB, RB, .26, 72), sadM); base.position.set(x0, yTop + BT - .13, 0); base.castShadow = base.receiveShadow = true; saddle.add(base);
  // vedação: tubo de borracha que segue a curva onde a base encontra o corpo (desce pelos dois lados do telhado)
  const gasket = new THREE.CatmullRomCurve3(Array.from({ length: 96 }, (_, i) => { const th = i / 96 * Math.PI * 2, x = x0 + (RB + .004) * Math.cos(th); return new THREE.Vector3(x, surfY(x) + .004, (RB + .004) * Math.sin(th)); }), true);
  const gk = new THREE.Mesh(new THREE.TubeGeometry(gasket, 240, .02, 14, true), sadM); gk.castShadow = gk.receiveShadow = true; saddle.add(gk);
  const SH = BT, SW = RB;
  const siren = new THREE.Group(); siren.position.set(x0, yTop + BT - .056, 0); siren.visible = false; bodyG.add(siren);
  const rubber = new THREE.MeshPhysicalMaterial({ color: '#171B22', roughness: .78, sheen: .4, sheenColor: '#55627a' }), chrome = new THREE.MeshPhysicalMaterial({ color: '#E3E7EE', metalness: 1, roughness: .14 });
  const add = (geo, m, y, par = siren) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; par.add(o); return o; };
  add(new THREE.CylinderGeometry(.205, .205, .022, 64), chrome, .056);             // aro cromado
  const ribs = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 8; const x = c.getContext('2d');
    for (let i = 0; i < 512; i++) { const v = 128 + 127 * Math.sin(i / 512 * Math.PI * 2 * 36); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 8); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
  const lensM = ['#FF2B2B', '#2E6CFF'].map(c => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 1, roughness: .08, clearcoat: 1, clearcoatRoughness: .03, bumpMap: ribs, bumpScale: .9,
    transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  const R0 = .188, BH = .075, Y0 = .067;
  lensM.forEach((m, i) => { const th0 = i ? 0 : Math.PI;                              // vermelho em x<0, azul em x>0
    const band = add(new THREE.CylinderGeometry(R0, R0, BH, 64, 1, true, th0, Math.PI), m, Y0 + BH / 2); band.renderOrder = 3; band.castShadow = false;
    const cap = add(new THREE.SphereGeometry(R0, 64, 24, i ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI / 2), m, Y0 + BH); cap.scale.y = 1.05; cap.renderOrder = 3; cap.castShadow = false; });
  const knob = add(new THREE.SphereGeometry(.03, 20, 14), chrome, Y0 + BH + R0 * 1.05);
  const rot = new THREE.Group(); rot.position.y = Y0 + .01; siren.add(rot);
  add(new THREE.CylinderGeometry(.12, .12, .17, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshPhysicalMaterial({ color: '#F4F6FA', metalness: 1, roughness: .06, side: THREE.DoubleSide }), .1, rot); // refletor
  add(new THREE.CylinderGeometry(.018, .018, .12, 16), chrome, .07, rot);
  const bulb = add(new THREE.SphereGeometry(.04, 24, 16), new THREE.MeshBasicMaterial({ color: '#FFF4E6', toneMapped: false }), .11, rot); bulb.castShadow = false;
  const sL = ['#FF2A2A', '#2F6BFF'].map((c, i) => { const l = new THREE.PointLight(c, 0, 5, 1.6); l.position.set(i ? .28 : -.28, .16, .14); siren.add(l); return l; });
  const coreM = [];
  return { bodyMat: body, root, pivot, bodyG, eyes, mouth, mMesh, tMesh, teeth, caps, HH, FZ, siren: { g: siren, saddle, lensM, rot, sL }, top: { x0, yTop, surfY } };
}

function setMouth(M, P) {
  const n = 40, w = P.mw, c = P.mc, o = P.mo, p = P.mp, up = P.mup, th = ADULT ? .012 : .016;
  const yc = s => -c * (1 - s * s), f = s => Math.pow(Math.max(0, 1 - s * s), p);
  const pts = [];
  for (let i = 0; i <= n; i++) { const s = -1 + 2 * i / n; pts.push(new THREE.Vector2(s * w, yc(s) + th / 2 + o * up * f(s))); }
  for (let i = n; i >= 0; i--) { const s = -1 + 2 * i / n; pts.push(new THREE.Vector2(s * w, yc(s) - th / 2 - o * (1 - up) * f(s))); }
  M.mMesh.geometry.dispose(); M.mMesh.geometry = new THREE.ShapeGeometry(new THREE.Shape(pts));
  M.caps[0].position.set(-w, 0, 0); M.caps[1].position.set(w, 0, 0);
  const tk = clamp((o - .02) / .035);
  M.tMesh.geometry.dispose();
  if (tk > 0) { const tp = []; const lo = s => yc(s) - th / 2 - o * (1 - up) * f(s);
    for (let i = 0; i <= 20; i++) { const s = -.62 + 1.24 * i / 20; tp.push(new THREE.Vector2(s * w, lo(s) + .002)); }
    for (let i = 20; i >= 0; i--) { const s = -.62 + 1.24 * i / 20; tp.push(new THREE.Vector2(s * w, lo(s) + o * .42 * tk * Math.pow(Math.max(0, 1 - Math.pow(s / .62, 2)), .6))); }
    M.tMesh.geometry = new THREE.ShapeGeometry(new THREE.Shape(tp)); M.tMesh.position.z = .001;
  } else M.tMesh.geometry = new THREE.BufferGeometry();
  M.teeth.geometry.dispose();
  if (tk > 0) { const tp = [], upL = s => yc(s) + th / 2 + o * up * f(s) - .001;
    for (let i = 0; i <= 20; i++) { const s = -.74 + 1.48 * i / 20; tp.push(new THREE.Vector2(s * w, upL(s))); }
    for (let i = 20; i >= 0; i--) { const s = -.74 + 1.48 * i / 20; tp.push(new THREE.Vector2(s * w, upL(s) - .019 * tk * Math.pow(Math.max(0, 1 - Math.pow(s / .74, 2)), .35))); }
    M.teeth.geometry = new THREE.ShapeGeometry(new THREE.Shape(tp)); M.teeth.position.z = .0012;
  } else M.teeth.geometry = new THREE.BufferGeometry();
  M.mouth.position.x = MX + P.mx; M.mouth.rotation.z = P.mr;
}


// giroflex: o refletor gira 1,2 volta por segundo. side = quanto o facho está dentro de cada metade (vermelha, azul); hot = clarão quando o facho aponta para a câmera
const sirAng = t => t * Math.PI * 2 * 1.2 + 1.2;
const sirLight = a => { const sx = Math.sin(a), cz = Math.cos(a), hot = Math.pow(clamp(cz), 10);
  return { sx, cz, side: [clamp(-sx), clamp(sx)], hot: [hot * clamp(.5 - sx * 3), hot * clamp(.5 + sx * 3)] }; };
// posição na tela (px) do topo da cabeça, onde fica a sirene: usada para os fachos de luz na parede
function headPx(P) { const k = BODY_W / 1.9076 * P.zoom * P.cz, lx = -.2526, ly = 1.42, c = Math.cos(P.rz), s = Math.sin(P.rz);
  return [960 + P.jx + k * (lx * c - ly * s), BASE_Y - P.hop - P.drop - P.jy + P.cy - k * (lx * s + ly * c)]; }
// ---------- objetos 3D dos avisos (em px: o grupo é escalado por U) ----------
function labelTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const zfont = (x, size, w = 700) => { x.font = `${w} ${size}px Zona`; };
function makePillow(shape) {
  const W = 520, D = 340, H = 112, PUFF = 42, P6 = 4.6, geo = new THREE.BoxGeometry(2, 2, 2, 72, 20, 52), pa = geo.attributes.position;
    const foot = (u, w) => { const m = Math.max(Math.abs(u), Math.abs(w)); if (m < 1e-6) return [0, 0, 0]; const k = m / Math.pow(Math.pow(Math.abs(u), P6) + Math.pow(Math.abs(w), P6), 1 / P6); return [u * k, w * k, m]; };
    const bul = v => 1 + .06 * (1 - v * v);
    const topY = m => H / 2 + PUFF * Math.pow(Math.max(0, 1 - m * m), .45);
    for (let i = 0; i < pa.count; i++) { const u = pa.getX(i), v = pa.getY(i), w = pa.getZ(i), [fu, fw, m] = foot(u, w), cap = Math.abs(v) > .999, bb = cap ? 1 : bul(v);
      pa.setXYZ(i, fu * W / 2 * bb, cap ? Math.sign(v) * topY(m) : v * H / 2, fw * D / 2 * bb); }
    geo.computeVertexNormals();
    const satin = new THREE.MeshPhysicalMaterial({ color: '#F3F5F9', roughness: .5, sheen: 1, sheenColor: '#FFFFFF', sheenRoughness: .3, clearcoat: .15, clearcoatRoughness: .5 });
    const loop = (y, grow) => { const pts = []; for (let j = 0; j < 160; j++) { const th = j / 160 * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), [fu, fw] = foot(c / Math.max(Math.abs(c), Math.abs(sn)), sn / Math.max(Math.abs(c), Math.abs(sn))); pts.push(new THREE.Vector3(fu * (W / 2 + grow), y, fw * (D / 2 + grow))); } return new THREE.CatmullRomCurve3(pts, true); };
    const pipeM = new THREE.MeshPhysicalMaterial({ color: '#FAFBFD', roughness: .35, sheen: 1, sheenColor: '#fff', clearcoat: .3 });
    const piping = y => new THREE.Mesh(new THREE.TubeGeometry(loop(y, 1), 320, 4.2, 10, true), pipeM);
    const zt = labelTex(64, 8, (c, w, h) => { c.fillStyle = '#D9DEE6'; c.fillRect(0, 0, w, h); c.fillStyle = '#AEB6C3'; for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 2, h); }); zt.wrapS = zt.wrapT = THREE.RepeatWrapping; zt.repeat.set(90, 1);
    const zip = new THREE.Mesh(new THREE.TubeGeometry(loop(-H / 2 + 24, 4.6), 320, 3.2, 8, true), new THREE.MeshPhysicalMaterial({ map: zt, roughness: .4, clearcoat: .4 }));
    // ícone bordado: contorno do ícone da marca em linha fina, acompanhando o topo estufado
    const sc = 40, cx = -60, cz = 70, ipts = shape.pts.filter((_, j) => j % 2 === 0).map(([x, y]) => { const X = cx + x * sc, Z = cz - y * sc, [, , m] = foot(X / (W / 2), Z / (D / 2)); return new THREE.Vector3(X, topY(m) - .5, Z); });
    const emb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ipts, true), 400, 2, 6, true), new THREE.MeshPhysicalMaterial({ color: '#CDD4DF', roughness: .6, sheen: 1, sheenColor: '#fff' }));
    const pil = new THREE.Group(); pil.add(new THREE.Mesh(geo, satin), piping(H / 2), piping(-H / 2), zip, emb);
    return pil;
}
function buildProps(M, shape) {
  const g = new THREE.Group(); g.scale.setScalar(U); const it = {};
  const gloss = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, sheen: .4, sheenColor: '#ffffff' });
  const coral = gloss('#E4796F'), red = gloss('#E0574C'), white = new THREE.MeshPhysicalMaterial({ color: '#FBFAF8', roughness: .3, clearcoat: .8, clearcoatRoughness: .1 });
  const mk = (name, x, y) => { const o = new THREE.Group(), inner = new THREE.Group(); o.position.set(x - 960, 540 - y, 0); o.add(inner); g.add(o); it[name] = { o, inner, x, y }; return inner; };
  // travesseiro Zissou (referência: foto do produto): cetim branco liso, caixa com faixa lateral, vivo nas costuras, zíper e ícone bordado no topo
  { const pil = makePillow(shape);
    const tilt = new THREE.Group(); tilt.rotation.x = .5; pil.rotation.y = -.5; tilt.add(pil); tilt.scale.setScalar(.95); mk('pillow', 1340, 300).add(tilt); }
  // etiqueta de preço: corpo coral com furo + rótulo em textura
  const tagShape = () => { const sh = new THREE.Shape(); sh.moveTo(-70, -62); sh.lineTo(108, -62); sh.quadraticCurveTo(122, -62, 122, -48); sh.lineTo(122, 48); sh.quadraticCurveTo(122, 62, 108, 62); sh.lineTo(-70, 62); sh.lineTo(-122, 6); sh.quadraticCurveTo(-126, 0, -122, -6); sh.closePath();
    const h = new THREE.Path(); h.absarc(-84, 0, 11, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  const tagGeo = new THREE.ExtrudeGeometry(tagShape(), { depth: 12, bevelEnabled: true, bevelThickness: 4, bevelSize: 4, bevelSegments: 5, curveSegments: 24 }); tagGeo.translate(0, 0, -6);
  const tag = (name, x, y, big, small, mat = coral) => { const inner = mk(name, x, y); it[name].o.position.z = 190; inner.add(new THREE.Mesh(tagGeo, mat));
    const lt = labelTex(220, 120, (c, w, h) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; zfont(c, big.length > 4 ? 30 : 66); c.fillText(big, w / 2, h / 2 - 12); zfont(c, big.length > 4 ? 15 : 17, 600); c.globalAlpha = .9; c.fillText(small.split('').join(String.fromCharCode(8202)), w / 2, h / 2 + 34); });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(200, 109), new THREE.MeshBasicMaterial({ map: lt, transparent: true, toneMapped: false })); pl.position.set(14, 0, 10.5); inner.add(pl); return inner; };
  tag('tag15', 1195, 455, '15%', 'DE DESCONTO'); tag('tag25', 1485, 470, '25%', 'DE DESCONTO');
  tag('tagA', 1215, 330, 'DESCONTO', 'NO ORÇAMENTO', gloss('#8FA3C7')); tag('tagB', 1465, 330, 'DESCONTO', 'AUTOMÁTICO');
  // medalha com check
  const coin = (name, x, y, r, mat) => { const inner = mk(name, x, y); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 26, 72), mat); c.rotation.x = Math.PI / 2; inner.add(c);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 2, 4, 12, 72), gloss('#FFFFFF')); rim.position.z = 13; rim.material.opacity = .5; rim.material.transparent = true; inner.add(rim); return inner; };
  { const inner = coin('check', 1340, 330, 118, coral), path = new THREE.CatmullRomCurve3([new THREE.Vector3(-52, 4, 0), new THREE.Vector3(-16, -32, 0), new THREE.Vector3(54, 40, 0)], false, 'catmullrom', 0);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 64, 15, 16, false), white); tube.position.z = 22; inner.add(tube);
    [[-52, 4], [54, 40], [-16, -32]].forEach(([a, b]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(15, 20, 14), white); sp.position.set(a, b, 22); inner.add(sp); }); }
  // orçamento (folha) + selo X
  { const inner = mk('doc', 1320, 335), paper = labelTex(230, 300, (c, w, h) => { c.fillStyle = '#FBFAF8'; c.fillRect(0, 0, w, h); c.fillStyle = '#293C4D'; zfont(c, 24); c.fillText('ORÇAMENTO', 26, 46);
      c.fillStyle = '#C9D2E0'; [86, 116, 146, 176].forEach((y, i) => c.fillRect(26, y, [170, 140, 160, 120][i], 10)); c.fillStyle = '#F2B9B2'; c.fillRect(26, 214, 178, 34); c.fillStyle = '#C9584E'; zfont(c, 18, 600); c.fillText('Desconto', 36, 237); });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(230, 300, 8), [white, white, white, white, new THREE.MeshPhysicalMaterial({ map: paper, roughness: .45, clearcoat: .3 }), white]); inner.add(sheet); inner.scale.setScalar(1.3); }
  { const inner = coin('xcoin', 1470, 450, 74, red); [1, -1].forEach(sg => { const b = new THREE.Mesh(new THREE.BoxGeometry(80, 18, 14), white); b.rotation.z = sg * Math.PI / 4; b.position.z = 18; inner.add(b); }); }
  // seta de prejuízo
  { const sh = new THREE.Shape(); sh.moveTo(-24, 60); sh.lineTo(24, 60); sh.lineTo(24, -6); sh.lineTo(56, -6); sh.lineTo(0, -66); sh.lineTo(-56, -6); sh.lineTo(-24, -6); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 26, bevelEnabled: true, bevelThickness: 7, bevelSize: 6, bevelSegments: 6 }), red); m.position.z = -13; mk('arrow', 1340, 500).add(m); }
  // cartela: travesseiro pequeno com medalha
  return { g, it };
}
// janelas de cada objeto: entra com mola (escala + giro), flutua, sai encolhendo
function applyProps(Pr, t) { const S = SC, W = { pillow: [S.c1, S.c2 - .25], tag15: [S.b15, S.c2 - .25], tag25: [S.b25, S.c2 - .25], check: [S.chk - .2, S.c3 - .25], doc: [S.c3, S.c4 - .25], xcoin: [S.c3 + .25, S.c4 - .25],
    tagA: [S.c4, S.atentos - .45], tagB: [S.c4 + .4, S.atentos - .45], arrow: [S.arrow, S.atentos - .45] }, ROT = { tag15: -.16, tag25: .12, tagA: -.1, tagB: .1, doc: .05 };
  Object.entries(Pr.it).forEach(([k, o], i) => { const [a, b] = W[k] || [1e9, 1e9], kin = backO(clamp((t - a) / .55)), kout = eio(clamp((t - b) / .35)), sc = kin * (1 - kout);
    o.o.visible = sc > .002; if (!o.o.visible) return; o.o.scale.setScalar(sc); const ph = i * 1.7;
    o.o.position.y = 540 - o.y + 7 * Math.sin(t * 1.5 + ph) + (k === 'arrow' ? -14 * Math.abs(Math.sin(t * 3.2)) : 0);
    o.inner.rotation.y = (1 - eo(clamp((t - a) / .8))) * (k === 'check' || k === 'xcoin' ? 3.6 : 1.2) + .18 * Math.sin(t * .9 + ph);
    o.inner.rotation.z = (ROT[k] || 0) + .03 * Math.sin(t * 1.1 + ph); });
}
// bancada de pronunciamento + microfone, selo "!" e medalhas numeradas do resumo
function buildRecado(M, shape) {
  const g = new THREE.Group(); g.scale.setScalar(U); const it = {};
  const gloss = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 });
  const coral = gloss('#E4796F'), white = new THREE.MeshPhysicalMaterial({ color: '#FBFAF8', roughness: .3, clearcoat: .8, clearcoatRoughness: .1 }), graph = new THREE.MeshPhysicalMaterial({ color: '#2A303B', roughness: .35, metalness: .4, clearcoat: .6 });
  // bancada: frente azul-noite laqueada, tampo branco, filete coral e o ícone em relevo coral
  { const desk = new THREE.Group(), W = 760, H = 196, Dp = 190, sh = new THREE.Shape(), r = 26;
    sh.moveTo(-W / 2 + r, 0); sh.lineTo(W / 2 - r, 0); sh.quadraticCurveTo(W / 2, 0, W / 2, r); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.lineTo(-W / 2, r); sh.quadraticCurveTo(-W / 2, 0, -W / 2 + r, 0);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: Dp, bevelEnabled: true, bevelThickness: 14, bevelSize: 12, bevelSegments: 6, curveSegments: 12 }), new THREE.MeshPhysicalMaterial({ color: '#17233A', roughness: .25, clearcoat: 1, clearcoatRoughness: .06 }));
    body.position.z = -Dp / 2; body.castShadow = true; desk.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(W + 70, 22, Dp + 64), white); top.position.set(0, H + 16, 0); top.castShadow = true; desk.add(top);
    const line = new THREE.Mesh(new THREE.BoxGeometry(W - 20, 7, 3), coral); line.position.set(0, H - 30, Dp / 2 + 15); desk.add(line);
    const ish = new THREE.Shape(shape.pts.map(([x, y]) => new THREE.Vector2(x * 66, y * 66)));
    const emb = new THREE.Mesh(new THREE.ExtrudeGeometry(ish, { depth: 8, bevelEnabled: true, bevelThickness: 3, bevelSize: 2.5, bevelSegments: 4 }), coral); emb.position.set(0, 88, Dp / 2 + 13); desk.add(emb);
    // microfone de haste fina apontado para a boca
    const base = new THREE.Mesh(new THREE.CylinderGeometry(34, 38, 12, 40), graph); base.position.set(230, H + 33, 30); desk.add(base);
    const neck = new THREE.CatmullRomCurve3([new THREE.Vector3(230, H + 38, 30), new THREE.Vector3(229, H + 76, 22), new THREE.Vector3(214, H + 100, -8), new THREE.Vector3(182, H + 110, -40)]);
    desk.add(new THREE.Mesh(new THREE.TubeGeometry(neck, 40, 5, 10, false), graph));
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(15, 38, 8, 16), graph); cap.position.set(170, H + 112, -46); cap.rotation.z = Math.PI / 2 - .15; cap.rotation.y = .5; desk.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(16, 3.2, 10, 32), coral); ring.position.set(192, H + 109, -32); ring.rotation.y = Math.PI / 2 + .5; desk.add(ring);
    desk.position.set(0, 540 - BASE_Y, 220); g.add(desk); it.desk = desk; }
  // selo "!" coral
  { const o = new THREE.Group(), inner = new THREE.Group(); o.add(inner); const c = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 36, 96), coral); c.rotation.x = Math.PI / 2; inner.add(c);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(132, 5, 12, 96), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: .55, roughness: .3 })); rim.position.z = 19; inner.add(rim);
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(20, 96, 8, 24), white); bar.position.set(0, 30, 24); inner.add(bar);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 18), white); dot.position.set(0, -78, 24); inner.add(dot);
    g.add(o); it.selo = { o, inner }; }
  // medalhas numeradas do resumo
  it.nums = [1, 2, 3].map(n => { const o = new THREE.Group(), inner = new THREE.Group(); o.add(inner); const c = new THREE.Mesh(new THREE.CylinderGeometry(36, 36, 16, 56), coral); c.rotation.x = Math.PI / 2; inner.add(c);
    const lt = labelTex(64, 64, (x, w, h) => { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; zfont(x, 40); x.fillText(String(n), w / 2, h / 2 + 2); });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshBasicMaterial({ map: lt, transparent: true, toneMapped: false, depthTest: false })); pl.position.z = 9; pl.renderOrder = 10; inner.add(pl); g.add(o); return { o, inner }; });
  return { g, it };
}
const RC = { selo: 4.8, corner: 8.3, rows: 8.9 };
function applyRecado(Rr, t, P) { const { desk, selo, nums } = Rr.it; desk.position.x = P.jx;
  const kin = backO(clamp((t - RC.selo) / .6)), k2 = eio(clamp((t - RC.corner) / .8)), x = 1340 + (1768 - 1340) * k2, y = 370 + (112 - 370) * k2;
  selo.o.visible = kin > .002; selo.o.position.set(x - 960, 540 - y + 6 * Math.sin(t * 1.4) * (1 - k2), 0); selo.o.scale.setScalar(kin * (1 - .72 * k2));
  selo.inner.rotation.y = (1 - eo(clamp((t - RC.selo) / .9))) * 3.6 + .16 * Math.sin(t * .9) * (1 - k2);
  nums.forEach((n, i) => { const k = backO(clamp((t - RC.rows - .35 * i) / .5)); n.o.visible = k > .002; n.o.scale.setScalar(k); n.o.position.set(1046 - 960, 540 - (452 + 130 * i), 0); n.inner.rotation.y = (1 - eo(clamp((t - RC.rows - .35 * i) / .7))) * 3.2 + .12 * Math.sin(t + i); });
}
// ---------- objetos 3D da campanha de dezembro ----------
function softBox(W, D, H, PUFF, P6, BUL) { const geo = new THREE.BoxGeometry(2, 2, 2, 64, 14, 48), pa = geo.attributes.position;
  const foot = (u, w) => { const m = Math.max(Math.abs(u), Math.abs(w)); if (m < 1e-6) return [0, 0, 0]; const k = m / Math.pow(Math.pow(Math.abs(u), P6) + Math.pow(Math.abs(w), P6), 1 / P6); return [u * k, w * k, m]; };
  const topY = m => H / 2 + PUFF * Math.pow(Math.max(0, 1 - m * m), .45);
  for (let i = 0; i < pa.count; i++) { const u = pa.getX(i), v = pa.getY(i), w = pa.getZ(i), [fu, fw, m] = foot(u, w), cap = Math.abs(v) > .999, bb = cap ? 1 : 1 + BUL * (1 - v * v);
    pa.setXYZ(i, fu * W / 2 * bb, cap ? Math.sign(v) * topY(m) : v * H / 2, fw * D / 2 * bb); }
  geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i), pa.getY(i) + pa.getZ(i)); uv.needsUpdate = true;
  const loop = (y, grow) => { const pts = []; for (let j = 0; j < 160; j++) { const th = j / 160 * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), mm = Math.max(Math.abs(c), Math.abs(sn)), [fu, fw] = foot(c / mm, sn / mm); pts.push(new THREE.Vector3(fu * (W / 2 + grow), y, fw * (D / 2 + grow))); } return new THREE.CatmullRomCurve3(pts, true); };
  return { geo, loop, topY, foot }; }
function buildDez(M, shape) {
  const g = new THREE.Group(); g.scale.setScalar(U); const it = {};
  const gloss = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 });
  const coral = gloss('#E4796F'), red = gloss('#E0574C'), slate = gloss('#5A7196'), white = new THREE.MeshPhysicalMaterial({ color: '#FBFAF8', roughness: .3, clearcoat: .8, clearcoatRoughness: .1 }), graph = new THREE.MeshPhysicalMaterial({ color: '#2A303B', roughness: .35, metalness: .4, clearcoat: .6 });
  const mk = (name, x, y, z = 0) => { const o = new THREE.Group(), inner = new THREE.Group(); o.position.set(x - 960, 540 - y, z); o.add(inner); g.add(o); it[name] = { o, inner, x, y, z }; return inner; };
  const label = (w, h, pw, ph, draw, z) => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: labelTex(w, h, draw), transparent: true, toneMapped: false, depthTest: false })); pl.position.z = z; pl.renderOrder = 10; return pl; };
  const quilt = () => { const pm = M.bodyMat.clone(); ['map', 'bumpMap', 'normalMap', 'roughnessMap'].forEach(k => { if (pm[k]) { pm[k] = pm[k].clone(); pm[k].repeat.set(.011, .011); pm[k].needsUpdate = true; } }); return pm; };
  const plain = new THREE.MeshPhysicalMaterial({ color: '#B9B2A8', roughness: .85, sheen: .6, sheenColor: '#ffffff' }), pipeM = new THREE.MeshPhysicalMaterial({ color: '#F4F2EE', roughness: .4, sheen: 1, sheenColor: '#fff' });
  const mattress = (mat, pipe) => { const { geo, loop } = softBox(500, 360, 96, 16, 7, .05), grp = new THREE.Group(); grp.add(new THREE.Mesh(geo, mat));
    [48, -48].forEach(y => grp.add(new THREE.Mesh(new THREE.TubeGeometry(loop(y, 1), 320, 4, 8, true), pipe))); const tilt = new THREE.Group(); tilt.rotation.x = .46; grp.rotation.y = -.5; tilt.add(grp); return tilt; };
  // bancada do recado (a mesma do conceito) e selos "!"
  { const rc = buildRecado(M, shape), desk = rc.it.desk; rc.g.remove(desk); g.add(desk); it._desk = desk; }
  const seloInto = inner => { const c = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 36, 96), coral); c.rotation.x = Math.PI / 2; inner.add(c);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(132, 5, 12, 96), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: .55, roughness: .3 })); rim.position.z = 19; inner.add(rim);
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(20, 96, 8, 24), white); bar.position.set(0, 30, 24); inner.add(bar); const dot = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 18), white); dot.position.set(0, -78, 24); inner.add(dot); };
  seloInto(mk('selo0', 1340, 340)); seloInto(mk('seloC1', 1768, 112)); seloInto(mk('seloC2', 1768, 112));
  // calendário 365
  { const inner = mk('cal', 1340, 330), sh = new THREE.Shape(), Wc = 300, Hc = 320, r = 30; sh.moveTo(-Wc / 2 + r, -Hc / 2); sh.lineTo(Wc / 2 - r, -Hc / 2); sh.quadraticCurveTo(Wc / 2, -Hc / 2, Wc / 2, -Hc / 2 + r); sh.lineTo(Wc / 2, Hc / 2 - r); sh.quadraticCurveTo(Wc / 2, Hc / 2, Wc / 2 - r, Hc / 2); sh.lineTo(-Wc / 2 + r, Hc / 2); sh.quadraticCurveTo(-Wc / 2, Hc / 2, -Wc / 2, Hc / 2 - r); sh.lineTo(-Wc / 2, -Hc / 2 + r); sh.quadraticCurveTo(-Wc / 2, -Hc / 2, -Wc / 2 + r, -Hc / 2);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 50, bevelEnabled: true, bevelThickness: 10, bevelSize: 8, bevelSegments: 5 }), white); body.position.z = -25; inner.add(body);
    inner.add(label(300, 320, 300, 320, (c, w, h) => { c.fillStyle = '#E4796F'; c.beginPath(); c.roundRect(0, 0, w, 86, [28, 28, 0, 0]); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; zfont(c, 26, 600); c.fillText('D E Z E M B R O', w / 2, 46);
      c.fillStyle = '#293C4D'; zfont(c, 120); c.fillText('365', w / 2, 188); c.fillStyle = '#7C8BA3'; zfont(c, 22, 600); c.fillText('noites e dias', w / 2, 270); }, 36));
    [-80, 80].forEach(x => { const ring = new THREE.Mesh(new THREE.TorusGeometry(20, 6, 12, 32), graph); ring.position.set(x, Hc / 2 - 2, 0); ring.rotation.y = Math.PI / 2; inner.add(ring); }); }
  // lua (dormir melhor) e coração (fazer o bem)
  { const sh = new THREE.Shape(); for (let a = 60; a <= 300; a += 4) { const r = a * Math.PI / 180, p = [80 * Math.cos(r), 80 * Math.sin(r)]; a === 60 ? sh.moveTo(...p) : sh.lineTo(...p); }
    for (let a = 278.2; a >= 81.8; a -= 4) { const r = a * Math.PI / 180; sh.lineTo(30 + 70 * Math.cos(r), 70 * Math.sin(r)); } sh.closePath();
    const moon = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 26, bevelEnabled: true, bevelThickness: 10, bevelSize: 8, bevelSegments: 6, curveSegments: 24 }), new THREE.MeshPhysicalMaterial({ color: '#F6E8C8', roughness: .3, clearcoat: 1, emissive: '#5A4A20', emissiveIntensity: .25 }));
    moon.position.z = -13; moon.rotation.z = -.35; mk('moon', 1190, 340).add(moon); }
  const heartGeo = (sc, depth) => { const h = new THREE.Shape(); h.moveTo(25, 25); h.bezierCurveTo(25, 25, 20, 0, 0, 0); h.bezierCurveTo(-30, 0, -30, 35, -30, 35); h.bezierCurveTo(-30, 55, -10, 77, 25, 95); h.bezierCurveTo(60, 77, 80, 55, 80, 35); h.bezierCurveTo(80, 35, 80, 0, 50, 0); h.bezierCurveTo(35, 0, 25, 25, 25, 25);
    const geo = new THREE.ExtrudeGeometry(h, { depth, bevelEnabled: true, bevelThickness: depth * .6, bevelSize: depth * .5, bevelSegments: 8, curveSegments: 32 }); geo.translate(-25, -47.5, -depth / 2); geo.rotateZ(Math.PI); geo.scale(sc, sc, sc); return geo; };
  mk('heart0', 1490, 340).add(new THREE.Mesh(heartGeo(1.5, 18), coral));
  // colchões: prévia das duas condições, outra marca (liso) e Zissou (matelassê)
  mk('pvA', 1180, 380).add((() => { const m = mattress(plain, pipeM); m.scale.setScalar(.52); return m; })());
  mk('pvB', 1500, 380).add((() => { const m = mattress(quilt(), pipeM); m.scale.setScalar(.52); return m; })());
  mk('matA', 1340, 330).add(mattress(plain, pipeM)); mk('matB', 1340, 330).add(mattress(quilt(), pipeM));
  // etiquetas
  const tagShape = () => { const sh = new THREE.Shape(); sh.moveTo(-70, -62); sh.lineTo(108, -62); sh.quadraticCurveTo(122, -62, 122, -48); sh.lineTo(122, 48); sh.quadraticCurveTo(122, 62, 108, 62); sh.lineTo(-70, 62); sh.lineTo(-122, 6); sh.quadraticCurveTo(-126, 0, -122, -6); sh.closePath();
    const h = new THREE.Path(); h.absarc(-84, 0, 11, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  const tagGeo = new THREE.ExtrudeGeometry(tagShape(), { depth: 12, bevelEnabled: true, bevelThickness: 4, bevelSize: 4, bevelSegments: 5, curveSegments: 24 }); tagGeo.translate(0, 0, -6);
  const tag = (name, x, y, big, small) => { const inner = mk(name, x, y, 190); inner.add(new THREE.Mesh(tagGeo, coral));
    inner.add((() => { const pl = label(220, 120, 200, 109, (c, w, h) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; zfont(c, 66); c.fillText(big, w / 2, h / 2 - 12); zfont(c, 17, 600); c.globalAlpha = .9; c.fillText(small.split('').join(String.fromCharCode(8202)), w / 2, h / 2 + 34); }, 10.5); pl.position.x = 14; return pl; })()); };
  tag('tag15', 1500, 450, '15%', 'DE DESCONTO'); tag('tag50', 1500, 450, '50%', 'EM CRÉDITO');
  // selo "!"
  { const inner = mk('selo', 1340, 160); const c = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 36, 96), coral); c.rotation.x = Math.PI / 2; inner.add(c);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(132, 5, 12, 96), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: .55, roughness: .3 })); rim.position.z = 19; inner.add(rim);
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(20, 96, 8, 24), white); bar.position.set(0, 30, 24); inner.add(bar); const dot = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 18), white); dot.position.set(0, -78, 24); inner.add(dot); }
  // moedas com símbolo: check, X e números
  const coinBase = (inner, r, mat) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .36, 64), mat); c.rotation.x = Math.PI / 2; inner.add(c); };
  const checkCoin = (name, x, y, r = 46, z = 0) => { const inner = mk(name, x, y, z); coinBase(inner, r, coral); const k = r / 118, path = new THREE.CatmullRomCurve3([new THREE.Vector3(-52 * k, 4 * k, 0), new THREE.Vector3(-16 * k, -32 * k, 0), new THREE.Vector3(54 * k, 40 * k, 0)], false, 'catmullrom', 0);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 48, 15 * k, 12, false), white); tube.position.z = r * .2; inner.add(tube); [[-52, 4], [54, 40], [-16, -32]].forEach(([a, b]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(15 * k, 16, 12), white); sp.position.set(a * k, b * k, r * .2); inner.add(sp); }); };
  const xCoin = (name, x, y, r = 46, z = 0) => { const inner = mk(name, x, y, z); coinBase(inner, r, red); [1, -1].forEach(sg => { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 1.1, r * .25, r * .2), white); b.rotation.z = sg * Math.PI / 4; b.position.z = r * .22; inner.add(b); }); };
  const numCoin = (name, x, y, txt, mat = coral) => { const inner = mk(name, x, y); coinBase(inner, 36, mat); inner.add(label(64, 64, 64, 64, (c, w, h) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; zfont(c, 40); c.fillText(txt, w / 2, h / 2 + 2); }, 9)); };
  // degraus de modelo: inferior (X), mesmo e superior (check)
  const step = (name, x, h, mat) => { const inner = mk(name, x, 520); const sh = new THREE.Shape(), Wb = 120, r = 16; sh.moveTo(-Wb / 2, 0); sh.lineTo(Wb / 2, 0); sh.lineTo(Wb / 2, h - r); sh.quadraticCurveTo(Wb / 2, h, Wb / 2 - r, h); sh.lineTo(-Wb / 2 + r, h); sh.quadraticCurveTo(-Wb / 2, h, -Wb / 2, h - r); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 90, bevelEnabled: true, bevelThickness: 8, bevelSize: 6, bevelSegments: 4 }), mat); m.position.z = -45; inner.add(m); };
  step('stI', 1190, 70, slate); step('stM', 1340, 120, white); step('stS', 1490, 170, white);
  xCoin('xI', 1190, 520 - 70 - 58, 40, 40); checkCoin('ckM', 1340, 520 - 120 - 58, 40, 40); checkCoin('ckS', 1490, 520 - 170 - 58, 40, 40);
  // exemplo: placas R$ 6.000 -> R$ 3.000
  const plate = (name, x, y, big, small, mat, dark) => { const inner = mk(name, x, y), sh = new THREE.Shape(), Wp = 280, Hp = 150, r = 28; sh.moveTo(-Wp / 2 + r, -Hp / 2); sh.lineTo(Wp / 2 - r, -Hp / 2); sh.quadraticCurveTo(Wp / 2, -Hp / 2, Wp / 2, -Hp / 2 + r); sh.lineTo(Wp / 2, Hp / 2 - r); sh.quadraticCurveTo(Wp / 2, Hp / 2, Wp / 2 - r, Hp / 2); sh.lineTo(-Wp / 2 + r, Hp / 2); sh.quadraticCurveTo(-Wp / 2, Hp / 2, -Wp / 2, Hp / 2 - r); sh.lineTo(-Wp / 2, -Hp / 2 + r); sh.quadraticCurveTo(-Wp / 2, -Hp / 2, -Wp / 2 + r, -Hp / 2);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 20, bevelEnabled: true, bevelThickness: 7, bevelSize: 6, bevelSegments: 5 }), mat); m.position.z = -10; inner.add(m);
    inner.add(label(280, 150, 280, 150, (c, w, h) => { c.fillStyle = dark ? '#293C4D' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; zfont(c, 52); c.fillText(big, w / 2, h / 2 - 12); zfont(c, 16, 600); c.globalAlpha = .85; c.fillText(small.split('').join(String.fromCharCode(8202)), w / 2, h / 2 + 38); }, 18)); };
  plate('pl6', 1150, 330, 'R$ 6.000', 'VALOR PAGO NO ANTIGO', white, true); plate('pl3', 1530, 330, 'R$ 3.000', 'CRÉDITO PARA O NOVO', coral, false);
  { const sh = new THREE.Shape(); sh.moveTo(-26, -12); sh.lineTo(6, -12); sh.lineTo(6, -30); sh.lineTo(34, 0); sh.lineTo(6, 30); sh.lineTo(6, 12); sh.lineTo(-26, 12); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 14, bevelEnabled: true, bevelThickness: 4, bevelSize: 3, bevelSegments: 4 }), white); m.position.z = -7; mk('arr', 1340, 330, 30).add(m); }
  checkCoin('ckEx', 1640, 268, 34, 60);
  // doação: casinha, colchão antigo e coração
  { const inner = mk('house', 1450, 340); const b = new THREE.Mesh(new THREE.BoxGeometry(230, 170, 170), white); b.position.y = -40; inner.add(b);
    const rs = new THREE.Shape(); rs.moveTo(-140, 0); rs.lineTo(0, 110); rs.lineTo(140, 0); rs.closePath(); const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: 190, bevelEnabled: true, bevelThickness: 6, bevelSize: 6, bevelSegments: 3 }), coral); roof.position.set(0, 42, -95); inner.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(56, 92, 8), new THREE.MeshPhysicalMaterial({ color: '#17233A', roughness: .3, clearcoat: 1 })); door.position.set(0, -79, 86); inner.add(door);
    const hh = new THREE.Mesh(heartGeo(.55, 10), coral); hh.position.set(0, 2, 90); inner.add(hh); inner.rotation.y = -.35; inner.rotation.x = .12; }
  mk('oldMat', 1180, 420).add((() => { const m = mattress(plain, pipeM); m.scale.setScalar(.48); return m; })());
  // linhas com moedas numeradas: doação (1, 2, !) e chamada final (1, 2, 3)
  numCoin('d1', 1046, 452, '1'); numCoin('d2', 1046, 582, '2'); numCoin('d3', 1046, 712, '!', red);
  numCoin('c1', 1046, 452, '1'); numCoin('c2', 1046, 582, '2'); numCoin('c3', 1046, 712, '3');
  numCoin('s1', 1046, 420, '1'); numCoin('s2', 1046, 560, '2'); numCoin('s3', 1046, 715, '3');
  // coração da confiança
  mk('heartBig', 1340, 320).add(new THREE.Mesh(heartGeo(2.6, 26), coral));
  return { g, it };
}
const DZW = () => { const C = DC; return { selo0: [C.recado - .15, DZM.oport - .3], seloC1: [DZM.oport, C.atencao - .3], seloC2: [C.ex, 1e9], cal: [DZM.oport - .15, C.ideia - .25], moon: [C.melhor - .1, C.duas - .25], heart0: [C.bem - .1, C.duas - .25], pvA: [C.duas + .1, C.cA - .25], pvB: [C.duas + .35, C.cA - .25],
  matA: [C.cA, C.cB - .25], tag15: [C.a15, C.cB - .25], matB: [C.cB, C.atencao - .25], tag50: [C.b50, C.atencao - .25], selo: [C.atencao, C.ex - .25],
  stI: [C.atencao + .5, C.ex - .25], stM: [C.atencao + .65, C.ex - .25], stS: [C.atencao + .8, C.ex - .25], ckM: [DZM.mesmo, C.ex - .25], ckS: [DZM.superior, C.ex - .25], xI: [DZM.inferior, C.ex - .25],
  pl6: [C.seis - .15, C.troca - .3], arr: [C.tres - .3, C.troca - .3], pl3: [C.tres, C.troca - .3], ckEx: [C.regra + .3, C.troca - .3],
  house: [C.troca, C.sp - .3], oldMat: [C.troca + .25, C.sp - .3], d1: [C.sp, C.confianca - .25], d2: [C.outras, C.confianca - .25], d3: [C.retirada, C.confianca - .25],
  heartBig: [C.confianca, C.entao - .25], c1: [C.carteiras - .1, C.venda - .2], c2: [C.liguem - .1, C.venda - .2], c3: [C.apresentem - .1, C.venda - .2], s1: [C.card + .5, 1e9], s2: [C.card + .9, 1e9], s3: [C.card + 1.3, 1e9] }; };
const DZSIZE = { selo: .44, pl6: .88, pl3: .88, selo0: .9, seloC1: .28, seloC2: .28 }, DZWIN = DZW(), DZROT = { tag15: -.14, tag50: -.14, pl6: .04, pl3: -.04, house: 0 }, DZSPIN = { selo0: 3.6, seloC1: 0.001, seloC2: 0.001, s1: 3.2, s2: 3.2, s3: 3.2, ckM: 3.4, ckS: 3.4, xI: 3.4, ckEx: 3.4, selo: 3.6, d1: 3.2, d2: 3.2, d3: 3.2, c1: 3.2, c2: 3.2, c3: 3.2, heart0: 2.4, heartBig: 3.0, cal: 1.4 };
function applyDez(Dz, t, P) {
  Dz.it._desk.position.x = P.jx;
  Object.entries(Dz.it).forEach(([k, o], i) => { if (k === '_desk') return; const [a, b] = DZWIN[k] || [1e9, 1e9], kin = backO(clamp((t - a) / .55)), kout = eio(clamp((t - b) / .35)), sc = kin * (1 - kout);
    o.o.visible = sc > .002; if (!o.o.visible) return; o.o.scale.setScalar(sc * (DZSIZE[k] || 1)); const ph = i * 1.7, still = k.startsWith('seloC') || k.startsWith('st') || k.startsWith('ck') && k !== 'ckEx' || k === 'xI';
    o.o.position.y = 540 - o.y + (still ? 0 : 6 * Math.sin(t * 1.5 + ph));
    if (k === 'oldMat') o.o.position.x = o.x - 960 + 30 * eio(clamp((t - a - .6) / 1.6));
    o.inner.rotation.y = (1 - eo(clamp((t - a) / .8))) * (DZSPIN[k] || 1.1) + (still ? 0 : .14 * Math.sin(t * .9 + ph));
    o.inner.rotation.z = (DZROT[k] || 0) + (still ? 0 : .025 * Math.sin(t * 1.1 + ph)); });
}
// faixa de corrida: segue a superfície do corpo (contorno deslocado pelo chanfro 3D) numa fatia horizontal do pico da esquerda,
// logo acima das sobrancelhas. Felpuda coral com dois filetes brancos e o ícone bordado na frente; as pontas do nó saem pela esquerda.
function fitBand(shape) {
  const pts = shape.pts, n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? 1 : -1, cache = new Map();
  const offPoly = d => { const key = d.toFixed(4); if (cache.has(key)) return cache.get(key); const out = pts.map((p1, i) => { const p0 = pts[(i - 1 + n) % n], p2 = pts[(i + 1) % n];
    const e1 = [p1[0] - p0[0], p1[1] - p0[1]], e2 = [p2[0] - p1[0], p2[1] - p1[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const a = [sg * e1[1] / l1, -sg * e1[0] / l1], b = [sg * e2[1] / l2, -sg * e2[0] / l2], m = [a[0] + b[0], a[1] + b[1]], lm = Math.hypot(...m) || 1, u = [m[0] / lm, m[1] / lm], k = d / Math.max(.35, u[0] * a[0] + u[1] * a[1]);
    return [p1[0] + u[0] * k, p1[1] + u[1] * k]; }); cache.set(key, out); return out; };
  const XREF = -.2, ends = (y, d) => { const P = offPoly(d), xs = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] - y) * (b[1] - y) < 0) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
    xs.sort((p, q) => p - q); for (let i = 0; i < xs.length - 1; i += 2) if (xs[i] <= XREF && xs[i + 1] >= XREF) return [xs[i], xs[i + 1]]; return [XREF - .1, XREF + .1]; };
  const BS = .12, BT = .14, ZM = .25, FZ = ZM + BT, B = 10, K = 24;
  // contorno da fatia (no plano XZ) para a altura y, com espessura extra g: frente, quina direita, lado, verso, quina esquerda, lado
  const loop = (y, g) => { const L = []; const [l0, r0] = ends(y, 0);
    for (let i = 0; i <= K; i++) { const s = i / K; L.push([l0 + (r0 - l0) * s, FZ + g]); }
    for (let k = 1; k <= B; k++) { const a = k / B * Math.PI / 2, d = BS * Math.sin(a) + g * Math.sin(a), z = ZM + (BT + g) * Math.cos(a); L.push([ends(y, BS * Math.sin(a))[1] + g * Math.sin(a), z]); }
    for (let k = 1; k <= B; k++) { const a = Math.PI / 2 + k / B * Math.PI / 2, z = -ZM + (BT + g) * Math.cos(a); L.push([ends(y, BS * Math.sin(a))[1] + g * Math.sin(a), k === 0 ? 0 : z]); }
    for (let i = 1; i <= K; i++) { const s = i / K; L.push([r0 + (l0 - r0) * s, -FZ - g]); }
    for (let k = 1; k <= B; k++) { const a = k / B * Math.PI / 2, z = -ZM - (BT + g) * Math.cos(a); L.push([ends(y, BS * Math.sin(a))[0] - g * Math.sin(a), z]); }
    for (let k = 1; k < B; k++) { const a = Math.PI / 2 + k / B * Math.PI / 2, z = ZM - (BT + g) * Math.cos(a); L.push([ends(y, BS * Math.sin(a))[0] - g * Math.sin(a), z]); }
    return L; };
  const Y0 = .215, H = .11, TH = .04, R = 18, ring = [];
  for (let j = 0; j < R; j++) { const th = j / R * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); ring.push([TH * (.5 + .5 * Math.sign(c) * Math.pow(Math.abs(c), .5)) - .006, H * (.5 + .5 * Math.sign(s) * Math.pow(Math.abs(s), .3))]); }
  const loops = ring.map(([g, dy]) => loop(Y0 + dy, g)), M = loops[0].length, pos = [], uv = [], idx = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < R; j++) { const [x, z] = loops[j][i]; pos.push(x, Y0 + ring[j][1], z); uv.push(i / M * 6, ring[j][1] / H); }
  for (let i = 0; i < M; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = ((i + 1) % M) * R + j, c = ((i + 1) % M) * R + (j + 1) % R, d = i * R + (j + 1) % R; idx.push(a, b, d, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const tex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#E4796F'; x.fillRect(0, 0, w, h); x.fillStyle = '#FBF6F2'; x.fillRect(0, h * .12, w, h * .06); x.fillRect(0, h * .82, w, h * .06);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '120,40,35'},${.05 + Math.random() * .07})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
  tex.wrapS = THREE.RepeatWrapping;
  const terry = canvasTex(256, 256, (x, w, h) => { const im = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 128 + (Math.random() - .5) * 150 + 30 * Math.sin((i % w) / 2.2); im.data.set([v, v, v, 255], i * 4); } x.putImageData(im, 0, 0); });
  terry.wrapS = terry.wrapT = THREE.RepeatWrapping; terry.repeat.set(3, 2);
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: .92, sheen: 1, sheenRoughness: .8, sheenColor: '#FFC2B8', bumpMap: terry, bumpScale: 1.2, side: THREE.DoubleSide });
  const g = new THREE.Group(), band = new THREE.Mesh(geo, mat); band.castShadow = true; band.receiveShadow = true; g.add(band);
  // ícone bordado na frente (branco), centrado na faixa
  const [l0, r0] = ends(Y0 + H / 2, 0), isz = H * .62;
  const ish = new THREE.Shape(shape.pts.map(([x, y]) => new THREE.Vector2(x * isz, y * isz)));
  const ico = new THREE.Mesh(new THREE.ExtrudeGeometry(ish, { depth: .006, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: '#FBF6F2', roughness: .6, sheen: .6 }));
  ico.position.set((l0 + r0) / 2 - .02, Y0 + H / 2, FZ + TH - .002); g.add(ico);
  // pontas do nó: duas fitas que saem do lado esquerdo, por trás
  const [lb] = ends(Y0 + H / 2, BS), tails = [0, 1].map(i => { const geoT = new THREE.PlaneGeometry(.42, H * .74, 24, 2); geoT.translate(-.21, 0, 0); const m = new THREE.Mesh(geoT, mat); m.castShadow = true;
    const o = new THREE.Group(); o.position.set(lb + .02, Y0 + H * .5, -.05 - i * .07); o.add(m); g.add(o); return { o, m, base: geoT.attributes.position.array.slice() }; });
  return { g, tails, H, offPoly, BS, BT, ZM, FZ };
}
function buildFit(M, shape) {
  const band = fitBand(shape); M.bodyG.add(band.g);
  const chrome = new THREE.MeshPhysicalMaterial({ color: '#DADFE7', metalness: 1, roughness: .18 }), coral = new THREE.MeshPhysicalMaterial({ color: '#E4796F', roughness: .38, clearcoat: .6, clearcoatRoughness: .2 }),
    rub = new THREE.MeshPhysicalMaterial({ color: '#1B2130', roughness: .7, clearcoat: .2 }), white = new THREE.MeshPhysicalMaterial({ color: '#F4F1EC', roughness: .35, clearcoat: .6 });
  // barra apoiada no topo do pico da esquerda (coordenadas do corpo, então acompanha cada movimento sem deformar nada)
  const bar = new THREE.Group(); const BX = 0, BY = .655, BL = 2.36, halves = [];
  for (const sd of [-1, 1]) { const hg = new THREE.Group(); bar.add(hg); halves.push(hg);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, BL / 2, 32), chrome); rod.rotation.z = Math.PI / 2; rod.position.x = sd * BL / 4; rod.castShadow = true; hg.add(rod);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .5, 32), new THREE.MeshPhysicalMaterial({ color: '#B9C0CC', metalness: 1, roughness: .45 })); grip.rotation.z = Math.PI / 2; grip.position.x = sd * .45; hg.add(grip);
    [[.92, .3, .075, coral], [1.005, .24, .06, coral], [1.08, .16, .05, white]].forEach(([x, r, w, m]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 64), m); p.rotation.z = Math.PI / 2; p.position.x = sd * x; p.castShadow = true; hg.add(p);
      const hub = new THREE.Mesh(new THREE.TorusGeometry(r * .78, .008, 8, 64), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: .35 })); hub.rotation.y = Math.PI / 2; hub.position.x = sd * (x + w / 2 + .001); hg.add(hub); });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .05, 32), chrome); col.rotation.z = Math.PI / 2; col.position.x = sd * 1.14; hg.add(col); }
  bar.position.set(BX, BY, 0); bar.visible = false; M.bodyG.add(bar); bar.userData.halves = halves;
  // número de peito da corrida, preso no losango de baixo à direita
  const bibT = labelTex(260, 180, (x, w, h) => { x.fillStyle = '#FBFAF7'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 16); x.fill(); x.fillStyle = '#E4796F'; x.fillRect(4, 26, w - 8, 30);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; zfont(x, 18, 600); x.fillText('L I T T L E   B L U E', w / 2, 42); x.fillStyle = '#1D2A40'; zfont(x, 92); x.fillText('365', w / 2, 118);
    x.fillStyle = '#9AA4B4'; for (const [px, py] of [[20, 18], [w - 20, 18], [20, h - 18], [w - 20, h - 18]]) { x.beginPath(); x.arc(px, py, 5, 0, Math.PI * 2); x.fill(); } });
  const bibG = new THREE.PlaneGeometry(.27, .187, 16, 4); { const pa = bibG.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, .006 * Math.cos(pa.getX(i) / .27 * Math.PI)); bibG.computeVertexNormals(); }
  const bib = new THREE.Mesh(bibG, new THREE.MeshPhysicalMaterial({ map: bibT, roughness: .7, sheen: .3 })); bib.position.set(.25, -.27, M.FZ + .006); bib.rotation.z = -.06; bib.castShadow = true; bib.visible = false; M.bodyG.add(bib);
  // toalha felpuda sobre o pico da direita: passa por cima da quina e cai na frente e atrás, seguindo a superfície
  const towel = (() => { const { offPoly, BS, BT, ZM, FZ } = band, pts = shape.pts, n = pts.length;
    const topAt = (x, d) => { const P = offPoly(d); let best = -9; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[0] - x) * (b[0] - x) < 0) { const y = a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); if (y > best && y < .6) best = y; } } return best; };
    const XA = .46, XB = .7, YB = -.13, TT = .035, Bq = 12, Kf = 14, path = g => { const L = []; // (x) => lista de [y, z] da frente embaixo até o verso embaixo
      return x => { const P = [], yt = topAt(x, 0); for (let i = 0; i <= Kf; i++) P.push([YB + (yt - YB) * i / Kf, FZ + g]);
        for (let k = 1; k <= Bq; k++) { const a = k / Bq * Math.PI / 2; P.push([topAt(x, BS * Math.sin(a)) + g * Math.sin(a), ZM + (BT + g) * Math.cos(a)]); }
        for (let k = 1; k <= Bq; k++) { const a = Math.PI / 2 + k / Bq * Math.PI / 2; P.push([topAt(x, BS * Math.sin(a)) + g * Math.sin(a), -ZM + (BT + g) * Math.cos(a)]); }
        for (let i = 1; i <= Kf; i++) P.push([yt + (YB + .06 - yt) * i / Kf, -FZ - g]); return P; }; };
    const R = 16, ring = []; for (let j = 0; j < R; j++) { const th = j / R * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th); ring.push([(XA + XB) / 2 + (XB - XA) / 2 * Math.sign(c) * Math.pow(Math.abs(c), .25), TT * (.5 + .5 * Math.sign(sn) * Math.pow(Math.abs(sn), .5)) - .004]); }
    const cols = ring.map(([x, g]) => path(g)(x)), Mq = cols[0].length, pos = [], uv = [], idx = [];
    for (let i = 0; i < Mq; i++) for (let j = 0; j < R; j++) { const [y, z] = cols[j][i], x = ring[j][0]; const fr = i <= Kf ? (1 - i / Kf) : (i >= Mq - Kf - 1 ? (i - (Mq - Kf - 1)) / Kf : 0), wav = (.012 * Math.sin((x - XA) / (XB - XA) * Math.PI * 3) + .006 * Math.sin(x * 70)) * fr; pos.push(x, y, z + wav); uv.push((x - XA) / (XB - XA), i / (Mq - 1)); }
    for (let i = 0; i < Mq - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = (i + 1) * R + j, c = (i + 1) * R + (j + 1) % R, d = i * R + (j + 1) % R; idx.push(a, b, d, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const tt = canvasTex(128, 512, (x, w, h) => { x.fillStyle = '#F6F3EE'; x.fillRect(0, 0, w, h); x.fillStyle = '#E4796F'; x.fillRect(0, h * .07, w, h * .035); x.fillRect(0, h * .125, w, h * .012); x.fillRect(0, h * .875, w, h * .012); x.fillRect(0, h * .895, w, h * .035);
      for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '90,80,70'},${.06 + Math.random() * .08})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
    tt.flipY = false;
    const terry = canvasTex(128, 128, (x, w, h) => { const im = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 128 + (Math.random() - .5) * 200; im.data.set([v, v, v, 255], i * 4); } x.putImageData(im, 0, 0); }); terry.wrapS = terry.wrapT = THREE.RepeatWrapping; terry.repeat.set(2, 6);
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tt, roughness: .95, sheen: 1, sheenRoughness: .9, sheenColor: '#FFFFFF', bumpMap: terry, bumpScale: 2.5, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.visible = false; M.bodyG.add(m); return m; })();

  // gota de suor perto da têmpora direita
  const drop = new THREE.Mesh(new THREE.SphereGeometry(.032, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#CFE6FF', roughness: .05, transmission: .6, thickness: .05, clearcoat: 1, ior: 1.33 }));
  drop.scale.set(1, 1.35, .8); drop.position.set(.31, .1, M.FZ + .02); drop.visible = false; M.bodyG.add(drop);
  // cena 3: halteres no chão (o pequeno e o "pesado demais"), em px de tela
  const g = new THREE.Group(); g.scale.setScalar(U);
  const dumb = (r, L, col) => { const o = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(r * .28, r * .28, L, 24), chrome); h.rotation.z = Math.PI / 2; o.add(h);
    for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * .34, 6), col); b.rotation.z = Math.PI / 2; b.rotation.x = Math.PI / 6; b.position.x = sd * L * .62; b.castShadow = true; o.add(b); } return o; };
  const dbS = dumb(34, 120, coral); dbS.position.set(1340 - 960 - 250, 540 - BASE_Y + 34, 120); dbS.rotation.y = .5; g.add(dbS);
  const dbB = dumb(78, 230, rub); dbB.position.set(1340 - 960 + 260, 540 - BASE_Y + 78, -40); dbB.rotation.y = -.35; g.add(dbB);
  g.visible = false;
  return { g, band, bar, drop, bib, towel };
}
function applyFit(F, t, P) {
  const sc = Math.min(2, Math.floor(t / 4)), lt = t - sc * 4;
  F.bar.visible = sc === 2; F.towel.visible = sc === 2; F.g.visible = sc === 2; F.bib.visible = sc === 1;
  if (sc === 2) { const k = (t - REP0 + REPP * 10) % REPP, v = Math.sin(clamp(k / .8) * Math.PI) * (k < .8 ? 1 : 0) - .7 * Math.sin(clamp((k - 1.05) / .6) * Math.PI) * (k > 1.05 && k < 1.65 ? 1 : 0), ring = .5 * Math.exp(-3 * Math.max(0, k - .8)) * Math.sin(Math.max(0, k - .8) * 22) * (k > .8 ? 1 : 0);
    F.bar.userData.halves.forEach((h, i) => { h.rotation.z = (i ? -1 : 1) * (.035 * v + .02 * ring); }); }
  const dk = ((t - 8.6) / 1.4) % 1; F.drop.visible = sc === 2 && t > 8.6; F.drop.position.y = .12 - .1 * eio(dk); F.drop.material.opacity = 1;
  // pontas do nó: ondulam (mais rápido na corrida, quando o vento pega)
  const sp = sc === 1 ? 9 : 2.2, amp = sc === 1 ? .05 : .018;
  F.band.tails.forEach((tl, i) => { tl.o.rotation.z = sc === 1 ? -.08 + i * .2 : .62 + i * .32; tl.o.rotation.y = -.45 - i * .25; const a = tl.m.geometry.attributes.position, b = tl.base;
    for (let k = 0; k < a.count; k++) { const x = b[k * 3]; a.setZ(k, b[k * 3 + 2] + amp * Math.sin(-x * 14 - t * sp + i) * (-x / .42)); a.setY(k, b[k * 3 + 1] - (sc === 1 ? 0 : .3) * x * x); } a.needsUpdate = true; tl.m.geometry.computeVertexNormals(); });
}
// cenário da cama vista de cima (px, origem na base do personagem deitado), garrafinha e anilhas gigantes
function buildMov(M, shape) {
  const F = buildFit(M, shape), bed = new THREE.Group(); F.bedG = bed;
  const TOP = -134; // tampo do colchão logo atrás das costas do personagem
  // colchão Zissou (matelassê) com vivo nas bordas
  { const W = 1560, Dp = 1080, H = 170, PU = 18, { geo, loop } = softBox(W, Dp, H, PU, 7, .03), quilt = M.bodyMat.clone();
    ['map', 'bumpMap'].forEach(k => { if (quilt[k]) { quilt[k] = quilt[k].clone(); quilt[k].repeat.set(.0105, .0105); quilt[k].needsUpdate = true; } });
    const pipe = new THREE.MeshPhysicalMaterial({ color: '#F4F2EE', roughness: .4, sheen: 1, sheenColor: '#fff' }), m = new THREE.Group(); m.add(new THREE.Mesh(geo, quilt));
    [H / 2 - 8, -H / 2 + 8].forEach(y => m.add(new THREE.Mesh(new THREE.TubeGeometry(loop(y, 1), 400, 6, 8, true), pipe)));
    m.rotation.x = Math.PI / 2; m.position.set(30, 150, TOP - H / 2 - PU); m.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } }); bed.add(m); }
  // travesseiro Zissou (foto do produto) sob a cabeça
  { const pil = makePillow(shape), g = new THREE.Group(); g.add(pil); g.rotation.x = Math.PI / 2; g.scale.setScalar(1.28); g.position.set(-40, 450, TOP + 56 * 1.28 + 2); pil.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } }); bed.add(g); }
  // coberta de tricô ardósia com barra creme dobrada, que cobre o corpo do queixo para baixo e cai pelas laterais
  { const BW = 1660, BH = 720, cx = 30, cy = -242, geo = new THREE.PlaneGeometry(BW, BH, 150, 64), pa = geo.attributes.position;
    const sbox = (x, y) => { const qx = Math.abs(x) - 215, qy = Math.abs(y - 45) - 45; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 80; };
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + cx, y = pa.getY(i) + cy, d = sbox(x, y), h = 1 - THREE.MathUtils.smoothstep(d, -10, 95);
      let z = TOP + 12 + (150 - TOP - 12) * h + 7 * Math.sin(x * .021 + y * .011) + 12 * Math.sin((x + y * .6) * .014) * h * (1 - h) * 4;
      const ex = Math.abs(x - 30) - 770; if (ex > 0) z -= ex * 1.6; pa.setZ(i, z); }
    geo.computeVertexNormals();
    const tex = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#56698A'; x.fillRect(0, 0, w, h); x.fillStyle = '#EEE8DF'; x.fillRect(0, 0, w, h * .13); x.fillStyle = '#E4796F'; x.fillRect(0, h * .13, w, h * .012); });
    tex.flipY = true; const knit = knitTex().clone(); knit.repeat.set(13, 6); knit.needsUpdate = true;
    const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: .95, sheen: 1, sheenRoughness: .7, sheenColor: '#C9D5EA', bumpMap: knit, bumpScale: 1.4, side: THREE.DoubleSide });
    const bl = new THREE.Mesh(geo, mat); bl.position.set(cx, cy, 0); bl.castShadow = bl.receiveShadow = true;
    // borda superior enrolada (dá espessura à dobra)
    const top = [], yT = BH / 2; for (let i = 0; i <= 120; i++) { const x = -BW / 2 + BW * i / 120, X = x + cx, Y = yT + cy, d = sbox(X, Y), h = 1 - THREE.MathUtils.smoothstep(d, -10, 95); let z = TOP + 12 + (150 - TOP - 12) * h + 7 * Math.sin(X * .021 + Y * .011); const ex = Math.abs(X - 30) - 770; if (ex > 0) z -= ex * 1.6; top.push(new THREE.Vector3(x, yT, z)); }
    const roll = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top), 300, 11, 10, false), new THREE.MeshPhysicalMaterial({ color: '#EEE8DF', roughness: .9, sheen: 1, sheenColor: '#fff', bumpMap: knit, bumpScale: 2 }));
    roll.castShadow = true; const blG = new THREE.Group(); blG.add(bl); bl.add(roll); bed.add(blG); F.blanket = blG; }
  // celular sobre o colchão, ao lado do travesseiro: tela de alarme (06:00) e, à noite, apagado
  { const ph = new THREE.Group(), sh = new THREE.Shape(), w = 150, h = 300, r = 26; sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 14, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 4 }), new THREE.MeshPhysicalMaterial({ color: '#1C212B', roughness: .3, metalness: .5, clearcoat: 1 })); body.castShadow = true; ph.add(body);
    const scr = on => labelTex(136, 286, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); if (on) { gr.addColorStop(0, '#F6B36F'); gr.addColorStop(.55, '#E4796F'); gr.addColorStop(1, '#5A7196'); } else { gr.addColorStop(0, '#07090E'); gr.addColorStop(1, '#0B0F17'); }
      x.fillStyle = gr; x.beginPath(); x.roundRect(0, 0, W, H, 18); x.fill(); x.textAlign = 'center'; x.fillStyle = on ? '#fff' : 'rgba(160,175,205,.55)'; zfont(x, on ? 44 : 30); x.fillText(on ? '06:00' : '22:30', W / 2, on ? 92 : 80); zfont(x, 13, 600); x.fillText(on ? 'BOM DIA, LITTLE BLUE' : 'MODO DESCANSO', W / 2, on ? 118 : 104);
      if (on) { x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.roundRect(18, H - 74, W - 36, 44, 22); x.fill(); x.fillStyle = '#E4796F'; zfont(x, 15); x.fillText('HORA DE SE MEXER', W / 2, H - 46); } });
    const sOn = scr(true), sOff = scr(false), screen = new THREE.Mesh(new THREE.PlaneGeometry(136, 286), new THREE.MeshBasicMaterial({ map: sOn, toneMapped: false, transparent: true })); screen.position.z = 17.6; ph.add(screen);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(520, 640), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,170,120,.55)'], [1, 'rgba(255,170,120,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.position.z = -1; ph.add(glow);
    ph.position.set(560, 360, TOP + 4); ph.rotation.z = .2; bed.add(ph); F.phone = { g: ph, screen, sOn, sOff, glow }; }
  // a faixa, tirada e deixada sobre a cama (à noite)
  { const fm = F.band.g.children[0].material, ring = new THREE.Mesh(new THREE.TorusGeometry(64, 12, 16, 64), fm); ring.scale.set(1, .72, .35); ring.position.set(-560, 330, TOP + 8); ring.rotation.z = .4; ring.castShadow = true; bed.add(ring); F.bandOff = ring; }
  bed.visible = false; bed.scale.setScalar(U);
  // garrafinha de água (cena do respiro), em px de tela
  { const g = new THREE.Group(); g.scale.setScalar(U); const prof = [[0, 0], [44, 0], [52, 10], [52, 168], [47, 196], [31, 222], [27, 236], [27, 250]].map(([r, y]) => new THREE.Vector2(r, y));
    const bodyB = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), new THREE.MeshPhysicalMaterial({ color: '#E8F1FF', roughness: .08, transmission: .85, thickness: 30, ior: 1.4, clearcoat: 1, transparent: true, opacity: .9 }));
    const water = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(0, 4).map(v => new THREE.Vector2(Math.max(0, v.x - 4), Math.min(v.y, 140))), 48), new THREE.MeshPhysicalMaterial({ color: '#8EC1F2', roughness: .1, transmission: .5, thickness: 20, transparent: true, opacity: .75 }));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 40, 48), new THREE.MeshPhysicalMaterial({ color: '#E4796F', roughness: .35, clearcoat: .6 })); cap.position.y = 268;
    const lbl = new THREE.Mesh(new THREE.CylinderGeometry(53, 53, 70, 64, 1, true), new THREE.MeshPhysicalMaterial({ map: labelTex(256, 64, (x, w, h) => { x.fillStyle = '#F6F2EC'; x.fillRect(0, 0, w, h); x.fillStyle = '#5A7196'; x.textAlign = 'center'; x.textBaseline = 'middle'; zfont(x, 26); x.fillText('ZISSOU', w * .5, h / 2); }), roughness: .5 })); lbl.position.y = 95;
    const bt = new THREE.Group(); [bodyB, water, cap, lbl].forEach(o => { o.castShadow = true; bt.add(o); }); bt.position.set(1310 - 960, 540 - BASE_Y, 60); g.add(bt); g.visible = false; F.bottle = { g, bt }; }
  // anilhas gigantes (a piada do "peso")
  F.giants = F.bar.userData.halves.map((hg, i) => { const sd = i ? 1 : -1, o = new THREE.Group(); o.position.x = sd * 1.3;
    const ext = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .34, 24), new THREE.MeshPhysicalMaterial({ color: '#DADFE7', metalness: 1, roughness: .18 })); ext.rotation.z = Math.PI / 2; ext.position.x = -sd * .1; o.add(ext);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .17, 72), new THREE.MeshPhysicalMaterial({ color: '#1B2130', roughness: .7, clearcoat: .25 })); pl.rotation.z = Math.PI / 2; pl.castShadow = true; o.add(pl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.5, .018, 10, 72), new THREE.MeshPhysicalMaterial({ color: '#E4796F', roughness: .4 })); rim.rotation.y = Math.PI / 2; rim.position.x = sd * .09; o.add(rim);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(.5, .25), new THREE.MeshBasicMaterial({ map: labelTex(200, 100, (x, w, h) => { x.fillStyle = '#F3F1EE'; x.textAlign = 'center'; x.textBaseline = 'middle'; zfont(x, 64); x.fillText('200', w / 2, h / 2 + 4); }), transparent: true, toneMapped: false }));
    lab.position.set(sd * .088, .22, 0); lab.rotation.y = sd * Math.PI / 2; o.add(lab); o.visible = false; hg.add(o); return o; });
  return F;
}
function applyMov(F, t, P) {
  const n = mvScene(t), C = MVC;
  // personagem: acessórios por cena
  const bandOn = n >= 2 && n <= 5; F.band.g.visible = bandOn;
  if (n === 2) { const k = clamp((t - C.s2 - .05) / .33); F.band.g.position.y = 1.5 * (1 - eo(k)) + (k >= 1 ? .03 * Math.exp(-(t - C.s2 - .38) * 9) * Math.sin((t - C.s2 - .38) * 30) : 0); F.band.g.rotation.z = .12 * (1 - eo(k)); } else { F.band.g.position.y = 0; F.band.g.rotation.z = 0; }
  F.bib.visible = n === 3; F.bar.visible = n === 4; F.towel.visible = n === 4; F.g.visible = n === 4; F.bottle.g.visible = n === 5;
  const sp = n === 3 ? 9 : 2.2, amp = n === 3 ? .05 : .018;
  F.band.tails.forEach((tl, i) => { tl.o.rotation.z = n === 3 ? -.08 + i * .2 : .62 + i * .32; tl.o.rotation.y = -.45 - i * .25; const a = tl.m.geometry.attributes.position, b = tl.base;
    for (let k = 0; k < a.count; k++) { const x = b[k * 3]; a.setZ(k, b[k * 3 + 2] + amp * Math.sin(-x * 14 - t * sp + i) * (-x / .42)); a.setY(k, b[k * 3 + 1] - (n === 3 ? 0 : .3) * x * x); } a.needsUpdate = true; tl.m.geometry.computeVertexNormals(); });
  // força: flexão da barra a cada repetição; anilhas gigantes entram no "peso" e somem
  if (n === 4) { let v = 0, ring = 0; for (const [r0, rp] of MV_REPS) { const k = t - r0; if (k < 0 || k > rp + 1) continue; v += (k < .7 ? Math.sin(k / .7 * Math.PI) : 0) - .7 * (k > .95 && k < 1.45 ? Math.sin((k - .95) / .5 * Math.PI) : 0); if (k > .7) ring += .5 * Math.exp(-3 * (k - .7)) * Math.sin((k - .7) * 22); }
    const [g0, g1] = MV_GIANT, gin = backO(clamp((t - g0) / .25)), gout = clamp((t - g1) / .18), gs = gin * (1 - gout);
    F.giants.forEach((o, i) => { o.visible = gs > .01; o.scale.setScalar(Math.max(.001, gs)); o.position.y = gout * .6; });
    const heavy = clamp((t - g0) / .2) * (1 - eio(clamp((t - g1) / .2))), rel = t > g1 ? .9 * Math.exp(-4 * (t - g1)) * Math.sin((t - g1) * 26) : 0;
    F.bar.userData.halves.forEach((h, i) => { h.rotation.z = (i ? -1 : 1) * (.035 * v + .02 * ring + .12 * heavy + .03 * rel + .006 * heavy * Math.sin(t * 30)); });
    const dk = ((t - C.s4 - .9) / 1.3) % 1; F.drop.visible = t > C.s4 + .9; F.drop.position.y = .12 - .1 * eio(dk); }
  else F.drop.visible = false;
  if (n === 5) { const k = backO(clamp((t - C.agua + .05) / .45)); F.bottle.bt.scale.setScalar(Math.max(.001, k)); F.bottle.bt.rotation.z = .05 * Math.sin(t * 2) * (1 - clamp((t - C.agua - .6) / 1)); }
  // cama vista de cima: acompanha a "câmera" (posição e escala), coberta sobe na noite
  const bedOn = n === 1 || n >= 6; F.bedG.visible = bedOn;
  if (bedOn) { const k = (P.bcz * P.zoom) / (.9 * .9); F.bedG.scale.setScalar(U * k); F.bedG.position.set(wx(960 + P.bjx), wy(BASE_Y - P.bjy + 2.5 * Math.sin(t * 1.3) * 0), 0);
    F.blanket.position.y = n === 6 ? -820 * (1 - eio(clamp((t - C.s6 - 1.25) / .85))) : 0;
    const on = n === 1; F.phone.screen.material.map = on ? F.phone.sOn : F.phone.sOff; F.phone.glow.visible = on;
    const buzz = on && ((t > .55 && t < 1.25) || (t > 1.6 && t < 2.1)) ? 1 : 0; F.phone.g.position.x = 560 + buzz * 3 * Math.sin(t * 190); F.phone.g.rotation.z = .2 + buzz * .02 * Math.sin(t * 160);
    F.phone.glow.material.opacity = on ? .6 + .4 * clamp(1 - t / 6) : 0; F.bandOff.visible = n >= 6; }
}
// ---------- Nosso Padrão: Little Blue anfitrião (crachá na cordinha e sininho de recepção) ----------
function buildNP(M, shape) {
  const { x0, yTop, surfY } = M.top, B = M.bodyG, FZ = M.FZ;
  const satin = (c, sc) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .38, sheen: 1, sheenRoughness: .35, sheenColor: sc, clearcoat: .25, clearcoatRoughness: .35 });
  const coralM = satin('#E4796F', '#FFC4B8'), navyM = satin('#22324A', '#8296BA'), gold = new THREE.MeshPhysicalMaterial({ color: '#F3C77E', metalness: 1, roughness: .2, clearcoat: .6, emissive: '#5a3a10', emissiveIntensity: .25 });
  const cast = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  // crachá de anfitrião: a cordinha laça a quina do losango da esquerda como um colar (apoiada no "telhado", contorna o chanfro e desce pela frente),
  // e o crachá fica pendurado no clipe, encostado no rosto do losango, sempre na vertical (pêndulo)
  const strapM = satin('#E4796F', '#FFD0C4'), chromeC = new THREE.MeshPhysicalMaterial({ color: '#E9ECF1', metalness: 1, roughness: .15 });
  const poly = shape.pts;
  const topEdge = x => { let best = -9; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (y > best) best = y; } } return best; };
  const BS = .12, BT = .14, ZM = FZ - BT, CLIP = new THREE.Vector3(-.5, .02, FZ + .012);
  const strand = (x, nx, ny) => { const yE = topEdge(x), n = new THREE.Vector2(nx, ny).normalize(), pts3 = [], o = .013;
    pts3.push(new THREE.Vector3(x + n.x * (BS + o), yE + n.y * (BS + o), -ZM * .6));
    for (let k = 0; k <= 8; k++) { const th = k / 8 * Math.PI / 2, r = BS * Math.cos(th) + o; pts3.push(new THREE.Vector3(x + n.x * r, yE + n.y * r, ZM + (BT + o) * Math.sin(th))); }
    const e = new THREE.Vector3(x - n.x * .03, yE - n.y * .03, FZ + o);
    for (let k = 1; k <= 6; k++) { const f = k / 6, q = e.clone().lerp(CLIP, f); q.z = FZ + o + .004 * Math.sin(f * Math.PI); pts3.push(q); }
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3), 120, .011, 10, false), strapM); };
  const hat = new THREE.Group(); B.add(hat);
  hat.add(strand(-.46, -1, 1)); hat.add(strand(-.13, .82, 1));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.022, .006, 10, 32), chromeC); ring.position.copy(CLIP); hat.add(ring);
  const badge = new THREE.Group(); badge.position.copy(CLIP); hat.add(badge);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(.03, .05, .012), chromeC); clip.position.set(0, -.03, .004); badge.add(clip);
  const card = new THREE.Group(); card.position.set(0, -.055, 0); badge.add(card);
  const CW = .2, CH = .26, cardS = new THREE.Shape(); { const r = .022; cardS.moveTo(-CW / 2 + r, -CH); cardS.lineTo(CW / 2 - r, -CH); cardS.quadraticCurveTo(CW / 2, -CH, CW / 2, -CH + r); cardS.lineTo(CW / 2, -r); cardS.quadraticCurveTo(CW / 2, 0, CW / 2 - r, 0); cardS.lineTo(-CW / 2 + r, 0); cardS.quadraticCurveTo(-CW / 2, 0, -CW / 2, -r); cardS.lineTo(-CW / 2, -CH + r); cardS.quadraticCurveTo(-CW / 2, -CH, -CW / 2 + r, -CH); }
  const holder = new THREE.Mesh(new THREE.ExtrudeGeometry(cardS, { depth: .006, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 4 }), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: .08, clearcoat: 1, transparent: true, opacity: .45 })); card.add(holder);
  const face2 = new THREE.Mesh(new THREE.PlaneGeometry(CW - .014, CH - .014), new THREE.MeshPhysicalMaterial({ map: labelTex(200, 260, (c, w, h) => {
    c.fillStyle = '#FBF8F4'; c.fillRect(0, 0, w, h); c.fillStyle = '#E4796F'; c.fillRect(0, 0, w, 92);
    c.save(); c.translate(w / 2, 46); c.scale(46, -46); c.beginPath(); poly.forEach((q, k) => k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.restore();
    c.fillStyle = '#22324A'; c.textAlign = 'center'; c.textBaseline = 'middle'; zfont(c, 30); c.fillText('Little Blue', w / 2, 150); zfont(c, 15, 600); c.fillStyle = '#5A7196'; c.fillText('A N F I T R I Ã O', w / 2, 192);
    c.fillStyle = '#E4796F'; c.fillRect(w / 2 - 22, 222, 44, 4); }), roughness: .5 }));
  face2.position.set(0, -CH / 2, .0095); card.add(face2); cast(hat); face2.castShadow = false; holder.castShadow = false;
  // sininho de recepção ao lado dele (coordenadas do corpo: o chão fica em y = -HH)
  const bellRoot = new THREE.Group(), bell = new THREE.Group(); bellRoot.add(bell);
  const chrome = new THREE.MeshPhysicalMaterial({ color: '#E9ECF1', metalness: 1, roughness: .12 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.19, .2, .06, 64), navyM); base.position.y = .03; bell.add(base);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.15, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), chrome); dome.position.y = .06; dome.scale.y = .78; bell.add(dome);
  const plg = new THREE.Group(); plg.position.y = .06 + .15 * .78; bell.add(plg);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .05, 16), chrome); stem.position.y = .025; plg.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.03, 24, 16), chrome); cap.position.y = .055; cap.scale.y = .6; plg.add(cap); cast(bell);
  return { hat, badge, bell, bellRoot, plg };
}
function applyNP(Q, t, P) { Q.hat.visible = P.hat > .5; Q.badge.rotation.z = -P.rz * .9 + .04 * Math.sin(t * 2.1) * P.swing; Q.bell.visible = P.bell > .5; Q.plg.position.y = .06 + .15 * .78 - .025 * P.ding;
  const S0 = BODY_W * U / 1.9076 * NPB.cz; Q.bellRoot.position.set(wx(960 + NPB.jx) + BELL_X * S0, wy(BASE_Y + NPB.cy - BELL_LIFT), 0); Q.bellRoot.scale.setScalar(S0); Q.bellRoot.updateMatrixWorld(true); }

// produtos sobre a cama (mesmo plano do colchão, mais perto da câmera): travesseiro em exposição, enxoval dobrado e o travesseiro novo com selo
function npGround(px, py) { // ponto do colchão que aparece em (px, py) na tela: o mesmo plano do Little Blue, mais à frente
  const yG = wy(BASE_Y + NPB.cy), f = (540 - py) * U / yG; // f = 10/(10 - z)
  const z = 10 - 10 / f; return new THREE.Vector3(wx(px) * (10 - z) / 10, yG, z); }
function buildNPProducts(shape) {
  const g = new THREE.Group(), cast = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  const place = (obj, px, py, s, ry = 0) => { const o = new THREE.Group(), tilt = new THREE.Group(); o.position.copy(npGround(px, py)); tilt.add(obj); tilt.rotation.x = .26; o.add(tilt); o.scale.setScalar(s * U); o.rotation.y = ry; g.add(o); return { o, tilt, base: o.position.clone(), s }; };
  const pillow = () => { const p = makePillow(shape); p.position.y = 56 + 30; return cast(p); }; // apoiado no colchão (a base estufada afunda um pouco no edredom)
  const pA = place(pillow(), 1236, 1034, .36, .5), pB = place(pillow(), 1236, 1034, .36, .5);
  // material translúcido para o "não tem"
    // enxoval dobrado: três camadas macias (branco, areia e ardósia) com friso
  const stack = new THREE.Group();
  [['#FBFAF7', 0], ['#E9DFD2', 1], ['#5A7196', 2]].forEach(([c, k]) => { const { geo, loop } = softBox(300, 210, 30, 6, 6, .04), m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: c, roughness: .8, sheen: 1, sheenColor: '#ffffff', sheenRoughness: .5 }));
    const lay = new THREE.Group(); lay.add(m); lay.add(new THREE.Mesh(new THREE.TubeGeometry(loop(0, 1.5), 240, 2.4, 8, true), new THREE.MeshPhysicalMaterial({ color: k === 2 ? '#8FA2C0' : '#FFFFFF', roughness: .5, sheen: 1 })));
    lay.position.y = 18 + k * 36; lay.rotation.y = (k - 1) * .05; stack.add(lay); });
  const st = place(cast(stack), 1772, 1020, .58, -.38);
  // selo de check (moeda coral) que pousa em cima do travesseiro novo
  const coral = new THREE.MeshPhysicalMaterial({ color: '#E4796F', roughness: .22, clearcoat: 1, clearcoatRoughness: .08 }), white = new THREE.MeshPhysicalMaterial({ color: '#FBFAF8', roughness: .3, clearcoat: .8 });
  const coin = new THREE.Group(); { const r = 58, c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 18, 64), coral); coin.add(c); const k = r / 118;
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-52 * k, 0, -4 * k), new THREE.Vector3(-16 * k, 0, 32 * k), new THREE.Vector3(54 * k, 0, -40 * k)], false, 'catmullrom', 0);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 48, 13 * k, 12, false), white); tube.position.y = 10; coin.add(tube); [[-52, -4], [54, -40], [-16, 32]].forEach(([a, b]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(13 * k, 16, 12), white); sp.position.set(a * k, 10, b * k); coin.add(sp); }); }
  cast(coin); coin.position.set(40, 56 + 30 + 56 + 42 + 9 - 6, 20); pB.tilt.add(coin);
  const slate = new THREE.MeshPhysicalMaterial({ color: '#8A93A3', roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }), xc = new THREE.Group(); { const r = 58; xc.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 18, 64), slate));
    [1, -1].forEach(sg => { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 1.05, r * .2, r * .24), white); b.rotation.y = sg * Math.PI / 4; b.position.y = 10; xc.add(b); }); }
  cast(xc); xc.position.set(40, 0, 20); pA.tilt.add(xc);
  return { g, pA, pB, st, coin, xc };
}
// queda com gravidade: cai de h px, pousa, afunda no edredom e assenta (sem deformar)
const npDrop = (t, t0, h = 420) => { const k = (t - t0) / .42; if (k < 0) return { y: h, on: false }; if (k < 1) return { y: h * (1 - k * k), on: true };
  const b = t - t0 - .42; return { y: b < .28 ? -7 * Math.sin(b / .28 * Math.PI) + 14 * Math.sin(b / .28 * Math.PI) * Math.max(0, .5 - b) : 0, on: true }; };
function applyNPProducts(Q, t) { const T = NPT;
  const set = (it, t0, extraX = 0, extraZ = 0) => { const d = npDrop(t, t0); it.o.visible = d.on; it.o.position.set(it.base.x + extraX, it.base.y + d.y * U, it.base.z + extraZ); };
  set(Q.pA, T.pA); set(Q.st, T.st);
  const out = clamp((t - T.out) / .55);
  const xd = npDrop(t, T.ghost, 260); Q.xc.visible = xd.on; Q.xc.position.y = 56 + 30 + 56 + 42 + 3 + xd.y; Q.xc.rotation.y = .4 + (xd.on ? (1 - clamp((t - T.ghost) / .42)) * 2.2 : 0);
  if (t > T.out) { Q.pA.o.position.z = Q.pA.base.z + 2.2 * eio(out); Q.pA.o.position.x = Q.pA.base.x - .35 * eio(out); Q.pA.o.visible = out < 1; }
  set(Q.pB, T.pB); const c = npDrop(t, T.coin, 260); Q.coin.visible = c.on; Q.coin.position.y = 56 + 30 + 56 + 42 + 3 + c.y; Q.coin.rotation.y = .4 + (c.on ? (1 - clamp((t - T.coin) / .42)) * 2.2 : 0);
}

function applyPose(M, P, t) {
  if (M.np) { applyNP(M.np, t, P); applyNPProducts(M.np.prod, t); }
  if (M.mv) applyMov(M.mv, t, P);
  if (M.fit) applyFit(M.fit, t, P);
  if (M.natal) applyNatal(M.natal, t);
  if (M.props) applyProps(M.props, t);
  if (M.dez) applyDez(M.dez, t, P);
  if (M.recado) applyRecado(M.recado, t, P);
  const S = BODY_W * U / 1.9076 * P.zoom * P.cz;
  M.root.position.set(wx(960 + P.jx), wy(BASE_Y - P.hop - P.drop - P.jy + P.cy), 0); M.root.scale.setScalar(S);
  if (M.siren) { const on = P.sir > .01; M.siren.g.visible = on; M.siren.saddle.visible = on; if (on) { const a = sirAng(t), L = sirLight(a), boost = 1 + 1.2 * P.salert; M.siren.rot.rotation.y = a;
    for (let i = 0; i < 2; i++) { M.siren.lensM[i].emissiveIntensity = (.5 + 2.2 * L.side[i] + 3.2 * L.hot[i]) * boost * P.sir; M.siren.sL[i].intensity = (.25 + 1.6 * L.side[i] + 1.6 * L.hot[i]) * boost * P.sir; } } }
  // regra da marca: o Little Blue nunca se deforma (sem squash and stretch). Só gira, inclina, pula e aproxima, sempre com a proporção do ícone.
  M.pivot.rotation.set(P.rx, P.ry, P.rz); M.pivot.scale.setScalar(1);
  const hb = 1 + .16 * Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 1.5)), 6);
  for (const e of M.eyes) {
    const w = e.side < 0 ? P.wl : P.wr, hide = Math.max(P.arc, P.heart, P.arcD);
    e.ao.material.opacity = 1 - clamp(hide * 1.3); e.ao.visible = hide < .76;
    e.open.visible = hide < .98; e.open.scale.set(P.ew, P.ew * (1 - hide), (ADULT ? .42 : .6) * P.ew);
    const dir = new THREE.Vector3(P.gx * .42, P.gy * .42, 1).normalize(); e.look.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    e.pu.scale.set(P.pup, 1, P.pup);
    const u = P.u * (1 - w), l = Math.min(.5, P.l + w * .22);
    e.up.rotation.x = Math.PI / 2 - u * Math.PI; e.lo.rotation.x = Math.PI / 2 - l * Math.PI;
    e.lids.rotation.z = e.side * P.lt;
    e.arc.visible = P.arc > .01; e.arc.scale.set(backO(P.arc), backO(P.arc), .5);
    e.arcD.visible = P.arcD > .01; e.arcD.scale.set(eo(P.arcD), eo(P.arcD), .5);
    const L = e.side < 0, hs = backO(clamp(P.hs)) * (P.hs > 1 ? P.hs : 1);
    e.hand.visible = P.hs > .01; e.hand.position.set(L ? P.hlx : P.hrx, L ? P.hly : P.hry, L ? P.hlz : P.hrz); e.hand.rotation.z = -e.side * (L ? P.hlr : P.hrr); e.hand.scale.set(e.side * hs, hs, hs);
    const fist = L ? P.hfl : P.hf, point = L ? 0 : P.hp;
    e.fingers.forEach((f, j) => { const k = j === 0 ? fist * (1 - point) : Math.max(fist, point); f.rotation.x = k * 2.0; f.scale.y = 1 - .25 * k; });
    e.tpv.rotation.x = point * 1.2; e.tpv.rotation.z = .95 + .62 * fist * (1 - point); e.tpv.position.y = -.012 + .03 * fist;
    e.ht.visible = P.heart > .01; e.ht.scale.setScalar(backO(P.heart) * hb);
    const extra = e.side < 0 ? P.bl : P.br;
    e.brow.position.set(e.side * EX, EY + BRY + P.by + extra + (P.ew - 1) * .06, M.FZ + .018); e.brow.rotation.z = e.side * P.ba;
    e.ck.material.opacity = clamp(P.blush) * .85; e.ck.scale.setScalar(.85 + .3 * clamp(P.blush));
  }
  setMouth(M, P);
}

// luz de estúdio: key quente com sombra suave, fill frio, dois contornos (rim) por trás e rebatedor quente de baixo
function useKey() { return useMemo(() => { const l = new THREE.DirectionalLight('#FFF3EA', 2.3); l.position.set(-3.2, 7, 6.5); l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 25 }); l.shadow.bias = -.0004; l.shadow.normalBias = .015; l.shadow.radius = 6; l.target.position.set(0, -.3, 0); return l; }, []); }
const GROUND_Y = wy(BASE_Y);
function Scene3D({ M, P, t }) {
  applyPose(M, P, t);
  const { scene: _sc } = useThree(); if (M.natal) _sc.environmentIntensity = .32 * (1 - .78 * M.natal.on);
  const key = useKey();
  if (ADULT) { key.position.set(-6.2, 5.2, 4.2); key.intensity = 2.9; key.color.set('#FFF6EE'); }
  if (M.np) { key.position.set(-6.5, 5.5, 5); key.intensity = 2.5; key.color.set('#FFE0C6'); return (<><Env />
    <primitive object={key} /><primitive object={key.target} />
    <ambientLight intensity={.22} color="#FFE9DC" />
    <directionalLight position={[5, 1, 6]} intensity={.5} color="#FFE2D6" />
    <directionalLight position={[-6, 4, -5]} intensity={2.2} color="#FFC9B0" />
    <directionalLight position={[6, 4, -6]} intensity={1.4} color="#FFE6D8" />
    <directionalLight position={[0, -6, 3]} intensity={.3} color="#F3D9CC" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, wy(BASE_Y + P.cy - P.sink) - .002, 0]} renderOrder={-1}><planeGeometry args={[30, 30]} /><meshBasicMaterial colorWrite={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, wy(BASE_Y + P.cy - P.sink), 0]} receiveShadow><planeGeometry args={[20, 20]} /><shadowMaterial opacity={.3} /></mesh>
    <primitive object={M.root} /><primitive object={M.np.bellRoot} /><primitive object={M.np.prod.g} />{(() => { M.root.updateMatrixWorld(true); const air = clamp(1 - (P.jy + P.drop) / 160); const ys = wy(BASE_Y + P.cy - P.sink) + .004, S = BODY_W * U / 1.9076 * P.zoom * P.cz, out = [];
      const b = new THREE.Vector3(.18, -M.HH, 0); M.bodyG.localToWorld(b); out.push(<mesh key="sb" rotation={[-Math.PI / 2, 0, 0]} position={[b.x, ys, b.z]} scale={[S * 1.25 * (1.25 - .25 * air), S * .55 * (1.25 - .25 * air), 1]} renderOrder={2}><planeGeometry args={[1, 1]} /><meshBasicMaterial color="#3A241E" alphaMap={npBlob()} transparent depthWrite={false} opacity={.75 * (.35 + .65 * air)} /></mesh>);
      out.push(<mesh key="sb2" rotation={[-Math.PI / 2, 0, 0]} position={[b.x + .02, ys + .001, b.z]} scale={[S * .5, S * .22, 1]} renderOrder={3}><planeGeometry args={[1, 1]} /><meshBasicMaterial color="#3A241E" alphaMap={npBlob()} transparent depthWrite={false} opacity={.85 * air * air} /></mesh>);
      if (M.np.bell.visible) { const w = new THREE.Vector3(); M.np.bell.getWorldPosition(w); out.push(<mesh key="bb" rotation={[-Math.PI / 2, 0, 0]} position={[w.x + .01, ys, w.z]} scale={[NP_S0 * U * .55, NP_S0 * U * .55, 1]} renderOrder={2}><planeGeometry args={[1, 1]} /><meshBasicMaterial color="#3A241E" alphaMap={npBlob()} transparent depthWrite={false} opacity={.8} /></mesh>); }
      for (const [k, it, w, d] of [['pa', M.np.prod.pA, 1.0, .62], ['pb', M.np.prod.pB, 1.0, .62], ['st', M.np.prod.st, .66, .46]]) { if (!it.o.visible) continue; const hgt = Math.max(0, it.o.position.y - it.base.y), a = clamp(1 - hgt / (300 * U)), op = 1;
        out.push(<mesh key={k} rotation={[-Math.PI / 2, 0, -it.o.rotation.y]} position={[it.o.position.x, ys, it.o.position.z]} scale={[it.s * U * 560 * w * (1.3 - .3 * a), it.s * U * 560 * d * (1.3 - .3 * a), 1]} renderOrder={2}><planeGeometry args={[1, 1]} /><meshBasicMaterial color="#3A241E" alphaMap={npBlob()} transparent depthWrite={false} opacity={.7 * a * op} /></mesh>); }
      return out; })()}</>); }
  const dm = M.natal ? 1 - .8 * M.natal.on : 1; if (M.natal) key.intensity = 2.9 * (1 - .8 * M.natal.on);
  if (ADULT) return (<><Env />
    <primitive object={key} /><primitive object={key.target} />
    <ambientLight intensity={.08 * dm} />
    <directionalLight position={[6, .5, 6]} intensity={.32 * dm} color="#AFC2E6" />
    <directionalLight position={[-6.5, 3.5, -5]} intensity={4.2 * dm} color="#FF8D7E" />
    <directionalLight position={[6.5, 4, -6]} intensity={2.6 * dm} color="#BFD2FF" />
    <directionalLight position={[0, -6, 3]} intensity={.22 * dm} color="#7C8FB8" />
    {!(M.mv && M.mv.bedG.visible) && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} receiveShadow><planeGeometry args={[20, 20]} /><shadowMaterial opacity={.35} /></mesh>}
    {(M.dez || M.recado) && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y - .002, 0]} renderOrder={-1}><planeGeometry args={[60, 60]} /><meshBasicMaterial colorWrite={false} /></mesh>}
    <primitive object={M.root} />{M.props && <primitive object={M.props.g} />}{M.recado && <primitive object={M.recado.g} />}{M.dez && <primitive object={M.dez.g} />}{M.fit && <primitive object={M.fit.g} />}{M.mv && <><primitive object={M.mv.g} /><primitive object={M.mv.bedG} /><primitive object={M.mv.bottle.g} /></>}</>);
  return (<><Env />
    <primitive object={key} /><primitive object={key.target} />
    <ambientLight intensity={.18} />
    <directionalLight position={[6, 1.5, 6]} intensity={.55} color="#D3DEF5" />
    <directionalLight position={[-6, 4, -6]} intensity={2.6} color="#FFE0D4" />
    <directionalLight position={[6.5, 3, -6]} intensity={2.0} color="#D5E1FF" />
    <directionalLight position={[0, -6, 4]} intensity={.35} color="#FFD6C6" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} receiveShadow><planeGeometry args={[20, 20]} /><shadowMaterial opacity={.16} /></mesh>
    <primitive object={M.root} /></>);
}

// ---------- 2D ----------
const Rise = ({ t, t0, t1 = 1e9, children, style, d = .6, dy = 30 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .35));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.25) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 12}px)`, filter: `blur(${(1 - k) * 10 + ko * 6}px)` }}>{children}</div>;
};
const Center = ({ top, children, style }) => <div style={{ position: 'absolute', top, left: 0, width: 1920, textAlign: 'center', ...style }}>{children}</div>;
const Orbs = ({ t }) => <>{Array.from({ length: 9 }, (_, i) => { const r = 140 + (i * 67) % 180, x = (i * 389) % 1920 + Math.sin(t * .13 + i) * 90, y = (i * 211) % 1080 + Math.cos(t * .11 + i * 2) * 60;
  return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', filter: 'blur(40px)', background: i % 3 ? 'rgba(228,121,111,.075)' : 'rgba(90,113,150,.08)' }} />; })}</>;
const Grain = ({ frame }) => <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .12, overflow: 'hidden' }}>
  <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>;
const Burst = ({ t, t0, cx = 960, cy = 420, n = 110 }) => { const k = t - t0; if (k < 0 || k > 2.6) return null; const cols = [C.coral, C.slate, C.blush, C.gold, C.navy];
  return <>{Array.from({ length: n }, (_, i) => { const a = (i * 137.5) * Math.PI / 180, sp = 650 + (i * 71 % 650);
    const x = cx + Math.cos(a) * sp * (1 - Math.exp(-k * 3)), y = cy - Math.sin(a) * sp * (1 - Math.exp(-k * 3)) * .62 + 240 * k * k;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: i % 3 ? 18 : 10, height: i % 3 ? 8 : 10, borderRadius: i % 3 ? 2 : 5, background: cols[i % 5], opacity: clamp(1.6 - k * .65), transform: `rotate(${k * 400 + i * 33}deg)` }} />; })}</>; };
const HeartSvg = ({ s = 40, col = '#E8434F' }) => <svg width={s} height={s} viewBox="0 0 24 24"><path fill={col} d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.2 0 3.6 1.2 5.2 3.1 1.6-1.9 3-3.1 5.2-3.1 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z" /></svg>;

// enfeites ao redor da cabeça (nunca sobre o rosto nem sobre o texto)
function Extras({ t, id, lt, P }) {
  const top = BASE_Y - 470 - P.hop;
  if (id === 'feliz' || id === 'ola') { const k = id === 'feliz' ? pr(lt, .4, .3) * (1 - pr(lt, 2.9, .3)) : pr(lt, .6, .3) * (1 - pr(lt, 2.7, .3)); if (k <= 0) return null;
    return <>{[[-470, 120, 0], [470, 60, .4], [-380, -40, .8], [420, 230, 1.2]].map(([dx, dy, ph], i) => { const s = .6 + .4 * Math.sin(t * 6 + ph * 5);
      return <svg key={i} width={70} height={70} viewBox="0 0 24 24" style={{ position: 'absolute', left: 960 + dx - 35, top: top + dy - 35, opacity: k * (.55 + .45 * s), transform: `scale(${k * (.7 + .4 * s)}) rotate(${t * 40 + i * 30}deg)` }}><path fill={i % 2 ? C.gold : C.coral} d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg>; })}</>; }
  if (id === 'surpreso') { const k = pr(lt, .4, .15) * (1 - pr(lt, 2.6, .3)); if (k <= 0) return null;
    return <>{[-1, 1].map(s => [0, 1, 2].map(j => { const a = (-60 + j * 30) * Math.PI / 180, r0 = 330 + 30 * eo(pr(lt, .4, .5));
      return <div key={s + '' + j} style={{ position: 'absolute', left: 960 + s * (r0 + 40) * Math.cos(a) - 30, top: top + 120 + r0 * Math.sin(a) * .6, width: 60, height: 10, borderRadius: 5, background: C.coral, opacity: k, transform: `rotate(${s > 0 ? a * 180 / Math.PI : 180 - a * 180 / Math.PI}deg) scaleX(${eo(pr(lt, .4 + j * .05, .3))})` }} />; }))}</>; }
  if (id === 'pensando') { const k1 = 1 - pr(lt, 2.05, .2);
    const dots = [0, 1, 2].map(i => { const k = backO(pr(lt, .7 + i * .3, .35)) * k1; return k > 0 && <div key={i} style={{ position: 'absolute', left: 1330 + i * 54, top: top + 70 - i * 46, width: 26 + i * 12, height: 26 + i * 12, borderRadius: '50%', background: '#fff', boxShadow: '0 10px 30px rgba(41,60,77,.15)', transform: `scale(${k})` }} />; });
    const kb = backO(pr(lt, 2.3, .35)) * (1 - pr(lt, 3.0, .3));
    const bulb = kb > 0 && <div style={{ position: 'absolute', left: 1385 - 70, top: top - 40, width: 140, height: 140, transform: `scale(${kb}) rotate(${8 * Math.sin(lt * 9)}deg)` }}>
      <div style={{ position: 'absolute', inset: -60, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(242,180,90,.55), rgba(242,180,90,0))' }} />
      <svg width={140} height={140} viewBox="0 0 24 24"><path fill={C.gold} d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2z" /><rect x="9" y="19" width="6" height="2" rx="1" fill={C.navy} /></svg></div>;
    return <>{dots}{bulb}</>; }
  if (id === 'confiante') { const k = pr(lt, .5, .4) * (1 - pr(lt, 2.9, .3)); if (k <= 0) return null; const sp = (lt * 1.6) % 1;
    return <div style={{ position: 'absolute', left: 1290, top: top + 40, width: 90, height: 90, opacity: k * Math.sin(sp * Math.PI), transform: `scale(${.6 + .6 * sp}) rotate(${sp * 90}deg)` }}><svg width={90} height={90} viewBox="0 0 24 24"><path fill={C.gold} d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg></div>; }
  if (id === 'apaixonado') { const k = pr(lt, .5, .3) * (1 - pr(lt, 3.0, .3)); if (k <= 0) return null;
    return <>{Array.from({ length: 7 }, (_, i) => { const ph = ((lt - .5) * .55 + i / 7) % 1, side = i % 2 ? 1 : -1, x = 960 + side * (440 + (i * 37) % 120) + Math.sin(ph * 9 + i) * 26, y = BASE_Y - 80 - ph * 620;
      return <div key={i} style={{ position: 'absolute', left: x - 30, top: y - 30, opacity: k * Math.sin(ph * Math.PI), transform: `scale(${.7 + .5 * ((i * 13) % 5) / 5})` }}><HeartSvg s={60} col={i % 3 ? '#E8434F' : C.coral} /></div>; })}</>; }
  if (id === 'preocupado') { const k = pr(lt, .7, .3) * (1 - pr(lt, 2.9, .3)); if (k <= 0) return null; const dy = 40 * eio(pr(lt, .7, 2.0));
    return <svg width={70} height={95} viewBox="0 0 20 28" style={{ position: 'absolute', left: 1300, top: top + 110 + dy, opacity: k }}><path fill="#8EC5F0" d="M10 0C10 0 0 13 0 19a10 10 0 0 0 20 0C20 13 10 0 10 0z" /><ellipse cx="6.5" cy="19" rx="2" ry="3.2" fill="#fff" opacity=".7" /></svg>; }
  if (id === 'sonolento') { const k = pr(lt, 2.1, .3) * (1 - pr(lt, 3.3, .25)); if (k <= 0) return null;
    return <>{[0, 1, 2].map(i => { const ph = clamp((lt - 2.1 - i * .3) / 1.1); if (ph <= 0) return null;
      return <div key={i} style={{ position: 'absolute', left: 1280 + i * 60 + Math.sin(ph * 6) * 12, top: top + 120 - ph * 170 - i * 30, opacity: k * Math.sin(Math.min(1, ph * 1.4) * Math.PI * .5 + .0001), ...font(56 + i * 16, 700, { color: C.slate }) }}>z</div>; })}</>; }
  return null;
}

// legenda da reação (abaixo do mascote)
function SpeechCaption({ t, F, fadeAt, top = 952, size = 60 }) {
  let words = []; let cur = null; const show = F.show || {};
  if (F.words) words = F.words.map(w => ({ ...w }));
  else F.chars.forEach((ch, i) => { if (ch === ' ') { cur = null; return; } if (!cur) { cur = { txt: '', a: F.t0 + F.start[i] }; words.push(cur); } cur.txt += ch; cur.b = F.t0 + F.end[i]; });
  const phrases = []; let ph = [], n = 0;
  words.forEach(w => { w.txt = show[w.txt] || w.txt; ph.push(w); n += w.txt.length + 1; if (/[.!?:]$/.test(w.txt) || (/,$/.test(w.txt) && n >= 28) || n >= 50) { phrases.push(ph); ph = []; n = 0; } }); if (ph.length) phrases.push(ph);
  return <>{phrases.map((p, j) => { const a = p[0].a - .12, b = j < phrases.length - 1 ? phrases[j + 1][0].a - .15 : Math.min(fadeAt, p[p.length - 1].b + .6);
    const ko = eio(pr(t, b - .2, .25)); if (t < a - .3 || ko >= 1) return null;
    return <Center key={j} top={top} style={font(size, 700, { color: TH.title })}>{p.map((w, i) => { const k = eo5(pr(t, w.a - .06, .25)), on = t >= w.a - .03 && t <= w.b + .1;
      return <span key={i} style={{ display: 'inline-block', marginRight: '.24em', opacity: clamp(k * 1.3) * (1 - ko), transform: `translateY(${(1 - k) * 20}px)`, color: on ? TH.hi : TH.title, filter: `blur(${(1 - k) * 8 + ko * 6}px)` }}>{w.txt}</span>; })}</Center>; })}</>;
}
// fundo da apresentação: malha do colchão (pontos em "Z") no azul da marca, acende com a luz
const ZPat = ({ t, k }) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k, WebkitMaskImage: 'radial-gradient(900px 620px at 50% 45%, rgba(0,0,0,1), rgba(0,0,0,0))' }}>
  <defs><pattern id="zq" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform={`translate(${t * 5} ${t * 2})`}>
    {[[30, 30], [90, 90]].map(([x, y], i) => <g key={i} fill="rgba(150,178,222,.16)">{[[-2, -2], [-1, -2], [0, -2], [1, -2], [1, -1], [0, 0], [-1, 1], [-2, 2], [-1, 2], [0, 2], [1, 2]].map(([a, b], j) => <rect key={j} x={x + a * 3} y={y + b * 3} width={2.4} height={2.4} />)}</g>)}
    <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(150,178,222,.035)" strokeWidth="18" /></pattern></defs>
  <rect width="1920" height="1080" fill="url(#zq)" /></svg>;
function LBFront({ t }) {
  const zl = LW('Ziçu'), endA = LEND + .45;
  return <>
    <Rise t={t} t0={zl - .05} d={.9} dy={16}><Img src={staticFile('logo.png')} style={{ position: 'absolute', left: 960 - 160, top: 70, width: 320, opacity: .92 * (1 - eio(pr(t, LW('mesmo') - .2, .5)) * (1 - eio(pr(t, LW('deixar'), .6)))) }} /></Rise>
    <SpeechCaption t={t} F={LB} fadeAt={endA} />
    <Rise t={t} t0={endA} d={.8}><Center top={826} style={font(30, 600, { color: TH.label, letterSpacing: 14 })}>O MASCOTE DA ZISSOU</Center></Rise>
    <Rise t={t} t0={endA + .15} d={.9}><Center top={868} style={font(112, 700, { color: TH.title, letterSpacing: -1 })}>Little Blue</Center></Rise>
  </>;
}
// ---------- Little Blue de plantão: fachos da sirene, cards e cartela ----------
const SirenBeams = ({ t, P }) => { if (P.sir <= .01) return null; const [hx, hy] = headPx(P), a = sirAng(t), L = sirLight(a), g = (1 + .9 * P.salert) * (1 + 1.3 * clamp((-P.jx - 900) / 500)) * P.sir;
  const deg = Math.atan2(L.cz, L.sx) * 180 / Math.PI, hot = L.hot[0] + L.hot[1], col = L.sx < 0 ? '255,45,45' : '50,110,255';
  return <>
    <div style={{ position: 'absolute', left: hx - 1700, top: hy - 1700, width: 3400, height: 3400, opacity: Math.min(.45, .2 * g), filter: 'blur(18px)', transform: `rotate(${-deg}deg)`,
      background: 'conic-gradient(from 90deg, rgba(255,255,255,0) 0deg, rgba(255,250,240,1) 10deg, rgba(255,255,255,0) 26deg, rgba(0,0,0,0) 360deg)', mixBlendMode: 'screen',
      WebkitMaskImage: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,1) 0, rgba(0,0,0,.45) 520px, rgba(0,0,0,0) 1500px)' }} />
    {[0, 1].map(i => <div key={i} style={{ position: 'absolute', left: hx - 900 + (i ? 320 : -320), top: hy - 650, width: 1800, height: 1300, borderRadius: '50%', opacity: Math.min(.4, .16 * L.side[i] * g + .3 * L.hot[i] * g), background: `radial-gradient(closest-side, rgba(${i ? '50,110,255' : '255,45,45'},1), rgba(0,0,0,0))` }} />)}
    <div style={{ position: 'absolute', left: hx - 260, top: hy - 260, width: 520, height: 520, borderRadius: '50%', opacity: Math.min(.9, (.25 + .9 * hot) * g), background: `radial-gradient(closest-side, rgba(${col},.85), rgba(${col},0))` }} />
    <div style={{ position: 'absolute', left: hx - 1000, top: hy - 5, width: 2000, height: 10, opacity: Math.min(.85, .9 * hot * g), filter: 'blur(3px)', background: `linear-gradient(90deg, rgba(${col},0), rgba(${col},1) 44%, rgba(255,255,255,1) 50%, rgba(${col},1) 56%, rgba(${col},0))` }} />
  </>; };
const cardK = (t, a, b) => ({ k: eo5(pr(t, a, .55)), ko: eio(pr(t, b, .35)) });
const Card = ({ t, a, b, children, h = 300 }) => { const { k, ko } = cardK(t, a, b); if (k <= 0 || ko >= 1) return null;
  return <div style={{ position: 'absolute', left: 1050, top: 450 - h / 2, width: 640, height: h, borderRadius: 30, boxSizing: 'border-box', padding: '40px 46px',
    background: 'linear-gradient(160deg, rgba(36,52,82,.72), rgba(16,24,40,.72))', border: '1.5px solid rgba(170,195,240,.22)', boxShadow: '0 30px 80px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.08)',
    opacity: clamp(k * 1.3) * (1 - ko), transform: `translateY(${(1 - k) * 40 - ko * 20}px) scale(${.94 + .06 * k})`, filter: `blur(${(1 - k) * 10 + ko * 8}px)` }}>{children}</div>; };
const Eyebrow = ({ children, color }) => <div style={font(24, 600, { color: color || TH.label, letterSpacing: 7, marginBottom: 18 })}>{children}</div>;
const Pop = ({ t, at, children, style }) => { const k = backO(clamp((t - at) / .45)), o = clamp((t - at) / .2); return <div style={{ ...style, opacity: o, transform: `scale(${.4 + .6 * k})` }}>{children}</div>; };
const Badge = ({ v }) => <div style={{ width: 236, height: 128, borderRadius: 22, background: 'linear-gradient(150deg, #EE8A7F, #D9645A)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 16px 40px rgba(228,121,111,.35)' }}>
  <div style={font(64, 700, { color: '#fff', lineHeight: 1 })}>{v}</div><div style={font(22, 600, { color: 'rgba(255,255,255,.85)', letterSpacing: 6, marginTop: 6 })}>DE DESCONTO</div></div>;
const Ico = { check: () => <svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="40" fill="#E4796F" /><path d="M24 43 l12 12 l24 -26" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  doc: () => <svg width="84" height="96" viewBox="0 0 84 96"><rect x="6" y="4" width="62" height="84" rx="10" fill="#F3F1EE" /><rect x="18" y="22" width="38" height="6" rx="3" fill="#9DACC4" /><rect x="18" y="38" width="30" height="6" rx="3" fill="#9DACC4" /><rect x="18" y="54" width="36" height="6" rx="3" fill="#9DACC4" />
    <circle cx="62" cy="72" r="20" fill="#E4574C" /><path d="M54 64 l16 16 M70 64 l-16 16" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" /></svg>,
  down: () => <svg width="70" height="70" viewBox="0 0 70 70"><circle cx="35" cy="35" r="33" fill="#E4574C" /><path d="M35 17 v34 M21 38 l14 14 l14 -14" stroke="#fff" strokeWidth="6.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg> };
// diagramação dos avisos: objeto 3D em cima, texto centralizado embaixo, tudo dentro da área da direita (x 1000 a 1680)
const InfoText = ({ t, a, b, eyebrow, title, sub, subAt, warn, top = 590, big = 60 }) => { const { k, ko } = cardK(t, a + .15, b); if (k <= 0 || ko >= 1) return null; const ks = subAt ? eo5(pr(t, subAt, .5)) : 1;
  return <div style={{ position: 'absolute', left: 1340 - 440, width: 880, top, textAlign: 'center', opacity: clamp(k * 1.3) * (1 - ko), transform: `translateY(${(1 - k) * 28 - ko * 14}px)`, filter: `blur(${(1 - k) * 8 + ko * 6}px)` }}>
    <div style={font(26, 600, { color: warn ? '#F28B80' : TH.label, letterSpacing: 10, marginBottom: 18 })}>{eyebrow}</div>
    <div style={font(big, 700, { color: TH.title, lineHeight: 1.08, whiteSpace: 'nowrap' })}>{title}</div>
    {sub && <div style={font(36, 600, { color: TH.sub, marginTop: 16, lineHeight: 1.25, opacity: ks, transform: `translateY(${(1 - ks) * 14}px)` })}>{sub}</div>}
  </div>; };
// recado: luz de palco sobre o personagem (acende depois do escuro) e poça de luz no chão
const RecadoSpot = ({ t, P }) => { const k = eo(pr(t, .5, 1.2)), x = 960 + P.jx;
  return <><div style={{ position: 'absolute', left: x - 700, top: -120, width: 1400, height: 1100, opacity: k, background: 'conic-gradient(from 180deg at 50% 0%, rgba(205,220,250,0) 166deg, rgba(205,220,250,.17) 180deg, rgba(205,220,250,0) 194deg)', filter: 'blur(18px)' }} />
    <div style={{ position: 'absolute', left: x - 520, top: BASE_Y - 30, width: 1040, height: 150, borderRadius: '50%', opacity: k, background: 'radial-gradient(closest-side, rgba(205,220,250,.16), rgba(205,220,250,0))' }} /></>; };
const RCRow = ({ t, t0, y, label, value }) => <Rise t={t} t0={t0} d={.6} dy={18}><div style={{ position: 'absolute', left: 1110, top: y - 50, width: 720 }}>
  <div style={font(22, 600, { color: TH.label, letterSpacing: 7 })}>{label}</div><div style={font(44, 700, { color: TH.title, marginTop: 6, whiteSpace: 'nowrap' })}>{value}</div></div></Rise>;
function RCFront({ t }) {
  return <>
    <Rise t={t} t0={1.6} d={.9} dy={16}><Img src={staticFile('logo.png')} style={{ position: 'absolute', left: 96, top: 58, width: 200, opacity: .8 }} /></Rise>
    <InfoText t={t} a={RC.selo + .1} b={RC.corner - .2} eyebrow="COMUNICADO OFICIAL" title="Recado importante" big={84} top={590} sub="leia com atenção até o final" subAt={RC.selo + .8} />
    {t > 5.1 && t < RC.corner && <Center top={952} style={{ ...font(60, 700, { color: TH.title }), opacity: eo(pr(t, 5.1, .4)) * (1 - eio(pr(t, RC.corner - .4, .3))) }}>Pessoal, um recado <span style={{ color: TH.hi }}>importante.</span></Center>}
    <Rise t={t} t0={RC.rows - .3} d={.7}><div style={{ position: 'absolute', left: 1006, top: 300, ...font(26, 600, { color: TH.label, letterSpacing: 10 }) }}>RESUMO DO RECADO</div></Rise>
    <RCRow t={t} t0={RC.rows + .05} y={452} label="O QUE MUDA" value="Novo fluxo de orçamentos" />
    <RCRow t={t} t0={RC.rows + .4} y={582} label="A PARTIR DE QUANDO" value="Segunda, 8 de dezembro" />
    <RCRow t={t} t0={RC.rows + .75} y={712} label="O QUE FAZER" value="Enviar pelo Painel do Líder" />
  </>;
}
// campanha de dezembro: textos
const DZRow = ({ t, t0, t1 = 1e9, y, label, value, sub, subAt, warn }) => { const ks = subAt ? eo5(pr(t, subAt, .5)) : 0;
  return <Rise t={t} t0={t0} t1={t1} d={.6} dy={18}><div style={{ position: 'absolute', left: 1110, top: y - 50, width: 760 }}>
    <div style={font(22, 600, { color: warn ? '#F28B80' : TH.label, letterSpacing: 7 })}>{label}</div><div style={font(44, 700, { color: TH.title, marginTop: 6, whiteSpace: 'nowrap' })}>{value}</div>
    {sub && <div style={font(28, 600, { color: '#F6A39A', marginTop: 6, opacity: ks, transform: `translateY(${(1 - ks) * 10}px)` })}>{sub}</div>}</div></Rise>; };
const Pill = ({ t, t0, t1, x, txt }) => <Rise t={t} t0={t0} t1={t1} d={.5} dy={14}><div style={{ position: 'absolute', left: x - 200, width: 400, top: 120, display: 'flex', justifyContent: 'center' }}>
  <div style={{ padding: '14px 30px', borderRadius: 50, border: '2px solid rgba(240,138,128,.65)', background: 'rgba(228,121,111,.12)', ...font(34, 700, { color: '#F6C2BB', whiteSpace: 'nowrap' }) }}>{txt}</div></div></Rise>;
// em movimento: cenários 2D (pista de corrida em perspectiva e piso de academia) e textos da direita
const FitTrack = ({ t, k }) => { if (k <= 0) return null; const off = (t * 1400) % 360;
  return <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: k }}>
    {/* arquibancada e refletores ao fundo, desfocados */}
    {[300, 760, 1220, 1680].map((x, i) => <div key={i} style={{ position: 'absolute', left: x - 90, top: 40, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,246,230,.55), rgba(255,246,230,0))', filter: 'blur(6px)' }} />)}
    <div style={{ position: 'absolute', left: 0, top: 330, width: 1920, height: 300, background: `repeating-linear-gradient(90deg, rgba(60,80,120,.35) 0 22px, rgba(30,42,66,.35) 22px 44px)`, backgroundPosition: `${-(t * 260) % 44}px 0`, filter: 'blur(5px)', WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,.9) 45%, rgba(0,0,0,0))' }} />
    <div style={{ position: 'absolute', left: 0, top: BASE_Y - 120, width: 1920, height: 1080 - BASE_Y + 120, perspective: 700, perspectiveOrigin: '50% 0%', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,1) 22%)' }}>
      <div style={{ position: 'absolute', left: -1500, top: 0, width: 4920, height: 1400, transformOrigin: '50% 0%', transform: 'rotateX(74deg)',
        background: `repeating-linear-gradient(90deg, rgba(255,255,255,0) 0 300px, rgba(255,255,255,.5) 300px 312px, rgba(255,255,255,0) 312px 360px), repeating-linear-gradient(180deg, #B8564A 0 230px, #F3EDE6 230px 242px), #B8564A`,
        backgroundPosition: `${-off}px 0, 0 0` }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,17,29,.85), rgba(11,17,29,.15) 40%, rgba(11,17,29,.55))' }} />
    </div>
    {/* linhas de velocidade atrás do personagem */}
    {Array.from({ length: 9 }, (_, i) => { const y = 330 + i * 46, ph = (t * 2.2 + i * .37) % 1, x = 960 + FJX - 260 - ph * 520;
      return <div key={i} style={{ position: 'absolute', left: x - 220, top: y, width: 220 + 80 * (i % 3), height: 4, borderRadius: 2, background: 'linear-gradient(90deg, rgba(220,230,250,0), rgba(220,230,250,.55))', opacity: 1 - ph }} />; })}
  </div>; };
const FitGym = ({ k }) => { if (k <= 0) return null;
  return <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: k }}>
    <div style={{ position: 'absolute', left: 0, top: BASE_Y - 30, width: 1920, height: 1080 - BASE_Y + 30, background: 'linear-gradient(180deg, #1A2232, #0D1320)' }} />
    <div style={{ position: 'absolute', left: 0, top: BASE_Y - 30, width: 1920, height: 1080 - BASE_Y + 30, background: 'repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 2px, rgba(255,255,255,0) 2px 240px)' }} />
    <div style={{ position: 'absolute', left: 960 + FJX - 600, top: BASE_Y - 60, width: 1200, height: 170, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(228,121,111,.16), rgba(228,121,111,0))' }} />
    {[0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: 1180 + i * 230, top: 120, width: 6, height: 360, borderRadius: 3, background: 'linear-gradient(180deg, rgba(200,215,245,0), rgba(200,215,245,.14), rgba(200,215,245,0))' }} />)}
  </div>; };
function FitFront({ t }) {
  return <>
    <Rise t={t} t0={.4} d={.9} dy={16}><Img src={staticFile('logo.png')} style={{ position: 'absolute', left: 96, top: 58, width: 200, opacity: .8 }} /></Rise>
    <InfoText t={t} a={.2} b={3.8} eyebrow="MODO TREINO" title="Little Blue em movimento" big={62} top={470} sub="cuidar do corpo de dia, dormir melhor à noite" subAt={.9} />
    <InfoText t={t} a={4.2} b={7.8} eyebrow="CORRIDA" title="30 min por dia" big={76} top={250} sub="sono mais fácil e mais profundo" subAt={4.9} />
    <InfoText t={t} a={8.2} b={12.5} eyebrow="MUSCULAÇÃO" title="Força é cuidado" big={72} top={250} sub="sempre no seu ritmo" subAt={8.9} />
  </>;
}
// ---------- em movimento (filme): cenários 2D, luz de cada cena, transições, legenda e cartela ----------
const MvBack = ({ t, P }) => { const n = mvScene(t), C = MVC;
  if (n === 1 || n >= 6) { const k = (P.bcz * P.zoom) / .81, ax = 960 + P.bjx, ay = BASE_Y - P.bjy;
    return <AbsoluteFill style={{ background: '#2A1E19' }}>
      <div style={{ position: 'absolute', left: ax - 1400 * k, top: ay - 900 * k, width: 2800 * k, height: 1800 * k, background: `repeating-linear-gradient(90deg, #3A2A22 0 ${138 * k}px, #2F221C ${138 * k}px ${140 * k}px, #36271F ${140 * k}px ${278 * k}px, #2C201A ${278 * k}px ${280 * k}px)` }} />
      <div style={{ position: 'absolute', left: ax - 1400 * k, top: ay - 900 * k, width: 2800 * k, height: 1800 * k, background: `repeating-linear-gradient(0deg, rgba(0,0,0,.08) 0 ${2 * k}px, rgba(0,0,0,0) ${2 * k}px ${310 * k}px)` }} />
      {/* cabeceira da cama, acima do travesseiro */}
      <div style={{ position: 'absolute', left: ax + (30 - 800) * k, top: ay - (150 + 540 + 90) * k, width: 1600 * k, height: 110 * k, borderRadius: 18 * k, background: 'linear-gradient(180deg, #1B2638, #24324A)', boxShadow: `0 ${18 * k}px ${40 * k}px rgba(0,0,0,.45)` }} />
    </AbsoluteFill>; }
  if (n === 2) return <AbsoluteFill style={{ background: '#0B111D' }}>
    <div style={{ position: 'absolute', left: 0, top: 380, width: 1920, height: 700, background: 'radial-gradient(900px 420px at 50% 100%, rgba(242,170,110,.42), rgba(228,121,111,.12) 55%, rgba(0,0,0,0) 80%)' }} />
    <div style={{ position: 'absolute', left: 960 - 700, top: -140, width: 1400, height: 1100, background: 'conic-gradient(from 180deg at 50% 0%, rgba(205,220,250,0) 166deg, rgba(225,232,250,.16) 180deg, rgba(205,220,250,0) 194deg)', filter: 'blur(18px)' }} />
    <div style={{ position: 'absolute', left: 0, top: BASE_Y + 30, width: 1920, height: 300, background: 'linear-gradient(180deg, rgba(60,70,100,.35), rgba(11,17,29,0))' }} /></AbsoluteFill>;
  if (n === 3) return <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0F1830 0%, #26385C 55%, #3C4F78 70%)' }}><FitTrack t={t} k={1} /></AbsoluteFill>;
  if (n === 4) return <AbsoluteFill style={{ background: 'radial-gradient(1200px 800px at 40% 30%, #1C2740, #0B111D 70%)' }}><FitGym k={1} /></AbsoluteFill>;
  // pôr do sol
  return <AbsoluteFill style={{ background: 'linear-gradient(180deg, #1B2546 0%, #4A3A62 28%, #C9655E 55%, #F2A665 68%, #F6C27E 72%)' }}>
    <div style={{ position: 'absolute', left: 1430 - 110, top: 600 - 110, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(closest-side, #FFF1D6, #FFD39A 60%, rgba(255,200,140,0))', filter: 'blur(2px)', transform: `translateY(${(t - C.s5) * 6}px)` }} />
    <div style={{ position: 'absolute', left: 1430 - 520, top: 600 - 300, width: 1040, height: 600, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,214,160,.45), rgba(255,214,160,0))' }} />
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}><path d="M0 660 C 240 600 420 640 640 610 C 880 575 1080 640 1300 615 C 1520 590 1700 630 1920 600 L1920 1080 L0 1080 Z" fill="#3B2C45" opacity=".85" />
      <path d="M0 700 C 300 670 560 705 900 690 C 1240 675 1560 705 1920 680 L1920 1080 L0 1080 Z" fill="#2A2034" /></svg>
    <div style={{ position: 'absolute', left: 0, top: BASE_Y - 40, width: 1920, height: 1080 - BASE_Y + 40, background: 'linear-gradient(180deg, #2A2034, #15111D)' }} />
    <div style={{ position: 'absolute', left: 960 - 700, top: BASE_Y - 50, width: 1400, height: 150, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(246,178,107,.22), rgba(246,178,107,0))' }} />
  </AbsoluteFill>; };
// luz por cima do 3D: amanhecer quente pela janela (cena 1), pôr do sol (cena 5), luar frio (cenas 6 e 7)
const MvLight = ({ t, P }) => { const n = mvScene(t), C = MVC;
  if (n === 1) { const dawn = eio(clamp((t - .3) / 2.2)); return <>
    <AbsoluteFill style={{ background: '#05070C', opacity: .62 * (1 - dawn) + .08 }} />
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, mixBlendMode: 'soft-light', opacity: .75 * dawn, filter: 'blur(26px)', background: 'linear-gradient(115deg, rgba(255,190,120,0) 16%, rgba(255,190,120,.85) 29%, rgba(255,190,120,.85) 40%, rgba(255,190,120,.25) 42.5%, rgba(255,190,120,.85) 45%, rgba(255,190,120,.85) 56%, rgba(255,190,120,0) 70%)' }} />
    <AbsoluteFill style={{ mixBlendMode: 'multiply', background: 'rgba(255,214,180,1)', opacity: .18 * dawn }} /></>; }
  if (n === 5) return <><AbsoluteFill style={{ mixBlendMode: 'soft-light', background: 'radial-gradient(1200px 900px at 75% 60%, rgba(255,170,90,.9), rgba(255,140,90,.2) 60%, rgba(60,40,90,.4))' }} /></>;
  if (n >= 6) { const fin = n === 6 ? clamp((t - C.s6) / .45) : 1; return <>
    <AbsoluteFill style={{ mixBlendMode: 'multiply', background: '#7088BE', opacity: .55 }} />
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, mixBlendMode: 'screen', opacity: .22, filter: 'blur(26px)', background: 'linear-gradient(115deg, rgba(170,195,255,0) 20%, rgba(170,195,255,.55) 31%, rgba(170,195,255,.55) 41%, rgba(170,195,255,.15) 43.5%, rgba(170,195,255,.55) 46%, rgba(170,195,255,.55) 56%, rgba(170,195,255,0) 67%)' }} />
    <AbsoluteFill style={{ background: '#03050A', opacity: .25 + .75 * (1 - fin) }} /></>; }
  return null; };
// transições: clarão no salto da cama, "chicote" (desfoque + brilho) nos cortes de ação, escuro do pôr do sol para a noite
const mvWhip = t => { let w = 0; for (const c of [MVC.s3, MVC.s4, MVC.s5]) w = Math.max(w, 1 - Math.abs(t - c) / .13); return clamp(w); };
const MvTrans = ({ t }) => { const C = MVC, fl = clamp(1 - Math.abs(t - (C.s2 - .03)) / .12), dk = clamp((t - (C.s6 - .45)) / .45) * (t < C.s6 ? 1 : 0);
  return <>{fl > 0 && <AbsoluteFill style={{ background: '#FFF6EC', opacity: fl * .85 }} />}{dk > 0 && <AbsoluteFill style={{ background: '#000', opacity: dk }} />}</>; };
function MvFront({ t }) { const C = MVC, words = MV.words.filter(w => w.a < C.s7 - .2), bars = 104;
  const card = t >= C.s7;
  return <>
    {/* cartela final: lado direito, sobre o piso escuro */}
    {card && <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(5,8,14,0) 52%, rgba(5,8,14,.6) 70%, rgba(5,8,14,.75))', opacity: eio(clamp((t - C.s7 - .4) / 1.2)) }} />}
    <Rise t={t} t0={C.cuida - .1} d={.7} dy={14}><div style={{ position: 'absolute', left: 1530 - 380, width: 760, top: 350, textAlign: 'center', ...font(28, 600, { color: TH.label, letterSpacing: 9 }) }}>SE CUIDA, TIME.</div></Rise>
    <Rise t={t} t0={C.dormir - .05} d={.8} dy={22}><div style={{ position: 'absolute', left: 1530 - 380, width: 760, top: 405, textAlign: 'center', ...font(74, 700, { color: TH.title, whiteSpace: 'nowrap' }) }}>Dormir 365 noites.</div></Rise>
    <Rise t={t} t0={C.viver - .05} d={.8} dy={22}><div style={{ position: 'absolute', left: 1530 - 380, width: 760, top: 500, textAlign: 'center', ...font(74, 700, { color: TH.hi, whiteSpace: 'nowrap' }) }}>Viver 365 dias.</div></Rise>
    <Rise t={t} t0={C.viver + 1.1} d={.9} dy={14}><div style={{ position: 'absolute', left: 1530 - 120, width: 240, top: 640, display: 'flex', justifyContent: 'center' }}><Img src={staticFile('logo.png')} style={{ width: 210, opacity: .9 }} /></div></Rise>
    {/* faixas de cinema e legenda dentro da faixa de baixo */}
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: bars, background: '#000' }} />
    <div style={{ position: 'absolute', left: 0, top: 1080 - bars, width: 1920, height: bars, background: '#000' }} />
    {t < C.s7 && <SpeechCaption t={t} F={{ words }} fadeAt={C.s7 - .3} top={1080 - bars + 24} size={46} />}
  </>; }
function DZFront({ t }) {
  const C = DC, out = C.venda - .2;
  return <>
    <Rise t={t} t0={1.6} d={.9} dy={16}><Img src={staticFile('logo.png')} style={{ position: 'absolute', left: 96, top: 58, width: 200, opacity: .8 }} /></Rise>
    {t > C.recado - .3 && t < out && <div style={{ position: 'absolute', left: 1340 - 420, top: 80, width: 840, height: 600, borderRadius: '50%', opacity: .5 * eo(pr(t, C.recado - .3, .6)) * (1 - eio(pr(t, out - .4, .4))), background: 'radial-gradient(closest-side, rgba(120,150,210,.26), rgba(0,0,0,0))' }} />}
    <InfoText t={t} a={C.recado - .2} b={DZM.oport - .3} eyebrow="COMUNICADO OFICIAL" title="Recado importante" big={76} top={560} sub="campanha de dezembro" subAt={C.dezembro} />
    <InfoText t={t} a={DZM.oport - .15} b={C.ideia - .25} eyebrow="CAMPANHA DE DEZEMBRO" title="Dormir 365 noites." sub="Viver 365 dias." subAt={DZM.oport + .5} />
    <InfoText t={t} a={C.ideia} b={C.duas - .25} eyebrow="A IDEIA" title="Dormir melhor e fazer o bem" big={54} sub="doando o colchão antigo" subAt={C.doando} />
    <InfoText t={t} a={C.duas} b={C.cA - .25} eyebrow="DUAS CONDIÇÕES" title="Depende da marca" sub="do colchão que o cliente tem hoje" subAt={C.duas + 1.2} />
    <InfoText t={t} a={C.cA} b={C.cB - .25} eyebrow="COLCHÃO DE OUTRA MARCA" title="15% de desconto" sub="em qualquer modelo de colchão Zissou" subAt={C.a15 + .4} />
    <InfoText t={t} a={C.cB} b={C.atencao - .25} eyebrow="COLCHÃO ZISSOU" title="50% em crédito" sub="do valor pago no colchão antigo" subAt={C.b50 + .4} />
    <InfoText t={t} a={C.atencao} b={C.ex - .25} eyebrow="ATENÇÃO" warn title="Mesmo modelo ou superior" big={54} sub="nunca um modelo inferior" subAt={C.nunca} top={620} />
    {[['INFERIOR', 1190, DZM.inferior], ['MESMO', 1340, DZM.mesmo], ['SUPERIOR', 1490, DZM.superior]].map(([l, x, a]) => <Rise key={l} t={t} t0={C.atencao + .7} t1={C.ex - .25} d={.5} dy={10}>
      <div style={{ position: 'absolute', left: x - 90, width: 180, top: 545, textAlign: 'center', ...font(20, 600, { color: t > a ? (l === 'INFERIOR' ? '#F28B80' : TH.title) : TH.sub, letterSpacing: 4 }) }}>{l}</div></Rise>)}
    <InfoText t={t} a={C.ex} b={C.troca - .3} eyebrow="EXEMPLO DE RENOVAÇÃO" title="Pagou R$ 6.000?" sub="ganha R$ 3.000 de crédito para o novo" subAt={C.tres + .2} />
    <InfoText t={t} a={C.troca} b={C.sp - .3} eyebrow="DOAÇÃO DO ANTIGO" title="O antigo ganha nova casa" sub="o cliente se compromete a doar" subAt={DZM.comp} />
    <Rise t={t} t0={C.sp - .1} t1={C.confianca - .25} d={.7}><div style={{ position: 'absolute', left: 1006, top: 300, ...font(26, 600, { color: TH.label, letterSpacing: 10 }) }}>PARA ONDE VAI O ANTIGO</div></Rise>
    <DZRow t={t} t0={C.sp + .05} t1={C.confianca - .25} y={452} label="SÃO PAULO" value="Recomendamos a Unibes" />
    <DZRow t={t} t0={C.outras + .05} t1={C.confianca - .25} y={582} label="DEMAIS LOCALIDADES" value="Instituição de confiança" />
    <DZRow t={t} t0={C.retirada + .05} t1={C.confianca - .25} y={712} label="AGENDAMENTO E RETIRADA" warn value="Direto com a instituição" sub="sem envolver a logística Zissou" subAt={C.logistica} />
    <InfoText t={t} a={C.confianca} b={C.entao - .25} eyebrow="UMA RELAÇÃO DE CONFIANÇA" title="A palavra do cliente vale" sub="incentivar, orientar e facilitar" subAt={C.papel + .3} />
    <Rise t={t} t0={C.entao} t1={out} d={.7}><div style={{ position: 'absolute', left: 1006, top: 300, ...font(26, 600, { color: TH.label, letterSpacing: 10 }) }}>AGORA É COM VOCÊS</div></Rise>
    <DZRow t={t} t0={C.carteiras} t1={out} y={452} label="PASSO 1" value="Trabalhe sua carteira" />
    <DZRow t={t} t0={C.liguem} t1={out} y={582} label="PASSO 2" value="Ligue para clientes antigos" />
    <DZRow t={t} t0={C.apresentem} t1={out} y={712} label="PASSO 3" value="Apresente a condição" />
    <InfoText t={t} a={C.venda} b={C.bora2 - .2} eyebrow="O RESULTADO" title="Venda nova e cliente fiel" sub="e ainda fazendo o bem" subAt={DZM.bem2} top={440} />
    <Rise t={t} t0={C.bora2} t1={C.card - .1} d={.5} dy={24}><div style={{ position: 'absolute', left: 1340 - 440, width: 880, top: 430, textAlign: 'center', ...font(120, 700, { color: TH.hi }) }}>Bora vender!</div></Rise>
    {t < C.card && <SpeechCaption t={t} F={DZ} fadeAt={C.exit} />}
    {/* resumo do recado */}
    <Rise t={t} t0={C.card + .2} d={.7}><div style={{ position: 'absolute', left: 1006, top: 260, ...font(26, 600, { color: TH.label, letterSpacing: 10 }) }}>RESUMO DO RECADO</div></Rise>
    <DZRow t={t} t0={C.card + .55} y={420} label="COLCHÃO DE OUTRA MARCA" value="15% de desconto" />
    <DZRow t={t} t0={C.card + .95} y={560} label="COLCHÃO ZISSOU" value="50% em crédito" sub="mesmo modelo ou superior" subAt={C.card + 1.3} />
    <DZRow t={t} t0={C.card + 1.35} y={715} label="DOAÇÃO DO ANTIGO" value="Retirada com a instituição" />
    <Rise t={t} t0={C.card + 2.0} d={.9}><Center top={905} style={font(46, 700, { color: TH.title })}>Dormir 365 noites. Viver 365 dias.</Center></Rise>
    <Rise t={t} t0={C.card + 2.4} d={.9}><Center top={975} style={font(28, 600, { color: TH.sub })}>Um novo ano. Um novo colchão. Uma nova oportunidade de fazer o bem.</Center></Rise>
  </>;
}
function SIFront({ t, P }) {
  const S = SC;
  return <>
    <Rise t={t} t0={S.brake + .5} t1={S.card - .5} d={.9} dy={16}><Img src={staticFile('logo.png')} style={{ position: 'absolute', left: 1920 - 96 - 200, top: 58, width: 200, opacity: .8 }} /></Rise>
    {/* brilho suave atrás dos objetos 3D */}
    {t > S.c1 - .3 && t < S.atentos && <div style={{ position: 'absolute', left: 1340 - 420, top: 380 - 300, width: 840, height: 600, borderRadius: '50%', opacity: .5 * eo(pr(t, S.c1 - .3, .6)) * (1 - eio(pr(t, S.atentos - .5, .4))), background: 'radial-gradient(closest-side, rgba(120,150,210,.28), rgba(0,0,0,0))' }} />}
    <InfoText t={t} a={SW('Little') - .3} b={SW('plantão') + .9} eyebrow="PRAZER, EU SOU O" title="Little Blue" big={112} top={360} />
    <InfoText t={t} a={SW('plantão') + .9} b={S.c1 - .35} eyebrow="HOJE ESTOU DE PLANTÃO" title="Um lembrete importante" top={420} />
    <InfoText t={t} a={S.c1} b={S.c2 - .25} eyebrow="AÇÃO TRAVESSEIROS" title="15% e 25% de desconto" sub="nos travesseiros Zissou" subAt={S.b25 + .2} />
    <InfoText t={t} a={S.c2} b={S.c3 - .25} eyebrow="COMO FUNCIONA" title="Desconto automático" sub="aplicado na finalização da compra" subAt={S.chk} />
    <InfoText t={t} a={S.c3} b={S.c4 - .25} eyebrow="ATENÇÃO" warn title="Não coloque no orçamento" sub="o desconto já entra sozinho" subAt={S.c3 + .9} />
    <InfoText t={t} a={S.c4} b={S.atentos - .45} eyebrow="POR QUÊ" warn title="Desconto em dobro" sub="e a gente tem prejuízo" subAt={S.arrow} />
    {t < S.card && <SpeechCaption t={t} F={SI} fadeAt={S.exit} />}
    <Rise t={t} t0={S.card} d={.9}><Img src={staticFile('logo.png')} style={{ position: 'absolute', left: 760 - 150, top: 170, width: 300, opacity: .92 }} /></Rise>
    <Rise t={t} t0={S.card + .2} d={.8}><div style={{ position: 'absolute', left: 760 - 600, width: 1200, top: 370, textAlign: 'center', ...font(28, 600, { color: TH.label, letterSpacing: 12 }) }}>LEMBRETE DO LITTLE BLUE</div></Rise>
    <Rise t={t} t0={S.card + .35} d={.9}><div style={{ position: 'absolute', left: 760 - 600, width: 1200, top: 420, textAlign: 'center', ...font(72, 700, { color: TH.title }) }}>O desconto dos travesseiros<br />é automático na finalização.</div></Rise>
    <Rise t={t} t0={S.card + .7} d={.8}><div style={{ position: 'absolute', left: 760 - 600, width: 1200, top: 640, display: 'flex', justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '18px 34px', borderRadius: 60, border: '2px solid rgba(240,138,128,.7)', background: 'rgba(228,87,76,.12)', ...font(38, 700, { color: '#F6A39A' }) }}>
        <svg width="34" height="34" viewBox="0 0 34 34"><path d="M8 8 l18 18 M26 8 l-18 18" stroke="#F6A39A" strokeWidth="5" strokeLinecap="round" /></svg>Não coloque no orçamento</div></div></Rise>
  </>;
}
function FalaCaption({ t }) {
  const words = []; let cur = null;
  FALA.chars.forEach((ch, i) => { if (ch === ' ') { cur = null; return; } if (!cur) { cur = { txt: '', a: FALA.t0 + FALA.start[i] }; words.push(cur); } cur.txt += ch; cur.b = FALA.t0 + FALA.end[i]; });
  return <>
    <Rise t={t} t0={.5} t1={FALA.dur - .5}><Center top={872} style={font(28, 600, { color: TH.label, letterSpacing: 14 })}>MASCOTE ZISSOU</Center></Rise>
    <Center top={918} style={font(78, 700, { color: TH.title })}>{words.map((w, i) => { const k = eo5(pr(t, w.a - .06, .25)), on = t >= w.a - .03 && t <= w.b + .15, ko = eio(pr(t, FALA.dur - .5, .35));
      return <span key={i} style={{ display: 'inline-block', marginRight: '.25em', opacity: clamp(k * 1.3) * (1 - ko), transform: `translateY(${(1 - k) * 24}px) scale(${on ? 1.04 : 1})`, color: on ? TH.hi : TH.title, filter: `blur(${(1 - k) * 8}px)` }}>{w.txt}</span>; })}</Center>
  </>;
}
function Caption({ t }) {
  if (t < R0) return <>
    <Rise t={t} t0={.9} t1={R0 - .45}><Center top={862} style={font(28, 600, { color: TH.label, letterSpacing: 14 })}>PROTÓTIPO · MASCOTE ZISSOU</Center></Rise>
    <Rise t={t} t0={1.1} t1={R0 - .45}><Center top={905} style={font(74, 700, { color: TH.title })}>O ícone <span style={{ color: TH.hi }}>ganhou vida.</span></Center></Rise></>;
  if (t >= OUT) return <>
    <Rise t={t} t0={OUT + .4}><Center top={862} style={font(28, 600, { color: TH.label, letterSpacing: 14 })}>9 REAÇÕES · UM SÓ PERSONAGEM</Center></Rise>
    <Rise t={t} t0={OUT + .6}><Center top={905} style={font(74, 700, { color: TH.title })}>Pronto para estrelar <span style={{ color: TH.hi }}>nossos vídeos.</span></Center></Rise></>;
  const i = Math.floor((t - R0) / SEG), a = R0 + i * SEG, r = ADULT ? { ...TL.reactions[i], ...(TL.adulto || {})[TL.reactions[i].id] } : TL.reactions[i];
  return <>
    <Rise key={'n' + i} t={t} t0={a + .12} t1={a + SEG - .38} dy={18}><Center top={858} style={font(28, 600, { color: TH.label, letterSpacing: 12 })}>{pad(i + 1)} / {pad(NR)}</Center></Rise>
    <Rise key={'l' + i} t={t} t0={a + .18} t1={a + SEG - .36}><Center top={898} style={font(80, 700, { color: TH.title, letterSpacing: 2 })}>{r.label}</Center></Rise>
    <Rise key={'s' + i} t={t} t0={a + .3} t1={a + SEG - .34} dy={18}><Center top={990} style={font(34, 600, { color: TH.sub, letterSpacing: 0 })}>{r.sub}</Center></Rise>
    <div style={{ position: 'absolute', top: 1052, left: 960 - NR * 14, display: 'flex', gap: 12 }}>{TL.reactions.map((_, j) => <div key={j} style={{ width: 16, height: 6, borderRadius: 3, background: j === i ? C.coral : 'rgba(90,113,150,.25)' }} />)}</div>
  </>;
}

// fundos: creme (padrão), coral (marca) e azul-noite (premium); TH guarda as cores de texto do fundo atual
const THEMES = {
  cream: { base: C.bg, wash: `radial-gradient(1300px 900px at 50% 0%, ${C.coralL} 0%, rgba(251,233,230,0) 60%), radial-gradient(1200px 800px at 50% 110%, ${C.slateL} 0%, rgba(227,233,243,0) 60%)`, halo: 'rgba(255,255,255,.9)', label: C.coral, title: C.navy, hi: C.coral, sub: C.slate, sh: 'rgba(41,60,77,.28)', orbs: true },
  coral: { base: '#E07468', wash: 'radial-gradient(1400px 900px at 50% 10%, #F4A79C 0%, rgba(244,167,156,0) 65%), radial-gradient(1300px 800px at 50% 115%, #B9493F 0%, rgba(185,73,63,0) 65%)', halo: 'rgba(255,214,206,.55)', label: '#FFE1DB', title: '#FFFFFF', hi: '#2B3D50', sub: '#FFE9E5', sh: 'rgba(90,20,15,.35)', orbs: false },
  navy: { base: '#101725', wash: 'radial-gradient(1300px 900px at 50% 5%, #2A3B57 0%, rgba(42,59,87,0) 65%), radial-gradient(1000px 700px at 50% 110%, rgba(228,121,111,.22) 0%, rgba(228,121,111,0) 65%)', halo: 'rgba(120,150,200,.18)', label: C.coral, title: '#FFFFFF', hi: C.coral, sub: '#B9C6DC', sh: 'rgba(0,0,0,.5)', orbs: false },
};
THEMES.noite = { base: '#0B111D', wash: 'radial-gradient(900px 700px at 50% 30%, #22324C 0%, rgba(34,50,76,0) 70%), radial-gradient(1400px 500px at 50% 100%, #131D30 0%, rgba(19,29,48,0) 70%)', halo: 'rgba(120,150,210,.12)', label: '#E4796F', title: '#F3F1EE', hi: '#E4796F', sub: '#9DACC4', sh: 'rgba(0,0,0,.65)', orbs: false, cine: true };
let TH = THEMES.cream;
// ambiente de cinema: feixe de luz de cima, piso com reflexo suave, poeira de luz e vinheta
const Cine = ({ t }) => <>
  <div style={{ position: 'absolute', left: 960 - 700, top: -200, width: 1400, height: 1200, background: 'conic-gradient(from 180deg at 50% 0%, rgba(160,185,230,0) 160deg, rgba(160,185,230,.09) 180deg, rgba(160,185,230,0) 200deg)', filter: 'blur(30px)' }} />
  <div style={{ position: 'absolute', left: 0, top: BASE_Y - 10, width: 1920, height: 1080 - BASE_Y + 10, background: 'linear-gradient(180deg, rgba(40,58,90,0), rgba(40,58,90,.28) 6%, rgba(11,17,29,0) 75%)' }} />
  <div style={{ position: 'absolute', left: 960 - 650, top: BASE_Y - 40, width: 1300, height: 140, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(228,121,111,.12), rgba(228,121,111,0))' }} />
  {Array.from({ length: 38 }, (_, i) => { const x = (i * 257) % 1920 + Math.sin(t * .2 + i) * 40, y = (i * 173) % 900 + Math.cos(t * .17 + i * 1.7) * 30, r = 1.5 + (i % 4);
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: i % 5 ? 'rgba(190,210,245,.5)' : 'rgba(255,170,155,.55)', filter: `blur(${i % 3}px)`, opacity: .25 + .35 * (.5 + .5 * Math.sin(t * .8 + i)) }} />; })}
</>;
// alpha: só o personagem e a sombra, fundo transparente (para sobrepor em outros vídeos)
// ---------- Nosso Padrão: montagem (planos, câmera, balões, cartelas, ícones e encerramento) ----------
const NP_HAS_TAKES = true; // vira true quando os takes do Marcio (public/np/take_W.mp4 e take_C.mp4) existirem
const NP_SHOT = t => NPJ.shots.find(s => t >= s.a && t < s.b) || NPJ.shots[NPJ.shots.length - 1];
const NP_END = NE('l8') + 2.3;  // entra a cartela final
const NP_CAMK = (() => { const K = [], add = (t, s, ox, oy) => K.push([t, s, ox, oy]), J = NPJ.shots.find(x => x.line === 'jm');
  add(0, 1, 960, 540); add(NPJ.shots[0].b, 1.06, 1250, 720);            // abertura: leve aproximação enquanto ele chega
  add(J.a, 1.02, 1000, 620); add(J.b, 1.07, 1000, 620); return K; })();  // coro: os dois em quadro
// enquadramentos (s = escala, ox/oy = origem da escala no plano aberto):
//   M: Marcio da cabeça ao peito, olhando para a direita (para o Little Blue); L: Little Blue inteiro, o ombro do Marcio desfocado na borda
//   'bal': mais aberto em cima para os balões; 'prod': aberto embaixo para os produtos na cama
const NP_FR = { M: [1.6, 480, 80], L: [1.8, 1920, 900], bal: [1.7, 1920, 900], prod: [1.6, 1920, 1080] };
const NP_FRL = { l3: 'bal', l5: 'prod', l6: 'prod', l7: 'prod' };
function npCam(t, sh) {
  const k = eio(clamp((t - sh.a) / Math.max(1, sh.b - sh.a)));
  if (sh.shot === 'C') return { s: 1 + .07 * k, ox: 1000, oy: 420 };  // close: aproximação lenta
  if (sh.shot === 'M' || sh.shot === 'L') { const [s0, ox, oy] = NP_FR[sh.shot === 'M' ? 'M' : NP_FRL[sh.line] || 'L']; return { s: s0 * (1 + .035 * k), ox, oy }; }
  const K = NP_CAMK; let i = K.findIndex(q => q[0] > t); if (i < 0) return { s: K[K.length - 1][1], ox: K[K.length - 1][2], oy: K[K.length - 1][3] }; if (i === 0) i = 1;
  const [t0, s0, x0, y0] = K[i - 1], [t1, s1, x1, y1] = K[i], q = eio(clamp((t - t0) / Math.max(.01, t1 - t0)));
  return { s: s0 + (s1 - s0) * q, ox: x0 + (x1 - x0) * q, oy: y0 + (y1 - y0) * q }; }
const NP_CARDS = [
  { a: NE('m5') - .35, b: NA('l5') + .25, lines: [['Menos questões internas.', '#FFFFFF'], ['Mais soluções.', '#F4A79F']] },
  { a: NE('m6') - .25, b: NA('l6') + .2, lines: [['Uma marca.', '#FFFFFF'], ['Uma identidade.', '#FFFFFF'], ['Um compromisso.', '#F4A79F']] },
  { a: NE('jl') - .1, b: NA('m8') + .3, lines: [['Se está exposto,', '#FFFFFF'], ['precisa estar à venda.', '#F4A79F']] },
];
const npCardK = t => { let v = 0; for (const c of NP_CARDS) v = Math.max(v, eio(clamp((t - c.a) / .35)) * (1 - eio(clamp((t - c.b + .4) / .4)))); return v; };
const NP_BAL = [['Trocamos de fornecedor…', 1135, 175, NW('l3', 'ouvi') + .15], ['Esse está em falta no estoque…', 1520, 300, NW('l3', 'coisas') + .1], ['Esse a gente não vende mais…', 1175, 430, NE('l3') + .05]];
const NP_BAL_POS = { L: [[520, 100], [1420, 100], [980, 228]], M: [[1490, 180], [1490, 305], [1490, 430]] };  // no close dele: em cima; no plano do Marcio: coluna à direita
const NP_BAL_OUT = NW('m4', 'resolve') - .1;
function NPBalloons({ t }) {
  const pos = NP_BAL_POS[NP_SHOT(t).shot];
  return NP_BAL.map(([txt, x0, y0, t0], i) => { const [x, y] = pos ? pos[i] : [x0, y0]; const tin = clamp((t - t0) / .35), tout = clamp((t - NP_BAL_OUT - i * .12) / .35); if (tin <= 0 || tout >= 1) return null;
    const sc = (.86 + .14 * backO(tin)) * (1 - .12 * eio(tout)), op = eio(tin) * (1 - eio(tout)), dy = 6 * Math.sin((t - t0) * 1.6 + i);
    return (<div key={i} style={{ position: 'absolute', left: x, top: y + dy, transform: `translate(-50%, -50%) scale(${sc})`, opacity: op, filter: `blur(${6 * eio(tout)}px)` }}>
      <div style={{ position: 'relative', padding: '22px 34px', borderRadius: 34, background: 'rgba(255,255,255,.86)', boxShadow: '0 18px 40px rgba(40,24,18,.22), inset 0 1px 0 rgba(255,255,255,.9)', border: '1.5px solid rgba(255,255,255,.95)', backdropFilter: 'blur(8px)', whiteSpace: 'nowrap', ...font(38, 600), color: '#22324A', letterSpacing: -.4 }}>
        <span style={{ color: '#E4796F', marginRight: 10 }}>“</span>{txt}<span style={{ color: '#E4796F', marginLeft: 6 }}>”</span>
        {pos !== NP_BAL_POS.M && <div style={{ position: 'absolute', left: i === 1 ? '24%' : '70%', bottom: -16, width: 34, height: 34, background: 'rgba(255,255,255,.86)', transform: 'rotate(45deg)', borderRadius: 6, boxShadow: '8px 8px 14px rgba(40,24,18,.08)' }} />}
      </div></div>); });
}
function NPCards({ t }) {
  return NP_CARDS.map((c, ci) => { if (t < c.a - .05 || t > c.b + .05) return null; const out = eio(clamp((t - c.b + .4) / .4)), n = c.lines.length;
    return (<AbsoluteFill key={ci} style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 6 }}>
      {c.lines.map(([txt, col], j) => { const k = eio(clamp((t - c.a - .12 - j * .28) / .45)); return (
        <div key={j} style={{ ...font(n > 2 ? 96 : 104, 700), color: col, opacity: k * (1 - out), transform: `translateY(${(1 - k) * 34 - out * 14}px)`, textAlign: 'center', textShadow: '0 6px 30px rgba(10,14,24,.35)', whiteSpace: 'nowrap' }}>{txt}</div>); })}
    </AbsoluteFill>); });
}
// ícones 3D do fechamento (sobre o close): confiança (escudo), qualidade (selo com check), excelência (estrela)
const NP_ICONS = [['Confiança', NW('m8', 'detalhe'), 250], ['Qualidade', NW('m8', 'palavra'), 520], ['Excelência', NW('m8', 'experiência'), 790]];
const NP_ICON_OUT = NW('m8', 'E') - .2, NP_IX = 1690;
function NPIconMeshes({ t }) {
  const G = useMemo(() => { const gloss = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 }), white = new THREE.MeshPhysicalMaterial({ color: '#FBFAF8', roughness: .28, clearcoat: .8 });
    const ex = (sh, d = .2) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 8, curveSegments: 36 }); g.center(); return g; };
    const shield = new THREE.Group(); { const s = new THREE.Shape(); s.moveTo(0, .62); s.bezierCurveTo(.2, .5, .42, .48, .55, .46); s.lineTo(.55, .05); s.bezierCurveTo(.55, -.35, .25, -.55, 0, -.7); s.bezierCurveTo(-.25, -.55, -.55, -.35, -.55, .05); s.lineTo(-.55, .46); s.bezierCurveTo(-.42, .48, -.2, .5, 0, .62);
      shield.add(new THREE.Mesh(ex(s), gloss('#5A7196'))); const h = new THREE.Shape(); h.moveTo(0, -.2); h.bezierCurveTo(-.32, .02, -.24, .3, 0, .16); h.bezierCurveTo(.24, .3, .32, .02, 0, -.2); const hm = new THREE.Mesh(ex(h, .08), white); hm.position.z = .17; shield.add(hm); }
    const seal = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .2, 64), white); c.rotation.x = Math.PI / 2; seal.add(c); const rim = new THREE.Mesh(new THREE.TorusGeometry(.6, .05, 16, 96), gloss('#E4796F')); seal.add(rim);
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-.27, .02, 0), new THREE.Vector3(-.08, -.17, 0), new THREE.Vector3(.29, .21, 0)], false, 'catmullrom', 0); const tb = new THREE.Mesh(new THREE.TubeGeometry(path, 48, .075, 14, false), gloss('#E4796F')); tb.position.z = .12; seal.add(tb);
      [[-.27, .02], [-.08, -.17], [.29, .21]].forEach(([a, b]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(.075, 18, 14), gloss('#E4796F')); sp.position.set(a, b, .12); seal.add(sp); }); }
    const star = new THREE.Group(); { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .3 : .68, a = Math.PI / 2 + k * Math.PI / 5, p = [r * Math.cos(a), r * Math.sin(a)]; k ? s.lineTo(...p) : s.moveTo(...p); } s.closePath(); star.add(new THREE.Mesh(ex(s, .22), gloss('#E4796F'))); }
    return [shield, seal, star]; }, []);
  return G.map((g, i) => { const [, t0, y] = NP_ICONS[i], k = clamp((t - t0) / .55), out = clamp((t - NP_ICON_OUT - i * .1) / .4), vis = k > 0 && out < 1;
    g.visible = vis; const sc = 150 * U * backO(k) * (1 - eio(out)); g.scale.setScalar(Math.max(1e-4, sc)); g.position.set(wx(NP_IX), wy(y + 6 * Math.sin(t * 1.4 + i)), 0); g.rotation.set(.08, -.5 + .5 * eo(k) + .12 * Math.sin(t * .9 + i), 0);
    return <primitive key={i} object={g} />; });
}
function NPIcons({ t }) { const on = t > NP_ICONS[0][1] - .2 && t < NP_ICON_OUT + .8;
  return (<AbsoluteFill style={{ opacity: on ? 1 : 0 }}>
    <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
      <Env /><ambientLight intensity={.35} /><directionalLight position={[-4, 5, 6]} intensity={2.4} color="#FFF1E6" /><directionalLight position={[5, -1, 4]} intensity={.7} color="#FFE0D6" /><directionalLight position={[3, 4, -5]} intensity={1.4} color="#FFFFFF" />
      <NPIconMeshes t={t} />
    </ThreeCanvas>
    {NP_ICONS.map(([lab, t0, y], i) => { const k = eio(clamp((t - t0 - .2) / .4)), out = eio(clamp((t - NP_ICON_OUT - i * .1) / .4)); return (
      <div key={i} style={{ position: 'absolute', left: NP_IX, top: y + 96, transform: `translate(-50%, ${(1 - k) * 10}px)`, opacity: k * (1 - out), padding: '8px 22px', borderRadius: 999, background: 'rgba(255,255,255,.82)', boxShadow: '0 10px 26px rgba(40,24,18,.16)', ...font(30, 700), color: '#22324A', whiteSpace: 'nowrap' }}>{lab}</div>); })}
  </AbsoluteFill>);
}
function NPClosing({ t }) { const k = clamp((t - NP_END) / .7); if (k <= 0) return null;
  const L = [['Uma marca.', .7], ['Uma linguagem.', 1.15], ['Uma experiência.', 1.6]], lg = eio(clamp((t - NP_END - 2.2) / .6));
  return (<AbsoluteFill style={{ background: '#F7F2EC', opacity: eio(k), alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
    <AbsoluteFill style={{ background: 'radial-gradient(1200px 700px at 50% 40%, rgba(255,255,255,.9), rgba(247,242,236,0))' }} />
    <div style={{ ...font(30, 600), letterSpacing: 12, color: '#5A7196', marginBottom: 40, opacity: eio(clamp((t - NP_END - .35) / .5)) }}>NOSSO PADRÃO</div>
    {L.map(([txt, d], j) => { const q = eio(clamp((t - NP_END - d) / .5)); return <div key={j} style={{ ...font(92, 700), color: j === 2 ? '#E4796F' : '#22324A', opacity: q, transform: `translateY(${(1 - q) * 26}px)`, margin: '4px 0' }}>{txt}</div>; })}
    <div style={{ width: 360, height: 360 * 454 / 1486, marginTop: 64, opacity: lg, transform: `translateY(${(1 - lg) * 14}px)`, background: '#22324A', WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: 'contain', WebkitMaskRepeat: 'no-repeat', WebkitMaskPosition: 'center' }} />
  </AbsoluteFill>);
}
function NPViewCam({ cam }) { const { camera } = useThree();
  camera.setViewOffset(1920, 1080, cam.ox - cam.ox / cam.s, cam.oy - cam.oy / cam.s, 1920 / cam.s, 1080 / cam.s); camera.updateProjectionMatrix(); return null; }
function NPPlate({ kind, t, still }) {
  const plate = <Img src={staticFile(kind === 'W' ? 'np/wide.jpg' : 'np/close.jpg')} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }} />;
  if (!NP_HAS_TAKES || still) return plate;
  // No plano aberto o vídeo animado só vale na região do Marcio (gestos vão até x≈940); o resto é a foto fixa.
  // Assim nada que a IA invente na cama ou no fundo aparece em cena.
  const mask = kind === 'W' ? { WebkitMaskImage: 'linear-gradient(to right, #000 0px, #000 990px, transparent 1090px)', maskImage: 'linear-gradient(to right, #000 0px, #000 990px, transparent 1090px)' } : {};
  // takes já reamostrados para o tempo do filme (scripts/np_retake.py): voz acelerada e boca sincronizadas
  return <>{kind === 'W' && plate}<AbsoluteFill style={mask}><OffthreadVideo src={staticFile(`np/take_${kind}_ft.mp4`)} muted style={{ width: 1920, height: 1080 }} /></AbsoluteFill></>;
}

const Main = ({ mode, skin = 'coral', bg = 'cream', alpha = false }) => {
  TH = THEMES[bg]; ADULT = skin === 'porcelana';
  const frame = useCurrentFrame(); const t = frame / 30;
  const [M, setM] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shp = await (await fetch(staticFile('icon_shape.json'))).json(), m = buildMascot(shp, skin); if (mode === 'sirene') m.props = buildProps(m, shp); if (mode === 'recado') m.recado = buildRecado(m, shp); if (mode === 'dez') m.dez = buildDez(m, shp); if (mode === 'fit') m.fit = buildFit(m, shp); if (mode === 'mv') m.mv = buildMov(m, shp); if (mode === 'np') { m.np = buildNP(m, shp); m.np.prod = buildNPProducts(shp); } if (mode === 'natal') m.natal = buildNatal(m, shp); setM(m); continueRender(handle);
  })(); }, [handle]);
  if (!M) return null;
  const { P, id, lt } = poseAt(t, mode);
  const DD = mode === 'fala' ? FALA.dur : mode === 'lb' ? LB.dur : mode === 'sirene' ? SI.dur : mode === 'recado' ? RD : mode === 'dez' ? DZ.dur : mode === 'fit' ? FD : mode === 'natal' ? NT_D : mode === 'mv' ? MV_D : mode === 'np' ? NP_D : D, fadeIn = pr(t, 0, .35), fadeOut = 1 - pr(t, DD - .45, .45);
  const shH = clamp(1 - (P.hop + P.jy + Math.max(0, P.drop)) / 400), shW = 560 * (.55 + .45 * shH) * P.zoom * P.cz;
  if (mode === 'np') { const sh = NP_SHOT(t), lbS = sh.shot === 'L', mS = sh.shot === 'M', wide = sh.shot === 'W' || mS, cam = npCam(t, sh), ck = npCardK(t), cl = clamp((t - NP_END) / .7), fade = pr(t, 0, .5) * (1 - pr(t, NP_D - .5, .5));
    const camS = { position: 'absolute', inset: 0, transformOrigin: `${cam.ox}px ${cam.oy}px`, transform: `scale(${cam.s})`, filter: ck > 0 ? `blur(${14 * ck}px) brightness(${1 - .3 * ck})` : 'none' };
    return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ ...camS, opacity: wide || lbS ? 1 : 0 }}>
        {!alpha && <div style={{ position: 'absolute', inset: 0, filter: lbS ? 'blur(1.6px) saturate(.96)' : 'none' }}><NPPlate kind="W" t={t} /></div>}
        <div style={{ position: 'absolute', left: 960 + P.jx - shW * .45, top: BASE_Y - 26 + P.cy, width: shW * 1.1, height: 52, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(80,52,44,.55), rgba(80,52,44,0))', opacity: (.5 + .5 * shH) * P.sh }} />
        <div style={{ position: 'absolute', left: 960 + P.jx + shW * .05, top: BASE_Y - 12 + P.cy, width: shW * .4, height: 20, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(60,38,32,.6), rgba(60,38,32,0))', opacity: shH * P.sh, filter: 'blur(2px)' }} />
      </div>
      <AbsoluteFill style={{ opacity: wide || lbS ? 1 : 0, filter: [mS ? 'blur(2.2px)' : '', ck > 0 ? camS.filter : ''].join(' ').trim() || 'none' }}>
        <ThreeCanvas width={1920} height={1080} flat shadows camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <NPViewCam cam={cam} /><Scene3D M={M} P={P} t={t} />
        </ThreeCanvas>
      </AbsoluteFill>
      <div style={{ ...camS, opacity: wide || lbS ? 0 : 1 }}>{!alpha && <NPPlate kind="C" t={t} />}</div>
      {ck > 0 && <AbsoluteFill style={{ background: 'rgba(16,23,37,.28)', opacity: ck }} />}
      <NPBalloons t={t} />
      <NPIcons t={t} />
      <NPCards t={t} />
      <NPClosing t={t} />
      <Grain frame={frame} />
      <AbsoluteFill style={{ background: '#000', opacity: 1 - fade }} />
    </AbsoluteFill>); }
  return (
    <AbsoluteFill style={{ background: alpha ? 'transparent' : TH.base, overflow: 'hidden', ...(mode === 'mv' && mvWhip(t) > 0 ? { filter: `blur(${10 * mvWhip(t)}px) brightness(${1 + .35 * mvWhip(t)})` } : {}) }}>
      {!alpha && <>
      <AbsoluteFill style={{ background: TH.wash }} />
      {TH.orbs && <Orbs t={t} />}
      {(mode === 'lb' || mode === 'sirene' || mode === 'recado' || mode === 'dez') && <AbsoluteFill style={{ opacity: eo(pr(t, .25, 1.1)) * (mode === 'recado' || mode === 'dez' ? .55 : 1) }}><ZPat t={t} k={1} /></AbsoluteFill>}
      {TH.cine && <AbsoluteFill style={{ opacity: mode === 'lb' || mode === 'sirene' || mode === 'dez' ? eo(pr(t, .25, 1.1)) : 1 }}><Cine t={t} /></AbsoluteFill>}
      {mode === 'sirene' && <SirenBeams t={t} P={P} />}
      {(mode === 'recado' || mode === 'dez') && <RecadoSpot t={t} P={P} />}
      {mode === 'mv' && <MvBack t={t} P={P} />}
      {mode === 'fit' && <><FitTrack t={t} k={t >= 4 && t < 8 ? 1 : 0} /><FitGym k={t >= 8 ? 1 : 0} />{t < 4 && <RecadoSpot t={t + 2} P={P} />}</>}
      <div style={{ position: 'absolute', left: 960 - 520, top: 140, width: 1040, height: 760, borderRadius: '50%', background: `radial-gradient(closest-side, ${TH.halo}, rgba(255,255,255,0))` }} />
      </>}
      <div style={{ position: 'absolute', left: 960 + P.jx - shW / 2, top: BASE_Y - 24 + P.cy, width: shW, height: 50, borderRadius: '50%', background: `radial-gradient(closest-side, ${TH.sh}, rgba(0,0,0,0))`, opacity: (.4 + .6 * shH) * P.sh }} />
      <AbsoluteFill>
        <ThreeCanvas width={1920} height={1080} flat shadows camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D M={M} P={P} t={t} />
        </ThreeCanvas>
      </AbsoluteFill>
      {!ADULT && <Extras t={t} id={id} lt={lt} P={P} />}
      {!ADULT && id === 'celebrando' && <Burst t={lt} t0={.95} />}
      {!alpha && <>
      {mode === 'mv' && <MvLight t={t} P={P} />}
      {TH.cine && <AbsoluteFill style={{ background: 'radial-gradient(1400px 900px at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)' }} />}
      {mode === 'mv' && <MvTrans t={t} />}
      {mode === 'fala' ? <FalaCaption t={t} /> : mode === 'lb' ? <LBFront t={t} /> : mode === 'sirene' ? <SIFront t={t} P={P} /> : mode === 'recado' ? <RCFront t={t} /> : mode === 'dez' ? <DZFront t={t} /> : mode === 'fit' ? <FitFront t={t} /> : mode === 'mv' ? <MvFront t={t} /> : <Caption t={t} />}
      <Grain frame={frame} />
      <AbsoluteFill style={{ background: '#000', opacity: 1 - fadeIn * fadeOut }} />
      </>}
    </AbsoluteFill>
  );
};

export const Mascote = ({ audio = true, skin = 'coral', bg = 'cream', alpha = false }) => <AbsoluteFill style={{ background: alpha ? 'transparent' : '#000' }}>{audio && <Audio src={staticFile('mix.wav')} />}<Main skin={skin} bg={bg} alpha={alpha} /></AbsoluteFill>;

export const FALA_DUR = FALA.dur;
export const Fala = ({ audio = true, skin = 'coral', bg = 'cream' }) => <AbsoluteFill style={{ background: '#000' }}>{audio && <Audio src={staticFile('fala_mix.wav')} />}<Main mode="fala" skin={skin} bg={bg} /></AbsoluteFill>;

export const LB_DUR = LB.dur;
export const LittleBlue = ({ audio = true, skin = 'porcelana', bg = 'noite', alpha = false }) => <AbsoluteFill style={{ background: alpha ? 'transparent' : '#000' }}>{audio && <Audio src={staticFile('lb_mix.wav')} />}<Main mode="lb" skin={skin} bg={bg} alpha={alpha} /></AbsoluteFill>;

export const SI_DUR = SI.dur;
export const Sirene = ({ audio = true, alpha = false }) => <AbsoluteFill style={{ background: alpha ? 'transparent' : '#000' }}>{audio && <Audio src={staticFile('sirene_mix.wav')} />}<Main mode="sirene" skin="porcelana" bg="noite" alpha={alpha} /></AbsoluteFill>;

export const RC_DUR = RD;
export const Recado = ({ alpha = false }) => <AbsoluteFill style={{ background: alpha ? 'transparent' : '#000' }}><Main mode="recado" skin="porcelana" bg="noite" alpha={alpha} /></AbsoluteFill>;

export const DZ_DUR = DZ.dur;
export const Dezembro = ({ audio = true }) => <AbsoluteFill style={{ background: '#000' }}>{audio && <Audio src={staticFile('dz_mix.wav')} />}<Main mode="dez" skin="porcelana" bg="noite" /></AbsoluteFill>;

export const FIT_DUR = FD;
export const EmMovimento = () => <AbsoluteFill style={{ background: '#000' }}><Main mode="fit" skin="porcelana" bg="noite" /></AbsoluteFill>;

export const MV_DUR = MV_D;
export const Movimento = ({ audio = true }) => <AbsoluteFill style={{ background: '#000' }}>{audio && <Audio src={staticFile('mv_mix.wav')} />}<Main mode="mv" skin="porcelana" bg="noite" /></AbsoluteFill>;

export const NP_DUR = NP_D;
export const NossoPadrao = ({ alpha = false, audio = true }) => <AbsoluteFill style={{ background: alpha ? 'transparent' : '#000' }}>{audio && <Audio src={staticFile('np/np_mix.wav')} />}<Main mode="np" skin="porcelana" bg="noite" alpha={alpha} /></AbsoluteFill>;

export const NATAL_DUR = NT_D;
export const LBNatal = ({ alpha = false }) => <AbsoluteFill style={{ background: alpha ? 'transparent' : '#000' }}><Main mode="natal" skin="porcelana" bg="noite" alpha={alpha} /></AbsoluteFill>;
