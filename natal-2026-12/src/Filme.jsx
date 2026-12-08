import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import F from './film.json';
import SZ from '../public/p/sizes.json';
import CARD_LINES from './cartao_lines.json';

// "Natal 2026 · Presentes que viram ritual" · treinamento do time de vendas Zissou
// linha do tempo em src/film.json (scripts/cues.py); cada entrada de texto e de produto acompanha a palavra falada
const C = { coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', blush: '#FFD3CC', navy: '#16233F', ink: '#101A2E', box: '#141D33', slate: '#5A7196', cream: '#F7F3EE', silver: '#DCE1EA', gold: '#F2C46B', dark: '#0A1020', dark2: '#1B2947' };
const V = F.vo, CH = Object.fromEntries(F.chapters.map(c => [c.n, c.t])), END = F.end, D = F.duration;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const W = (line, w, n = 1) => { let k = 0; for (const x of F.words) if (x.line === line && x.w === w && ++k === n) return x.t; throw new Error('word ' + line + ' ' + w); };
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;
const font = (size, w = 700, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, letterSpacing: -size * .02, lineHeight: 1.08, ...extra });
const env = (t, a, b, fi = .4, fo = .4) => (t < a - .01 || t > b + .01) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));
const shadow = { textShadow: '0 6px 34px rgba(0,0,0,.55)' };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
const K = ({ t, at, base = '#ffffff', to = C.coral, children }) => { const k = eo(pr(t, at - .06, .2)), pop = Math.exp(-Math.pow((t - at - .1) * 5.5, 2));
  return <span style={{ display: 'inline-block', color: mix(base, to, k), transform: `translateY(${-9 * pop}px) scale(${1 + .04 * pop})`, textShadow: `0 0 ${34 * pop}px rgba(228,121,111,${.6 * pop})` }}>{children}</span>; };
const camT = (t, a, b, dir = 1) => { const p = pr(t, a, b - a); return `perspective(2400px) rotateY(${(.5 - p) * 3.2 * dir}deg) rotateX(${(p - .5) * 1.4}deg) scale(${1.0 + .07 * eio(p)})`; };

// ---------- blocos ----------
const Rise = ({ t, t0, t1 = 1e9, children, style, d = .55, dy = 40 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .35));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.25) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 14}px)`, filter: `blur(${(1 - k) * 12 + ko * 6}px)` }}>{children}</div>;
};
const Center = ({ top, children, style }) => <div style={{ position: 'absolute', top, left: 0, width: 1920, textAlign: 'center', ...style }}>{children}</div>;
const Punch = ({ t, t0, t1, top, children, style, dim = 1 }) => { const k = eo5(pr(t, t0, .28)), ko = t1 ? eio(pr(t, t1, .2)) : 0; if (k <= 0 || ko >= 1) return null;
  return <Center top={top} style={{ opacity: k * (1 - ko) * dim, transform: `scale(${1.18 - .18 * k + .03 * pr(t, t0, 1.6)})`, ...style }}>{children}</Center>; };
const ClipInner = ({ start, ...p }) => { const f = useCurrentFrame(), k = f / (p.dur * 30);
  return <AbsoluteFill style={{ overflow: 'hidden' }}><OffthreadVideo src={staticFile(p.src)} startFrom={Math.round(start * 30)} playbackRate={p.rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${(p.z0 ?? 1.03) + ((p.z1 ?? 1.1) - (p.z0 ?? 1.03)) * k}) translateX(${(p.x0 ?? 0) + ((p.x1 ?? 0) - (p.x0 ?? 0)) * k}px)`, filter: p.blur ? `blur(${p.blur}px)` : 'none' }} /></AbsoluteFill>; };
// cena gerada (6 s); a velocidade se ajusta para caber na janela, sem acelerar
const Clip = ({ src, from, dur, rate, start = 0, srcDur = 6.0, ...p }) => { const r = rate ?? Math.min(1, (srcDur - start - .05) / dur);
  return <Sequence from={Math.round(from * 30)} durationInFrames={Math.max(1, Math.round(dur * 30))} layout="none"><ClipInner src={src} rate={r} dur={dur} start={start} {...p} /></Sequence>; };
const Grade = ({ a = .5 }) => <AbsoluteFill style={{ background: `radial-gradient(1300px 820px at 50% 50%, rgba(10,16,32,${a * .55}) 0%, rgba(10,16,32,${a}) 75%)` }} />;
const Bottom = ({ a = .75, h = 520 }) => <div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: h, background: `linear-gradient(180deg, rgba(10,16,32,0), rgba(10,16,32,${a}))` }} />;
const Top = ({ a = .7, h = 460 }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: h, background: `linear-gradient(0deg, rgba(10,16,32,0), rgba(10,16,32,${a}))` }} />;
const Letterbox = () => null;
const Bars = ({ k = 1, h = 60 }) => k <= 0 ? null : <><div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: h * k, background: '#000' }} /><div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: h * k, background: '#000' }} /></>;
const Leak = ({ t, t0, side = 1 }) => { const k = pr(t, t0 - .35, 1.0); if (k <= 0 || k >= 1) return null; const a = Math.sin(k * Math.PI);
  return <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen', opacity: a * .75, background: `radial-gradient(900px 700px at ${side > 0 ? 100 - k * 60 : k * 60}% 40%, rgba(255,190,120,.85), rgba(242,196,107,.3) 40%, rgba(242,196,107,0) 70%)` }} />; };
const Sparks = ({ t, t0, cx = 960, cy = 520, n = 70, spread = 520 }) => { const k = t - t0; if (k < 0 || k > 2.2) return null; const cols = [C.gold, '#fff', C.blush, '#FFE2A6'];
  return <>{Array.from({ length: n }, (_, i) => { const a = (i * 137.5) * Math.PI / 180, sp = spread * (.45 + (i * 71 % 100) / 180), r = (1 - Math.exp(-k * 3.2));
    const x = cx + Math.cos(a) * sp * r, y = cy - Math.sin(a) * sp * r * .7 + 90 * k * k, s = i % 4 ? 7 : 12;
    return <div key={i} style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: '50%', background: cols[i % 4], boxShadow: `0 0 ${s * 2}px ${cols[i % 4]}`, opacity: clamp(1.4 - k * .7) * (.6 + .4 * Math.sin(k * 20 + i)) }} />; })}</>; };
const Pill = ({ k, children, bg = C.coral, fg = '#fff', size = 40, style, border }) => k <= 0 ? null :
  <div style={{ ...style, transform: `scale(${backO(k)})`, opacity: clamp(k * 2) }}><span style={{ display: 'inline-block', padding: `${size * .42}px ${size * .9}px`, borderRadius: 100, background: bg, border, boxShadow: '0 18px 50px rgba(16,26,46,.2)', ...font(size, 700, { color: fg, letterSpacing: 1 }) }}>{children}</span></div>;
const Flare = ({ t, t0, y = 520, col = '255,226,190' }) => { const k = pr(t, t0 - .04, .9); if (k <= 0 || k >= 1) return null; const a = (1 - k) * (1 - k), w = 600 + 1700 * eo(k);
  return <div style={{ position: 'absolute', left: 960 - w / 2, top: y - 60, width: w, height: 120, mixBlendMode: 'screen', pointerEvents: 'none', opacity: a }}>
    <div style={{ position: 'absolute', left: 0, top: 57, width: w, height: 6, borderRadius: 3, background: `linear-gradient(90deg, rgba(${col},0), rgba(255,255,255,1) 50%, rgba(${col},0))` }} />
    <div style={{ position: 'absolute', left: w * .15, top: 30, width: w * .7, height: 60, background: `radial-gradient(closest-side, rgba(${col},.55), rgba(${col},0))` }} /></div>; };
const Grain = ({ frame }) => <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .14, overflow: 'hidden' }}>
  <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>;
const Glow = ({ x = 960, y = 540, r = 600, a = .26, col = '242,196,107' }) => <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(${col},${a}), rgba(${col},0))` }} />;
// luzes de Natal desfocadas (bokeh) que piscam devagar
const Bokeh = ({ t, n = 30, a = 1, y0 = 0, h = 1080, warm = .8 }) => <>{Array.from({ length: n }, (_, i) => { const r = 22 + (i * 37) % 70, x = (i * 397 + 80) % 2000 - 40 + Math.sin(t * .2 + i) * 24, y = y0 + (i * 233) % h + Math.cos(t * .17 + i * 2) * 14;
  const col = (i * 7) % 10 < warm * 10 ? (i % 3 ? '255,196,120' : '255,226,170') : (i % 2 ? '228,121,111' : '200,215,255'), tw = .45 + .55 * Math.pow(.5 + .5 * Math.sin(t * (.9 + i % 5 * .23) + i * 1.7), 2);
  return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', filter: `blur(${4 + i % 4 * 3}px)`, background: `radial-gradient(circle, rgba(${col},.55) 0%, rgba(${col},.32) 55%, rgba(${col},.12) 72%, rgba(${col},0) 74%)`, opacity: a * tw }} />; })}</>;
const Dark = ({ children, t, a = 1, bokeh = .55 }) => <AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 50% 42%, ${C.dark2} 0%, ${C.dark} 78%)`, opacity: a }}>{t !== undefined && <Bokeh t={t} a={bokeh} />}{children}</AbsoluteFill>;
// palco claro de produto (estilo Apple): creme quente, luzes douradas ao fundo e uma bancada para o contato dos objetos
const Light = ({ t, floor = 760 }) => <AbsoluteFill style={{ background: C.cream }}>
  <AbsoluteFill style={{ background: `radial-gradient(1300px 820px at 50% 0%, ${C.coralL} 0%, rgba(251,233,230,0) 62%), radial-gradient(1100px 700px at 50% 115%, #E9E3DA 0%, rgba(233,227,218,0) 65%)` }} />
  <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: floor, opacity: .55 }}><Bokeh t={t} n={18} a={.55} h={floor - 120} warm={.9} /></div>
  <div style={{ position: 'absolute', left: 0, top: floor, width: 1920, height: 1080 - floor, background: 'linear-gradient(180deg, #EDE6DC 0%, #E6DED2 100%)' }} />
  <div style={{ position: 'absolute', left: 0, top: floor - 1, width: 1920, height: 2, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.9), rgba(255,255,255,0))' }} />
