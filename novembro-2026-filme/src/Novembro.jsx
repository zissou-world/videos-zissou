import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import T from './timeline.json';
import WORDS from './words.json';
import DAILY from './daily.json';

// ---------- Zissou palette ----------
const C = { coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', slate: '#5A7196', slateL: '#E3E9F3', navy: '#293C4D', ink: '#141B26', bg: '#F7F5F2', dark: '#0E131C', dark2: '#1B2638' };
const REV = T.reveal, INTRO = T.intro;

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const Wl = (line, w, n = 1) => { let k = 0; for (const x of WORDS) if (x.line === line && x.w === w && ++k === n) return x.t; throw new Error('word ' + line + ' ' + w); };
const V = k => T.vo[k];
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wy = py => (540 - py) * U, wx = px => (px - 960) * U;
const font = (size, w = 700, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, letterSpacing: -size * .02, lineHeight: 1.04, ...extra });
const brl = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');

const Rise = ({ t, t0, t1 = 1e9, children, style, d = .7, dy = 36 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .45));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.25) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 16}px)`, filter: `blur(${(1 - k) * 12 + ko * 8}px)` }}>{children}</div>;
};
// scene envelope
const env = (t, a, b, fi = .6, fo = .6) => (t < a - .01 || t > b + .01) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));

// ---------- cinematic b-roll ----------
const ClipInner = ({ src, rate, z0, z1, dur, pan }) => {
  const f = useCurrentFrame(), k = f / (dur * 30), z = z0 + (z1 - z0) * k;
  return <AbsoluteFill style={{ overflow: 'hidden' }}>
    <OffthreadVideo src={staticFile(src)} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z}) translateX(${(pan || 0) * (k - .5) * 40}px)` }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(14,19,28,.35) 0%, rgba(14,19,28,0) 35%, rgba(14,19,28,0) 55%, rgba(14,19,28,.6) 100%)' }} />
  </AbsoluteFill>;
};
const Clip = ({ src, from, dur, rate = 1, z0 = 1.03, z1 = 1.1, pan = 0 }) => (
  <Sequence from={Math.round((from + INTRO) * 30)} durationInFrames={Math.round(dur * 30)} layout="none"><ClipInner src={src} rate={rate} z0={z0} z1={z1} dur={dur} pan={pan} /></Sequence>
);
const Letterbox = ({ k }) => k <= 0 ? null : <>
  <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 138 * k, background: '#05070B' }} />
  <div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: 138 * k, background: '#05070B' }} /></>;
const Caption = ({ t, t0, t1, a, b, x = 150, y = 700, color = '#fff', size = 70 }) => (
  <Rise t={t} t0={t0} t1={t1} style={{ position: 'absolute', left: x, top: y, ...font(size, 700, { color, textShadow: '0 4px 30px rgba(0,0,0,.35)' }) }}>{a}{b ? <><br /><span style={{ color: C.coral }}>{b}</span></> : null}</Rise>
);

// ---------- 3D ----------
function Env() {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .9; }, [gl, scene]);
  return null;
}
const MAT = {
  coral: new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .26, clearcoat: 1, clearcoatRoughness: .06, sheen: .4, sheenColor: '#ffc9bd' }),
  coralSide: new THREE.MeshPhysicalMaterial({ color: '#B9483F', roughness: .32, clearcoat: .8, clearcoatRoughness: .1 }),
};
function iconGeo(pts) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 10, curveSegments: 24 }); g.center(); return g;
}
function iconState(t) {
  if (t < .3) {   // cinematic opening: the icon flies in from the depth, settles, then pushes into camera
    const ti = t + INTRO, k = eo(pr(ti, .35, 2.1)), push = eio(pr(ti, 3.7, .8));
    return { x: 960, y: 470 - 40 * (1 - k), w: (40 + 520 * backO(pr(ti, .35, 2.1))) * (1 + push * 5), ry: (1 - eo(pr(ti, .35, 2.6))) * Math.PI * 3 + Math.sin(ti * 1.1) * .25, rx: .15 + (1 - k) * .5 + Math.sin(ti * .8) * .05, op: 1 - pr(ti, 4.0, .4) };
  }
  // opening sting (dark) 0.3–2.0 small, final 121.4–128 big
  if (t > 166.65) { const a = 166.7, k = backO(pr(t, a, 1.3)), bump = 1 + .06 * Math.sin((t - a) * 2.2);
    return { x: 960, y: 430, w: 560 * k * (.98 + .02 * bump), ry: (1 - eo(pr(t, a, 1.8))) * Math.PI * 2 + Math.sin(t * .9) * .3, rx: .12 + Math.sin(t * .7) * .05 }; }
  return null;
}
function Scene3D({ t, shape, num }) {
  const icon = useMemo(() => iconGeo(shape.pts), [shape]);
  const st = iconState(t), iconW = 1.667 + .24;
  const kN = pr(t, REV, .55), koN = eio(pr(t, 50.9, .5));
  const numOn = t >= REV - .02 && koN < 1;
  return (<>
    <Env />
    <ambientLight intensity={.35} />
    <directionalLight position={[3, 5, 8]} intensity={1.6} />
    <directionalLight position={[-7, 4, -6]} intensity={2.2} color="#FFB9AC" />
    <directionalLight position={[8, -3, -5]} intensity={1.2} color="#BFD0F0" />
    {st && st.w > 1 && (st.op ?? 1) > .02 && <mesh geometry={icon} material={MAT.coral} position={[wx(st.x), wy(st.y), 0]} rotation={[st.rx, st.ry, Math.sin(t * .8) * .03]} scale={st.w * U / iconW} />}
    {numOn && (() => {
      const sz = (.84 + .16 * backO(pr(t, REV, .5))) + .1 * Math.exp(-Math.pow((t - REV - .1) * 6, 2));
      const ry = (1 - eo(pr(t, REV, 1.5))) * .5 * Math.cos((t - REV) * 3) - .12 + Math.sin(t * 1.0) * .05;
      return <group position={[wx(1040), wy(num.cy) + koN * 1.4, 0]} rotation={[.05 + Math.sin(t * .8) * .03, ry, 0]} scale={[num.s * sz * (1 - koN * .3), num.s * sz * (1 - koN * .3), num.s * Math.max(.02, backO(kN))]}>
        <mesh geometry={num.geo} material={[MAT.coral, MAT.coralSide]} /></group>;
    })()}
  </>);
}

