import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import F from './film.json';
import DAILY0 from './daily.json';

// Reunião mensal Zissou · Dezembro 2026 · filme de cinema (timeline em src/film.json, gerada por scripts/cues.py)
const C = { coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', blush: '#FFD3CC', slate: '#5A7196', slateL: '#E3E9F3', navy: '#293C4D', ink: '#141B26', bg: '#F7F5F2', dark: '#0E131C', dark2: '#1B2638', gold: '#F2B45A' };
const V = F.vo, CH = Object.fromEntries(F.chapters.map(c => [c.n, c.t])), CARD = 3.0;
const SH = CH[5] - 209.25; // tudo depois do bloco de aniversariantes anda junto
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const W = (line, w, n = 1) => { let k = 0; for (const x of F.words) if (x.line === line && x.w === w && ++k === n) return x.t; throw new Error('word ' + line + ' ' + w); };
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;
const font = (size, w = 700, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, letterSpacing: -size * .02, lineHeight: 1.06, ...extra });
const env = (t, a, b, fi = .4, fo = .4) => (t < a - .01 || t > b + .01) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));
const pad = n => String(n).padStart(2, '0');
const thou = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const shadow = { textShadow: '0 6px 34px rgba(0,0,0,.5)' };
const GB = s => s.replace('broll/', 'broll_g/'); // todas as cenas com a mesma cor de cinema (scripts/grade.sh)
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
// palavra-chave que acende no exato momento em que é falada
const K = ({ t, at, base = '#ffffff', to = C.coral, children }) => { const k = eo(pr(t, at - .06, .2)), pop = Math.exp(-Math.pow((t - at - .1) * 5.5, 2));
  return <span style={{ display: 'inline-block', color: mix(base, to, k), transform: `translateY(${-9 * pop}px) scale(${1 + .04 * pop})`, textShadow: `0 0 ${34 * pop}px rgba(228,121,111,${.75 * pop}), 0 6px 34px rgba(0,0,0,.35)` }}>{children}</span>; };
// câmera viva nas telas gráficas: aproximação lenta com leve giro em perspectiva (o centro nunca sai do lugar)
const camT = (t, a, b, dir = 1) => { const p = pr(t, a, b - a); return `perspective(2400px) rotateY(${(.5 - p) * 2.6 * dir}deg) rotateX(${(p - .5) * 1.2}deg) scale(${1.0 + .05 * eio(p)})`; };
// tempo do movimento ambiente (bokeh, poeira, pulsos): os aniversariantes de novembro acrescentaram 16 s ao filme;
// nesse trecho o movimento vai e volta, e depois segue igual ao de antes (o resto do filme casa quadro a quadro)
const DRIFT_A = F.vo.r39m - .1, NOV_S = 16;
const drift = t => t < DRIFT_A ? t : t < DRIFT_A + NOV_S ? DRIFT_A + 4 * Math.sin(Math.PI * (t - DRIFT_A) / NOV_S) : t - NOV_S;
const Orbs = ({ t }) => <>{Array.from({ length: 9 }, (_, i) => { const r = 140 + (i * 67) % 180, x = (i * 389) % 1920 + Math.sin(t * .13 + i) * 90, y = (i * 211) % 1080 + Math.cos(t * .11 + i * 2) * 60;
  return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', filter: 'blur(40px)', background: i % 3 ? 'rgba(228,121,111,.065)' : 'rgba(90,113,150,.07)' }} />; })}</>;
const PEOPLE = ['lucas', 'margarida', 'luzia', 'silvia', 'alex', 'bernardo', 'camila', 'cecilia', 'daiani', 'tatiane', 'yasmin'];

// ---------- building blocks ----------
const Rise = ({ t, t0, t1 = 1e9, children, style, d = .7, dy = 34 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .4));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.25) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 14}px)`, filter: `blur(${(1 - k) * 12 + ko * 6}px)` }}>{children}</div>;
};
const Center = ({ top, children, style }) => <div style={{ position: 'absolute', top, left: 0, width: 1920, textAlign: 'center', ...style }}>{children}</div>;
// punchy single word (hard in, scale settle)
const Punch = ({ t, t0, t1, top, children, style }) => { const k = eo5(pr(t, t0, .28)), ko = t1 ? eio(pr(t, t1, .15)) : 0; if (k <= 0 || ko >= 1) return null;
  return <Center top={top} style={{ opacity: k * (1 - ko), transform: `scale(${1.22 - .22 * k + .035 * pr(t, t0, 1.6)})`, ...style }}>{children}</Center>; };
const ClipInner = ({ src, rate, dur, blur = 0, z0 = 1.04, z1 = 1.13, x0 = 0, x1 = 0 }) => { const f = useCurrentFrame(), k = f / (dur * 30);
  return <AbsoluteFill style={{ overflow: 'hidden' }}><OffthreadVideo src={staticFile(GB(src))} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z0 + (z1 - z0) * k}) translateX(${x0 + (x1 - x0) * k}px)`, filter: blur ? `blur(${blur}px)` : 'none' }} /></AbsoluteFill>; };
// b-roll: from/dur in seconds; start = seconds into the source clip; rate auto-fits a 5 s source unless given
const Clip = ({ src, from, dur, rate, start = 0, srcDur = 5.0, ...p }) => { const r = rate ?? Math.min(1, (srcDur - start - .05) / dur);
  return <Sequence from={Math.round(from * 30)} durationInFrames={Math.max(1, Math.round(dur * 30))} layout="none"><ClipInnerStart src={src} rate={r} dur={dur} start={start} {...p} /></Sequence>; };
const ClipInnerStart = ({ start, ...p }) => { const f = useCurrentFrame(), k = f / (p.dur * 30);
  return <AbsoluteFill style={{ overflow: 'hidden' }}><OffthreadVideo src={staticFile(GB(p.src))} startFrom={Math.round(start * 30)} playbackRate={p.rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${(p.z0 ?? 1.04) + ((p.z1 ?? 1.13) - (p.z0 ?? 1.04)) * k}) translateX(${(p.x0 ?? 0) + ((p.x1 ?? 0) - (p.x0 ?? 0)) * k}px)`, filter: p.blur ? `blur(${p.blur}px)` : 'none' }} /></AbsoluteFill>; };
const Still = ({ src, t, a, b, z0 = 1.02, z1 = 1.14, x0 = 0, x1 = 0, y0 = 0, y1 = 0, blur = 0, fit = 'cover' }) => { if (t < a - .05 || t > b + .05) return null; const k = pr(t, a, b - a);
  return <AbsoluteFill style={{ overflow: 'hidden' }}><Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: fit, transform: `scale(${z0 + (z1 - z0) * k}) translate(${x0 + (x1 - x0) * k}px, ${y0 + (y1 - y0) * k}px)`, filter: blur ? `blur(${blur}px)` : 'none' }} /></AbsoluteFill>; };
const Grade = ({ a = .5 }) => <AbsoluteFill style={{ background: `radial-gradient(1300px 820px at 50% 50%, rgba(14,19,28,${a * .7}) 0%, rgba(14,19,28,${a}) 72%)` }} />;
const Letterbox = ({ k = 1 }) => k <= 0 ? null : <><div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 110 * k, background: '#05070B' }} /><div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: 110 * k, background: '#05070B' }} /></>;
const Leak = ({ t, t0, side = 1 }) => { const k = pr(t, t0 - .35, 1.0); if (k <= 0 || k >= 1) return null; const a = Math.sin(k * Math.PI);
  return <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen', opacity: a * .85, background: `radial-gradient(900px 700px at ${side > 0 ? 100 - k * 60 : k * 60}% 40%, rgba(255,170,120,.85), rgba(228,121,111,.35) 40%, rgba(228,121,111,0) 70%)` }} />; };
const Burst = ({ t, t0, cx = 960, cy = 520, n = 100 }) => { const k = t - t0; if (k < 0 || k > 2.6) return null; const cols = [C.coral, C.slate, C.blush, C.gold, '#fff'];
  return <>{Array.from({ length: n }, (_, i) => { const a = (i * 137.5) * Math.PI / 180, sp = 700 + (i * 71 % 700);
    const x = cx + Math.cos(a) * sp * (1 - Math.exp(-k * 3)), y = cy - Math.sin(a) * sp * (1 - Math.exp(-k * 3)) * .62 + 240 * k * k;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: i % 3 ? 18 : 10, height: i % 3 ? 8 : 10, borderRadius: i % 3 ? 2 : 5, background: cols[i % 5], opacity: clamp(1.6 - k * .65), transform: `rotate(${k * 400 + i * 33}deg)` }} />; })}</>; };
const Rays = ({ t, t0, cx, cy, k0 = 1, col = '228,121,111' }) => { const k = eo(pr(t, t0, .6)) * k0; if (k <= 0) return null;
  return <div style={{ position: 'absolute', left: cx - 1100, top: cy - 1100, width: 2200, height: 2200, borderRadius: '50%', opacity: .5 * k, transform: `rotate(${(t - t0) * 9}deg) scale(${.6 + .4 * k})`, background: `repeating-conic-gradient(from 0deg, rgba(${col},.22) 0deg 6deg, rgba(${col},0) 6deg 18deg)`, WebkitMaskImage: 'radial-gradient(closest-side, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 100%)' }} />; };
const Pill = ({ k, children, bg = C.coral, fg = '#fff', size = 40, style }) => k <= 0 ? null :
  <div style={{ ...style, transform: `scale(${backO(k)})` }}><span style={{ display: 'inline-block', padding: `${size * .45}px ${size * .95}px`, borderRadius: 100, background: bg, boxShadow: '0 18px 50px rgba(20,27,38,.18)', ...font(size, 700, { color: fg, letterSpacing: 1 }) }}>{children}</span></div>;
const Confetti = ({ t, t0, n = 60 }) => { const k = t - t0; if (k < 0) return null; const cols = [C.coral, C.slate, C.gold, C.blush, C.navy];
  return <>{Array.from({ length: n }, (_, i) => { const sp = 120 + (i * 37) % 160, x = (i * 173) % 1920 + Math.sin(k * 1.5 + i) * 40, y = -40 + ((k * sp + (i * 97) % 1100) % 1140);
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: i % 3 ? 16 : 9, height: i % 3 ? 7 : 9, borderRadius: i % 3 ? 2 : 5, background: cols[i % 5], opacity: clamp(k * 2) * .85, transform: `rotate(${k * 200 + i * 41}deg)` }} />; })}</>; };
const Flare = ({ t, t0, y = 520, col = '255,214,196' }) => { const k = pr(t, t0 - .04, .9); if (k <= 0 || k >= 1) return null; const a = (1 - k) * (1 - k), w = 600 + 1700 * eo(k);
  return <div style={{ position: 'absolute', left: 960 - w / 2, top: y - 60, width: w, height: 120, mixBlendMode: 'screen', pointerEvents: 'none', opacity: a }}>
    <div style={{ position: 'absolute', left: 0, top: 57, width: w, height: 6, borderRadius: 3, background: `linear-gradient(90deg, rgba(${col},0), rgba(255,255,255,1) 50%, rgba(${col},0))` }} />
    <div style={{ position: 'absolute', left: w * .15, top: 30, width: w * .7, height: 60, background: `radial-gradient(closest-side, rgba(${col},.55), rgba(${col},0))` }} /></div>; };
const Grain = ({ frame }) => <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .16, overflow: 'hidden' }}>
  <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140, imageRendering: 'auto' }} /></AbsoluteFill>;
const Glow = ({ x = 960, y = 540, r = 600, a = .26, col = '228,121,111' }) => <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(${col},${a}), rgba(${col},0))` }} />;
const Dust = ({ t, n = 46, a = 1 }) => <>{Array.from({ length: n }, (_, i) => { const ang = i * 2.39996, r = 120 + (i * 53) % 760 + t * (14 + i % 7 * 5) % 300;
  return <div key={i} style={{ position: 'absolute', left: 960 + Math.cos(ang) * r * 1.5, top: 540 + Math.sin(ang) * r * .75, width: 2 + i % 4, height: 2 + i % 4, borderRadius: '50%', background: i % 3 ? 'rgba(255,200,185,.55)' : 'rgba(255,255,255,.5)', opacity: a * (.5 + .5 * Math.sin(t * 1.3 + i)) }} />; })}</>;