</AbsoluteFill>;
const Label = ({ t, t0, t1, top, children, color = C.coral, size = 28 }) => <Rise t={t} t0={t0} t1={t1}><Center top={top} style={font(size, 600, { color, letterSpacing: size * .5 })}>{children}</Center></Rise>;
const Strike = ({ t, t0, top, w, x = 960, col = C.coral }) => { const k = eio(pr(t, t0, .4)); return k > 0 && <div style={{ position: 'absolute', top, left: x - w / 2, width: w * k, height: 10, borderRadius: 5, background: col, boxShadow: '0 0 24px rgba(228,121,111,.6)' }} />; };
const navy = (s, col = C.navy, w = 700) => font(s, w, { color: col });
const big = (s, col = '#fff', extra = {}) => font(s, 700, { color: col, ...shadow, ...extra });

// produto 3D apoiado na bancada (sombra de contato); k = entrada 0..1
const pw = (n, h) => h * SZ[n][0] / SZ[n][1];
const Prod = ({ n, cx, by, h, k = 1, rot = 0, sh = true, dy = 70, op = 1, glow = 0 }) => { if (k <= 0) return null; const w = pw(n, h), e = eo5(k);
  return <>
    {sh && <div style={{ position: 'absolute', left: cx - w * .44, top: by - 16, width: w * .88, height: 34, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(16,26,46,.32), rgba(16,26,46,0))', opacity: clamp(k * 1.5) * op }} />}
    <Img src={staticFile(`p/${n}.png`)} style={{ position: 'absolute', left: cx - w / 2, top: by - h, width: w, height: h, opacity: clamp(k * 2) * op, transformOrigin: '50% 100%', transform: `translateY(${(1 - e) * dy}px) scale(${.82 + .18 * backO(k)}) rotate(${rot * (1 - e)}deg)`, filter: `blur(${(1 - clamp(k * 1.7)) * 10}px) drop-shadow(0 18px 26px rgba(16,26,46,.16))${glow ? ` drop-shadow(0 0 ${30 * glow}px rgba(242,196,107,${.8 * glow}))` : ''}` }} />
  </>; };
// recorte de foto real (fundo removido), vista de cima, apoiado com sombra de contato
const RSZ = { kit_varanda_cut: [944, 1206], caixa_aberta_cut: [708, 941], caixa_tampa_cut: [700, 913], kit_toalhas_cut: [1022, 989], kit_banho_cut: [949, 955] };
const Real = ({ n, cx, by, h, k = 1, rot = 0, t = 0, glow = 0 }) => { if (k <= 0) return null; const w = h * RSZ[n][0] / RSZ[n][1], e = eo5(k);
  return <div style={{ position: 'absolute', left: cx - w / 2, top: by - h, width: w, height: h, opacity: clamp(k * 2), transformOrigin: '50% 100%', transform: `translateY(${(1 - e) * 80}px) scale(${.9 + .1 * e}) rotate(${rot * (.6 + .4 * e) + Math.sin(t * .6 + cx) * .3}deg)` }}>
    <div style={{ position: 'absolute', left: '-35%', right: '-35%', top: '-25%', bottom: '-25%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,236,205,.30), rgba(255,226,190,.10) 55%, rgba(255,226,190,0))' }} />
    <div style={{ position: 'absolute', left: '4%', right: '4%', bottom: -22, height: 50, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,0,.65), rgba(0,0,0,0))' }} />
    <Img src={staticFile(`real/${n}.png`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: `drop-shadow(0 0 1.5px rgba(255,240,220,.85)) drop-shadow(0 0 10px rgba(255,236,205,.35)) drop-shadow(0 26px 34px rgba(0,0,0,.55))${glow ? ` drop-shadow(0 0 ${36 * glow}px rgba(242,196,107,${.55 * glow}))` : ''}` }} />
  </div>; };
const Name = ({ t, t0, cx, top, children, col = C.navy, size = 34, sub }) => <Rise t={t} t0={t0} d={.5} dy={18}><div style={{ position: 'absolute', left: cx - 300, top, width: 600, textAlign: 'center', ...font(size, 700, { color: col }) }}>{children}{sub && <div style={{ marginTop: 6, ...font(size * .7, 600, { color: C.slate, letterSpacing: 0 }) }}>{sub}</div>}</div></Rise>;

// caixa aberta (navy, logo na tampa): itens entram por trás da parede da frente
const BoxOpen = ({ cx, by, w, children, k = 1 }) => { const s = w / SZ.caixa_aberta[0], h = SZ.caixa_aberta[1] * s; if (k <= 0) return null;
  const st = { position: 'absolute', left: cx - w / 2, top: by - h, width: w, height: h };
  return <div style={{ position: 'absolute', inset: 0, opacity: clamp(k * 2), transform: `translateY(${(1 - eo5(k)) * 60}px)` }}>
    <div style={{ position: 'absolute', left: cx - w * .44, top: by - 22, width: w * .88, height: 44, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(16,26,46,.35), rgba(16,26,46,0))' }} />
    <Img src={staticFile('p/caixa_aberta.png')} style={st} />{children}<Img src={staticFile('p/caixa_aberta_front.png')} style={st} /></div>; };
// interior da caixa em coordenadas de tela (imagem: x 210..760, borda da frente em y 412)
const boxIn = (cx, by, w) => { const s = w / SZ.caixa_aberta[0], top = by - SZ.caixa_aberta[1] * s; return { x0: cx - w / 2 + 210 * s, x1: cx - w / 2 + 760 * s, front: top + 412 * s, s }; };
// item cai de cima para dentro da caixa
const Drop = ({ t, t0, n, from, to, d = .75 }) => { const k = eio(pr(t, t0, d)); const [fx, fy, fh] = from, [tx, ty, th] = to;
  if (t < t0 - .5) return null;
  const pre = eo5(pr(t, t0 - .5, .45)), x = fx + (tx - fx) * k, y = fy + (ty - fy) * k - Math.sin(k * Math.PI) * 120, h = fh + (th - fh) * k;
  return <Prod n={n} cx={x} by={y} h={h} k={pre} sh={k < .05} rot={0} />; };

// ---------- cartões de capítulo ----------
const CSTART = { 1: CH[1], 2: CH[2], 3: CH[3], 4: W('s18', 'ai') - .35, 5: CH[5] };
const CEND = { 1: V.s06 - .2, 2: V.s11 - .25, 3: V.s15 - .25, 4: V.s19 - .25, 5: V.s25 - .25 };
const CARD_BG = { 1: 'hero/v2_varanda.mp4', 2: 'hero/v3_sofa.mp4', 3: 'hero/v4_toalha.mp4', 4: 'hero/v5_consultora.mp4', 5: 'hero/v6_embrulho.mp4' };
const CARD_TAG = { 1: 'KIT 1', 2: 'KIT 2', 3: 'KIT 3', 4: 'PRESENTE PERSONALIZADO', 5: 'O TOQUE FINAL' };
const CARD_TITLE = { 1: 'Chá na varanda', 2: 'Tarde no sofá', 3: 'Banho sem pressa', 4: 'Monte o seu', 5: 'Acabamento' };
function ChapterCard({ t, n }) {
  const a = CSTART[n], b = CEND[n], dur = b - a; const e1 = env(t, a - .05, b + .05, .25, .3); if (e1 <= 0) return null;
  const p = pr(t, a, dur), out = eio(pr(t, b - .35, .35)), sweep = eio(pr(t, a + .15, .9)), st = pr(t, a + .7, 1.3);
  const glyph = n <= 3 ? `0${n}` : n === 4 ? '+' : '✦', num = font(230, 700, { letterSpacing: 4 }), lw = 560 * eo(pr(t, a + .3, .8)) + 240 * eio(pr(t, a + 1.1, 1.3));
  return <AbsoluteFill style={{ opacity: e1, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: C.dark }} />
    <Clip src={CARD_BG[n]} from={a - .05} dur={dur + .15} blur={10} z0={1.2} z1={1.06} x0={-40} x1={40} />
    <AbsoluteFill style={{ background: 'radial-gradient(1200px 800px at 50% 45%, rgba(27,41,71,.55) 0%, rgba(10,16,32,.86) 78%)' }} />
    <AbsoluteFill style={{ transform: `scale(${1 + .08 * eio(p) + out * .3}) rotate(${(p - .5) * 1.2}deg)`, filter: `blur(${out * 10}px)` }}>
      <Glow y={460} r={680} a={.16 + .05 * Math.sin(t * 3.2)} /><Bokeh t={t * 1.5} n={22} a={.5} />
      <Label t={t} t0={a + .05} top={268} color={C.gold}>{CARD_TAG[n]}</Label>
      <Rise t={t} t0={a + .1} d={.8}><Center top={318} style={{ ...num, color: 'transparent', WebkitTextStroke: '3px rgba(255,255,255,.85)' }}>{glyph}</Center>
        <Center top={318} style={{ ...num, color: C.coral, clipPath: `inset(0 ${(1 - sweep) * 100}% 0 0)`, textShadow: '0 0 60px rgba(228,121,111,.45)' }}>{glyph}</Center></Rise>
      <div style={{ position: 'absolute', top: 618, left: 960 - lw / 2, width: lw, height: 3, borderRadius: 2, background: `linear-gradient(90deg, rgba(242,196,107,0), ${C.gold}, rgba(242,196,107,0))` }} />
      <Center top={650} style={font(100, 700, { color: '#fff' })}>{CARD_TITLE[n].split(' ').map((w, i) => { const k = eo5(pr(t, a + .35 + i * .14, .6));
        return <span key={i} style={{ display: 'inline-block', margin: '0 .12em', opacity: clamp(k * 1.3), transform: `translateY(${(1 - k) * 40}px)`, filter: `blur(${(1 - k) * 10}px)` }}>{w}</span>; })}</Center>
      {n === 5 && <Rise t={t} t0={W('s24', 'faz') - .15}><Center top={790} style={font(48, 600, { color: C.blush })}>faz parte da experiência.</Center></Rise>}
    </AbsoluteFill>
    {st > 0 && st < 1 && <div style={{ position: 'absolute', top: -300, left: -700 + 3400 * eio(st), width: 260, height: 1700, transform: 'rotate(20deg)', mixBlendMode: 'screen', background: 'linear-gradient(90deg, rgba(255,226,190,0), rgba(255,226,190,.22), rgba(255,226,190,0))' }} />}
  </AbsoluteFill>;
}

// cartão escrito à mão: os traços aparecem da esquerda para a direita, linha a linha
function Bilhete({ t, t0, cx, by, h, k }) { if (k <= 0) return null; const w = pw('cartao', h), e = eo5(k);
  const st = { position: 'absolute', left: 0, top: 0, width: w, height: h };
  return <div style={{ position: 'absolute', left: cx - w / 2, top: by - h, width: w, height: h, opacity: clamp(k * 2), transform: `translateY(${(1 - e) * 60}px) rotate(${-2 + 2 * e}deg)`, filter: 'drop-shadow(0 24px 34px rgba(16,26,46,.18))' }}>
    <Img src={staticFile('p/cartao_blank.png')} style={st} />
    {CARD_LINES.map((L, i) => { const r = eio(pr(t, t0 + i * .72, .66)); if (r <= 0) return null; const xr = L.x0 + (L.x1 - L.x0) * r;
      return <div key={i} style={{ ...st, clipPath: `polygon(${L.poly})` }}><div style={{ ...st, clipPath: `inset(0 ${100 - xr}% 0 0)` }}><Img src={staticFile('p/cartao.png')} style={st} /></div></div>; })}
  </div>; }

// ---------- 3D: o ícone Zissou ----------
function Env() { const { gl, scene } = useThree(); useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .9; }, [gl, scene]); return null; }
function buildIcon(shape) {
  const mat = new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .26, clearcoat: 1, clearcoatRoughness: .06, sheen: .4, sheenColor: '#ffc9bd' });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const ig = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 10, curveSegments: 24 }); ig.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(ig, mat)); icon.userData.w = 1.667 + .24; return icon;
}
const T_ICON = [V.s03 - .3, W('s03', 'e', 2) - .25];
function iconState(t) {
  const [a, b] = T_ICON;
  if (t > a - .1 && t < b + .1) { const k = backO(pr(t, a, 1.3)); return { x: 960, y: 270, w: 250 * k, ry: (1 - eo(pr(t, a, 1.9))) * Math.PI * 3 + Math.sin(t * 1.1) * .25, rx: .14, op: 1 - pr(t, b - .3, .3) }; }
  const e = END + .55; if (t > e) { const k = backO(pr(t, e, 1.1)); return { x: 960, y: 300, w: 230 * k, ry: (1 - eo(pr(t, e, 1.7))) * -Math.PI * 2 + Math.sin(t * 1.1) * .28, rx: .12, op: 1 }; }
  return null;
}
function Scene3D({ t, icon }) {
  const s2 = iconState(t);
  if (!s2 || s2.w < 2 || s2.op < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s2.x), wy(s2.y + Math.sin(t * 1.4) * 5), 0); icon.rotation.set(s2.rx || 0, s2.ry || 0, 0); icon.scale.setScalar(s2.w * U / icon.userData.w); icon.children[0].material.opacity = s2.op; icon.children[0].material.transparent = s2.op < 1; }
  return (<><Env /><ambientLight intensity={.35} /><directionalLight position={[3, 5, 8]} intensity={1.6} /><directionalLight position={[-7, 4, -6]} intensity={2.2} color="#FFB9AC" /><directionalLight position={[8, -3, -5]} intensity={1.2} color="#BFD0F0" /><primitive object={icon} /></>);
}