// ---------- data pieces ----------
function DailyChart({ t, t0, t1 }) {
  const X0 = 180, X1 = 1740, Y0 = 860, Y1 = 330, max = 500000;
  const pts = DAILY.map((v, i) => [X0 + (X1 - X0) * i / 29, Y0 - (Y0 - Y1) * v / max]);
  const k = eio(pr(t, t0, t1 - t0)), n = k * 29, iN = Math.floor(n), fr = n - iN;
  const vis = pts.slice(0, iN + 1); if (iN < 29) { const a = pts[iN], b = pts[iN + 1]; vis.push([a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr]); }
  const line = vis.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ` L ${vis[vis.length - 1][0]} ${Y0} L ${X0} ${Y0} Z`;
  const head = vis[vis.length - 1], bfK = eo(pr(t, t1 - .2, .8));
  const bx0 = X0 + (X1 - X0) * 23 / 29 - 26;
  return <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.coral} stopOpacity=".32" /><stop offset="1" stopColor={C.coral} stopOpacity="0" /></linearGradient></defs>
    {[0, 1, 2, 3].map(i => <line key={i} x1={X0} x2={X1} y1={Y0 - i * (Y0 - Y1) / 3} y2={Y0 - i * (Y0 - Y1) / 3} stroke="#DDE1E6" strokeWidth="2" />)}
    <rect x={bx0} y={Y1 - 40} width={X1 - bx0 + 26} height={Y0 - Y1 + 40} rx="18" fill={C.coralL} opacity={bfK} />
    <text x={bx0 + 20} y={Y1 - 4} fill={C.coralD} opacity={bfK} style={font(26, 700, { letterSpacing: 4 })}>BLACK FRIDAY</text>
    <path d={area} fill="url(#ar)" /><path d={line} fill="none" stroke={C.coral} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={head[0]} cy={head[1]} r="12" fill={C.coral} /><circle cx={head[0]} cy={head[1]} r={22 + 8 * Math.sin(t * 6)} fill={C.coral} opacity=".25" />
    {[[0, '1 nov'], [6, '7'], [13, '14'], [20, '21'], [26, '27'], [29, '30 nov']].map(([i, l]) => <text key={i} x={pts[i][0]} y={Y0 + 50} textAnchor="middle" fill={C.slate} style={font(24, 600, { letterSpacing: 1 })}>{l}</text>)}
  </svg>;
}
const UF = ['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'GO', 'DF', 'CE', 'BA', 'MT', 'PA', 'ES', 'MA', 'TO', 'AM', 'PE', 'RN', 'AC', 'AP', 'PI', 'AL', 'MS'];
const PRODUCTS = [['Travesseiro Fluff G3', 318], ['Travesseiro Plush G3', 279], ['Travesseiro Original', 198], ['Colchão Coral Firme G3', 126], ['Protetor de Colchão', 109], ['Colchão Original', 97], ['Colchão Blue G3', 74]];

// ---------- particles ----------
const Burst = ({ t, t0, cx = 960, cy = 520, n = 90 }) => {
  const k = t - t0; if (k < 0 || k > 2.4) return null; const cols = [C.coral, C.slate, C.navy, '#F2B45A', C.coralD];
  return <>{Array.from({ length: n }, (_, i) => { const a = (i * 137.5) * Math.PI / 180, sp = 700 + (i * 71 % 700);
    const x = cx + Math.cos(a) * sp * (1 - Math.exp(-k * 3)) * .95, y = cy - Math.sin(a) * sp * (1 - Math.exp(-k * 3)) * .6 + 240 * k * k;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: i % 3 ? 18 : 10, height: i % 3 ? 8 : 10, borderRadius: i % 3 ? 2 : 5, background: cols[i % 5], opacity: clamp(1.6 - k * .7), transform: `rotate(${k * 400 + i * 33}deg)` }} />; })}</>;
};
const Rays = ({ t, t0, cx, cy, k0 = 1, col = '228,121,111' }) => { const k = eo(pr(t, t0, .6)) * k0; if (k <= 0) return null;
  return <div style={{ position: 'absolute', left: cx - 1100, top: cy - 1100, width: 2200, height: 2200, borderRadius: '50%', opacity: .5 * k, transform: `rotate(${(t - t0) * 9}deg) scale(${.6 + .4 * k})`,
    background: `repeating-conic-gradient(from 0deg, rgba(${col},.22) 0deg 6deg, rgba(${col},0) 6deg 18deg)`, WebkitMaskImage: 'radial-gradient(closest-side, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 100%)' }} />; };


// ---------- Black Zissou 2026 winners ----------
const WIN = [
  { pl: '4º', name: 'Silvia Mendes', store: 'Gabriel', fat: 'R$ 295,5 mil', prize: 'R$ 1.000', img: 'silvia', line: 'p2', key: 'silvia', ini: 'SM' },
  { pl: '3º', name: 'Luzia Soares', store: 'Melo Alves', fat: 'R$ 301,5 mil', prize: 'R$ 2.000', img: 'luzia', line: 'p3', key: 'luzia', ini: 'LS' },
  { pl: '2º', name: 'Margarida Rodrigues', store: 'Normandia', fat: 'R$ 354,6 mil', prize: 'R$ 3.000', img: 'margarida', line: 'p4', key: 'margarida', ini: 'MR' },
  { pl: '1º', name: 'Lucas Gonçalves', store: 'Itaim', fat: 'R$ 438,9 mil', prize: 'R$ 4.000', img: 'lucas', line: 'p5', key: 'lucas', ini: 'LG' },
];
const GOLD = '#F2B45A';
const Face = ({ w, size, ring = C.coral, glow = 0 }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: `${Math.max(4, size * .03)}px solid ${ring}`, boxShadow: `0 0 ${60 * glow}px rgba(242,180,90,${.6 * glow}), 0 20px 50px rgba(0,0,0,.35)`, background: `linear-gradient(135deg, ${C.coral}, ${C.navy})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}>
    {w.img ? <Img src={staticFile(`fotos/${w.img}_sq.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={font(size * .36, 700, { color: '#fff', letterSpacing: 2 })}>{w.ini}</span>}
  </div>);
const Crown = ({ size = 120, k = 1 }) => (
  <svg width={size} height={size * .7} viewBox="0 0 120 84" style={{ opacity: k, transform: `translateY(${(1 - k) * -30}px) scale(${.6 + .4 * k})` }}>
    <path d="M8 74 L14 22 L40 46 L60 10 L80 46 L106 22 L112 74 Z" fill={GOLD} stroke="#FFE2A8" strokeWidth="3" strokeLinejoin="round" />
    {[[14, 22], [60, 10], [106, 22]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill="#FFE2A8" />)}
  </svg>);