const Dark = ({ children, a = 1 }) => <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 50% 45%, ${C.dark2} 0%, ${C.dark} 75%)`, opacity: a }}>{children}</AbsoluteFill>;
const Face = ({ name, x, y, s, k }) => k <= 0 ? null : <div style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: '50%', overflow: 'hidden', border: '4px solid rgba(255,255,255,.9)', boxShadow: '0 14px 40px rgba(0,0,0,.35)', opacity: clamp(k * 1.4), transform: `scale(${.7 + .3 * backO(k)})` }}>
  <Img src={staticFile(`fotos/${name}_sq.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>;
// faces on an ellipse around the centre: the middle stays clear for the words
const FaceRing = ({ t, t0, rx = 830, ry = 395, s = 150, drift = 1 }) => <>{PEOPLE.map((n, i) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / PEOPLE.length + t * .02 * drift;
  return <Face key={n} name={n} x={960 + Math.cos(ang) * rx} y={540 + Math.sin(ang) * ry} s={s} k={pr(t, t0 + i * .07, .6)} />; })}</>;
const FaceRow = ({ t, t0, y = 820, s = 120, gap = 22 }) => { const w = PEOPLE.length * s + (PEOPLE.length - 1) * gap;
  return <>{PEOPLE.map((n, i) => <Face key={n} name={n} x={960 - w / 2 + s / 2 + i * (s + gap)} y={y + Math.sin(t * 1.2 + i) * 5} s={s} k={pr(t, t0 + i * .06, .55)} />)}</>; };
const Label = ({ t, t0, t1, top, children, color = C.coral }) => <Rise t={t} t0={t0} t1={t1}><Center top={top} style={font(30, 600, { color, letterSpacing: 16 })}>{children}</Center></Rise>;

// cartão de capítulo vivo do começo ao fim: imagem do capítulo desfocada em movimento, aproximação contínua, título palavra por palavra e feixe de luz
const CARD_BG = { 1: ['broll/maos_time.mp4', 5], 2: ['broll/h4_black.mp4', 5], 3: ['broll/inauguracao.mp4', 5], 4: ['broll/natal_loja.mp4', 6], 5: ['broll/h1_amanhecer.mp4', 5] };
function ChapterCard({ t, n, title }) {
  const a = CH[n], b = a + CARD; const e1 = env(t, a - .05, b + .05, .3, .35); if (e1 <= 0) return null;
  const p = pr(t, a, CARD), z = 1 + .1 * eio(p), out = eio(pr(t, b - .4, .4)), sweep = eio(pr(t, a + .25, 1.1)), st = pr(t, a + 1.0, 1.4);
  const num = { ...font(270, 700, { letterSpacing: 4 }) }, lw = 660 * eo(pr(t, a + .4, .9)) + 260 * eio(pr(t, a + 1.3, 1.7));
  return <AbsoluteFill style={{ opacity: e1, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: C.dark }} />
    <Clip src={CARD_BG[n][0]} from={a - .05} dur={CARD + .15} srcDur={CARD_BG[n][1]} blur={9} z0={1.2} z1={1.05} x0={-40} x1={40} />
    <AbsoluteFill style={{ background: 'radial-gradient(1200px 800px at 50% 45%, rgba(27,38,56,.6) 0%, rgba(14,19,28,.88) 78%)' }} />
    <AbsoluteFill style={{ transform: `scale(${z + out * .35}) rotate(${(p - .5) * 1.4}deg)`, filter: `blur(${out * 10}px)` }}>
      <Glow y={470} r={700} a={.2 + .06 * Math.sin(drift(t) * 3.2)} /><Dust t={drift(t) * 2.4} a={.8} />
      <Label t={t} t0={a + .1} top={290}>CAPÍTULO</Label>
      <Rise t={t} t0={a + .15} d={.9}><Center top={335} style={{ ...num, color: 'transparent', WebkitTextStroke: '3px rgba(255,255,255,.85)' }}>{pad(n)}</Center>
        <Center top={335} style={{ ...num, color: C.coral, clipPath: `inset(0 ${(1 - sweep) * 100}% 0 0)`, textShadow: '0 0 60px rgba(228,121,111,.45)' }}>{pad(n)}</Center></Rise>
      <div style={{ position: 'absolute', top: 655, left: 960 - lw / 2, width: lw, height: 3, borderRadius: 2, background: `linear-gradient(90deg, rgba(228,121,111,0), ${C.coral}, rgba(228,121,111,0))` }} />
      <Center top={690} style={font(88, 700, { color: '#fff' })}>{title.split(' ').map((w, i) => { const k = eo5(pr(t, a + .5 + i * .16, .7));
        return <span key={i} style={{ display: 'inline-block', marginRight: '.24em', opacity: clamp(k * 1.3), transform: `translateY(${(1 - k) * 40}px)`, filter: `blur(${(1 - k) * 10}px)` }}>{w}</span>; })}</Center>
    </AbsoluteFill>
    {st > 0 && st < 1 && <div style={{ position: 'absolute', top: -300, left: -700 + 3400 * eio(st), width: 260, height: 1700, transform: 'rotate(20deg)', mixBlendMode: 'screen', background: 'linear-gradient(90deg, rgba(255,220,200,0), rgba(255,220,200,.22), rgba(255,220,200,0))' }} />}
  </AbsoluteFill>;
}

function DailyChart({ t, t0, t1, DAILY }) {
  const X0 = 300, X1 = 1620, Y0 = 860, Y1 = 470, max = 500000;
  const pts = DAILY.map((v, i) => [X0 + (X1 - X0) * i / 29, Y0 - (Y0 - Y1) * v / max]);
  const k = eio(pr(t, t0, t1 - t0)), n = k * 29, iN = Math.floor(n), fr = n - iN;
  const vis = pts.slice(0, iN + 1); if (iN < 29) { const a = pts[iN], b = pts[iN + 1]; vis.push([a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr]); }
  const line = vis.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const head = vis[vis.length - 1];
  return <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.coral} stopOpacity=".3" /><stop offset="1" stopColor={C.coral} stopOpacity="0" /></linearGradient></defs>
    <path d={line + ` L ${head[0]} ${Y0} L ${X0} ${Y0} Z`} fill="url(#ar)" /><path d={line} fill="none" stroke={C.coral} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={head[0]} cy={head[1]} r="12" fill={C.coral} /><circle cx={head[0]} cy={head[1]} r={22 + 8 * Math.sin(t * 6)} fill={C.coral} opacity=".25" />
  </svg>;
}

// ---------- 3D ----------
function Env() { const { gl, scene } = useThree(); useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .9; }, [gl, scene]); return null; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function buildModels(shape, fnt) {
  const M = { coral: new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .26, clearcoat: 1, clearcoatRoughness: .06, sheen: .4, sheenColor: '#ffc9bd' }), coralSide: new THREE.MeshPhysicalMaterial({ color: '#B9483F', roughness: .32, clearcoat: .8 }),
    white: new THREE.MeshPhysicalMaterial({ color: '#FBFAF8', roughness: .32, clearcoat: .6, clearcoatRoughness: .2 }), navy: new THREE.MeshPhysicalMaterial({ color: C.navy, roughness: .3, clearcoat: .9 }) };
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const ig = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 10, curveSegments: 24 }); ig.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(ig, M.coral)); icon.userData.w = 1.667 + .24;
  const geo = new TextGeometry('5,5', { font: fnt, size: 1, depth: .3, curveSegments: 12, bevelEnabled: true, bevelThickness: .03, bevelSize: .018, bevelSegments: 4 });
  geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -(bb.max.z + bb.min.z) / 2);
  const num = new THREE.Group(); num.add(new THREE.Mesh(geo, [M.coral, M.coralSide])); num.userData.h = bb.max.y - bb.min.y;
  const cal = new THREE.Group();
  cal.add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.35, .34, 4, .1), M.white));
  const hdr = new THREE.Mesh(new RoundedBoxGeometry(2.2, .64, .36, 4, .1), M.coral); hdr.position.set(0, .86, .01); cal.add(hdr);
  for (const x of [-.55, .55]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.16, .05, 14, 32), M.navy); r.position.set(x, 1.19, 0); cal.add(r); }
  const ct = canvasTex(512, 512, x => { x.fillStyle = '#fff'; x.font = '700 64px Zona'; x.textAlign = 'center'; x.fillText('DEZ', 256, 96); x.fillStyle = C.navy; x.font = '700 280px Zona'; x.fillText('1', 256, 405); });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshBasicMaterial({ map: ct, transparent: true })); pl.position.z = .18; cal.add(pl); cal.userData.w = 2.3;
  return { icon, num, cal };
}
function states(t) {
  const st = {};
  if (t < 7.8) { const k = eo(pr(t, .35, 2.2)), push = eio(pr(t, 6.75, 1.0));
    st.icon = { x: 960, y: 360 - 40 * (1 - k), w: (40 + 380 * backO(pr(t, .35, 2.2))) * (1 + push * 7), ry: (1 - eo(pr(t, .35, 2.7))) * Math.PI * 3 + Math.sin(t * 1.1) * .25, rx: .15 + (1 - k) * .5, op: 1 - pr(t, 7.35, .35) }; }
  { const a = V.r27 - .2, b = CH[4] + .1; if (t > a && t < b) { const k = backO(pr(t, a, 1.0)), up = eo(pr(t, a, 3)), ko = eio(pr(t, b - .5, .45));
    st.icon = { x: 960, y: 330 - 50 * up, w: 300 * k * (1 + .12 * up) * (1 - ko), ry: (1 - eo(pr(t, a, 1.5))) * Math.PI * 2 + Math.sin(t) * .3, rx: .12 }; } }
  { const a = F.end + 14.0; if (t > a) { const k = backO(pr(t, a, 1.1)); st.icon = { x: 960, y: 360, w: 270 * k, ry: (1 - eo(pr(t, a, 1.7))) * -Math.PI * 2 + Math.sin(drift(t) * 1.1) * .28, rx: .12 }; } }
  { const a = W('r10', 'cinco') - .05, b = V.r13 - .2; if (t > a && t < b) { const k = pr(t, a, .55), ko = eio(pr(t, b - .45, .4));
    st.num = { x: 1010, y: 390, h: 290 * (.86 + .14 * backO(k)) * (1 + .1 * Math.exp(-Math.pow((t - a - .1) * 6, 2))) * (1 - ko * .3), zk: Math.max(.02, backO(k)), ry: (1 - eo(pr(t, a, 1.4))) * .5 * Math.cos((t - a) * 3) - .12 + Math.sin(t) * .05, op: 1 - ko }; } }
  { const a = V.r39 - .25, b = V.r39m - .2; if (t > a && t < b) { const k = backO(pr(t, a, .8)), ko = eio(pr(t, b - .45, .4));
    st.cal = { x: 960, y: 285, w: 230 * k * (1 - ko), ry: -.3 + .25 * Math.sin(t * .9) + (1 - eo(pr(t, a, 1.2))) * 2, rx: .08 }; } }
  // corte casado: o ícone entra girando e vira o "5,5"
  { const c = W('r10', 'cinco'), a = c - .62; if (t > a && t < c + .16) { const kin = backO(pr(t, a, .4)), kout = eio(pr(t, c - .12, .26));
    st.icon = { x: 1010, y: 390, w: 320 * kin * (1 - kout), ry: (t - a) * 15, rx: .1 }; } }
  return st;
}
function Scene3D({ t, models }) {
  const st = states(t);
  const place = (obj, s2) => { if (!s2 || s2.w < 2 || (s2.op ?? 1) < .02) { obj.visible = false; return; } obj.visible = true; obj.position.set(wx(s2.x), wy(s2.y + Math.sin(t * 1.4) * 5), 0); obj.rotation.set(s2.rx || 0, s2.ry || 0, 0); obj.scale.setScalar(s2.w * U / obj.userData.w); };
  place(models.icon, st.icon); place(models.cal, st.cal);
  if (st.num && st.num.op > .02) { const n = models.num, s2 = st.num, sc = s2.h * U / n.userData.h; n.visible = true; n.position.set(wx(s2.x), wy(s2.y), 0); n.rotation.set(.05, s2.ry, 0); n.scale.set(sc, sc, sc * s2.zk); } else models.num.visible = false;
  return (<><Env /><ambientLight intensity={.35} /><directionalLight position={[3, 5, 8]} intensity={1.6} /><directionalLight position={[-7, 4, -6]} intensity={2.2} color="#FFB9AC" /><directionalLight position={[8, -3, -5]} intensity={1.2} color="#BFD0F0" />
    <primitive object={models.icon} /><primitive object={models.num} /><primitive object={models.cal} /></>);
}