// ---------- janelas das cenas [entra, sai] ----------
const B = n => CEND[n] - .05;
const LB0 = V.s28 - 5.2; // mascote com as luzinhas (clipe de 15,4 s; o pulo cai no "bora")
const S = {
  A1: [0, V.s02 - .1], A2: [V.s02 - .12, V.s03 - .3], A3: [V.s03 - .32, T_ICON[1]], A4: [T_ICON[1] - .05, V.s04 - .3], A5: [V.s04 - .32, CSTART[1] + .1],
  B1: [B(1), V.s07 - .3], B2: [V.s07 - .32, V.s08 - .3], B3: [V.s08 - .32, V.s09 - .3], B4: [V.s09 - .32, CSTART[2] + .1],
  C1: [B(2), V.s12 - .3], C2: [V.s12 - .32, V.s13 - .3], C3: [V.s13 - .32, CSTART[3] + .1],
  D1: [B(3), V.s16 - .3], D2: [V.s16 - .32, V.s17 - .3], D3: [V.s17 - .32, CH[4] + .05],
  E0: [CH[4], CSTART[4] + .1], E1: [B(4), V.s20 - .3], E2: [V.s20 - .32, V.s21 - .3], E3: [V.s21 - .32, V.s22 - .3], E4: [V.s22 - .32, V.s23 - .3], E5: [V.s23 - .32, CSTART[5] + .1],
  F1: [B(5), W('s25', 'o', 2) - .3], F2: [W('s25', 'o', 2) - .32, V.s26 - .3], F3: [V.s26 - .32, LB0 + .1], G: [LB0, END + .45], H: [END + .35, D],
};
const LIGHT = ['A5', 'B1', 'B3', 'C1', 'D1', 'E2', 'E4', 'E5', 'F2'];
const CAM = { A2: 1, A5: -1, B1: 1, B3: -1, B4: 1, C1: -1, D1: 1, D3: -1, E1: 1, E2: -1, E4: 1, E5: -1, F2: 1, F3: -1, H: 1 };
export const SCENES = S;
// transições de cinema: como cada cena ENTRA (a anterior sai do mesmo jeito)
// push = zoom de passagem com desfoque · whip = chicote lateral com rastro · flash = estouro de luz quente · dip = respiro no preto
const TR = { A2: 'push', A3: 'flash', A4: 'whip', A5: 'push', B2: 'whip', B3: 'push', B4: 'flash', C2: 'whip', C3: 'push', D2: 'whip', D3: 'push', E0: 'dip',
  E2: 'push', E3: 'whip', E4: 'push', E5: 'whip', F2: 'push', F3: 'whip', G: 'dip', H: 'flash' };
const ORDER = Object.keys(S), NEXT = Object.fromEntries(ORDER.map((k, i) => [k, ORDER[i + 1]]));
const WDIR = Object.fromEntries(ORDER.filter(k => TR[k] === 'whip').map((k, i) => [k, i % 2 ? -1 : 1]));
const FLASHES = ORDER.filter(k => TR[k] === 'flash').map(k => S[k][0] + .06);
const PRE = .14, POST = .3; // a transição começa um pouco antes do corte e assenta logo depois
const HITS = [[W('s03', 'ritual'), 8], [W('s09', 'dez'), 8], [W('s22', 'dez'), 8], ...[1, 2, 3, 4, 5].map(n => [CSTART[n], 6]), ...FLASHES.map(x => [x, 5])];
function trStyle(t, k) {
  const [a, b] = S[k]; if (t < a - PRE || t > b + PRE) return null;
  const ti = TR[k] || 'push', to = TR[NEXT[k]] || 'push';
  const pi = pr(t, a - PRE, PRE + POST), po = pr(t, b - POST, PRE + POST);
  let op = 1, tf = '', bl = 0, hb = 0;
  if (pi < 1) {
    if (ti === 'push') { op = eio(pi * 1.4); tf += `scale(${1.22 - .22 * eo5(pi)}) `; bl += (1 - eo(pi)) * 16; }
    if (ti === 'whip') { const d = WDIR[k]; op = clamp(pi * 3); tf += `translateX(${d * 900 * (1 - eo5(pi))}px) `; hb += (1 - eo(pi)) * 70; }
    if (ti === 'flash') { op = clamp((pi - .3) * 4); tf += `scale(${1.08 - .08 * eo5(pi)}) `; }
    if (ti === 'dip') { op = eio(clamp((pi - .45) * 1.8)); tf += `scale(${1.05 - .05 * eo(pi)}) `; }
  }
  if (po > 0) {
    if (to === 'push') { tf += `scale(${1 + .3 * eio(po)}) `; bl += eio(po) * 18; op *= 1 - clamp((po - .55) * 2.2); }
    if (to === 'whip') { const d = WDIR[NEXT[k]]; tf += `translateX(${-d * 900 * eio(po)}px) `; hb += eio(po) * 70; op *= 1 - clamp((po - .7) * 3); }
    if (to === 'flash') { tf += `scale(${1 + .06 * eio(po)}) `; op *= 1 - clamp((po - .55) * 4); }
    if (to === 'dip') { op *= 1 - eio(clamp(po * 1.8)); tf += `scale(${1 + .04 * po}) `; }
  }
  return { op, tf, bl, hb };
}