function Podium({ t }) {
  const P0 = T.podium, tEnd = T.vo.n16 - .6, vP2 = T.vo.p2, vP6 = T.vo.p6;
  const nextStart = i => (i < 3 ? T.vo[WIN[i + 1].line] : vP6) - .35;
  return <>
    {/* spotlights */}
    {[-1, 1].map(s2 => <div key={s2} style={{ position: 'absolute', left: 960 + s2 * 420 - 500, top: -300, width: 1000, height: 1700, transform: `rotate(${s2 * -14 + Math.sin(t * .6 + s2) * 3}deg)`, transformOrigin: '50% 0', background: 'linear-gradient(180deg, rgba(255,230,200,.16), rgba(255,230,200,0) 70%)', clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)', opacity: eo(pr(t, P0, 1)) }} />)}
    {/* intro: R$ 10 mil em prêmios */}
    <Rise t={t} t0={T.vo.p1 - .1} t1={vP2 - .45} style={{ position: 'absolute', top: 250, width: '100%', textAlign: 'center', ...font(32, 600, { color: GOLD, letterSpacing: 14 }) }}>BLACK ZISSOU 2026</Rise>
    <Rise t={t} t0={Wl('p1', 'dez') - .2} t1={vP2 - .45} style={{ position: 'absolute', top: 310, width: '100%', textAlign: 'center', ...font(200, 700, { color: '#fff', letterSpacing: -6 }) }}>R$ 10 mil</Rise>
    <Rise t={t} t0={Wl('p1', 'premios') - .2} t1={vP2 - .45} style={{ position: 'absolute', top: 540, width: '100%', textAlign: 'center', ...font(56, 700, { color: C.coral }) }}>em prêmios</Rise>
    {t < vP2 && [['1º', 'R$ 4 mil'], ['2º', 'R$ 3 mil'], ['3º', 'R$ 2 mil'], ['4º', 'R$ 1 mil']].map(([a, b], i) => { const q = backO(pr(t, Wl('p1', 'quatro') - .3 + i * .15, .45)); if (q <= 0) return null;
      return <div key={a} style={{ position: 'absolute', left: 960 - 2 * 250 + i * 250 + 10, top: 690, width: 230, padding: '22px 0', textAlign: 'center', borderRadius: 30, background: i === 0 ? GOLD : 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.15)', transform: `scale(${q})`, opacity: 1 - pr(t, vP2 - .45, .4) }}>
        <div style={font(44, 700, { color: i === 0 ? C.ink : '#fff' })}>{a}</div><div style={{ marginTop: 6, ...font(30, 600, { color: i === 0 ? C.ink : 'rgba(255,255,255,.8)', letterSpacing: 0 }) }}>{b}</div></div>; })}
    {/* countdown reveals */}
    {WIN.map((w, i) => { const a = T.vo[w.line] - .15, b = nextStart(i); if (t < a - .1 || t > b + .6) return null; const champ = i === 3, tn = Wl(w.line, w.key) - .3;
      const kOut = eio(pr(t, b, .5)), kPl = eo5(pr(t, a, .6)), kFace = backO(pr(t, tn, .6));
      return <AbsoluteFill key={w.key} style={{ opacity: 1 - kOut }}>
        {champ && <Rays t={t} t0={tn} cx={960} cy={380} k0={1} col="242,180,90" />}
        {champ && <Burst t={t} t0={tn + .15} cy={380} n={110} />}
        <div style={{ position: 'absolute', top: 150, width: '100%', textAlign: 'center', opacity: kPl, transform: `translateY(${(1 - kPl) * 30}px)`, ...font(champ ? 40 : 34, 700, { color: champ ? GOLD : C.coral, letterSpacing: 14 }) }}>{w.pl} LUGAR{champ ? ' · CAMPEÃO' : ''}</div>
        {champ && <div style={{ position: 'absolute', left: 960 - 75, top: 170 }}><Crown size={150} k={eo(pr(t, tn + .3, .6))} /></div>}
        {kFace > 0 && <div style={{ position: 'absolute', left: 960 - (champ ? 210 : 180), top: champ ? 240 : 230, transform: `scale(${kFace})` }}><Face w={w} size={champ ? 420 : 360} ring={champ ? GOLD : C.coral} glow={champ ? 1 : 0} /></div>}
        <Rise t={t} t0={tn + .05} d={.5} style={{ position: 'absolute', top: champ ? 690 : 630, width: '100%', textAlign: 'center', ...font(champ ? 100 : 86, 700, { color: '#fff' }) }}>{w.name}</Rise>
        <Rise t={t} t0={Wl(w.line, 'loja') - .2} d={.5} style={{ position: 'absolute', top: champ ? 812 : 740, width: '100%', textAlign: 'center', ...font(36, 600, { color: 'rgba(255,255,255,.82)', letterSpacing: 0 }) }}>Loja {w.store} <span style={{ color: C.coral }}>·</span> {w.fat} em vendas</Rise>
        {(() => { const q = backO(pr(t, Wl(w.line, 'loja') + .25, .5)); if (q <= 0) return null; return <div style={{ position: 'absolute', top: champ ? 880 : 810, width: '100%', textAlign: 'center', transform: `scale(${q})` }}>
          <span style={{ display: 'inline-block', padding: '14px 34px', borderRadius: 50, background: champ ? GOLD : C.coral, ...font(34, 700, { color: champ ? C.ink : '#fff', letterSpacing: 2 }) }}>PRÊMIO {w.prize}</span></div>; })()}
      </AbsoluteFill>; })}
    {/* revealed winners stay as small chips at the top */}
    {t < vP6 && WIN.slice(0, 3).map((w, i) => { const tIn = nextStart(i) + .2; const q = eo(pr(t, tIn, .5)) * (1 - pr(t, vP6 - .4, .3)); if (q <= 0) return null;
      return <div key={'c' + i} style={{ position: 'absolute', top: 40, left: 120 + i * 260, display: 'flex', alignItems: 'center', gap: 14, opacity: q * (t > T.vo.p5 - .2 ? .35 : .9) }}>
        <Face w={w} size={70} /><div><div style={font(22, 700, { color: C.coral, letterSpacing: 2 })}>{w.pl}</div><div style={font(24, 600, { color: '#fff', letterSpacing: 0 })}>{w.name.split(' ')[0]}</div></div></div>; })}
    {/* final podium */}
    {t > vP6 - .3 && <>
      <Rise t={t} t0={vP6 - .2} t1={tEnd} style={{ position: 'absolute', top: 70, width: '100%', textAlign: 'center', ...font(92, 700, { color: '#fff' }) }}>Parabéns, <span style={{ color: GOLD }}>campeões!</span></Rise>
      {[3, 2, 1, 0].map((wi, col) => { const w = WIN[wi], champ = wi === 3, h = [300, 240, 190, 150][col], x = 300 + col * 440, q = backO(pr(t, vP6 + col * .18, .6)), ko = eio(pr(t, tEnd, .5)); if (q <= 0) return null;
        const top = 1080 - h - 40;
        return <div key={'pd' + col} style={{ opacity: clamp(q * 2) * (1 - ko) }}>
          <div style={{ position: 'absolute', left: x - 190, top, width: 380, height: h + 60, borderRadius: '28px 28px 0 0', background: champ ? `linear-gradient(180deg, ${GOLD}, #C98A2E)` : col === 1 ? C.slate : col === 2 ? '#3E5370' : '#344459', transform: `scaleY(${q})`, transformOrigin: '50% 100%' }}>
            <div style={{ marginTop: 26, textAlign: 'center', ...font(80, 700, { color: champ ? C.ink : '#fff' }) }}>{w.pl}</div>
            <div style={{ textAlign: 'center', ...font(30, 700, { color: champ ? C.ink : 'rgba(255,255,255,.9)', letterSpacing: 1 }) }}>{w.prize}</div></div>
          <div style={{ position: 'absolute', left: x - (champ ? 120 : 100), top: top - (champ ? 330 : 290), transform: `scale(${q})` }}><Face w={w} size={champ ? 240 : 200} ring={champ ? GOLD : C.coral} glow={champ ? .7 : 0} /></div>
          {champ && <div style={{ position: 'absolute', left: x - 50, top: top - 400 }}><Crown size={100} k={q} /></div>}
          <div style={{ position: 'absolute', left: x - 200, width: 400, top: top - 80, textAlign: 'center', ...font(34, 700, { color: '#fff', letterSpacing: 0 }) }}>{w.name}</div>
          <div style={{ position: 'absolute', left: x - 200, width: 400, top: top - 38, textAlign: 'center', ...font(24, 600, { color: 'rgba(255,255,255,.7)', letterSpacing: 0 }) }}>Loja {w.store}</div>
        </div>; })}
      <Burst t={t} t0={vP6 + .3} cy={300} n={70} />
    </>}
  </>;
}

export const Novembro = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig(); const ta = frame / fps, t = ta - INTRO;
  const [assets, setAssets] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D assets'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shape = await (await fetch(staticFile('icon_shape.json'))).json();
    const L = new TTFLoader(); L.reversed = true; const fnt = new Font(L.parse(await (await fetch(staticFile('ZonaPro-Bold.otf'))).arrayBuffer()));
    const geo = new TextGeometry('5,5', { font: fnt, size: 1, depth: .3, curveSegments: 12, bevelEnabled: true, bevelThickness: .03, bevelSize: .018, bevelSegments: 4 });
    geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -(bb.max.z + bb.min.z) / 2);
    setAssets({ shape, num: { geo, s: 330 * U / (bb.max.y - bb.min.y), cy: 470 } }); continueRender(handle);
  })(); }, [handle]);
  if (!assets) return null;

  // scene windows
  const eA = env(t, -.4, 4.6, .4, .5), eB = env(t, 4.3, 16.9, .6, .4), eC = env(t, 16.7, 27.6, .6, .5), eD = env(t, 27.3, 40.6, .4, .5), eE = env(t, 40.3, 62.1, .6, .5);
  const eF = env(t, 61.9, 68.0, .5, .5), eG = env(t, 67.7, 82.6, .5, .5), eH = env(t, 82.4, 112.8, .5, .5), eI = env(t, 139.0, 164.5, .6, .5), eJ = env(t, 164.2, T.duration, .4, .01);
  const eP = env(t, T.podium, T.vo.n16 - .4, .6, .5);
  const lightBg = Math.max(eC, env(t, 40.3, 82.6, .6, .5), eI);   // E→F→G share one continuous light stage (no dark dip between them)
  const shake = (() => { const k = t - REV; if (k < 0 || k > .6) return 'none'; const a = 16 * Math.exp(-k * 7); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px)`; })();

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <Audio src={staticFile('mix.wav')} />
      {/* light Apple-like stage */}
      <AbsoluteFill style={{ opacity: lightBg, background: C.bg }}>
        <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 15% 5%, ${C.coralL} 0%, rgba(251,233,230,0) 60%), radial-gradient(1100px 900px at 95% 100%, ${C.slateL} 0%, rgba(227,233,243,0) 60%)` }} />
      </AbsoluteFill>

      {/* 0 · cinematic opening with the 3D icon */}
      {ta < INTRO + .2 && <AbsoluteFill style={{ background: `radial-gradient(1100px 700px at 50% 48%, ${C.dark2} 0%, ${C.dark} 72%)`, opacity: 1 - pr(ta, INTRO - .5, .6) }}>
        <div style={{ position: 'absolute', left: 960 - 700, top: 470 - 700, width: 1400, height: 1400, borderRadius: '50%', opacity: eo(pr(ta, 1.6, 1.2)) * (1 - pr(ta, 3.8, .6)), background: 'radial-gradient(closest-side, rgba(228,121,111,.30), rgba(228,121,111,0))' }} />
        {[0, 1, 2].map(i => { const x = -900 + ((ta - .2 - i * .55) * 1500); return <div key={i} style={{ position: 'absolute', left: x, top: -200, width: 260, height: 1500, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,220,200,0), rgba(255,220,200,.07), rgba(255,220,200,0))' }} />; })}
        {Array.from({ length: 40 }, (_, i) => { const a = i * 2.39996, r0 = 120 + (i * 53) % 700, r = r0 + ta * (20 + i % 7 * 6), x = 960 + Math.cos(a) * r * 1.5, y = 470 + Math.sin(a) * r * .8, s2 = 2 + (i % 4);
          return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s2, height: s2, borderRadius: '50%', background: i % 3 ? 'rgba(255,200,185,.55)' : 'rgba(255,255,255,.5)', opacity: clamp(ta - .3) * (1 - pr(ta, 3.9, .5)) }} />; })}
        {/* horizontal anamorphic flare when the icon lands */}
        {(() => { const k = pr(ta, 2.35, 1.1); if (k <= 0 || k >= 1) return null; return <div style={{ position: 'absolute', left: 960 - 1100 * eo(k), top: 468, width: 2200 * eo(k), height: 4, borderRadius: 2, background: 'linear-gradient(90deg, rgba(228,121,111,0), rgba(255,230,220,.95), rgba(228,121,111,0))', opacity: 1 - k, boxShadow: '0 0 30px rgba(255,200,180,.8)' }} />; })()}
        <Rise t={ta} t0={2.75} t1={3.75} style={{ position: 'absolute', top: 780, width: '100%', textAlign: 'center', ...font(34, 600, { color: 'rgba(255,255,255,.78)', letterSpacing: 18 }) }}>NOVEMBRO · 2026</Rise>
        {(() => { const k = eo(pr(ta, 3.0, .8)) * (1 - pr(ta, 3.75, .4)); return <div style={{ position: 'absolute', left: 960 - 160 * k, top: 840, width: 320 * k, height: 3, background: C.coral, borderRadius: 2 }} />; })()}
      </AbsoluteFill>}
      <AbsoluteFill style={{ transform: shake }}>
      {/* A · cold open */}
      {eA > 0 && <AbsoluteFill style={{ opacity: eA, background: `radial-gradient(900px 600px at 50% 55%, ${C.dark2} 0%, ${C.dark} 70%)` }}>
        <Rise t={t} t0={V('n1') - .1} t1={4.3} style={{ position: 'absolute', top: 470, width: '100%', textAlign: 'center', ...font(86, 700, { color: '#fff' }) }}>Todo recorde começa<br /><span style={{ color: C.coral }}>do mesmo jeito.</span></Rise>
      </AbsoluteFill>}

      {/* B · the beginning (b-roll) */}
      {eB > 0 && <AbsoluteFill style={{ opacity: eB }}>
        <Clip src="broll/h1_amanhecer.mp4" from={4.3} dur={5.6} rate={.88} z0={1.02} z1={1.1} />
        <Clip src="broll/h2_travesseiros.mp4" from={9.9} dur={3.6} rate={1} z0={1.06} z1={1.12} pan={1} />
        <Clip src="broll/h3_chegada.mp4" from={13.5} dur={3.5} rate={1} z0={1.04} z1={1.1} />
        <Caption t={t} t0={Wl('n2', 'porta') - .2} t1={9.5} a="Com uma porta que se abre…" y={760} size={64} />
        <Caption t={t} t0={V('n3') - .1} t1={16.4} a="Novembro começou" b="como qualquer outro mês." y={700} size={68} />
        <Letterbox k={eo(pr(t, 4.3, .8))} />
      </AbsoluteFill>}

      {/* C · day after day: daily chart */}
      {eC > 0 && <AbsoluteFill style={{ opacity: eC }}>
        <Rise t={t} t0={V('n4') - .1} t1={27.2} style={{ position: 'absolute', left: 180, top: 120, ...font(84, 700, { color: C.navy }) }}>Dia após dia.</Rise>
        <Rise t={t} t0={Wl('n4', 'atendimento') - .2} t1={27.2} style={{ position: 'absolute', left: 180, top: 222, ...font(40, 600, { color: C.slate, letterSpacing: 0 }) }}>
          Cada atendimento virou confiança. <span style={{ color: C.coral }}>Cada confiança, uma venda.</span></Rise>
        <DailyChart t={t} t0={17.4} t1={26.0} />
      </AbsoluteFill>}

      {/* D · Black Friday */}
      {eD > 0 && <AbsoluteFill style={{ opacity: eD }}>
        <Clip src="broll/h4_black.mp4" from={27.3} dur={6.2} rate={.82} z0={1.04} z1={1.12} pan={-1} />
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(14,19,28,.85) 0%, rgba(14,19,28,.5) 45%, rgba(14,19,28,.1) 75%)', opacity: 1 - pr(t, 33.0, .5) }} />
        {t < 33.6 && <>
          <Rise t={t} t0={V('n5') - .1} t1={33.2} style={{ position: 'absolute', left: 150, top: 300, ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>BLACK FRIDAY · 24 A 30/11</Rise>
          <Rise t={t} t0={Wl('n5', 'mais') - .3} t1={33.2} style={{ position: 'absolute', left: 140, top: 360, ...font(150, 700, { color: '#fff' }) }}>{brl(2041793 * eo(pr(t, Wl('n5', 'mais') - .3, 1.6)))}</Rise>
          <Rise t={t} t0={Wl('n5', 'reais') + .1} t1={33.2} style={{ position: 'absolute', left: 150, top: 540, ...font(48, 600, { color: 'rgba(255,255,255,.88)', letterSpacing: 0 }) }}>313 pedidos <span style={{ color: C.coral }}>·</span> 44,7 por dia</Rise>
        </>}
        {/* best day */}
        {t > 33.0 && <AbsoluteFill style={{ opacity: eo(pr(t, 33.0, .5)), background: `radial-gradient(1000px 700px at 70% 50%, ${C.dark2} 0%, ${C.dark} 75%)` }}>
          <Rays t={t} t0={Wl('n6', 'setenta') - .2} cx={1340} cy={520} k0={.7} />
          <Rise t={t} t0={V('n6') + .2} style={{ position: 'absolute', left: 150, top: 300, ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>O MELHOR DIA DO MÊS</Rise>
          <Rise t={t} t0={Wl('n6', 'vinte') - .2} style={{ position: 'absolute', left: 140, top: 350, ...font(220, 700, { color: '#fff', letterSpacing: -8 }) }}>27/11</Rise>
          <Rise t={t} t0={Wl('n6', 'melhor') - .1} style={{ position: 'absolute', left: 150, top: 600, ...font(60, 700, { color: 'rgba(255,255,255,.9)' }) }}>R$ 474.940</Rise>
          <Rise t={t} t0={Wl('n6', 'setenta') - .25} style={{ position: 'absolute', left: 1080, top: 330, width: 560, textAlign: 'center', ...font(300, 700, { color: C.coral, letterSpacing: -10 }) }}>{Math.round(72 * eo(pr(t, Wl('n6', 'setenta') - .25, 1.1)))}</Rise>
          <Rise t={t} t0={Wl('n6', 'pedidos') - .1} style={{ position: 'absolute', left: 1080, top: 650, width: 560, textAlign: 'center', ...font(44, 600, { color: '#fff', letterSpacing: 0 }) }}>pedidos em um único dia</Rise>
        </AbsoluteFill>}
        <Letterbox k={eo(pr(t, 27.3, .6)) * (1 - pr(t, 33.0, .5))} />
      </AbsoluteFill>}

      {/* E · the reveal */}
      {eE > 0 && <AbsoluteFill style={{ opacity: eE }}>
        <Rise t={t} t0={V('n7') - .1} t1={REV - .25} style={{ position: 'absolute', top: 470, width: '100%', textAlign: 'center', ...font(76, 700, { color: C.navy }) }}>No fim do mês, os números<br /><span style={{ color: C.coral }}>contaram a nossa história.</span></Rise>
        {t > REV - .05 && t < 51.5 && <>
          <Rays t={t} t0={REV - .05} cx={960} cy={470} k0={1 - pr(t, 50.8, .6)} />
          {t < REV + 1.4 && [0, .12, .26].map((d, i) => { const k = pr(t, REV + d, 1.0); if (k <= 0 || k >= 1) return null; const r = 120 + 900 * eo(k);
            return <div key={i} style={{ position: 'absolute', left: 960 - r, top: 470 - r * .62, width: r * 2, height: r * 1.24, borderRadius: '50%', border: `${10 * (1 - k)}px solid ${[C.coral, C.slate, C.coral][i]}`, opacity: (1 - k) * .9 }} />; })}
          <Burst t={t} t0={REV} cy={470} />
          <Rise t={t} t0={REV + .05} t1={50.9} d={.5} style={{ position: 'absolute', left: 470, top: 300, ...font(120, 700, { color: C.navy }) }}>R$</Rise>
          <Rise t={t} t0={REV + .25} t1={50.9} d={.5} style={{ position: 'absolute', top: 640, width: '100%', textAlign: 'center', ...font(120, 700, { color: C.navy, letterSpacing: 6 }) }}>MILHÕES</Rise>
          <Rise t={t} t0={Wl('n8', 'dobro') - .3} t1={48.4} style={{ position: 'absolute', top: 800, width: '100%', textAlign: 'center', ...font(44, 600, { color: C.slate, letterSpacing: 0 }) }}>de faturamento em novembro · <span style={{ color: C.coral }}>quase o dobro de outubro</span></Rise>
          {(() => { const k = backO(pr(t, V('n9') - .15, .55)); if (k <= 0) return null; return <div style={{ position: 'absolute', top: 790, width: '100%', textAlign: 'center', transform: `scale(${k})`, opacity: 1 - eio(pr(t, 50.9, .4)) }}>
            <span style={{ display: 'inline-block', padding: '22px 48px', borderRadius: 80, background: C.coral, boxShadow: '0 24px 60px rgba(228,121,111,.35)', ...font(50, 700, { color: '#fff', letterSpacing: 2 }) }}>O MAIOR MÊS DA HISTÓRIA DA ZISSOU</span></div>; })()}
          {t > 50.0 && t < 51.5 && <AbsoluteFill />}
        </>}
        {/* stats grid */}
        {t > 51.0 && (() => { const cards = [['1.042', 'pedidos no mês', Wl('n10', 'mil')], ['34,7', 'pedidos por dia · outubro: 19,3', Wl('n10', 'trinta')], ['R$ 5.260', 'ticket médio', Wl('n10', 'dezenove')], ['647', 'novos clientes', Wl('n10', 'seiscentos')]];
          return <>
            <Rise t={t} t0={51.2} style={{ position: 'absolute', top: 150, width: '100%', textAlign: 'center', ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>NOVEMBRO EM NÚMEROS</Rise>
            {cards.map(([v, l, ts], i) => { const q = eo5(pr(t, ts - .15, .6)); if (q <= 0) return null; const x = 180 + (i % 2) * 800, y = 250 + Math.floor(i / 2) * 330;
              return <div key={i} style={{ position: 'absolute', left: x, top: y + (1 - q) * 40, width: 760, height: 290, borderRadius: 40, background: '#fff', boxShadow: '0 30px 80px rgba(20,27,38,.08)', opacity: q, padding: '50px 56px', boxSizing: 'border-box' }}>
                <div style={font(130, 700, { color: i === 3 ? C.coral : C.navy, letterSpacing: -4 })}>{v}</div>
                <div style={{ marginTop: 18, ...font(36, 600, { color: C.slate, letterSpacing: 0 }) }}>{l}</div></div>; })}
          </>; })()}
      </AbsoluteFill>}

      {/* F · Brazil */}
      {eF > 0 && <AbsoluteFill style={{ opacity: eF }}>
        <Rise t={t} t0={V('n11') - .1} style={{ position: 'absolute', left: 180, top: 250, ...font(40, 600, { color: C.slate, letterSpacing: 0 }) }}>Do Acre ao Rio Grande do Sul</Rise>
        <Rise t={t} t0={Wl('n11', 'vinte') - .2} style={{ position: 'absolute', left: 170, top: 320, ...font(250, 700, { color: C.navy, letterSpacing: -10 }) }}>22</Rise>
        <Rise t={t} t0={Wl('n11', 'estados') - .1} style={{ position: 'absolute', left: 180, top: 590, ...font(64, 700, { color: C.coral }) }}>estados<br /><span style={{ color: C.navy }}>+ Distrito Federal</span></Rise>
        {UF.map((u, i) => { const q = backO(pr(t, V('n11') + .3 + i * .12, .4)); if (q <= 0) return null; const col = i % 6, row = Math.floor(i / 6);
          return <div key={u} style={{ position: 'absolute', left: 1110 + col * 122, top: 270 + row * 122, width: 104, height: 104, borderRadius: 30, transform: `scale(${q})`, background: i === 0 ? C.coral : i < 4 ? C.navy : '#fff', boxShadow: '0 14px 40px rgba(20,27,38,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...font(38, 700, { color: i < 4 ? '#fff' : C.navy, letterSpacing: 1 }) }}>{u}</div>; })}
      </AbsoluteFill>}

      {/* G · what Brazil took home */}
      {eG > 0 && <AbsoluteFill style={{ opacity: eG }}>
        {t < 75.6 && <>
          <Rise t={t} t0={68.0} t1={75.3} style={{ position: 'absolute', left: 180, top: 200, ...font(30, 600, { color: C.coral, letterSpacing: 10 }) }}>QUASE</Rise>
          <Rise t={t} t0={Wl('n12', 'quase') - .15} t1={75.3} style={{ position: 'absolute', left: 170, top: 240, ...font(240, 700, { color: C.navy, letterSpacing: -10 }) }}>{Math.round(800 * eo(pr(t, Wl('n12', 'quase'), 1.4)))}</Rise>
          <Rise t={t} t0={Wl('n12', 'travesseiros') - .1} t1={75.3} style={{ position: 'absolute', left: 180, top: 500, ...font(60, 700, { color: C.slate }) }}>travesseiros</Rise>
          <Rise t={t} t0={Wl('n12', 'trezentos') - .2} t1={75.3} style={{ position: 'absolute', left: 1010, top: 240, ...font(240, 700, { color: C.coral, letterSpacing: -10 }) }}>{Math.round(346 * eo(pr(t, Wl('n12', 'trezentos') - .2, 1.3)))}</Rise>
          <Rise t={t} t0={Wl('n12', 'colchoes') - .1} t1={75.3} style={{ position: 'absolute', left: 1020, top: 500, ...font(60, 700, { color: C.slate }) }}>colchões</Rise>
          <Rise t={t} t0={Wl('n12', 'cada') - .2} t1={75.3} style={{ position: 'absolute', top: 760, width: '100%', textAlign: 'center', ...font(56, 700, { color: C.navy }) }}>Cada um, <span style={{ color: C.coral }}>uma noite melhor na casa de alguém.</span></Rise>
        </>}
        {t > 75.2 && <>
          <Rise t={t} t0={75.3} style={{ position: 'absolute', left: 180, top: 120, ...font(30, 600, { color: C.coral, letterSpacing: 10 }) }}>MAIS VENDIDOS · UNIDADES</Rise>
          {PRODUCTS.map(([n, u], i) => { const q = eo(pr(t, 75.4 + i * .14, .7)); const y = 190 + i * 92, blue = i === 6;
            return <div key={n} style={{ position: 'absolute', left: 180, top: y, opacity: clamp(q * 2) }}>
              <div style={{ width: 600, ...font(34, blue ? 700 : 600, { color: blue ? C.coral : C.navy, letterSpacing: 0 }) }}>{n}</div>
              <div style={{ position: 'absolute', left: 620, top: 2, height: 46, width: 880 * u / 318 * q, borderRadius: 23, background: blue ? C.coral : i < 3 ? C.navy : C.slate }} />
              <div style={{ position: 'absolute', left: 640 + 880 * u / 318 * q, top: 2, ...font(34, 700, { color: C.navy, letterSpacing: 0 }) }}>{Math.round(u * q)}</div></div>; })}
          {(() => { const k = backO(pr(t, Wl('n13', 'campeao') - .1, .55)); if (k <= 0) return null; return <div style={{ position: 'absolute', top: 852, width: '100%', textAlign: 'center', transform: `scale(${k})` }}>
            <span style={{ display: 'inline-block', padding: '18px 34px', borderRadius: 60, background: C.coral, ...font(34, 700, { color: '#fff', letterSpacing: 0 }) }}>★ Blue G3: campeão de faturamento · R$ 1,6 mi</span></div>; })()}
          <Rise t={t} t0={Wl('n13', 'junto') - .2} style={{ position: 'absolute', top: 950, width: '100%', textAlign: 'center', ...font(44, 700, { color: C.navy }) }}>Blue G3 + Coral Firme G3 ≈ <span style={{ color: C.coral }}>R$ 3 milhões</span></Rise>
        </>}
      </AbsoluteFill>}

      {/* H · the team */}
      {eH > 0 && <AbsoluteFill style={{ opacity: eH }}>
        <Clip src="broll/h5_aperto.mp4" from={82.4} dur={6.0} rate={.84} z0={1.05} z1={1.13} />
        <AbsoluteFill style={{ background: 'rgba(14,19,28,.35)' }} />
        <Caption t={t} t0={Wl('n14', 'tras') - .3} t1={88.6} a="Por trás de cada pedido," b="tem uma pessoa." y={680} size={72} />
        {t > 88.2 && <AbsoluteFill style={{ opacity: eo(pr(t, 88.2, .5)), background: C.dark }}>
          <Rise t={t} t0={Wl('n14', 'time') - .15} t1={V('n14b') - .5} style={{ position: 'absolute', top: 400, width: '100%', textAlign: 'center', ...font(110, 700, { color: 'rgba(255,255,255,.85)' }) }}>Tem um time.</Rise>
          <Rise t={t} t0={Wl('n14', 'voce') - .1} t1={V('n14b') - .5} style={{ position: 'absolute', top: 540, width: '100%', textAlign: 'center', ...font(150, 700, { color: C.coral }) }}>Tem você.</Rise>
          {/* every area: montage + area names */}
          {t > V('n14b') - .5 && t < V('n14c') && (() => { const a0 = V('n14b') - .5, kA = eo(pr(t, a0, .6)) * (1 - eio(pr(t, V('n14c') - .6, .55)));
            const areas = [['VENDAS', 'vendas'], ['TECNOLOGIA', 'tecnologia'], ['MARKETING', 'marketing'], ['PRODUTOS', 'produtos'], ['SUPPLY', 'supply'], ['FINANCEIRO', 'financeiro'], ['PÓS-VENDA', 'posvenda']];
            const tCada = Wl('n14b', 'cada');
            return <AbsoluteFill style={{ opacity: kA }}>
              <Clip src="broll/h2_travesseiros.mp4" from={a0} dur={3.3} rate={.95} z0={1.08} z1={1.14} />
              <Clip src="broll/h3_chegada.mp4" from={a0 + 3.3} dur={3.3} rate={1} z0={1.05} z1={1.12} />
              <Clip src="broll/h4_black.mp4" from={a0 + 6.6} dur={4.4} rate={.9} z0={1.06} z1={1.14} />
              <AbsoluteFill style={{ background: 'rgba(14,19,28,.62)' }} />
              <Rise t={t} t0={a0 + .2} t1={tCada - .35} style={{ position: 'absolute', top: 360, width: '100%', textAlign: 'center', ...font(28, 600, { color: C.coral, letterSpacing: 14 }) }}>OBRIGADO A CADA ÁREA</Rise>
              {areas.map(([n, w], i) => { const t0 = Wl('n14b', w) - .12, t1 = i < areas.length - 1 ? Wl('n14b', areas[i + 1][1]) - .6 : tCada - .65;
                return <Rise key={n} t={t} t0={t0} t1={t1} d={.4} dy={50} style={{ position: 'absolute', top: 430, width: '100%', textAlign: 'center', ...font(170, 700, { color: '#fff', letterSpacing: 6 }) }}>{n}</Rise>; })}
              <Rise t={t} t0={Wl('n14b', 'lojas') - .1} t1={Wl('n14b', 'tecnologia') - .6} style={{ position: 'absolute', top: 640, width: '100%', textAlign: 'center', ...font(40, 600, { color: C.coral, letterSpacing: 10 }) }}>LOJAS · ONLINE</Rise>
              <Rise t={t} t0={tCada - .12} style={{ position: 'absolute', top: 400, width: '100%', textAlign: 'center', ...font(120, 700, { color: '#fff' }) }}>Cada área.<br /><span style={{ color: C.coral }}>Cada pessoa.</span></Rise>
              <Letterbox k={1} />
            </AbsoluteFill>; })()}
          {/* pride */}
          {t > V('n14c') - .4 && t < V('n15') + .2 && <>
            <div style={{ position: 'absolute', left: 960 - 800, top: 520 - 800, width: 1600, height: 1600, borderRadius: '50%', opacity: .6 + .2 * Math.sin(t * 1.5), background: 'radial-gradient(closest-side, rgba(228,121,111,.22), rgba(228,121,111,0))' }} />
            {Array.from({ length: 26 }, (_, i) => { const x = (i * 211) % 1920, sp = 18 + (i * 7) % 22, y = 1080 - ((t - V('n14c')) * sp * 3 + i * 97) % 1200, r = 6 + (i * 5) % 14;
              return <div key={i} style={{ position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: i % 3 ? 'rgba(228,121,111,.35)' : 'rgba(255,255,255,.25)', filter: 'blur(2px)' }} />; })}
          </>}
          <Rise t={t} t0={V('n14c') - .1} t1={Wl('n14c', 'muito') - .45} d={.9} style={{ position: 'absolute', top: 400, width: '100%', textAlign: 'center', ...font(96, 700, { color: '#fff' }) }}>É impressionante<br /><span style={{ color: C.coral }}>o que esse time vem entregando.</span></Rise>
          <Rise t={t} t0={Wl('n14c', 'muito') - .3} t1={V('n15') - .4} d={.9} style={{ position: 'absolute', top: 400, width: '100%', textAlign: 'center', ...font(96, 700, { color: '#fff' }) }}>Muito orgulho do que<br /><span style={{ color: C.coral }}>estamos construindo juntos.</span></Rise>
          <Rise t={t} t0={V('n15') - .1} d={1.0} style={{ position: 'absolute', top: 400, width: '100%', textAlign: 'center', ...font(170, 700, { color: '#fff' }) }}>Obrigado, time.</Rise>
          <Rise t={t} t0={Wl('n15', 'coracao') - .2} d={.8} style={{ position: 'absolute', top: 640, width: '100%', textAlign: 'center', ...font(64, 700, { color: C.coral }) }}>De coração.</Rise>
        </AbsoluteFill>}
        <Letterbox k={eo(pr(t, 82.4, .6)) * (1 - pr(t, 88.2, .5))} />
      </AbsoluteFill>}

      {/* P · Black Zissou 2026 winners */}
      {eP > 0 && <AbsoluteFill style={{ opacity: eP, background: `radial-gradient(1200px 800px at 50% 35%, #2B2230 0%, ${C.dark} 75%)` }}><Podium t={t} /></AbsoluteFill>}

      {/* I · 2026 + December */}
      {eI > 0 && <AbsoluteFill style={{ opacity: eI }}>
        {t < 146.6 && <>
          <Rise t={t} t0={V('n16') - .1} t1={146.2} style={{ position: 'absolute', top: 230, width: '100%', textAlign: 'center', ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>2026 · O MAIOR ANO DA NOSSA HISTÓRIA</Rise>
          <Rise t={t} t0={Wl('n16', 'quase') - .2} t1={146.2} style={{ position: 'absolute', top: 300, width: '100%', textAlign: 'center', ...font(170, 700, { color: C.navy, letterSpacing: -6 }) }}><span style={{ fontSize: 80, color: C.slate, letterSpacing: 0 }}>quase </span>R$ 30 milhões</Rise>
          <Rise t={t} t0={Wl('n16', 'falta') - .3} t1={146.2} style={{ position: 'absolute', top: 600, width: '100%', textAlign: 'center', ...font(64, 700, { color: C.coral }) }}>E ainda falta dezembro.</Rise>
        </>}
        {t > 146.2 && <>
          <Rise t={t} t0={V('n17') - .1} style={{ position: 'absolute', left: 180, top: 140, ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>DEZEMBRO</Rise>
          <Rise t={t} t0={V('n17') + .1} style={{ position: 'absolute', left: 170, top: 190, ...font(100, 700, { color: C.navy }) }}>Vai ser <span style={{ color: C.coral }}>incrível.</span></Rise>
          {[['Ações especiais', 'pensadas nos nossos clientes', Wl('n17', 'acoes'), C.navy], ['Cashback de novembro', 'sua ferramenta de negociação na loja', Wl('n17', 'cashback'), C.coral],
            ['Premiações', 'para o time de vendas', Wl('n18', 'premiacoes'), C.slate], ['Incentivos', 'quem performa, cresce e é valorizado', Wl('n18', 'incentivos'), C.navy]].map(([a, b, ts, col], i) => {
            const q = eo5(pr(t, ts - .2, .6)); if (q <= 0) return null; const x = 180 + (i % 2) * 800, y = 390 + Math.floor(i / 2) * 270;
            return <div key={i} style={{ position: 'absolute', left: x, top: y + (1 - q) * 40, width: 760, height: 230, borderRadius: 40, background: '#fff', boxShadow: '0 30px 80px rgba(20,27,38,.08)', opacity: q, padding: '44px 52px', boxSizing: 'border-box', borderLeft: `14px solid ${col}` }}>
              <div style={font(56, 700, { color: col })}>{a}</div><div style={{ marginTop: 16, ...font(32, 600, { color: C.slate, letterSpacing: 0 }) }}>{b}</div></div>; })}
        </>}
      </AbsoluteFill>}

      {/* J · finale */}
      {eJ > 0 && <AbsoluteFill style={{ opacity: eJ }}>
        <Clip src="broll/h6_noite.mp4" from={164.2} dur={4.6} rate={1} z0={1.08} z1={1.02} />
        <AbsoluteFill style={{ background: 'rgba(14,19,28,.35)' }} />
        <Caption t={t} t0={V('n19') - .1} t1={Wl('n19', 'agora') - .55} a="Novembro foi histórico." y={700} size={80} />
        <Letterbox k={eo(pr(t, 164.2, .6)) * (1 - pr(t, Wl('n19', 'agora') - .3, .5))} />
        {t > Wl('n19', 'agora') - .35 && <AbsoluteFill style={{ opacity: eo(pr(t, Wl('n19', 'agora') - .35, .5)), background: `radial-gradient(1000px 700px at 50% 45%, ${C.dark2} 0%, ${C.dark} 75%)` }}>
          <div style={{ position: 'absolute', left: 960 - 520, top: 430 - 520, width: 1040, height: 1040, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(228,121,111,.32), rgba(228,121,111,0))' }} />
          <Rise t={t} t0={Wl('n19', 'agora') + .05} style={{ position: 'absolute', top: 720, width: '100%', textAlign: 'center', ...font(84, 700, { color: '#fff' }) }}>Agora, vamos fazer <span style={{ color: C.coral }}>dezembro</span><br />ainda maior.</Rise>
          <Rise t={t} t0={171.2} style={{ position: 'absolute', top: 960, width: '100%', textAlign: 'center', ...font(26, 600, { color: 'rgba(255,255,255,.6)', letterSpacing: 16 }) }}>ZISSOU · NOVEMBRO 2026</Rise>
        </AbsoluteFill>}
      </AbsoluteFill>}
      </AbsoluteFill>

      {/* 3D layer: "5,5" and the final icon */}
      <AbsoluteFill style={{ transform: shake }}>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} shape={assets.shape} num={assets.num} />
        </ThreeCanvas>
      </AbsoluteFill>
      {/* flash on the reveal */}
      {t > REV - .05 && t < REV + .5 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.95), rgba(255,255,255,0) 60%)', opacity: 1 - pr(t, REV, .45) }} />}
      {/* film grain-ish vignette + fades */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,.18) 100%)', pointerEvents: 'none' }} />
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(1 - eo(pr(ta, 0, .9)), eio(pr(t, T.duration - 1.2, 1.2))), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