// scene windows [in, out]; whip cuts listed separately
const HOLD1 = F.rec, HOLD2 = F.dez; // HOLD1: ponto do recorde (abertura de impacto); HOLD2: corte seco para "DEZEMBRO CHEGOU!"
const S = {
  O: [0, 7.8], A1: [10.75, 20.0], A2: [19.9, 23.75], A3: [23.65, 30.3], A4: [30.2, 36.7], A5: [36.6, 39.0],
  B1: [HOLD1, 43.88], B2: [43.82, 49.36], B3: [49.3, 58.32], B4: [58.26, 64.12], B5: [64.06, 77.05], B6: [77.0, 82.55], B7: [82.5, 88.55], B8: [88.5, 94.4], B9: [94.35, 99.2], B10: [99.15, 105.9], B11: [105.85, 111.5],
  D1: [114.4, 120.47], D2: [120.41, 128.5], D3: [128.45, 134.2], D4: [134.15, 140.9],
  E1: [143.85, HOLD2], E2: [HOLD2, 147.3], E3: [147.25, 156.45], E4: [156.4, 159.22], E5: [159.16, 167.92], E6: [167.86, 179.97], E7: [179.91, 188.12], E8: [188.06, V.r38 - .08], E10: [V.r38 - .14, V.r39m - .25], N1: [V.r39m - .3, V.r39m2 - .25], N2: [V.r39m2 - .3, V.r39a - .25], E11: [V.r39a - .3, V.r39c - .25], E12: [V.r39c - .3, CH[5] + .1],
  F1: [212.3 + SH, 216.45 + SH], F2: [216.4 + SH, 221.7 + SH], F3: [221.65 + SH, 230.6 + SH], F4: [230.55 + SH, 237.7 + SH], F5: [237.65 + SH, 248.15 + SH], F6: [248.1 + SH, 253.35 + SH], F7: [253.3 + SH, 262.8 + SH], F8: [262.75 + SH, 265.64 + SH], F9: [265.6 + SH, 268.75 + SH], G: [268.6 + SH, F.duration],
};
const WHIPS = [49.33, 58.29, 64.09, 120.44, 159.19, 167.89, 179.94, 188.09, V.r38 - .11];
// telas gráficas com câmera em movimento (1 / -1 = sentido do giro)
const CAM = { A2: 1, B2: -1, B3: 1, B4: -1, B5: 1, B10: -1, D2: 1, D4: -1, E1: 1, E4: -1, E10: 1, N1: -1, N2: 1, E11: -1, E12: 1, F1: -1, F5: 1, F6: -1, F7: 1, F8: -1, G: 1 };
const FAST = new Set(['B1', 'B2', 'B3', 'B4', 'B5', 'D2', 'E2', 'E3', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10', 'N1', 'E11', 'F9']);
const HITS = [V.r08, W('r12', 'duas'), W('r16', 'conquista'), V.r29, W('r39', 'superando'), V.r50];
const BDAY = [['03/12', 'José Lucas Gonçalves', 'Itaim'], ['08/12', 'Kevin Shiguihara', 'Villa Lobos'], ['11/12', 'Fabiana Coltro', 'Campinas'], ['11/12', 'Guilherme Oliveira', 'Marketing'],
  ['13/12', 'Estela Vereta', 'Melo Alves'], ['14/12', 'Rosa Furlan', 'Campinas'], ['16/12', 'Thalles Costa', 'Barra Shopping'], ['31/12', 'Lilian dos Santos', 'BH Shopping']];
// novembro ficou sem homenagem no mês passado: entra antes de dezembro (só nomes, sem idade)
const BDAY_NOV = [['01/11', 'Lucas Leon Oliveira'], ['07/11', 'Pabliane Siqueira'], ['09/11', 'Camila da Conceição'], ['09/11', 'Hellen Marques Freitas'],
  ['10/11', 'Daiani Moreira'], ['15/11', 'Beatriz Roque'], ['17/11', 'Erick Chimento'], ['19/11', 'Leticia Mayume Nishi']];
const CASA_NOV = [['1 ano', 'Kelly Cristiane de Santana'], ['7 anos', 'Luana Testa Rihan']];
const CASA = [['4 anos', 'Lívia Cambraia Giraldes', 'Produto'], ['1 ano', 'Simone Maria Alves Marsicano', ''], ['3 anos', 'Beatriz Roque da Silva', 'Pós-venda']];

const Main = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig(); const t = frame / fps;
  const [models, setModels] = useState(null); const [DAILY, setDaily] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shape = await (await fetch(staticFile('icon_shape.json'))).json();
    const L = new TTFLoader(); L.reversed = true; const fnt = new Font(L.parse(await (await fetch(staticFile('ZonaPro-Bold.otf'))).arrayBuffer()));
    setDaily(DAILY0);
    setModels(buildModels(shape, fnt)); continueRender(handle);
  })(); }, [handle]);
  if (!models || !DAILY) return null;
  const D = F.duration, END = F.end;
  const e = Object.fromEntries(Object.entries(S).map(([k, [a, b]]) => [k, k === 'E1' ? (t < b ? env(t, a, b + 1, .4, .1) : 0) : env(t, a, b, FAST.has(k) ? .1 : .4, FAST.has(k) ? .1 : .4)]));
  const lightBg = Math.max(e.B2, e.B3, e.B4, e.B5, e.D2, e.D4, e.E4, e.E10, e.N1, e.N2, e.E11, e.E12);
  const shake = (() => { for (const t0 of HITS) { const k = t - t0; if (k >= 0 && k < .6) { const a = 14 * Math.exp(-k * 7); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px)`; } } return ''; })();
  const whip = (() => { for (const t0 of WHIPS) { const k = (t - t0) / .2; if (k > -1 && k < 1) { const x = k < 0 ? -260 * Math.pow(k + 1, 2) : 260 * Math.pow(1 - k, 2); return { x, b: 34 * (1 - Math.abs(k)), s: 1 - Math.abs(k) }; } } return null; })();
  const cam = k => CAM[k] ? camT(t, S[k][0], S[k][1], CAM[k]) : undefined;
  const L = (k, children) => e[k] > 0 ? <AbsoluteFill style={{ opacity: e[k], transform: cam(k) }}>{children}</AbsoluteFill> : null;
  const big = (s, col = '#fff', extra = {}) => font(s, 700, { color: col, ...shadow, ...extra });

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: lightBg, background: C.bg }}><AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 50% 0%, ${C.coralL} 0%, rgba(251,233,230,0) 60%), radial-gradient(1200px 800px at 50% 110%, ${C.slateL} 0%, rgba(227,233,243,0) 60%)` }} />{lightBg > 0 && <Orbs t={drift(t)} />}</AbsoluteFill>
      <AbsoluteFill style={{ transform: `${shake} ${whip ? `translateX(${whip.x}px)` : ''}`, filter: whip ? `blur(${whip.b}px)` : 'none' }}>

      {/* O · abertura: o ícone 3D entra */}
      {L('O', <Dark>
        <div style={{ position: 'absolute', left: 260, top: -340, width: 1400, height: 1400, borderRadius: '50%', opacity: eo(pr(t, 1.6, 1.2)), background: 'radial-gradient(closest-side, rgba(228,121,111,.30), rgba(228,121,111,0))' }} />
        {[0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: -900 + ((t - .2 - i * .55) * 1500), top: -200, width: 260, height: 1500, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,220,200,0), rgba(255,220,200,.07), rgba(255,220,200,0))' }} />)}
        <Dust t={drift(t)} a={clamp(t - .3)} />
        {(() => { const k = pr(t, 2.4, 1.1); if (k <= 0 || k >= 1) return null; return <div style={{ position: 'absolute', left: 960 - 1100 * eo(k), top: 358, width: 2200 * eo(k), height: 4, borderRadius: 2, background: 'linear-gradient(90deg, rgba(228,121,111,0), rgba(255,230,220,.95), rgba(228,121,111,0))', opacity: 1 - k, boxShadow: '0 0 30px rgba(255,200,180,.8)' }} />; })()}
        <Label t={t} t0={2.6} t1={6.7} top={600}>REUNIÃO MENSAL · DEZEMBRO 2026</Label>
        <Rise t={t} t0={3.1} t1={4.85}><Center top={660} style={font(80, 700, { color: '#fff' })}>Novembro entrou para a história.</Center></Rise>
        <Rise t={t} t0={5.0} t1={6.75}><Center top={660} style={font(80, 700, { color: '#fff' })}>Dezembro é o nosso <span style={{ color: C.blush }}>próximo capítulo.</span></Center></Rise>
      </Dark>)}

      <ChapterCard t={t} n={1} title="Um novembro inesquecível" />

      {/* A1 · existem meses que passam */}
      {L('A1', <>
        <Clip src="broll/sp_amanhecer.mp4" from={10.75} dur={6.7} />
        <Clip src="broll/h1_amanhecer.mp4" from={17.45} dur={2.6} start={1.5} />
        <Grade a={.5} />
        <Rise t={t} t0={V.r01 - .1} t1={V.r02 - .35}><Center top={470} style={big(96)}>Existem meses que <K t={t} at={W('r01', 'passam')}>passam.</K></Center></Rise>
        <Rise t={t} t0={V.r02 - .1} t1={V.r03 - .35}><Center top={410} style={big(88)}>E existem meses que ficam</Center></Rise>
        <Rise t={t} t0={W('r02', 'marcados') - .2} t1={V.r03 - .35}><Center top={520} style={big(88, C.blush)}>marcados para sempre.</Center></Rise>
        <Rise t={t} t0={V.r03 - .05}><Center top={470} style={big(100)}><span style={{ color: C.blush }}>Novembro</span> foi um desses meses.</Center></Rise>
        <Letterbox k={eo(pr(t, 10.75, .8))} />
      </>)}

      {/* A2 · antes dos resultados, as pessoas */}
      {L('A2', <Dark><Glow r={520} a={.18} />
        <FaceRing t={t} t0={V.r04 + .2} />
        <Rise t={t} t0={V.r04 + .05}><Center top={430} style={font(66, 700, { color: 'rgba(255,255,255,.85)' })}>Antes de falar de resultados,</Center></Rise>
        <Rise t={t} t0={W('r04', 'quero') - .2}><Center top={530} style={font(96, 700, { color: C.blush })}>quero falar de <K t={t} at={W('r04', 'pessoas')} base={C.blush}>pessoas.</K></Center></Rise>
      </Dark>)}

      {/* A3 · de cada pessoa que… */}
      {L('A3', <>
        <Clip src="broll/maos_time.mp4" from={23.65} dur={6.7} />
        <Grade a={.5} />
        <Label t={t} t0={V.r05} top={360} color={C.blush}>DE CADA PESSOA</Label>
        {[['Que acreditou.', 'acreditou', 'dedicou'], ['Que se dedicou.', 'dedicou', 'mediu'], ['Que não mediu esforços.', 'mediu', 'fez'], ['Que fez a diferença.', 'fez', null]].map(([s, w, nx], i) =>
          <Punch key={w} t={t} t0={W('r05', w) - .15} t1={nx ? W('r05', nx) - .3 : null} top={440} style={big(i === 3 ? 124 : 116, i === 3 ? C.blush : '#fff')}>{s}</Punch>)}
        <Letterbox />
      </>)}

      {/* A4 · independentemente da sua área */}
      {L('A4', <>
        <Clip src="broll/h2_travesseiros.mp4" from={30.2} dur={6.6} />
        <Grade a={.52} />
        <Rise t={t} t0={W('r06', 'independentemente') - .2} t1={W('r06', 'ajudou') - .35}><Center top={460} style={big(88)}>Independentemente da sua <K t={t} at={W('r06', 'area')}>área</K>,</Center></Rise>
        <Rise t={t} t0={W('r06', 'ajudou') - .2}><Center top={400} style={big(84)}>ajudou a fazer de novembro</Center></Rise>
        <Rise t={t} t0={W('r06', 'um') - .2}><Center top={510} style={big(100, C.blush)}>um mês tão especial.</Center></Rise>
        <Letterbox />
      </>)}

      {/* A5 · que orgulho */}
      {L('A5', <>
        <Clip src="broll/h5_aperto.mp4" from={36.6} dur={2.5} start={1} />
        <Grade a={.45} />
        <Rise t={t} t0={W('r07', 'orgulho') - .25}><Center top={410} style={big(150)}>Que orgulho.</Center></Rise>
        <Letterbox />
      </>)}

      <ChapterCard t={t} n={2} title="Fizemos história" />

      {/* B1 · BATEMOS UM RECORDE! */}
      {L('B1', <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 50% 45%, ${C.coral} 0%, ${C.coralD} 75%)` }}>
        <Rays t={t} t0={V.r08} cx={960} cy={520} col="255,255,255" /><Burst t={t} t0={V.r08} cy={520} n={130} />
        {(() => { const k = backO(pr(t, V.r08 - .06, .45)); return k > 0 && <Center top={340} style={{ transform: `scale(${k})`, ...font(200, 700, { color: '#fff', letterSpacing: -4, textShadow: '0 12px 60px rgba(120,30,20,.35)' }) }}>BATEMOS UM<br />RECORDE!</Center>; })()}
      </AbsoluteFill>)}

      {/* B2 · o melhor mês da história */}
      {L('B2', <>
        <DailyChart t={t} t0={V.r09 - .1} t1={W('r09', 'melhor') - .1} DAILY={DAILY} />
        <Label t={t} t0={V.r09} top={190}>NOVEMBRO · 2026</Label>
        <Rise t={t} t0={W('r09', 'melhor') - .2}><Center top={245} style={font(126, 700, { color: C.navy })}>O melhor mês</Center></Rise>
        <Rise t={t} t0={W('r09', 'historia') - .2}><Center top={385} style={font(92, 700, { color: C.coral })}>da história da Zissou.</Center></Rise>
      </>)}

      {/* B3 · 5,5 milhões e 1.045 pedidos */}
      {L('B3', <>
        <Rays t={t} t0={W('r10', 'cinco')} cx={960} cy={390} k0={1 - pr(t, V.r13 - .6, .5)} />
        {[0, .12, .26].map((d, i) => { const k = pr(t, W('r10', 'cinco') + d, 1.0); if (k <= 0 || k >= 1) return null; const r = 120 + 900 * eo(k);
          return <div key={i} style={{ position: 'absolute', left: 960 - r, top: 390 - r * .62, width: r * 2, height: r * 1.24, borderRadius: '50%', border: `${10 * (1 - k)}px solid ${[C.coral, C.slate, C.coral][i]}`, opacity: (1 - k) * .9 }} />; })}
        <Rise t={t} t0={W('r10', 'cinco')} d={.5} style={{ position: 'absolute', left: 560, top: 250, ...font(100, 700, { color: C.navy }) }}>R$</Rise>
        <Rise t={t} t0={W('r10', 'milhoes') - .2}><Center top={575} style={font(60, 700, { color: C.navy, letterSpacing: 2 })}>MILHÕES EM VENDAS</Center></Rise>
        {(() => { const a = W('r11', 'mil') - .15; if (t < a) return null; const n = Math.round(1045 * eo(pr(t, a, .9)));
          return <Rise t={t} t0={a}><Center top={675} style={font(76, 700, { color: C.slate })}><span style={{ color: C.coral }}>{thou(n)}</span> pedidos</Center></Rise>; })()}
        <Pill k={pr(t, W('r12', 'duas') - .12, .5)} size={36} style={{ position: 'absolute', top: 800, width: 1920, textAlign: 'center' }}>DUAS MARCAS HISTÓRICAS</Pill>
        <Burst t={t} t0={W('r12', 'duas')} cy={420} n={80} />
      </>)}

      {/* B4 · rumo aos 30 milhões (B2C) */}
      {L('B4', <>
        <Label t={t} t0={V.r13} top={250}>2026 · VENDAS NO ANO</Label>
        <Rise t={t} t0={V.r13 + .1}><Center top={300} style={font(70, 700, { color: C.navy })}>Cada vez mais perto de</Center></Rise>
        <Rise t={t} t0={W('r13', 'trinta') - .2}><Center top={390} style={font(150, 700, { color: C.coral })}>R$ 30 milhões</Center></Rise>
        {(() => { const k = eo(pr(t, W('r13', 'trinta'), 2.2)), w = 1100, x0 = 960 - w / 2, fill = .93 * k;
          return <div style={{ position: 'absolute', left: x0, top: 610, width: w, height: 30, borderRadius: 15, background: '#E4E8EE', opacity: clamp(k * 3) }}>
            <div style={{ position: 'absolute', left: 0, top: 0, height: 30, width: w * fill, borderRadius: 15, background: `linear-gradient(90deg, ${C.slate}, ${C.coral})`, boxShadow: '0 0 26px rgba(228,121,111,.5)' }} />
            <div style={{ position: 'absolute', left: w - 2, top: -14, width: 4, height: 58, background: C.navy, borderRadius: 2 }} />
            <div style={{ position: 'absolute', left: w - 120, width: 240, top: 54, textAlign: 'center', ...font(24, 700, { color: C.navy, letterSpacing: 2 }) }}>R$ 30 MI</div></div>; })()}
        <Pill k={pr(t, W('r13', 'bi') - .15, .45)} size={34} bg={C.navy} style={{ position: 'absolute', top: 760, width: 1920, textAlign: 'center' }}>SÓ NO B2C</Pill>
      </>)}

      {/* B5 · B2B + marketplaces */}
      {L('B5', <>
        <Rise t={t} t0={V.r14 - .05} t1={V.r15 - .3}><Center top={450} style={font(120, 700, { color: C.navy })}>E não para por aí.</Center></Rise>
        {t < W('r16', 'uma') - .25 && <>
          <Label t={t} t0={W('r15', 'bi') - .2} top={235}>B2B + MARKETPLACES</Label>
          <Rise t={t} t0={W('r15', 'duzentos') - .2}><Center top={285} style={font(140, 700, { color: C.navy })}>R$ 290 mil<span style={{ color: C.coral }}>+</span></Center></Rise>
          <Rise t={t} t0={W('r15', 'novembro') - .2}><Center top={445} style={font(42, 600, { color: C.slate })}>em novembro</Center></Rise>
          {(() => { const a = W('r15', 'crescimento') - .1; if (t < a) return null; const n = Math.round(27 * eo(pr(t, a, 1.0)));
            return <Rise t={t} t0={a}><Center top={520} style={font(230, 700, { color: C.coral, letterSpacing: -6 })}>+{n}%</Center></Rise>; })()}
          <Rise t={t} t0={W('r15', 'relacao') - .2}><Center top={790} style={font(40, 600, { color: C.slate })}>em relação a novembro de 2025</Center></Rise>
        </>}
        {(() => { const a = V.r16 - .1, k = backO(pr(t, a, .5)); return t > a && <><Rays t={t} t0={a} cx={960} cy={520} /><Center top={440} style={{ transform: `scale(${k})`, ...font(150, 700, { color: C.navy }) }}>Uma <span style={{ color: C.coral }}>baita</span> conquista!</Center></>; })()}
        <Burst t={t} t0={W('r16', 'conquista')} cy={520} />
      </>)}

      {/* B6 · por trás de cada número, pessoas */}
      {L('B6', <>
        <Clip src="broll/posvenda.mp4" from={77.0} dur={5.6} blur={3} />
        <Grade a={.6} />
        <Rise t={t} t0={W('r17', 'por') - .2} t1={W('r17', 'pessoas') - .35}><Center top={420} style={big(84)}>Por trás de cada <K t={t} at={W('r17', 'numero')}>número</K>,</Center></Rise>
        <Rise t={t} t0={W('r17', 'existe') - .2} t1={W('r17', 'pessoas') - .35}><Center top={530} style={big(62, 'rgba(255,255,255,.85)')}>existe algo muito mais importante:</Center></Rise>
        <Punch t={t} t0={W('r17', 'pessoas') - .1} top={410} style={big(200, C.blush)}>pessoas.</Punch>
        <Letterbox />
      </>)}

      {/* B7 · planejamento… logística (cortes no ritmo da fala) */}
      {L('B7', <>
        {[['PLANEJAMENTO.', 'planejamento', 'broll/bastidores.mp4', 0], ['CRIATIVIDADE.', 'criatividade', 'broll/amigo.mp4', 1], ['TECNOLOGIA.', 'tecnologia', 'broll/tablet_data.mp4', 1], ['DEDICAÇÃO.', 'dedicacao', 'broll/maos_time.mp4', 2],
          ['ATENDIMENTO.', 'atendimento', 'broll/posvenda.mp4', 2], ['OPERAÇÃO.', 'operacao', 'broll/h4_black.mp4', 1], ['LOGÍSTICA.', 'logistica', 'broll/logistica.mp4', 1]].map(([word, w, src, st], i, arr) => {
          const a = i ? W('r18', w) - .12 : 82.5, b = i < arr.length - 1 ? W('r18', arr[i + 1][1]) - .12 : 88.6, p0 = W('r18', w) - .12; // a palavra só entra quando é falada
          return <Sequence key={w} from={Math.round(a * 30)} durationInFrames={Math.max(1, Math.round((b - a) * 30))} layout="none"><AbsoluteFill>
            <ClipInnerStart src={src} rate={1} dur={b - a} start={st} z0={1.12} z1={1.04} /><Grade a={.5} />
            <Punch t={t} t0={p0} top={455} style={big(150, i === 6 ? C.blush : '#fff', { letterSpacing: 6 })}>{word}</Punch>
          </AbsoluteFill></Sequence>; })}
        <Rise t={t} t0={V.r18 - .05} t1={W('r18', 'planejamento') + .45}><Center top={335} style={big(72, 'rgba(255,255,255,.9)')}>Existe…</Center></Rise>
        <Letterbox />
      </>)}

      {/* B8 · linha de frente e bastidores */}
      {L('B8', <>
        {(() => { const kl = eo(pr(t, W('r19', 'linha') - .4, .7)), kr = eo(pr(t, W('r19', 'tantos') - .3, .7));
          return <>
            <div style={{ position: 'absolute', left: -960 * (1 - kl), top: 0, width: 958, height: 1080, overflow: 'hidden' }}><div style={{ position: 'absolute', left: -480, width: 1920, height: 1080 }}><ClipSeq src="broll/h3_chegada.mp4" from={88.5} dur={6} /></div><Grade a={.42} />
              <Rise t={t} t0={W('r19', 'linha') - .1}><div style={{ position: 'absolute', top: 470, width: 958, textAlign: 'center', ...font(64, 700, { color: '#fff', letterSpacing: 4, ...shadow }) }}>LINHA DE FRENTE</div></Rise></div>
            <div style={{ position: 'absolute', left: 962 + 960 * (1 - kr), top: 0, width: 958, height: 1080, overflow: 'hidden' }}><div style={{ position: 'absolute', left: -480, width: 1920, height: 1080 }}><ClipSeq src="broll/logistica.mp4" from={90.4} dur={4.2} /></div><Grade a={.42} />
              <Rise t={t} t0={W('r19', 'bastidores') - .15}><div style={{ position: 'absolute', top: 470, width: 958, textAlign: 'center', ...font(64, 700, { color: C.blush, letterSpacing: 4, ...shadow }) }}>BASTIDORES</div></Rise></div>
            <Rise t={t} t0={W('r19', 'fazendo') - .2}><Center top={760}><span style={{ display: 'inline-block', padding: '18px 44px', borderRadius: 100, background: 'rgba(14,19,28,.72)', ...font(48, 700, { color: '#fff' }) }}>Fazendo tudo acontecer.</span></Center></Rise>
          </>; })()}
        <Letterbox />
      </>)}

      {/* B9 · uma entrega coletiva */}
      {L('B9', <>
        <Clip src="broll/h6_noite.mp4" from={94.35} dur={4.95} blur={4} />
        <Grade a={.62} />
        <Rise t={t} t0={V.r20} t1={W('r20', 'eu') - .3} d={.9}><Center top={410} style={big(84)}>Poucas vezes,</Center></Rise>
        <Rise t={t} t0={W('r20', 'na') - .1} t1={W('r20', 'eu') - .3} d={.9}><Center top={520} style={big(70, 'rgba(255,255,255,.85)')}>na minha vida profissional,</Center></Rise>
        <Rise t={t} t0={W('r20', 'eu') - .15} d={.9}><Center top={410} style={big(84)}>eu vivi uma entrega <K t={t} at={W('r20', 'coletiva')}>coletiva</K></Center></Rise>
        <Rise t={t} t0={W('r20', 'como') - .2} d={.9}><Center top={520} style={big(110, C.blush)}>como essa.</Center></Rise>
        <Letterbox />
      </>)}

      {/* B10 · que orgulho (rostos do time) */}
      {L('B10', <Dark><Glow y={420} r={650} a={.2} />
        <Rise t={t} t0={V.r21 - .05}><Center top={230} style={font(72, 700, { color: '#fff' })}>Que orgulho da nossa <K t={t} at={W('r21', 'empresa')}>empresa.</K></Center></Rise>
        <Rise t={t} t0={W('r21', 'que', 2) - .15}><Center top={340} style={font(72, 700, { color: '#fff' })}>Que orgulho das nossas <K t={t} at={W('r21', 'pessoas')}>pessoas.</K></Center></Rise>
        <Rise t={t} t0={W('r21', 'que', 3) - .15}><Center top={450} style={font(72, 700, { color: C.blush })}>Que orgulho do que construímos <K t={t} at={W('r21', 'juntos')} base={C.blush}>juntos.</K></Center></Rise>
        <FaceRow t={t} t0={V.r21 + .3} y={720} s={128} />
      </Dark>)}

      {/* B11 · cada um de vocês escreveu essa história */}
      {L('B11', <>
        <Clip src="broll/h3_chegada.mp4" from={105.85} dur={5.7} rate={.85} blur={2} />
        <Grade a={.55} />
        <Rise t={t} t0={V.r22 - .05}><Center top={390} style={big(70)}>Novembro foi o <K t={t} at={W('r22', 'melhor')}>melhor mês</K> da nossa história.</Center></Rise>
        <Rise t={t} t0={W('r22', 'cada') - .2}><Center top={500} style={big(80, C.blush)}>E cada um de vocês ajudou</Center></Rise>
        <Rise t={t} t0={W('r22', 'escrever') - .2}><Center top={600} style={big(80, C.blush)}>a escrever essa história.</Center></Rise>
        <Letterbox />
      </>)}

      <ChapterCard t={t} n={3} title="Uma Zissou cada vez maior" />

      {/* D1 · BH Shopping */}
      {L('D1', <>
        <Clip src="broll/inauguracao.mp4" from={114.4} dur={6.1} z0={1.0} z1={1.1} />
        <Grade a={.4 + .15 * pr(t, V.r24 - .3, .5)} />
        <Rise t={t} t0={V.r23} t1={V.r24 - .35}><Center top={420} style={big(84)}>Novembro também foi um mês de</Center></Rise>
        <Rise t={t} t0={W('r23', 'crescimento') - .2} t1={V.r24 - .35}><Center top={530} style={big(116, C.blush)}>crescimento.</Center></Rise>
        <Pill k={pr(t, V.r24 - .15, .45)} size={30} style={{ position: 'absolute', top: 370, width: 1920, textAlign: 'center' }}>NOVA LOJA</Pill>
        <Rise t={t} t0={W('r24', 'be') - .25}><Center top={460} style={big(160)}>BH Shopping</Center></Rise>
        <Letterbox />
      </>)}

      {/* D2 · talentos, promoções, evolução */}
      {L('D2', <>
        <Label t={t} t0={V.r25 - .1} top={250}>NOVEMBRO TAMBÉM TROUXE</Label>
        {[['Novos talentos', 'talentos'], ['Promoções internas', 'promocoes'], ['Ferramentas, processos e tecnologia', 'ferramentas']].map(([s, w], i) => { const k = eo5(pr(t, W('r25', w) - .3, .6)), x = 960 - 790 + i * 540;
          return k > 0 && <div key={w} style={{ position: 'absolute', left: x, top: 360 + (1 - k) * 40, width: 500, height: 320, borderRadius: 32, background: '#fff', boxShadow: '0 30px 80px rgba(41,60,77,.12)', opacity: k, padding: '44px 40px', boxSizing: 'border-box', textAlign: 'center' }}>
            <div style={font(64, 700, { color: C.coral })}>{pad(i + 1)}</div>
            <div style={{ marginTop: 30, ...font(i === 2 ? 46 : 54, 700, { color: C.navy, lineHeight: 1.12 }) }}>{s}</div></div>; })}
      </>)}

      {/* D3 · mais conectada, forte, preparada */}
      {L('D3', <>
        <Clip src="broll/bastidores.mp4" from={128.45} dur={5.8} />
        <Grade a={.58} />
        <Rise t={t} t0={V.r26}><Center top={280} style={big(62, 'rgba(255,255,255,.9)')}>Uma empresa cada vez</Center></Rise>
        {[['mais conectada,', 'conectada', 380], ['mais forte,', 'forte', 500], ['mais preparada.', 'preparada', 620]].map(([s, w, y]) =>
          <Rise key={w} t={t} t0={W('r26', w) - .3}><Center top={y} style={big(104, w === 'preparada' ? C.blush : '#fff')}>{s}</Center></Rise>)}
        <Letterbox />
      </>)}

      {/* D4 · quando a Zissou cresce (ícone 3D sobe) */}
      {L('D4', <>
        <Glow y={300} r={480} a={.22} />
        <Rise t={t} t0={W('r27', 'especial') - .2}><Center top={520} style={font(40, 600, { color: C.slate, letterSpacing: 6 })}>O MAIS ESPECIAL</Center></Rise>
        <Rise t={t} t0={W('r27', 'quando') - .2}><Center top={585} style={font(84, 700, { color: C.navy })}>Quando a Zissou cresce,</Center></Rise>
        <Rise t={t} t0={W('r27', 'todos') - .2}><Center top={695} style={font(96, 700, { color: C.coral })}>todos nós crescemos juntos.</Center></Rise>
      </>)}

      <ChapterCard t={t} n={4} title="Dezembro chegou!" />

      {/* E1 · mas quem disse que acabou? */}
      {L('E1', <Dark><Dust t={drift(t)} />
        <Rise t={t} t0={V.r28 - .05} d={.4}><Center top={400} style={font(90, 700, { color: '#fff' })}>Mas quem disse</Center></Rise>
        <Rise t={t} t0={W('r28', 'que') - .15} d={.4}><Center top={510} style={font(130, 700, { color: C.coral })}>que acabou?</Center></Rise>
      </Dark>)}

      {/* E2 · DEZEMBRO CHEGOU! */}
      {L('E2', <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 50% 45%, ${C.coral} 0%, ${C.coralD} 75%)` }}>
        <Rays t={t} t0={V.r29} cx={960} cy={520} col="255,255,255" /><Burst t={t} t0={V.r29} cy={520} n={140} />
        {(() => { const k = backO(pr(t, V.r29 - .06, .45)), k2 = backO(pr(t, W('r29', 'chegou') - .08, .4)); return <>
          {k > 0 && <Center top={330} style={{ transform: `scale(${k})`, ...font(230, 700, { color: '#fff', letterSpacing: -6, textShadow: '0 12px 60px rgba(120,30,20,.35)' }) }}>DEZEMBRO</Center>}
          {k2 > 0 && <Center top={560} style={{ transform: `scale(${k2})`, ...font(160, 700, { color: C.navy, letterSpacing: 4 }) }}>CHEGOU!</Center>}</>; })()}
      </AbsoluteFill>)}

      {/* E3 · último mês do ano, energia de primeiro */}
      {L('E3', <>
        <Clip src="broll/natal_loja.mp4" from={147.25} dur={3.45} srcDur={6} />
        {[['PRESENTEAR.', 'presentear', 'broll/kit.mp4', 2.6], ['RENOVAR.', 'renovar', 'broll/lumo_loja.mp4', .5], ['REALIZAR SONHOS.', 'realizar', 'broll/cama_sofa.mp4', 1]].map(([word, w, src, st], i, arr) => {
          const a = W('r31', w) - .12, b = i < arr.length - 1 ? W('r31', arr[i + 1][1]) - .12 : W('r31', 'noites') - .12;
          return <Sequence key={w} from={Math.round(a * 30)} durationInFrames={Math.round((b - a) * 30)} layout="none"><AbsoluteFill><ClipInnerStart src={src} rate={1} dur={b - a} start={st} z0={1.1} z1={1.03} /><Grade a={.5} />
            <Punch t={t} t0={a} top={455} style={big(150, '#fff', { letterSpacing: 6 })}>{word}</Punch></AbsoluteFill></Sequence>; })}
        <Still src="img/cama_lumo_real.jpg" t={t} a={W('r31', 'noites') - .12} b={156.5} z0={1.0} z1={1.1} />
        {t > W('r31', 'noites') - .12 && <Grade a={.55} />}
        {t < V.r31 - .1 && <Grade a={.5} />}
        <Rise t={t} t0={V.r30} t1={V.r31 - .3}><Center top={400} style={big(88)}>O último mês do ano,</Center></Rise>
        <Rise t={t} t0={W('r30', 'com') - .2} t1={V.r31 - .3}><Center top={510} style={big(100, C.blush)}>com energia de <K t={t} at={W('r30', 'primeiro')} base={C.blush}>primeiro!</K></Center></Rise>
        <Punch t={t} t0={W('r31', 'noites') - .12} top={400} style={big(130, C.blush, { letterSpacing: 4 })}>NOITES MELHORES</Punch>
        <Rise t={t} t0={W('r31', 'para') - .2}><Center top={560} style={big(64)}>para ainda mais pessoas.</Center></Rise>
        <Letterbox />
      </>)}

      {/* E4 · olha quanta coisa especial */}
      {L('E4', <>
        <Label t={t} t0={V.r32 - .1} top={330}>AÇÕES DE DEZEMBRO</Label>
        <Rise t={t} t0={V.r32}><Center top={390} style={font(110, 700, { color: C.navy })}>Olha quanta coisa especial</Center></Rise>
        <Rise t={t} t0={W('r32', 'a') - .2}><Center top={525} style={font(110, 700, { color: C.coral })}>a gente preparou!</Center></Rise>
        <div style={{ position: 'absolute', top: 700, left: 960 - 4 * 34 / 2 }}>{[0, 1, 2, 3].map(i => <span key={i} style={{ display: 'inline-block', width: 20, height: 20, margin: '0 7px', borderRadius: 10, background: [C.coral, C.slate, C.navy, C.gold, C.coral][i], transform: `scale(${backO(pr(t, W('r32', 'preparou') - .3 + i * .08, .4))})` }} />)}</div>
      </>)}

      {/* E5 · Amigo Travesseiro */}
      {L('E5', <>
        <Clip src="broll/amigo.mp4" from={159.16} dur={8.8} />
        <Grade a={.25 + .35 * pr(t, W('r33', 'quinze') - .4, .5)} />
        <Label t={t} t0={V.r33 - .1} top={180} color={C.blush}>AÇÃO 01</Label>
        <Rise t={t} t0={V.r33}><Center top={225} style={big(120)}>Amigo Travesseiro</Center></Rise>
        {[['15%', 'em 1 travesseiro', 'quinze', -1], ['25%', 'a partir de 2', 'vinte', 1]].map(([n, s, w, side]) => { const k = eo5(pr(t, W('r33', w) - .2, .6));
          return k > 0 && <div key={w} style={{ position: 'absolute', left: 960 + side * 290 - 250, top: 420 + (1 - k) * 40, width: 500, height: 280, borderRadius: 36, background: 'rgba(14,19,28,.55)', border: '2px solid rgba(255,255,255,.18)', opacity: k, textAlign: 'center', boxSizing: 'border-box', paddingTop: 34 }}>
            <div style={font(150, 700, { color: side > 0 ? C.coral : '#fff' })}>{n}</div><div style={{ marginTop: 14, ...font(38, 600, { color: 'rgba(255,255,255,.9)' }) }}>OFF {s}</div></div>; })}
        <Rise t={t} t0={W('r33', 'mais') - .2}><Center top={760} style={big(54, C.blush)}>Mais gente na lista, mais <K t={t} at={W('r33', 'sonhos')} base={C.blush}>sonhos</K> realizados!</Center></Rise>
        <Letterbox />
      </>)}

      {/* E6 · Ano novo, cama nova (cama Lumo) */}
      {L('E6', <>
        <Clip src="broll/ano_novo.mp4" from={167.86} dur={8.4} srcDur={6} blur={2.5} />
        <Still src="img/cama_lumo_real.jpg" t={t} a={W('r34', 'comecar') - .2} b={180.0} z0={1.12} z1={1.0} />
        <Grade a={.3 + .32 * pr(t, W('r34', 'credito') - .4, .5)} />
        <Label t={t} t0={V.r34 - .1} top={180} color={C.blush}>AÇÃO 02</Label>
        <Rise t={t} t0={V.r34}><Center top={225} style={big(120)}>Ano novo, <span style={{ color: C.blush }}>cama nova</span></Center></Rise>
        {[['Crédito especial para quem já é Zissou', 'credito', 420], ['Condições especiais para quem doa o colchão antigo', 'condicoes', 525], ['Parcelamento longo', 'parcelamento', 630]].map(([s, w, y]) =>
          <Rise key={w} t={t} t0={W('r34', w) - .25}><Center top={y}><span style={{ display: 'inline-block', padding: '20px 46px', borderRadius: 100, background: 'rgba(14,19,28,.6)', border: '2px solid rgba(255,255,255,.18)', ...font(46, 700, { color: '#fff' }) }}><span style={{ color: C.coral }}>✦</span>&nbsp; {s}</span></Center></Rise>)}
        <Rise t={t} t0={W('r34', 'comecar') - .2}><Center top={775} style={big(58, C.blush)}>Para começar 2027 dormindo melhor.</Center></Rise>
        <Letterbox />
      </>)}

      {/* E7 · Kits presenteáveis (caixa real) */}
      {L('E7', <>
        <Clip src="broll/kit.mp4" from={179.91} dur={4.3} start={2.3} srcDur={6} />
        <Clip src="broll/familia_kit.mp4" from={184.2} dur={4.0} start={.6} />
        <Grade a={.3 + .25 * pr(t, W('r35', 'porque') - .4, .5)} />
        <Label t={t} t0={V.r35 - .1} top={180} color={C.blush}>AÇÃO 03</Label>
        <Rise t={t} t0={V.r35} t1={W('r35', 'uma', 2) - .4}><Center top={225} style={big(120)}>Kits presenteáveis</Center></Rise>
        <Rise t={t} t0={W('r35', 'presentear') - .2} t1={W('r35', 'uma', 2) - .4}><Center top={700} style={big(60)}>Presentear com conforto</Center></Rise>
        <Rise t={t} t0={W('r35', 'forma') - .2} t1={W('r35', 'uma', 2) - .4}><Center top={785} style={big(60, C.blush)}>também é uma forma de carinho.</Center></Rise>
        <Rise t={t} t0={W('r35', 'presente') - .3}><Center top={700} style={big(64)}>Presentes no Natal</Center></Rise>
        <Rise t={t} t0={W('r35', 'muitas') - .2}><Center top={785} style={big(64, C.blush)}>de muitas famílias.</Center></Rise>
        <Letterbox />
      </>)}

      {/* E8 · Cashback */}
      {L('E8', <>
        <Clip src="broll/h5_aperto.mp4" from={188.06} dur={7.2} blur={2} />
        <Grade a={.55} />
        <Label t={t} t0={V.r36 - .1} top={250} color={C.blush}>AÇÃO 04</Label>
        <Rise t={t} t0={V.r36}><Center top={300} style={big(150)}>Cashback</Center></Rise>
        <Rise t={t} t0={W('r36', 'surpreender') - .3}><Center top={520} style={big(64)}>Mais chances de <K t={t} at={W('r36', 'surpreender')}>surpreender</K> nossos clientes</Center></Rise>
        <Rise t={t} t0={W('r36', 'fortalecer') - .3}><Center top={620} style={big(64, C.blush)}>e de <K t={t} at={W('r36', 'fortalecer')} base={C.blush}>fortalecer</K> a relação com quem já é Zissou.</Center></Rise>
        <Letterbox />
      </>)}

      {/* E10 · meta batida no primeiro dia */}
      {L('E10', <>
        <Rise t={t} t0={V.r38 - .05} t1={V.r39 - .3}><Center top={440} style={font(110, 700, { color: C.navy })}>E sabe o que é <span style={{ color: C.coral }}>mais incrível?</span></Center></Rise>
        <Label t={t} t0={V.r39} top={470}>1º DE DEZEMBRO</Label>
        <Rise t={t} t0={W('r39', 'superando') - .2}><Center top={520} style={font(96, 700, { color: C.navy })}>Meta comercial diária <span style={{ color: C.coral }}>superada!</span></Center></Rise>
        {(() => { const k = eo(pr(t, W('r39', 'superando') - .1, 1.4)), w = 1000, x0 = 960 - w / 2, fill = Math.min(1.12, 1.12 * k); if (t < V.r39) return null;
          return <div style={{ position: 'absolute', left: x0, top: 700, width: w, height: 34, borderRadius: 17, background: '#E4E8EE', opacity: clamp(k * 3) }}>
            <div style={{ position: 'absolute', left: 0, top: 0, height: 34, width: w * fill, borderRadius: 17, background: `linear-gradient(90deg, ${C.slate}, ${C.coral})`, boxShadow: fill > 1 ? `0 0 ${30 * (fill - 1) / .12}px rgba(228,121,111,.7)` : 'none' }} />
            <div style={{ position: 'absolute', left: w - 2, top: -16, width: 4, height: 66, background: C.navy, borderRadius: 2 }} />
            <div style={{ position: 'absolute', left: w - 110, width: 220, top: 56, textAlign: 'center', ...font(24, 700, { color: C.navy, letterSpacing: 2 }) }}>META DO DIA</div>
            {fill > 1.02 && <div style={{ position: 'absolute', left: w * fill - 22, top: -8, width: 50, height: 50, borderRadius: '50%', background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(pr(fill, 1.02, .08))})`, ...font(30, 700, { color: '#fff' }) }}>✓</div>}
          </div>; })()}
        <Burst t={t} t0={W('r39', 'superando')} cy={560} n={90} />
        <Rise t={t} t0={W('r39', 'primeiro') - .2}><Center top={810} style={font(44, 600, { color: C.slate })}>logo no primeiro dia.</Center></Rise>
      </>)}

      {/* N1 · aniversariantes de novembro (homenagem que ficou faltando) */}
      {L('N1', <>
        <Rise t={t} t0={V.r39m} t1={W('r39m', 'parabens') - .35}><Center top={400} style={font(84, 700, { color: C.navy })}>Mas antes, uma homenagem</Center></Rise>
        <Rise t={t} t0={W('r39m', 'ficou') - .2} t1={W('r39m', 'parabens') - .35}><Center top={510} style={font(96, 700, { color: C.coral })}>que ficou faltando!</Center></Rise>
        <Confetti t={t} t0={W('r39m', 'parabens') - .1} />
        <Label t={t} t0={W('r39m', 'parabens') - .1} top={175}>ANIVERSARIANTES DE NOVEMBRO</Label>
        {(() => { const k = backO(pr(t, W('r39m', 'parabens') - .1, .5)); return t > W('r39m', 'parabens') - .1 && <Center top={220} style={{ transform: `scale(${k})`, ...font(120, 700, { color: C.navy }) }}>Parabéns!</Center>; })()}
        {BDAY_NOV.map(([d, n], i) => { const k = eo5(pr(t, W('r39m', 'novembro') + .2 + i * .16, .6)), cw = 405, gap = 28, x0 = 960 - (4 * cw + 3 * gap) / 2, x = x0 + (i % 4) * (cw + gap), y = 450 + Math.floor(i / 4) * 175;
          return k > 0 && <div key={i} style={{ position: 'absolute', left: x, top: y + (1 - k) * 40, width: cw, height: 145, borderRadius: 28, background: '#fff', boxShadow: '0 24px 60px rgba(41,60,77,.12)', opacity: k, textAlign: 'center', boxSizing: 'border-box', paddingTop: 24 }}>
            <div style={font(48, 700, { color: C.coral })}>{d}</div>
            <div style={{ marginTop: 12, ...font(Math.min(34, Math.floor(350 / (n.length * .56))), 700, { color: C.navy, letterSpacing: -.3, whiteSpace: 'nowrap' }) }}>{n}</div></div>; })}
        <Burst t={t} t0={W('r39m', 'parabens')} cy={300} n={110} />
      </>)}

      {/* N2 · tempo de casa em novembro */}
      {L('N2', <>
        <Confetti t={t} t0={V.r39m2 - .4} n={36} />
        <Label t={t} t0={V.r39m2 - .1} top={200}>TEMPO DE CASA · NOVEMBRO</Label>
        <Rise t={t} t0={V.r39m2}><Center top={250} style={font(70, 700, { color: C.navy })}>Obrigado por mais um ano</Center></Rise>
        <Rise t={t} t0={W('r39m2', 'casa') - .2}><Center top={340} style={font(70, 700, { color: C.coral })}>de casa com a gente!</Center></Rise>
        {CASA_NOV.map(([y, n], i) => { const k = eo5(pr(t, W('r39m2', 'completou') + i * .25, .7)), cw = 560, gap = 48, x = 960 - (2 * cw + gap) / 2 + i * (cw + gap);
          return k > 0 && <div key={i} style={{ position: 'absolute', left: x, top: 500 + (1 - k) * 40, width: cw, height: 250, borderRadius: 32, background: '#fff', boxShadow: '0 30px 80px rgba(41,60,77,.13)', opacity: k, textAlign: 'center', boxSizing: 'border-box', paddingTop: 40 }}>
            <div style={font(96, 700, { color: C.coral })}>{y}</div>
            <div style={{ marginTop: 22, padding: '0 24px', ...font(36, 700, { color: C.navy, lineHeight: 1.15 }) }}>{n}</div></div>; })}
      </>)}

      {/* E11 · gente que faz a Zissou: aniversariantes de dezembro */}
      {L('E11', <>
        <Confetti t={t} t0={V.r39b - .1} />
        <Rise t={t} t0={V.r39a} t1={V.r39b - .35}><Center top={400} style={font(84, 700, { color: C.navy })}>Dezembro também é mês de celebrar</Center></Rise>
        <Rise t={t} t0={W('r39a', 'quem') - .2} t1={V.r39b - .35}><Center top={510} style={font(96, 700, { color: C.coral })}>quem faz a Zissou acontecer!</Center></Rise>
        <Label t={t} t0={V.r39b - .1} top={175}>ANIVERSARIANTES DE DEZEMBRO</Label>
        {(() => { const k = backO(pr(t, V.r39b - .1, .5)); return t > V.r39b - .1 && <Center top={220} style={{ transform: `scale(${k})`, ...font(120, 700, { color: C.navy }) }}>Parabéns!</Center>; })()}
        {BDAY.map(([d, n], i) => { const k = eo5(pr(t, V.r39b + .9 + i * .16, .6)), cw = 405, gap = 28, x0 = 960 - (4 * cw + 3 * gap) / 2, x = x0 + (i % 4) * (cw + gap), y = 450 + Math.floor(i / 4) * 175;
          return k > 0 && <div key={i} style={{ position: 'absolute', left: x, top: y + (1 - k) * 40, width: cw, height: 145, borderRadius: 28, background: '#fff', boxShadow: '0 24px 60px rgba(41,60,77,.12)', opacity: k, textAlign: 'center', boxSizing: 'border-box', paddingTop: 24 }}>
            <div style={font(48, 700, { color: C.coral })}>{d}</div>
            <div style={{ marginTop: 12, ...font(34, 700, { color: C.navy, letterSpacing: -.3 }) }}>{n}</div></div>; })}
        <Burst t={t} t0={V.r39b} cy={300} n={110} />
      </>)}

      {/* E12 · tempo de casa */}
      {L('E12', <>
        <Confetti t={t} t0={V.r39c - .4} n={36} />
        <Label t={t} t0={V.r39c - .1} top={200}>TEMPO DE CASA · DEZEMBRO</Label>
        <Rise t={t} t0={V.r39c}><Center top={250} style={font(70, 700, { color: C.navy })}>Obrigado por mais um ano</Center></Rise>
        <Rise t={t} t0={W('r39c', 'historia') - .2}><Center top={340} style={font(70, 700, { color: C.coral })}>de história com a gente!</Center></Rise>
        {CASA.map(([y, n], i) => { const k = eo5(pr(t, W('r39c', 'completa') + i * .25, .7)), cw = 500, gap = 40, x = 960 - (3 * cw + 2 * gap) / 2 + i * (cw + gap);
          return k > 0 && <div key={i} style={{ position: 'absolute', left: x, top: 500 + (1 - k) * 40, width: cw, height: 250, borderRadius: 32, background: '#fff', boxShadow: '0 30px 80px rgba(41,60,77,.13)', opacity: k, textAlign: 'center', boxSizing: 'border-box', paddingTop: 40 }}>
            <div style={font(96, 700, { color: C.coral })}>{y}</div>
            <div style={{ marginTop: 22, padding: '0 24px', ...font(36, 700, { color: C.navy, lineHeight: 1.15 }) }}>{n}</div></div>; })}
      </>)}

      <ChapterCard t={t} n={5} title="O melhor ainda está por vir" />

      {/* F1 · último mês de 2026 */}
      {L('F1', <>
        <Clip src="broll/natal_loja.mp4" from={S.F1[0]} dur={S.F1[1] - S.F1[0]} srcDur={6} blur={6} />
        <Grade a={.74} />
        <AbsoluteFill style={{ ...shadow, transform: `scale(${1 + 26 * Math.pow(eio(pr(t, S.F1[1] - .8, .8)), 2)})`, transformOrigin: '1202px 653px' }}>
        <Label t={t} t0={V.r40 - .1} top={220}>O ÚLTIMO MÊS DE</Label>
        <Rise t={t} t0={V.r40 + .1} d={1}><Center top={270} style={font(280, 700, { color: 'transparent', WebkitTextStroke: '3px rgba(255,255,255,.85)', letterSpacing: 6 })}>2026</Center></Rise>
        <div style={{ position: 'absolute', top: 640, left: 960 - (12 * 26 + 11 * 18) / 2 }}>{Array.from({ length: 12 }, (_, i) => { const k = eo(pr(t, W('r40', 'ultimo') + i * .08, .35)), last = i === 11, pulse = last ? .5 + .5 * Math.sin(drift(t) * 5) : 0;
          return <span key={i} style={{ display: 'inline-block', width: 26, height: 26, marginRight: i < 11 ? 18 : 0, borderRadius: 13, opacity: k, background: last ? C.gold : C.coral, boxShadow: last ? `0 0 ${18 + 18 * pulse}px rgba(242,180,90,.85)` : '0 0 14px rgba(228,121,111,.6)', transform: `scale(${last ? 1 + .25 * pulse : 1})` }} />; })}</div>
        <Rise t={t} t0={W('r40', 'dois') - .2}><Center top={730} style={font(46, 600, { color: 'rgba(255,255,255,.75)', letterSpacing: 4 })}>11 MESES ESCRITOS · 1 PARA FECHAR COM CHAVE DE OURO</Center></Rise>
        </AbsoluteFill>
      </>)}

      {/* F2 · tenha orgulho */}
      {L('F2', <>
        <Clip src="broll/sp_amanhecer.mp4" from={216.4 + SH} dur={5.4} blur={2} />
        <Grade a={.55} />
        <Rise t={t} t0={W('r41', 'quero') - .2}><Center top={400} style={big(80)}>Quero que cada um de vocês</Center></Rise>
        <Rise t={t} t0={W('r41', 'orgulho') - .3}><Center top={510} style={big(84, C.blush)}>tenha <K t={t} at={W('r41', 'orgulho')} base={C.blush}>orgulho</K> do que estamos construindo.</Center></Rise>
        <Letterbox />
      </>)}

      {/* F3 · vontade de fazer acontecer */}
      {L('F3', <>
        <Clip src="broll/maos_time.mp4" from={221.65 + SH} dur={9.0} />
        <Grade a={.55} />
        {[[<>Vontade de fazer <K t={t} at={W('r42', 'acontecer')}>acontecer.</K></>, 'vontade', 330, '#fff'], [<>Se ajudar. Superar <K t={t} at={W('r42', 'desafios')}>desafios.</K></>, 'ajudar', 450, '#fff'], ['Comemorar juntos.', 'comemorar', 570, C.blush]].map(([s, w, y, col]) =>
          <Rise key={w} t={t} t0={W('r42', w) - .3} d={.9}><Center top={y} style={big(w === 'comemorar' ? 104 : 86, col)}>{s}</Center></Rise>)}
        <Letterbox />
      </>)}

      {/* F4 · sonhar grande */}
      {L('F4', <>
        <Clip src="broll/h1_amanhecer.mp4" from={230.55 + SH} dur={7.2} />
        <Grade a={.55} />
        <Rise t={t} t0={W('r43', 'celebrar') - .3} t1={W('r43', 'principalmente') - .3}><Center top={400} style={big(80)}>Celebrar as pequenas</Center></Rise>
        <Rise t={t} t0={W('r43', 'grandes') - .3} t1={W('r43', 'principalmente') - .3}><Center top={510} style={big(80)}>e as grandes conquistas.</Center></Rise>
        <Rise t={t} t0={W('r43', 'nunca', 2) - .2}><Center top={380} style={big(70, 'rgba(255,255,255,.85)')}>E nunca deixar de</Center></Rise>
        <Punch t={t} t0={W('r43', 'sonhar') - .15} top={480} style={big(170, C.blush)}>sonhar grande.</Punch>
        <Letterbox />
      </>)}

      {/* F5 · não existe… */}
      {L('F5', <>
        <Clip src="broll/bastidores.mp4" from={S.F5[0]} dur={V.r45 - .12 - S.F5[0]} blur={3} />
        <Clip src="broll/logistica.mp4" from={V.r45 - .12} dur={V.r46 - V.r45} start={.5} blur={3} />
        <Clip src="broll/inauguracao.mp4" from={V.r46 - .12} dur={S.F5[1] - V.r46 + .12} blur={3} />
        <Grade a={.66} /><Dust t={drift(t)} a={.5} />
        <AbsoluteFill style={{ ...shadow }}>
        {[['r44', 'Não existe grande empresa', 'sem grandes pessoas.', V.r45], ['r45', 'Não existe crescimento', 'sem colaboração.', V.r46], ['r46', 'Nenhuma conquista individual é maior', 'do que o que conquistamos juntos.', V.r47]].map(([k, l1, l2, nx]) => <div key={k}>
          <Rise t={t} t0={V[k] - .05} t1={nx - .35}><Center top={400} style={font(k === 'r46' ? 76 : 92, 700, { color: '#fff' })}>{{ r44: <>Não existe <K t={t} at={W('r44', 'grande')}>grande</K> empresa</>, r45: <>Não existe <K t={t} at={W('r45', 'crescimento')}>crescimento</K></>, r46: <>Nenhuma conquista <K t={t} at={W('r46', 'individual')}>individual</K> é maior</> }[k]}</Center></Rise>
          <Rise t={t} t0={W(k, k === 'r46' ? 'maior' : 'sem') - .2} t1={nx - .35}><Center top={520} style={font(k === 'r46' ? 82 : 104, 700, { color: C.coral })}>{l2}</Center></Rise></div>)}
        </AbsoluteFill></>)}

      {/* F6 · limite → referência */}
      {L('F6', <><Clip src="broll/h4_black.mp4" from={S.F6[0]} dur={S.F6[1] - S.F6[0]} blur={4} /><Grade a={.72} /><AbsoluteFill style={shadow}>
        <Rise t={t} t0={V.r47 - .05}><Center top={280} style={font(62, 700, { color: 'rgba(255,255,255,.88)' })}>O recorde de novembro não é o nosso</Center></Rise>
        {(() => { const a = W('r47', 'limite') - .15, b = W('r47', 'nova') - .15, k = eo5(pr(t, a, .4)), strike = eo(pr(t, a + .55, .35)), ko = eio(pr(t, b, .3));
          return <>{k > 0 && ko < 1 && <Center top={400} style={{ opacity: k * (1 - ko), transform: `scale(${1 - ko * .3})`, ...font(190, 700, { color: '#fff', letterSpacing: 8 }) }}>
            <span style={{ position: 'relative' }}>LIMITE<span style={{ position: 'absolute', left: -20, top: '52%', height: 14, width: `calc(${strike * 100}% + 40px)`, background: C.coral, borderRadius: 7, boxShadow: '0 0 30px rgba(228,121,111,.7)' }} /></span></Center>}
            <Punch t={t} t0={b + .1} top={400} style={font(170, 700, { color: C.coral, letterSpacing: 4, textShadow: '0 0 60px rgba(228,121,111,.5)' })}>REFERÊNCIA</Punch></>; })()}
        <Rise t={t} t0={W('r47', 'nova') - .1}><Center top={650} style={font(62, 700, { color: C.blush })}>É a nossa nova referência.</Center></Rise>
      </AbsoluteFill></>)}

      {/* F7 · 2026 → 2027 */}
      {L('F7', <>{(() => { const a = W('r48', 'dois', 2) - .1, k = eio(pr(t, a, .7)); return <>
        <Clip src="broll/h6_noite.mp4" from={S.F7[0]} dur={a + .8 - S.F7[0]} blur={3} />
        <AbsoluteFill style={{ clipPath: `inset(${(1 - k) * 100}% 0 0 0)` }}><Clip src="broll/sp_amanhecer.mp4" from={a} dur={S.F7[1] - a} blur={2} z0={1.12} z1={1.02} /></AbsoluteFill></>; })()}
        <Grade a={.62} /><Dust t={drift(t)} a={.5} /><AbsoluteFill style={shadow}>
        {(() => { const a = W('r48', 'dois', 2) - .1, k = eio(pr(t, a, .7)), num = font(300, 700, { letterSpacing: 6 });
          return <Rise t={t} t0={V.r48} d={.9}><Center top={230} style={{ ...num, color: '#fff' }}>202<span style={{ display: 'inline-block', position: 'relative', overflow: 'hidden', verticalAlign: 'top', height: 320, width: '.62em' }}>
            <span style={{ position: 'absolute', left: 0, top: -k * 320, width: '100%', textAlign: 'center' }}>6</span><span style={{ position: 'absolute', left: 0, top: 320 - k * 320, width: '100%', textAlign: 'center', color: C.coral }}>7</span></span></Center></Rise>; })()}
        <Rise t={t} t0={W('r48', 'entregamos') - .25} t1={W('r48', 'dois', 2) - .4}><Center top={640} style={font(72, 700, { color: '#fff' })}>Terminar 2026 entregando o nosso melhor.</Center></Rise>
        <Rise t={t} t0={W('r48', 'sera') - .2}><Center top={640} style={font(86, 700, { color: C.blush })}>2027 será ainda mais especial.</Center></Rise>
      </AbsoluteFill></>)}

      {/* F8 · muito obrigado */}
      {L('F8', <Dark><Glow r={560} a={.26} />
        <FaceRing t={t} t0={V.r49 - .4} drift={0} />
        <Rise t={t} t0={V.r49 - .05}><Center top={410} style={font(130, 700, { color: '#fff' })}>Muito obrigado</Center></Rise>
        <Rise t={t} t0={W('r49', 'cada') - .2}><Center top={570} style={font(64, 700, { color: C.blush })}>a cada um de <K t={t} at={W('r49', 'voces')} base={C.blush}>vocês.</K></Center></Rise>
      </Dark>)}

      {/* F9 · vamos juntos fazer história */}
      {L('F9', <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 50% 45%, ${C.coral} 0%, ${C.coralD} 75%)` }}>
        <Rays t={t} t0={V.r50} cx={960} cy={520} col="255,255,255" /><Burst t={t} t0={V.r50} cy={520} n={140} /><Burst t={t} t0={W('r50', 'historia')} cx={600} cy={420} n={70} /><Burst t={t} t0={W('r50', 'historia') + .15} cx={1320} cy={420} n={70} />
        {(() => { const k = backO(pr(t, V.r50 - .06, .5)); return k > 0 && <Center top={330} style={{ transform: `scale(${k})`, ...font(150, 700, { color: '#fff', letterSpacing: -3, textShadow: '0 12px 60px rgba(120,30,20,.35)' }) }}>VAMOS JUNTOS<br />FAZER HISTÓRIA</Center>; })()}
        <Pill k={pr(t, W('r50', 'mais') - .15, .45)} bg={C.navy} size={46} style={{ position: 'absolute', top: 690, width: 1920, textAlign: 'center' }}>MAIS UMA VEZ!</Pill>
      </AbsoluteFill>)}

      {/* G · encerramento */}
      {L('G', <Dark><Glow y={400} r={620} a={.22} /><Dust t={drift(t)} a={.6} />
        {[['Novembro foi histórico.', .7, 300, 72, '#fff'], ['Dezembro será especial.', 2.4, 400, 72, '#fff'], ['2027 será extraordinário.', 4.1, 500, 72, C.blush], ['O melhor da nossa história', 5.6, 640, 92, '#fff'], ['ainda está por vir.', 6.2, 745, 92, C.coral]].map(([s, d, y, sz, col]) =>
          <Rise key={s} t={t} t0={END + d} t1={END + 7.6} d={.9}><Center top={y} style={font(sz, 700, { color: col })}>{s}</Center></Rise>)}
        {/* o coração volta (fecha o círculo com a abertura) e a frase final */}
        {(() => { const pulse = QBEATS.reduce((m, b) => Math.max(m, t >= END + b - .02 ? Math.exp(-(t - END - b) * 4.5) : 0), 0), on = env(t, END + 7.9, END + 13.6, .5, .6);
          return on > 0 && <AbsoluteFill style={{ opacity: on }}><Glow y={500} r={300 + 180 * pulse} a={.08 + .26 * pulse} /></AbsoluteFill>; })()}
        <Rise t={t} t0={END + 8.6} t1={END + 13.3} d={1.1}><Center top={385} style={font(64, 700, { color: '#fff' })}>Não existe conforto na <span style={{ color: C.coral }}>zona de crescimento</span></Center></Rise>
        <Rise t={t} t0={END + 9.85} t1={END + 13.3} d={1.1}><Center top={490} style={font(64, 700, { color: '#fff' })}>e não existe crescimento na <span style={{ color: C.coral }}>zona de conforto.</span></Center></Rise>
        <Rise t={t} t0={END + 14.9} d={.9}><div style={{ position: 'absolute', left: 960 - 190, top: 560, width: 380 }}><Img src={staticFile('logo.png')} style={{ width: 380, filter: 'brightness(0) invert(1)' }} /></div></Rise>
        <Label t={t} t0={END + 15.4} top={720}>REUNIÃO MENSAL · DEZEMBRO 2026</Label>
      </Dark>)}

      {/* light leaks nos cortes emocionais */}
      {[[10.75, 1], [19.9, -1], [30.2, 1], [77.0, -1], [94.35, 1], [105.85, -1], [114.4, 1], [128.45, -1], [147.25, 1], [216.4 + SH, -1], [230.55 + SH, 1], [237.65 + SH, -1], [262.75 + SH, 1], [268.6 + SH, -1], [V.r39m - .3, -1], [V.r39a - .3, 1]].map(([t0, s2], i) => <Leak key={i} t={t} t0={t0} side={s2} />)}
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: `${shake} ${(() => { const k = ['B3', 'D4', 'E10'].reduce((m, x) => e[x] > (e[m] ?? 0) ? x : m, null); return k ? cam(k) : ''; })()}` }}>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} models={models} />
        </ThreeCanvas>
      </AbsoluteFill>
      {whip && <AbsoluteFill style={{ pointerEvents: 'none', opacity: whip.s * .5, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,240,230,.9) 50%, rgba(255,255,255,0))' }} />}
      {[...HITS, 2.42, F.end + 14.05].map((t0, i) => <Flare key={'fl' + i} t={t} t0={t0} y={t0 > F.end ? 360 : t0 < 3 ? 358 : 520} />)}
      {HITS.map((t0, i) => t > t0 - .05 && t < t0 + .5 ? <AbsoluteFill key={i} style={{ background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.95), rgba(255,255,255,0) 60%)', opacity: 1 - pr(t, t0, .45), pointerEvents: 'none' }} /> : null)}
      {(() => { const k = pr(t, S.F1[1] - .4, .85); return k > 0 && k < 1 && <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen', opacity: Math.sin(k * Math.PI) * .95, background: 'radial-gradient(circle at 50% 42%, rgba(255,240,215,1), rgba(242,180,90,.85) 45%, rgba(242,180,90,0) 85%)' }} />; })()}
      {/* mergulho no ícone da abertura: flash branco para o capítulo 1 */}
      {t > 7.2 && t < 8.3 && <AbsoluteFill style={{ background: '#fff', opacity: Math.sin(pr(t, 7.2, 1.1) * Math.PI) * .9, pointerEvents: 'none' }} />}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,.22) 100%)', pointerEvents: 'none' }} />
      <Grain frame={frame} />
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(1 - eo(pr(t, 0, .9)), eio(pr(t, D - 1.2, 1.2))), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

// b-roll inside a split panel (absolute timeline)
const ClipSeq = ({ src, from, dur }) => <Sequence from={Math.round(from * 30)} durationInFrames={Math.round(dur * 30)} layout="none"><ClipInnerStart src={src} rate={Math.min(1, 4.95 / dur)} dur={dur} start={0} /></Sequence>;

// ---------- filme completo: abertura de impacto + filme principal com os dois silêncios ----------
const CO = Math.round(F.co * 30), HF = Math.round(F.hold * 30);
// um trecho do filme principal (tempo do filme em segundos) mostrado a partir do quadro `at` da composição
const Excerpt = ({ at, len, m, z0 = 1.08, z1 = 1.0 }) => <Sequence from={at} durationInFrames={len}><ExcerptInner len={len} m={m} z0={z0} z1={z1} /></Sequence>;
const ExcerptInner = ({ len, m, z0, z1 }) => { const f = useCurrentFrame(), k = eo(f / len);
  return <AbsoluteFill style={{ transform: `scale(${z0 + (z1 - z0) * k})` }}><Sequence from={-Math.round(m * 30)} layout="none"><Main /></Sequence></AbsoluteFill>; };
const QBEATS = [8.1, 9.1, 10.3]; // batidas do coração no fim (segundos depois de F.end)
// abertura: só o coração e "NOVEMBRO DE 2026" no escuro, e o filme começa (nada de spoiler do recorde)
const BEATS = [.45, 1.45, 2.45];
const ColdOpen = () => { const f = useCurrentFrame(), t = f / 30;
  const [ok, setOk] = useState(false); const [hd] = useState(() => delayRender('cold open fonts'));
  useEffect(() => { (async () => { const f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' }); document.fonts.add(await f2.load()); setOk(true); continueRender(hd); })(); }, [hd]);
  if (!ok) return null;
  const pulse = BEATS.reduce((m, b) => Math.max(m, t >= b - .02 ? Math.exp(-(t - b) * 4.5) : 0), 0);
  return <AbsoluteFill style={{ background: '#000' }}>
    <AbsoluteFill style={{ opacity: 1 - pr(t, 2.7, .5) }}><Glow y={520} r={260 + 160 * pulse} a={.12 + .32 * pulse} /></AbsoluteFill>
    <Rise t={t} t0={.95} t1={2.55} d={.8}><Center top={494} style={font(50, 600, { color: C.coral, letterSpacing: 20 })}>NOVEMBRO DE 2026</Center></Rise>
    <Grain frame={f} />
  </AbsoluteFill>; };
export const Reuniao = () => {
  const cuts = [0, ...F.holds.map(h => Math.round(h * 30)), Math.round(F.duration * 30)];
  return <AbsoluteFill style={{ background: '#000' }}>
    <Audio src={staticFile('mix_v4.wav')} />
    <Sequence from={0} durationInFrames={CO}><ColdOpen /></Sequence>
    {cuts.slice(0, -1).map((m, i) => <Sequence key={i} from={CO + m + i * HF} durationInFrames={cuts[i + 1] - m}><Sequence from={-m} layout="none"><Main /></Sequence></Sequence>)}
  </AbsoluteFill>;
};