const Main = () => {
  const frame = useCurrentFrame(); const t = frame / 30;
  const [icon, setIcon] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    setIcon(buildIcon(await (await fetch(staticFile('icon_shape.json'))).json())); continueRender(handle);
  })(); }, [handle]);
  if (!icon) return null;
  const e = Object.fromEntries(Object.entries(S).map(([k, [a, b]]) => [k, env(t, a, b, .3, .3)]));
  const shake = (() => { for (const [t0, amp] of HITS) { const k = t - t0; if (k >= 0 && k < .5) { const a = amp * Math.exp(-k * 8); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px)`; } } return ''; })();
  const cam = k => CAM[k] ? camT(t, S[k][0], S[k][1], CAM[k]) : undefined;
  const Lr = (k, children) => { const s2 = trStyle(t, k); if (!s2 || s2.op <= .001) return null; const id = `wb_${k}`;
    const filt = [s2.hb > .5 ? `url(#${id})` : '', s2.bl > .3 ? `blur(${s2.bl.toFixed(1)}px)` : ''].join(' ').trim() || 'none';
    return <AbsoluteFill style={{ opacity: s2.op, transform: `${s2.tf}${cam(k) || ''}`, filter: filt, overflow: 'hidden' }}>
      {s2.hb > .5 && <svg width="0" height="0" style={{ position: 'absolute' }}><filter id={id} x="-20%" y="0" width="140%" height="100%"><feGaussianBlur stdDeviation={`${s2.hb.toFixed(1)} 0`} /></filter></svg>}
      {LIGHT.includes(k) && <Light t={t} />}{children}</AbsoluteFill>; };
  const at = (l, w, n) => W(l, w, n);

  // B3: os três itens do Chá na varanda entram na caixa M
  const bx = { cx: 960, by: 1010, w: 900 }, bi = boxIn(bx.cx, bx.by, bx.w);
  // E4: duas peças na mesma caixa
  const ex = { cx: 700, by: 975, w: 720 }, ei = boxIn(ex.cx, ex.by, ex.w);
  // E2: peça de conforto que muda conforme a fala
  const comfort = t < at('s20', 'roupao') - .05 ? 'siena' : t < at('s20', 'toalha') - .05 ? 'roupao' : 'toalhas';
  const comfortAt = { siena: at('s20', 'manta'), roupao: at('s20', 'roupao'), toalhas: at('s20', 'toalha') }[comfort];
  const comfortName = { siena: 'Manta', roupao: 'Roupão', toalhas: 'Toalha' }[comfort];
  const aroma = t < at('s20', 'aroma') - .05 ? 'kitchas' : 'spray';
  const aromaAt = aroma === 'kitchas' ? at('s20', 'cha') : at('s20', 'aroma');
  // E5: faixa da caixa grátis em destaque
  const tierAt = [at('s23', 'pe'), at('s23', 'eme'), at('s23', 'ge')], tierOff = at('s23', 'abaixo') - .2;
  const tier = t >= tierOff ? -1 : t >= tierAt[2] - .1 ? 2 : t >= tierAt[1] - .1 ? 1 : t >= tierAt[0] - .1 ? 0 : -1;

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: shake }}>

      {/* A1 · aquele presente que mostra que alguém pensou em você */}
      {Lr('A1', <>
        <Clip src="hero/v1_caixa.mp4" from={0} dur={S.A1[1]} z0={1.02} z1={1.12} />
        <Bottom a={.82} h={560} />
        <Rise t={t} t0={V.s01 - .1} t1={at('s01', 'que', 3) - .25}><Center top={690} style={big(58, 'rgba(255,255,255,.9)')}>Sabe aquele presente que mostra</Center></Rise>
        <Rise t={t} t0={at('s01', 'alguem') - .25} t1={at('s01', 'que', 3) - .25}><Center top={775} style={big(86)}>que alguém realmente <K t={t} at={at('s01', 'pensou')} to={C.blush}>pensou</K> em você?</Center></Rise>
        <Rise t={t} t0={at('s01', 'que', 3) - .15}><Center top={700} style={big(64, 'rgba(255,255,255,.92)')}>Que tem a ver com</Center></Rise>
        {[['seu jeito', 'jeito', 560], ['sua casa', 'casa', 960], ['seus momentos', 'momentos', 1360]].map(([s2, w, x], i) =>
          <Pill key={w} k={pr(t, at('s01', w) - .12, .4)} bg={i === 2 ? C.coral : 'rgba(255,255,255,.14)'} border="2px solid rgba(255,255,255,.35)" size={40} style={{ position: 'absolute', top: 800, left: x - 300, width: 600, textAlign: 'center' }}>{s2}</Pill>)}
        <Letterbox k={eo(pr(t, .2, .8))} />
      </>)}

      {/* A2 · a sensação que queremos entregar neste Natal */}
      {Lr('A2', <Dark t={t} bokeh={.8}>
        <Glow y={430} r={520} a={.3} />
        {[['caixa_tampa_cut', 730, -4, 0], ['caixa_aberta_cut', 1190, 4, .25]].map(([n, cx, rot, dl]) => <Real key={n} n={n} cx={cx} by={600} h={480} rot={rot} t={t} k={pr(t, S.A2[0] + .05 + dl, .8)} />)}
        <Rise t={t} t0={V.s02 - .05}><Center top={670} style={big(76)}>É essa sensação que queremos</Center></Rise>
        <Rise t={t} t0={at('s02', 'entregar') - .2}><Center top={770} style={big(92)}>entregar neste <K t={t} at={at('s02', 'natal')} to={C.gold}>Natal.</K></Center></Rise>
        <Sparks t={t} t0={at('s02', 'natal')} cx={960} cy={420} n={60} spread={460} />
      </Dark>)}

      {/* A3 · a campanha: Presentes que viram ritual (ícone 3D) */}
      {Lr('A3', <Dark t={t} bokeh={.6}>
        <Glow y={300} r={520} a={.22} col="228,121,111" />
        <Label t={t} t0={at('s03', 'campanha') - .15} top={470} color={C.gold}>NOSSA CAMPANHA DE NATAL</Label>
        {(() => { const words = [['Presentes', 'presentes'], ['que', 'que'], ['viram', 'viram']];
          return <Center top={540} style={font(150, 700, { color: '#fff' })}>{words.map(([w, k2]) => { const k = eo5(pr(t, at('s03', k2) - .1, .5));
            return <span key={w} style={{ display: 'inline-block', margin: '0 .14em', opacity: clamp(k * 1.3), transform: `translateY(${(1 - k) * 40}px)`, filter: `blur(${(1 - k) * 10}px)` }}>{w}</span>; })}</Center>; })()}
        {(() => { const a = at('s03', 'ritual') - .08, k = eo(pr(t, a, 1.4)); return t > a && <Center top={705} style={{ ...font(190, 700, { color: C.coral, textShadow: '0 0 70px rgba(228,121,111,.5)' }), letterSpacing: -4 + 22 * k, opacity: clamp(k * 3) }}>ritual.</Center>; })()}
        <Sparks t={t} t0={at('s03', 'ritual')} cx={960} cy={800} n={80} spread={700} />
      </Dark>)}

      {/* A4 · o papel de vocês (loja decorada) */}
      {Lr('A4', <>
        <Clip src="hero/v7_loja.mp4" from={S.A4[0]} dur={S.A4[1] - S.A4[0]} z0={1.02} z1={1.08} />
        <Grade a={.42} /><Bottom a={.8} h={540} />
        <Rise t={t} t0={at('s03', 'papel') - .2}><Center top={640} style={font(30, 600, { color: C.gold, letterSpacing: 14, ...shadow })}>O PAPEL DE VOCÊS</Center></Rise>
        <Rise t={t} t0={at('s03', 'ajudar') - .2}><Center top={700} style={big(74)}>ajudar cada cliente a encontrar</Center></Rise>
        <Rise t={t} t0={at('s03', 'presente') - .2}><Center top={795} style={big(74)}>o presente que <K t={t} at={at('s03', 'combina')} to={C.blush}>combina</K> com quem vai receber.</Center></Rise>
        <Letterbox />
      </>)}

      {/* A5 · três kits + monte o seu */}
      {Lr('A5', <>
        <Rise t={t} t0={V.s04 - .05}><Center top={90} style={navy(76)}>Três sugestões de <span style={{ color: C.coral }}>kits</span></Center></Rise>
        <Rise t={t} t0={at('s04', 'opcao') - .2}><Center top={180} style={navy(40, C.slate, 600)}>e a opção de montar uma combinação personalizada</Center></Rise>
        {[[285, 'Chá na varanda', at('s04', 'tres') + .1, [['roupao', 225, 330, 250], ['caneca', 345, 360, 150]]],
          [735, 'Tarde no sofá', at('s04', 'tres') + .35, [['lille', 210, 300, 170], ['siena', 300, 370, 170]]],
          [1185, 'Banho sem pressa', at('s04', 'tres') + .6, [['toalhas', 275, 360, 260]]],
          [1635, 'Monte o seu', at('s04', 'montar') - .1, null]].map(([cx, name, t0, items], i) => { const k = pr(t, t0, .55); if (k <= 0) return null;
          const custom = !items;
          return <div key={i} style={{ position: 'absolute', left: cx - 200, top: 300, width: 400, height: 560, transform: `translateY(${(1 - eo5(k)) * 70}px) scale(${.9 + .1 * backO(k)})`, opacity: clamp(k * 2) }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 36, background: custom ? 'rgba(255,255,255,.35)' : '#fff', border: custom ? `3px dashed ${C.coral}` : 'none', boxShadow: custom ? 'none' : '0 30px 70px rgba(16,26,46,.12)' }} />
            {items ? items.map(([n, x, by, h]) => <Prod key={n} n={n} cx={x - 200 + 200} by={by} h={h} sh={false} />) : <>
              <div style={{ position: 'absolute', left: 200 - 85, top: 130, width: 170, height: 170, borderRadius: 85, background: C.coral, boxShadow: '0 20px 50px rgba(228,121,111,.4)', ...font(130, 700, { color: '#fff', lineHeight: '160px', textAlign: 'center', letterSpacing: 0 }) }}>+</div></>}
            <div style={{ position: 'absolute', left: 0, top: 400, width: 400, textAlign: 'center', ...font(22, 600, { color: custom ? C.coral : C.gold, letterSpacing: 8 }) }}>{custom ? 'PERSONALIZADO' : `KIT ${i + 1}`}</div>
            <div style={{ position: 'absolute', left: 0, top: 440, width: 400, textAlign: 'center', ...font(40, 700, { color: C.navy }) }}>{name}</div>
          </div>; })}
        <Rise t={t} t0={at('s04', 'vamos') - .15}><Center top={920} style={navy(52, C.coral)}>Vamos conhecer?</Center></Rise>
      </>)}

      <ChapterCard t={t} n={1} />

      {/* B1 · o kit Chá na varanda, item a item */}
      {Lr('B1', <>
        <Label t={t} t0={S.B1[0] + .05} top={110} color={C.coral}>CHÁ NA VARANDA · O KIT</Label>
        <Prod n="roupao" cx={470} by={760} h={430} k={pr(t, at('s06', 'roupao') - .15, .6)} rot={-6} />
        <Prod n="caneca" cx={960} by={760} h={290} k={pr(t, at('s06', 'caneca') - .15, .6)} rot={5} />
        <Prod n="kitchas" cx={1450} by={760} h={330} k={pr(t, at('s06', 'kit') - .15, .6)} rot={-4} />
        <Name t={t} t0={at('s06', 'roupao')} cx={470} top={800}>Roupão Grid</Name>
        <Name t={t} t0={at('s06', 'caneca')} cx={960} top={800}>Caneca London</Name>
        <Name t={t} t0={at('s06', 'kit')} cx={1450} top={800} sub="de chás Zissou">Kit degustação</Name>
      </>)}

      {/* B2 · imaginem: vestir o roupão, preparar um chá */}
      {Lr('B2', <>
        <Clip src="hero/v2_varanda.mp4" from={S.B2[0]} dur={S.B2[1] - S.B2[0]} z0={1.03} z1={1.12} />
        <Bottom a={.8} />
        <Rise t={t} t0={V.s07 - .1}><Center top={665} style={font(32, 600, { color: C.gold, letterSpacing: 14, ...shadow })}>IMAGINEM</Center></Rise>
        <Rise t={t} t0={at('s07', 'vestir') - .2} t1={at('s07', 'preparar') - .3}><Center top={730} style={big(84)}>vestir um roupão <K t={t} at={at('s07', 'confortavel')} to={C.blush}>confortável,</K></Center></Rise>
        <Rise t={t} t0={at('s07', 'preparar') - .2} t1={at('s07', 'aproveitar') - .3}><Center top={730} style={big(84)}>preparar um <K t={t} at={at('s07', 'cha')} to={C.blush}>chá</K></Center></Rise>
        <Rise t={t} t0={at('s07', 'aproveitar') - .2}><Center top={730} style={big(70)}>e aproveitar alguns <K t={t} at={at('s07', 'minutos')} to={C.blush}>minutos</K></Center></Rise>
        <Rise t={t} t0={at('s07', 'antes') - .2}><Center top={820} style={big(56, 'rgba(255,255,255,.9)')}>antes de começar o dia.</Center></Rise>
        <Letterbox />
      </>)}

      {/* B3 · os itens entram na caixa M */}
      {Lr('B3', <>
        <Rise t={t} t0={V.s08 - .05}><Center top={90} style={navy(64)}>Para quem gosta de uma <K t={t} at={at('s08', 'manha')} base={C.navy}>manhã tranquila</K></Center></Rise>
        <Rise t={t} t0={at('s08', 'ou') - .2}><Center top={175} style={navy(52, C.slate)}>ou está precisando dessa <K t={t} at={at('s08', 'pausa')} base={C.slate}>pausa.</K></Center></Rise>
        <BoxOpen cx={bx.cx} by={bx.by} w={bx.w} k={pr(t, S.B3[0], .6)}>
          <Drop t={t} t0={V.s08 + .1} n="roupao" from={[470, 700, 300]} to={[bi.x0 + 120, bi.front + 50, 310]} />
          <Drop t={t} t0={V.s08 + .65} n="kitchas" from={[1450, 700, 230]} to={[bi.x1 - 90, bi.front + 48, 215]} />
          <Drop t={t} t0={V.s08 + 1.2} n="caneca" from={[960, 640, 200]} to={[(bi.x0 + bi.x1) / 2 + 45, bi.front + 52, 190]} />
        </BoxOpen>
        <Pill k={pr(t, V.s08 + 2.0, .45)} bg={C.navy} size={34} style={{ position: 'absolute', top: 520, left: 1400, width: 400, textAlign: 'center' }}>CAIXA M</Pill>
      </>)}

      {/* B4 · a oferta: 10% de desconto · caixa M grátis */}
      {Lr('B4', <Dark t={t} bokeh={.75}>
        <Glow y={420} r={560} a={.28} />
        <Label t={t} t0={V.s09 - .05} top={110} color={C.gold}>NESSE KIT, O CLIENTE TEM</Label>
        <Real n="kit_varanda_cut" cx={960} by={655} h={485} rot={-2} t={t} k={pr(t, V.s09 - .1, .7)} glow={.35} />
        <Pill k={pr(t, at('s09', 'dez') - .1, .45)} size={64} style={{ position: 'absolute', top: 690, left: 160, width: 760, textAlign: 'center' }}>10% de desconto</Pill>
        {t > at('s09', 'dez') - .1 && <Center top={712} style={{ ...font(64, 700, { color: C.gold }), opacity: eo(pr(t, at('s09', 'caixa') - .2, .3)) }}>·</Center>}
        <Pill k={pr(t, at('s09', 'caixa') - .1, .45)} bg="#fff" fg={C.navy} size={64} style={{ position: 'absolute', top: 690, left: 1000, width: 760, textAlign: 'center' }}>Caixa M grátis</Pill>
        <Sparks t={t} t0={at('s09', 'dez')} cx={540} cy={740} n={60} spread={420} />
        <Sparks t={t} t0={at('s09', 'eme')} cx={1380} cy={740} n={60} spread={420} />
      </Dark>)}

      <ChapterCard t={t} n={2} />

      {/* C1 · leva as duas mantas, ganha spray, chá e caixa G */}
      {Lr('C1', <>
        <Rise t={t} t0={S.C1[0] + .05}><div style={{ position: 'absolute', left: 120, top: 120, width: 760, textAlign: 'center' }}><span style={{ display: 'inline-block', padding: '14px 40px', borderRadius: 100, background: C.navy, ...font(34, 700, { color: '#fff', letterSpacing: 6 }) }}>LEVA</span></div></Rise>
        <Rise t={t} t0={at('s11', 'ganha') - .15}><div style={{ position: 'absolute', left: 1000, top: 120, width: 800, textAlign: 'center' }}><span style={{ display: 'inline-block', padding: '14px 40px', borderRadius: 100, background: C.coral, ...font(34, 700, { color: '#fff', letterSpacing: 6 }) }}>GANHA</span></div></Rise>
        <div style={{ position: 'absolute', left: 959, top: 150, width: 2, height: 760, background: 'linear-gradient(180deg, rgba(90,113,150,0), rgba(90,113,150,.35), rgba(90,113,150,0))', opacity: eo(pr(t, at('s11', 'ganha') - .3, .5)) }} />
        <Prod n="siena" cx={350} by={700} h={270} k={pr(t, at('s11', 'siena') - .15, .6)} rot={-5} />
        <Prod n="lille" cx={650} by={720} h={270} k={pr(t, at('s11', 'lile') - .15, .6)} rot={5} />
        <Prod n="spray" cx={1130} by={720} h={330} k={pr(t, at('s11', 'sprei') - .2, .6)} rot={-5} />
        <Prod n="pausar" cx={1380} by={720} h={250} k={pr(t, at('s11', 'pausar') - .15, .6)} rot={5} />
        <Prod n="caixa_G" cx={1640} by={720} h={260} k={pr(t, at('s11', 'ge') - .2, .6)} rot={-4} />
        <Name t={t} t0={at('s11', 'lile')} cx={500} top={790} size={40}>Manta Siena + Manta Lile</Name>
        <Name t={t} t0={at('s11', 'ge')} cx={1400} top={790} size={40}>Home spray + Chá Pausar + Caixa G</Name>
      </>)}

      {/* C2 · para quem ama uma casa aconchegante */}
      {Lr('C2', <>
        <Clip src="hero/v3_sofa.mp4" from={S.C2[0]} dur={S.C2[1] - S.C2[0]} z0={1.03} z1={1.11} />
        <Grade a={.35} /><Bottom a={.8} h={600} />
        <Rise t={t} t0={V.s12 - .05}><Center top={610} style={big(64)}>O presente para quem ama</Center></Rise>
        {[['uma casa aconchegante', 'casa', 470], ['uma boa série', 'serie', 960], ['uma tarde com um livro', 'tarde', 1450]].map(([s2, w, x], i) =>
          <Pill key={w} k={pr(t, at('s12', w) - .15, .45)} bg={i === 1 ? C.coral : 'rgba(255,255,255,.16)'} border="2px solid rgba(255,255,255,.4)" size={38} style={{ position: 'absolute', top: 735, left: x - 300, width: 600, textAlign: 'center' }}>{s2}</Pill>)}
        <Letterbox />
      </>)}

      {/* C3 · abram as mantas: as duas texturas */}
      {Lr('C3', <AbsoluteFill style={{ background: C.cream }}>
        {[['siena', 0, 'Manta Siena', -1], ['lille', 960, 'Manta Lile', 1]].map(([n, x, name, dir], i) => { const k = eio(pr(t, S.C3[0] + i * .25, .8)), z = 1 + .14 * pr(t, S.C3[0], S.C3[1] - S.C3[0]), w = 3000;
          return <div key={n} style={{ position: 'absolute', left: x, top: 0, width: 960, height: 1080, overflow: 'hidden', clipPath: `inset(${(1 - k) * 50}% 0 ${(1 - k) * 50}% 0)` }}>
            <Img src={staticFile(`prod/${n}.png`)} style={{ position: 'absolute', left: 480 - w / 2, top: 540 - w * 1520 / 2688 / 2, width: w, transform: `scale(${z}) translateX(${dir * 30 * pr(t, S.C3[0], 5)}px)` }} />
            <div style={{ position: 'absolute', left: 0, bottom: 0, width: 960, height: 300, background: 'linear-gradient(180deg, rgba(10,16,32,0), rgba(10,16,32,.55))' }} />
            <Rise t={t} t0={at('s13', 'sentir') - .1}><div style={{ position: 'absolute', left: 0, top: 920, width: 960, textAlign: 'center', ...font(40, 700, { color: '#fff', ...shadow }) }}>{name}</div></Rise></div>; })}
        <div style={{ position: 'absolute', left: 958, top: 0, width: 4, height: 1080, background: '#fff', opacity: eo(pr(t, S.C3[0] + .3, .5)) }} />
        <Top a={.7} h={420} />
        <Rise t={t} t0={at('s13', 'abram') - .2}><Center top={90} style={big(84)}>Abram as mantas</Center></Rise>
        <Rise t={t} t0={at('s13', 'deixem') - .2}><Center top={195} style={big(52, 'rgba(255,255,255,.92)')}>e deixem o cliente sentir as duas <K t={t} at={at('s13', 'texturas')} to={C.blush}>texturas.</K></Center></Rise>
        <Pill k={pr(t, at('s13', 'texturas') + .3, .45)} bg={C.navy} size={30} style={{ position: 'absolute', top: 300, left: 0, width: 1920, textAlign: 'center' }}>Kit com brindes, sem os 10% adicionais</Pill>
      </AbsoluteFill>)}

      <ChapterCard t={t} n={3} />

      {/* D1 · leva o jogo de toalhas, ganha spray e caixa G */}
      {Lr('D1', <>
        <Rise t={t} t0={S.D1[0] + .05}><div style={{ position: 'absolute', left: 120, top: 120, width: 760, textAlign: 'center' }}><span style={{ display: 'inline-block', padding: '14px 40px', borderRadius: 100, background: C.navy, ...font(34, 700, { color: '#fff', letterSpacing: 6 }) }}>LEVA</span></div></Rise>
        <Rise t={t} t0={at('s15', 'ganha') - .15}><div style={{ position: 'absolute', left: 1000, top: 120, width: 800, textAlign: 'center' }}><span style={{ display: 'inline-block', padding: '14px 40px', borderRadius: 100, background: C.coral, ...font(34, 700, { color: '#fff', letterSpacing: 6 }) }}>GANHA</span></div></Rise>
        <div style={{ position: 'absolute', left: 959, top: 150, width: 2, height: 760, background: 'linear-gradient(180deg, rgba(90,113,150,0), rgba(90,113,150,.35), rgba(90,113,150,0))', opacity: eo(pr(t, at('s15', 'ganha') - .3, .5)) }} />
        <Prod n="toalhas" cx={500} by={730} h={400} k={pr(t, at('s15', 'toalhas') - .2, .6)} rot={-4} />
        <Prod n="spray" cx={1240} by={730} h={340} k={pr(t, at('s15', 'sprei') - .2, .6)} rot={-5} />
        <Prod n="caixa_G" cx={1560} by={730} h={280} k={pr(t, at('s15', 'ge') - .2, .6)} rot={4} />
        <Name t={t} t0={at('s15', 'toalhas')} cx={500} top={790} size={40}>Jogo de toalhas Zissou</Name>
        <Name t={t} t0={at('s15', 'ge')} cx={1400} top={790} size={40}>Home spray + Caixa G</Name>
      </>)}

      {/* D2 · o fim do dia vira um momento de cuidado */}
      {Lr('D2', <>
        <Clip src="hero/v4_toalha.mp4" from={S.D2[0]} dur={S.D2[1] - S.D2[0]} z0={1.02} z1={1.1} />
        <Grade a={.4} /><Bottom a={.82} h={600} />
        <Rise t={t} t0={at('s16', 'transformar') - .25} t1={at('s16', 'um', 2) - .3}><Center top={640} style={big(70, 'rgba(255,255,255,.92)')}>Transformar o fim do dia</Center></Rise>
        <Rise t={t} t0={at('s16', 'em') - .2} t1={at('s16', 'um', 2) - .3}><Center top={740} style={big(92)}>em um momento de <K t={t} at={at('s16', 'cuidado')} to={C.blush}>cuidado.</K></Center></Rise>
        {[['banho tranquilo', 'banho', 470], ['toalha macia', 'toalha', 960], ['ambiente acolhedor', 'ambiente', 1450]].map(([s2, w, x], i) =>
          <Pill key={w} k={pr(t, at('s16', w) - .15, .45)} bg={i === 1 ? C.coral : 'rgba(255,255,255,.16)'} border="2px solid rgba(255,255,255,.4)" size={44} style={{ position: 'absolute', top: 735, left: x - 300, width: 600, textAlign: 'center' }}>{s2}</Pill>)}
        <Letterbox />
      </>)}

      {/* D3 · regra importante: kits com brinde não somam os 10% */}
      {Lr('D3', <Dark t={t} bokeh={.4}>
        <Rise t={t} t0={V.s17 - .05}><Center top={150} style={font(32, 600, { color: C.gold, letterSpacing: 14 })}>⚠  REGRA IMPORTANTE</Center></Rise>
        <Pill k={pr(t, at('s17', 'tarde') - .1, .45)} bg="rgba(255,255,255,.1)" border="2px solid rgba(255,255,255,.35)" size={46} style={{ position: 'absolute', top: 240, left: 250, width: 700, textAlign: 'center' }}>Tarde no sofá</Pill>
        <Pill k={pr(t, at('s17', 'banho') - .1, .45)} bg="rgba(255,255,255,.1)" border="2px solid rgba(255,255,255,.35)" size={46} style={{ position: 'absolute', top: 240, left: 970, width: 700, textAlign: 'center' }}>Banho sem pressa</Pill>
        <Rise t={t} t0={at('s17', 'ja') - .2}><Center top={400} style={font(72, 700, { color: '#fff' })}>já têm <span style={{ color: C.gold }}>brindes</span></Center></Rise>
        {[760, 960, 1160].map((x, i) => <Prod key={i} n={['spray', 'pausar', 'caixa_G'][i]} cx={x} by={640} h={[150, 120, 120][i]} k={pr(t, at('s17', 'brindes') - .1 + i * .12, .5)} sh={false} />)}
        <Rise t={t} t0={at('s17', 'nao') - .2}><Center top={700} style={font(46, 600, { color: C.blush })}>por isso, não recebem os</Center></Rise>
        <Rise t={t} t0={at('s17', 'dez') - .2}><Center top={770} style={font(120, 700, { color: '#fff' })}>10% adicionais</Center></Rise>
        <Strike t={t} t0={at('s17', 'adicionais') + .25} top={836} w={940} />
        <Real n="caixa_aberta_cut" cx={275} by={890} h={420} rot={-3} t={t} k={pr(t, at('s17', 'tarde') - .15, .6)} />
        <Real n="kit_banho_cut" cx={1645} by={880} h={360} rot={3} t={t} k={pr(t, at('s17', 'banho') - .15, .6)} />
      </Dark>)}

      {/* E0 · e se o cliente quiser escolher? */}
      {Lr('E0', <Dark t={t} bokeh={.5}>
        <Rise t={t} t0={V.s18 - .05}><Center top={380} style={font(80, 700, { color: 'rgba(255,255,255,.88)' })}>E se o cliente quiser</Center></Rise>
        <Rise t={t} t0={at('s18', 'escolher') - .2}><Center top={490} style={font(120, 700, { color: '#fff' })}><K t={t} at={at('s18', 'escolher')} to={C.coral}>escolher</K> os produtos?</Center></Rise>
      </Dark>)}

      <ChapterCard t={t} n={4} />

      {/* E1 · a pergunta: quem você quer presentear? */}
      {Lr('E1', <>
        <Clip src="hero/v7_loja.mp4" from={S.E1[0]} dur={S.E1[1] - S.E1[0]} start={1} blur={12} z0={1.15} z1={1.05} />
        <AbsoluteFill style={{ background: 'radial-gradient(1200px 800px at 50% 50%, rgba(10,16,32,.62), rgba(10,16,32,.88))' }} />
        <Label t={t} t0={V.s19 - .05} top={200} color={C.gold}>COMECEM COM UMA PERGUNTA SIMPLES</Label>
        <Rise t={t} t0={at('s19', 'quem') - .3}><Center top={250} style={font(170, 700, { color: C.coral, lineHeight: .9 })}>“</Center></Rise>
        <Rise t={t} t0={at('s19', 'quem') - .2}><Center top={410} style={font(116, 700, { color: '#fff' })}>Quem você quer <K t={t} at={at('s19', 'presentear')} to={C.blush}>presentear?</K></Center></Rise>
        <Rise t={t} t0={at('s19', 'e') - .2}><Center top={600} style={font(66, 700, { color: 'rgba(255,255,255,.9)' })}>E o que essa pessoa gosta de</Center></Rise>
        <Rise t={t} t0={at('s19', 'fazer') - .2}><Center top={690} style={font(66, 700, { color: 'rgba(255,255,255,.9)' })}>fazer para <K t={t} at={at('s19', 'relaxar')} to={C.blush}>relaxar?</K></Center></Rise>
      </>)}

      {/* E2 · a fórmula: peça de conforto + chá ou aroma */}
      {Lr('E2', <>
        <Rise t={t} t0={V.s20 - .05}><Center top={90} style={navy(64)}>Uma peça de <span style={{ color: C.coral }}>conforto</span></Center></Rise>
        <Rise t={t} t0={at('s20', 'completem') - .2}><Center top={172} style={navy(52, C.slate)}>+ um chá ou aroma</Center></Rise>
        <div style={{ position: 'absolute', left: 560 - 300, top: 270, width: 600, height: 560, borderRadius: 40, background: 'rgba(255,255,255,.55)', border: '2px solid rgba(255,255,255,.9)', opacity: eo(pr(t, S.E2[0] + .1, .5)) }} />
        <div style={{ position: 'absolute', left: 1360 - 300, top: 270, width: 600, height: 560, borderRadius: 40, background: 'rgba(255,255,255,.55)', border: `2px ${t > at('s20', 'completem') - .2 ? 'solid' : 'dashed'} ${t > at('s20', 'completem') - .2 ? 'rgba(255,255,255,.9)' : 'rgba(228,121,111,.6)'}`, opacity: eo(pr(t, S.E2[0] + .2, .5)) }} />
        {t > at('s20', 'manta') - .2 && <Prod key={comfort} n={comfort} cx={560} by={720} h={comfort === 'roupao' ? 400 : 330} k={pr(t, comfortAt - .15, .4)} dy={40} />}
        {t > at('s20', 'manta') - .2 && <div style={{ position: 'absolute', left: 260, top: 750, width: 600, textAlign: 'center', ...font(42, 700, { color: C.navy }) }}>{comfortName}</div>}
        <Rise t={t} t0={at('s20', 'e', 1) - .15}><div style={{ position: 'absolute', left: 900, top: 470, width: 120, textAlign: 'center', ...font(120, 700, { color: C.coral }) }}>+</div></Rise>
        {t > at('s20', 'cha') - .2 && <Prod key={aroma} n={aroma} cx={1360} by={720} h={aroma === 'spray' ? 380 : 300} k={pr(t, aromaAt - .15, .4)} dy={40} />}
        {t > at('s20', 'cha') - .2 && <div style={{ position: 'absolute', left: 1060, top: 750, width: 600, textAlign: 'center', ...font(42, 700, { color: C.navy }) }}>{aroma === 'spray' ? 'Aroma' : 'Chá'}</div>}
        {t < at('s20', 'manta') - .2 && <Rise t={t} t0={at('s20', 'peca') - .2}><div style={{ position: 'absolute', left: 260, top: 520, width: 600, textAlign: 'center', ...font(30, 600, { color: C.slate, letterSpacing: 6 }) }}>MANTA · ROUPÃO · TOALHA</div></Rise>}
      </>)}

      {/* E3 · exemplo: manta + chá (consultora na loja) */}
      {Lr('E3', <>
        <Clip src="hero/v5_consultora.mp4" from={S.E3[0]} dur={S.E3[1] - S.E3[0]} z0={1.02} z1={1.1} />
        <Bottom a={.82} h={560} />
        <Rise t={t} t0={V.s21 - .1}><Center top={660} style={font(32, 600, { color: C.gold, letterSpacing: 14, ...shadow })}>POR EXEMPLO</Center></Rise>
        <Rise t={t} t0={at('s21', 'uma') - .2}><Center top={715} style={big(100)}>uma <K t={t} at={at('s21', 'manta')} to={C.blush}>manta</K> + um <K t={t} at={at('s21', 'cha')} to={C.blush}>chá</K></Center></Rise>
        <Rise t={t} t0={at('s21', 'para') - .2}><Center top={840} style={big(52, 'rgba(255,255,255,.92)')}>para quem adora descansar no sofá.</Center></Rise>
        <Letterbox />
      </>)}

      {/* E4 · duas ou mais peças Zissou na mesma caixa = 10% */}
      {Lr('E4', <>
        <BoxOpen cx={ex.cx} by={ex.by} w={ex.w} k={pr(t, S.E4[0], .6)}>
          <Drop t={t} t0={at('s22', 'duas') - .1} n="siena" from={[ex.cx - 160, 380, 200]} to={[ei.x0 + 110, ei.front + 40, 200]} />
          <Drop t={t} t0={at('s22', 'pecas') - .1} n="roupao" from={[ex.cx + 160, 380, 230]} to={[ei.x1 - 100, ei.front + 42, 230]} />
        </BoxOpen>
        {(() => { const k = backO(pr(t, at('s22', 'duas') - .05, .45)); return k > 0 && <div style={{ position: 'absolute', left: 1180, top: 130, width: 620, textAlign: 'center', transform: `scale(${k})` }}>
          <div style={font(200, 700, { color: C.coral, lineHeight: 1 })}>2+</div>
          <div style={{ marginTop: 6, ...font(50, 700, { color: C.navy }) }}>peças Zissou</div>
          <div style={{ marginTop: 6, ...font(40, 600, { color: C.slate }) }}>na mesma caixa</div></div>; })()}
        <Rise t={t} t0={at('s22', 'presente') - .2}><div style={{ position: 'absolute', left: 1180, top: 560, width: 620, textAlign: 'center', ...font(36, 600, { color: C.slate }) }}>presente personalizado</div></Rise>
        <Pill k={pr(t, at('s22', 'dez') - .1, .45)} size={52} style={{ position: 'absolute', top: 630, left: 1090, width: 800, textAlign: 'center', whiteSpace: 'nowrap' }}>10% de desconto</Pill>
        <Sparks t={t} t0={at('s22', 'dez')} cx={1490} cy={690} n={60} spread={380} />
      </>)}

      {/* E5 · a caixa grátis por faixa de valor (P, M, G) */}
      {Lr('E5', <>
        <Rise t={t} t0={V.s23 - .05}><Center top={80} style={navy(60)}>A caixa <span style={{ color: C.coral }}>gratuita</span> depende do</Center></Rise>
        <Rise t={t} t0={at('s23', 'valor') - .2}><Center top={155} style={navy(46, C.slate, 600)}>valor pago em produtos Zissou</Center></Rise>
        {[['P', 'caixa_P', 'R$ 500', 'quinhentos', 470, 190], ['M', 'caixa_M', 'R$ 750', 'setecentos', 960, 250], ['G', 'caixa_G', 'R$ 1.100', 'mil', 1450, 310]].map(([L, n, price, pw2, cx, h], i) => {
          const k = pr(t, V.s23 + .2 + i * .25, .6), on = tier === i, dim = tier >= 0 && !on ? .4 : 1, hk = on ? eo(pr(t, tierAt[i] - .1, .3)) : 0;
          return <div key={L} style={{ position: 'absolute', inset: 0, opacity: dim, transition: 'none' }}>
            <div style={{ position: 'absolute', left: cx, top: 620, transform: `translate(-50%, -100%) scale(${1 + .08 * hk})`, transformOrigin: '50% 100%' }} />
            <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${1 + .0 * hk})` }}>
              <Prod n={n} cx={cx} by={640} h={h * (1 + .08 * hk)} k={k} glow={hk * .8} />
            </div>
            {k > 0 && <div style={{ position: 'absolute', left: cx - 200, top: 690, width: 400, height: 250, borderRadius: 32, background: on ? C.navy : '#fff', boxShadow: on ? '0 30px 70px rgba(22,35,63,.35)' : '0 24px 60px rgba(16,26,46,.1)', border: on ? `3px solid ${C.gold}` : '3px solid transparent', transform: `translateY(${(1 - eo5(k)) * 50}px) scale(${1 + .06 * hk})`, opacity: clamp(k * 2), textAlign: 'center', boxSizing: 'border-box', paddingTop: 26 }}>
              <div style={font(84, 700, { color: on ? C.gold : C.coral, lineHeight: 1 })}>{L}</div>
              <div style={{ marginTop: 14, ...font(28, 600, { color: on ? 'rgba(255,255,255,.75)' : C.slate, letterSpacing: 2 }) }}>a partir de</div>
              <div style={{ marginTop: 4, ...font(56, 700, { color: on ? '#fff' : C.navy }), opacity: clamp(pr(t, at('s23', pw2) - .25, .3) * 1.5 + (t > at('s23', pw2) ? 1 : 0)) }}>{price}</div>
            </div>}
          </div>; })}
        <Pill k={pr(t, at('s23', 'abaixo') - .1, .45)} bg={C.coral} size={34} style={{ position: 'absolute', top: 975, left: 0, width: 1920, textAlign: 'center' }}>Abaixo dessas faixas, a caixa é cobrada.</Pill>
      </>)}

      <ChapterCard t={t} n={5} />

      {/* F1 · embrulho com cuidado (a tampa com o logo fecha a caixa) */}
      {Lr('F1', <>
        <Clip src="hero/v6_embrulho.mp4" from={S.F1[0]} dur={S.F1[1] - S.F1[0]} start={.4} z0={1.02} z1={1.08} />
        <Bottom a={.8} h={500} />
        <Rise t={t} t0={at('s25', 'embrulho') - .3} t1={at('s25', 'escrevam') - .3}><Center top={760} style={big(88)}>Embrulho com <K t={t} at={at('s25', 'cuidado')} to={C.blush}>cuidado.</K></Center></Rise>
        <Rise t={t} t0={at('s25', 'escrevam') - .2}><Center top={760} style={big(88)}>Mensagem escrita <K t={t} at={at('s25', 'mao')} to={C.blush}>à mão.</K></Center></Rise>
        <Letterbox />
      </>)}

      {/* F2 · o cartão explica a combinação (escrita animada) */}
      {Lr('F2', <>
        <Rise t={t} t0={S.F2[0] + .05}><Center top={80} style={font(30, 600, { color: C.coral, letterSpacing: 12 })}>NO PRESENTE PERSONALIZADO</Center></Rise>
        <Rise t={t} t0={at('s25', 'cartao') - .2}><Center top={135} style={navy(60)}>o cartão explica, em <K t={t} at={at('s25', 'poucas')} base={C.navy}>poucas linhas,</K></Center></Rise>
        <Rise t={t} t0={at('s25', 'como') - .2}><Center top={215} style={navy(52, C.slate)}>como aproveitar aquela <K t={t} at={at('s25', 'combinacao')} base={C.slate}>combinação.</K></Center></Rise>
        <Bilhete t={t} t0={at('s25', 'explica')} cx={960} by={960} h={640} k={pr(t, S.F2[0] + .1, .7)} />
      </>)}

      {/* F3 · escutem, apresentem, ajudem a imaginar */}
      {Lr('F3', <Dark t={t} bokeh={.7}>
        <Glow y={820} r={420} a={.25} />
        <Punch t={t} t0={V.s26 - .06} top={130} style={font(76, 700, { color: '#fff' })}>Escutem o cliente.</Punch>
        <Punch t={t} t0={at('s26', 'apresentem') - .06} top={240} style={font(76, 700, { color: '#fff' })}>Apresentem os produtos.</Punch>
        <Punch t={t} t0={at('s26', 'ajudem') - .06} top={350} style={font(76, 700, { color: C.blush })}>Ajudem a imaginar</Punch>
        <Rise t={t} t0={at('s26', 'quem') - .2}><Center top={460} style={font(64, 700, { color: '#fff' })}>quem vai abrir aquela <K t={t} at={at('s26', 'caixa')} to={C.gold}>caixa.</K></Center></Rise>
        <Real n="kit_toalhas_cut" cx={960} by={945} h={370} rot={-2} t={t} k={pr(t, at('s26', 'abrir') - .15, .7)} glow={.4} />
      </Dark>)}

      {/* G · o mascote enrolado nas luzinhas de Natal (momento especial) */}
      {Lr('G', <AbsoluteFill>
        <AbsoluteFill style={{ background: `radial-gradient(1200px 760px at 50% 40%, #22345A 0%, ${C.dark} 80%)` }} />
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 760 }}><Bokeh t={t} n={34} a={.75} h={720} /></div>
        <div style={{ position: 'absolute', left: 0, top: 700, width: 1920, height: 380, background: 'linear-gradient(180deg, #17233F 0%, #0E1628 100%)' }} />
        <div style={{ position: 'absolute', left: 0, top: 699, width: 1920, height: 2, background: 'linear-gradient(90deg, rgba(255,226,190,0), rgba(255,226,190,.35), rgba(255,226,190,0))' }} />
        <Glow y={520} r={520} a={.18} />
        <Sequence from={Math.round(LB0 * 30)} layout="none"><AbsoluteFill><OffthreadVideo src={staticFile('lb/lb_natal_alpha.webm')} transparent muted /></AbsoluteFill></Sequence>
        <Rise t={t} t0={V.s27 - .1} t1={V.s28 - .35}><Center top={855} style={big(56, 'rgba(255,255,255,.92)')}>O presente fica mais especial quando</Center></Rise>
        <Rise t={t} t0={at('s27', 'cada') - .2} t1={V.s28 - .35}><Center top={935} style={big(60)}>cada detalhe faz <K t={t} at={at('s27', 'sentido')} to={C.gold}>sentido</K> para quem recebe.</Center></Rise>
        {(() => { const k = backO(pr(t, V.s28 - .06, .45)); return k > 0 && <Center top={840} style={{ transform: `scale(${k})`, ...font(88, 700, { color: '#fff', ...shadow }) }}>Bora levar esse <span style={{ color: C.gold }}>cuidado</span></Center>; })()}
        <Rise t={t} t0={at('s28', 'para') - .15}><Center top={945} style={big(60, C.blush)}>para cada atendimento!</Center></Rise>
        <Sparks t={t} t0={V.s28} cx={960} cy={420} n={90} spread={720} />
      </AbsoluteFill>)}

      {/* H · cartão final */}
      {Lr('H', <Dark t={t} bokeh={.7}><Glow y={300} r={520} a={.2} col="228,121,111" />
        <Rise t={t} t0={END + 1.2} d={.9}><Center top={470} style={font(110, 700, { color: '#fff' })}>Presentes que viram <span style={{ color: C.coral }}>ritual</span></Center></Rise>
        <Rise t={t} t0={END + 1.8} d={.9}><div style={{ position: 'absolute', left: 960 - 160, top: 650, width: 320 }}><Img src={staticFile('logo.png')} style={{ width: 320 }} /></div></Rise>
        <Label t={t} t0={END + 2.3} top={790} color={C.gold}>NATAL 2026 · TIME DE VENDAS ZISSOU</Label>
      </Dark>)}

      {/* luz quente nos cortes */}
      {[[S.A4[0], 1], [S.B2[0], -1], [S.C2[0], 1], [S.D2[0], -1], [S.E3[0], 1], [S.F1[0], -1], [S.G[0], 1]].map(([t0, s2], i) => <Leak key={i} t={t} t0={t0} side={s2} />)}
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: shake }}>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} icon={icon} />
        </ThreeCanvas>
      </AbsoluteFill>
      {[T_ICON[0] + .9, W('s03', 'ritual'), END + .6].map((t0, i) => <Flare key={'fl' + i} t={t} t0={t0} y={i === 0 ? 270 : i === 1 ? 800 : 300} />)}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,.2) 100%)', pointerEvents: 'none' }} />
      {FLASHES.map((t0, i) => { const a = Math.exp(-Math.pow((t - t0) / .11, 2)); return a > .01 && <AbsoluteFill key={'fx' + i} style={{ background: 'radial-gradient(1400px 900px at 50% 50%, #FFF6E8 0%, #FFD9A8 60%, #F2A86B 100%)', mixBlendMode: 'screen', opacity: a * .95, pointerEvents: 'none' }} />; })}
      {FLASHES.map((t0, i) => <Flare key={'ff' + i} t={t} t0={t0} y={540} />)}
      <Grain frame={frame} />
      <Bars k={eo(pr(t, .1, .9))} />
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(1 - eo(pr(t, 0, .8)), eio(pr(t, D - 1.2, 1.2))), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

export const Filme = () => <AbsoluteFill style={{ background: '#000' }}><Audio src={staticFile('mix.wav')} /><Main /></AbsoluteFill>;
export const FilmeMudo = () => <AbsoluteFill style={{ background: '#000' }}><Main /></AbsoluteFill>;
