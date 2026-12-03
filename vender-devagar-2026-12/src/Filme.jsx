import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import F from './film.json';

// "Para vender rápido, aprenda a vender devagar" · filme motivacional para o time de vendas Zissou
// (linha do tempo em src/film.json, gerada por scripts/cues.py; mesma linguagem visual dos filmes da reunião mensal)
const C = { coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', blush: '#FFD3CC', slate: '#5A7196', slateL: '#E3E9F3', navy: '#293C4D', bg: '#F7F5F2', dark: '#0E131C', dark2: '#1B2638', gold: '#F2B45A' };
const V = F.vo, CH = Object.fromEntries(F.chapters.map(c => [c.n, c.t])), CARD = F.card, END = F.end, D = F.duration;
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
const shadow = { textShadow: '0 6px 34px rgba(0,0,0,.5)' };
const GB = s => s.replace('broll/', 'broll_g/'); // todas as cenas com a mesma cor de cinema (scripts/grade.sh)
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
// palavra-chave que acende no exato momento em que é falada
const K = ({ t, at, base = '#ffffff', to = C.coral, children }) => { const k = eo(pr(t, at - .06, .2)), pop = Math.exp(-Math.pow((t - at - .1) * 5.5, 2));
  return <span style={{ display: 'inline-block', color: mix(base, to, k), transform: `translateY(${-9 * pop}px) scale(${1 + .04 * pop})`, textShadow: `0 0 ${34 * pop}px rgba(228,121,111,${.75 * pop})` }}>{children}</span>; };
const camT = (t, a, b, dir = 1) => { const p = pr(t, a, b - a); return `perspective(2400px) rotateY(${(.5 - p) * 2.6 * dir}deg) rotateX(${(p - .5) * 1.2}deg) scale(${1.0 + .05 * eio(p)})`; };
const Orbs = ({ t }) => <>{Array.from({ length: 9 }, (_, i) => { const r = 140 + (i * 67) % 180, x = (i * 389) % 1920 + Math.sin(t * .13 + i) * 90, y = (i * 211) % 1080 + Math.cos(t * .11 + i * 2) * 60;
  return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', filter: 'blur(40px)', background: i % 3 ? 'rgba(228,121,111,.065)' : 'rgba(90,113,150,.07)' }} />; })}</>;

// ---------- blocos ----------
const Rise = ({ t, t0, t1 = 1e9, children, style, d = .7, dy = 34 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .4));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.25) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 14}px)`, filter: `blur(${(1 - k) * 12 + ko * 6}px)` }}>{children}</div>;
};
const Center = ({ top, children, style }) => <div style={{ position: 'absolute', top, left: 0, width: 1920, textAlign: 'center', ...style }}>{children}</div>;
const Punch = ({ t, t0, t1, top, children, style, dim = 1 }) => { const k = eo5(pr(t, t0, .28)), ko = t1 ? eio(pr(t, t1, .15)) : 0; if (k <= 0 || ko >= 1) return null;
  return <Center top={top} style={{ opacity: k * (1 - ko) * dim, transform: `scale(${1.22 - .22 * k + .035 * pr(t, t0, 1.6)})`, ...style }}>{children}</Center>; };
const ClipInnerStart = ({ start, ...p }) => { const f = useCurrentFrame(), k = f / (p.dur * 30);
  return <AbsoluteFill style={{ overflow: 'hidden' }}><OffthreadVideo src={staticFile(GB(p.src))} startFrom={Math.round(start * 30)} playbackRate={p.rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${(p.z0 ?? 1.04) + ((p.z1 ?? 1.13) - (p.z0 ?? 1.04)) * k}) translateX(${(p.x0 ?? 0) + ((p.x1 ?? 0) - (p.x0 ?? 0)) * k}px)`, filter: p.blur ? `blur(${p.blur}px)` : 'none' }} /></AbsoluteFill>; };
// cena gerada: from/dur em segundos; start = segundos dentro do clipe; a velocidade se ajusta a um clipe de 5 s
const Clip = ({ src, from, dur, rate, start = 0, srcDur = 5.0, ...p }) => { const r = rate ?? Math.min(1, (srcDur - start - .05) / dur);
  return <Sequence from={Math.round(from * 30)} durationInFrames={Math.max(1, Math.round(dur * 30))} layout="none"><ClipInnerStart src={src} rate={r} dur={dur} start={start} {...p} /></Sequence>; };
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
  <div style={{ ...style, transform: `scale(${backO(k)})`, opacity: clamp(k * 2) }}><span style={{ display: 'inline-block', padding: `${size * .45}px ${size * .95}px`, borderRadius: 100, background: bg, boxShadow: '0 18px 50px rgba(20,27,38,.18)', ...font(size, 700, { color: fg, letterSpacing: 1 }) }}>{children}</span></div>;
const Flare = ({ t, t0, y = 520, col = '255,214,196' }) => { const k = pr(t, t0 - .04, .9); if (k <= 0 || k >= 1) return null; const a = (1 - k) * (1 - k), w = 600 + 1700 * eo(k);
  return <div style={{ position: 'absolute', left: 960 - w / 2, top: y - 60, width: w, height: 120, mixBlendMode: 'screen', pointerEvents: 'none', opacity: a }}>
    <div style={{ position: 'absolute', left: 0, top: 57, width: w, height: 6, borderRadius: 3, background: `linear-gradient(90deg, rgba(${col},0), rgba(255,255,255,1) 50%, rgba(${col},0))` }} />
    <div style={{ position: 'absolute', left: w * .15, top: 30, width: w * .7, height: 60, background: `radial-gradient(closest-side, rgba(${col},.55), rgba(${col},0))` }} /></div>; };
const Grain = ({ frame }) => <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .16, overflow: 'hidden' }}>
  <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>;
const Glow = ({ x = 960, y = 540, r = 600, a = .26, col = '228,121,111' }) => <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(${col},${a}), rgba(${col},0))` }} />;
const Dust = ({ t, n = 46, a = 1 }) => <>{Array.from({ length: n }, (_, i) => { const ang = i * 2.39996, r = 120 + (i * 53) % 760 + t * (14 + i % 7 * 5) % 300;
  return <div key={i} style={{ position: 'absolute', left: 960 + Math.cos(ang) * r * 1.5, top: 540 + Math.sin(ang) * r * .75, width: 2 + i % 4, height: 2 + i % 4, borderRadius: '50%', background: i % 3 ? 'rgba(255,200,185,.55)' : 'rgba(255,255,255,.5)', opacity: a * (.5 + .5 * Math.sin(t * 1.3 + i)) }} />; })}</>;
const Dark = ({ children, a = 1 }) => <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 50% 45%, ${C.dark2} 0%, ${C.dark} 75%)`, opacity: a }}>{children}</AbsoluteFill>;
const Label = ({ t, t0, t1, top, children, color = C.coral }) => <Rise t={t} t0={t0} t1={t1}><Center top={top} style={font(30, 600, { color, letterSpacing: 16 })}>{children}</Center></Rise>;
// risco que atravessa uma linha de texto (centro da tela, largura w)
const Strike = ({ t, t0, top, w, col = C.coral }) => { const k = eio(pr(t, t0, .45)); return k > 0 && <div style={{ position: 'absolute', top, left: 960 - w / 2, width: w * k, height: 9, borderRadius: 5, background: col, boxShadow: '0 0 24px rgba(228,121,111,.6)' }} />; };

// cartão de capítulo vivo: imagem do capítulo desfocada em movimento, título palavra por palavra e feixe de luz
const CARD_BG = { 1: 'broll/h1_amanhecer.mp4', 2: 'broll/fechamento_costas.mp4', 3: 'broll/loja_vendedor_tablet.mp4', 4: 'broll/h5_aperto.mp4', 5: 'broll/sp_amanhecer.mp4' };
function ChapterCard({ t, n, title }) {
  const a = CH[n], b = a + CARD; const e1 = env(t, a - .05, b + .05, .25, .3); if (e1 <= 0) return null;
  const p = pr(t, a, CARD), z = 1 + .1 * eio(p), out = eio(pr(t, b - .35, .35)), sweep = eio(pr(t, a + .2, .9)), st = pr(t, a + .8, 1.2);
  const num = { ...font(250, 700, { letterSpacing: 4 }) }, lw = 660 * eo(pr(t, a + .3, .8)) + 260 * eio(pr(t, a + 1.1, 1.3));
  return <AbsoluteFill style={{ opacity: e1, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: C.dark }} />
    <Clip src={CARD_BG[n]} from={a - .05} dur={CARD + .15} blur={9} z0={1.2} z1={1.05} x0={-40} x1={40} />
    <AbsoluteFill style={{ background: 'radial-gradient(1200px 800px at 50% 45%, rgba(27,38,56,.6) 0%, rgba(14,19,28,.88) 78%)' }} />
    <AbsoluteFill style={{ transform: `scale(${z + out * .35}) rotate(${(p - .5) * 1.4}deg)`, filter: `blur(${out * 10}px)` }}>
      <Glow y={470} r={700} a={.2 + .06 * Math.sin(t * 3.2)} /><Dust t={t * 2.4} a={.8} />
      <Label t={t} t0={a + .05} top={300}>PASSO</Label>
      <Rise t={t} t0={a + .1} d={.8}><Center top={345} style={{ ...num, color: 'transparent', WebkitTextStroke: '3px rgba(255,255,255,.85)' }}>{pad(n)}</Center>
        <Center top={345} style={{ ...num, color: C.coral, clipPath: `inset(0 ${(1 - sweep) * 100}% 0 0)`, textShadow: '0 0 60px rgba(228,121,111,.45)' }}>{pad(n)}</Center></Rise>
      <div style={{ position: 'absolute', top: 650, left: 960 - lw / 2, width: lw, height: 3, borderRadius: 2, background: `linear-gradient(90deg, rgba(228,121,111,0), ${C.coral}, rgba(228,121,111,0))` }} />
      <Center top={685} style={font(96, 700, { color: '#fff' })}>{title.split(' ').map((w, i) => { const k = eo5(pr(t, a + .4 + i * .14, .6));
        return <span key={i} style={{ display: 'inline-block', marginRight: '.24em', opacity: clamp(k * 1.3), transform: `translateY(${(1 - k) * 40}px)`, filter: `blur(${(1 - k) * 10}px)` }}>{w}</span>; })}</Center>
    </AbsoluteFill>
    {st > 0 && st < 1 && <div style={{ position: 'absolute', top: -300, left: -700 + 3400 * eio(st), width: 260, height: 1700, transform: 'rotate(20deg)', mixBlendMode: 'screen', background: 'linear-gradient(90deg, rgba(255,220,200,0), rgba(255,220,200,.22), rgba(255,220,200,0))' }} />}
  </AbsoluteFill>;
}

// celular com uma conversa fictícia (sem nomes nem números)
function Phone({ t, t0, x = 560 }) {
  const k = eo5(pr(t, t0, .7)); if (k <= 0) return null;
  const b1 = backO(pr(t, W('s04', 'chama') - .1, .45)), b2 = backO(pr(t, W('s04', 'chama') + .55, .45)), typing = pr(t, W('s04', 'nao') - .2, .3);
  const bub = (kk, txt, mine, top) => kk > 0 && <div style={{ position: 'absolute', top, [mine ? 'right' : 'left']: 26, maxWidth: 300, padding: '18px 22px', borderRadius: 26, background: mine ? C.coral : '#fff', boxShadow: '0 8px 24px rgba(41,60,77,.12)', transformOrigin: mine ? 'right bottom' : 'left bottom', transform: `scale(${kk})`, ...font(27, 600, { color: mine ? '#fff' : C.navy, lineHeight: 1.25, letterSpacing: 0 }) }}>{txt}</div>;
  return <div style={{ position: 'absolute', left: x - 210, top: 150 + (1 - k) * 80, width: 420, height: 800, borderRadius: 64, background: '#1A2230', boxShadow: '0 50px 120px rgba(41,60,77,.3)', opacity: k, transform: `rotate(${-4 + 3 * (1 - k)}deg)` }}>
    <div style={{ position: 'absolute', left: 16, top: 16, right: 16, bottom: 16, borderRadius: 50, background: '#F3EFEA', overflow: 'hidden' }}>
      <div style={{ height: 120, background: C.navy, display: 'flex', alignItems: 'flex-end', padding: '0 0 22px 28px', boxSizing: 'border-box' }}>
        <div style={{ width: 54, height: 54, borderRadius: 27, background: C.coral, marginRight: 16 }} />
        <div><div style={font(28, 700, { color: '#fff', letterSpacing: 0 })}>Cliente</div><div style={font(20, 600, { color: 'rgba(255,255,255,.65)', letterSpacing: 0 })}>online</div></div></div>
      {bub(b1, 'Oi! Estou procurando um colchão novo.', false, 170)}
      {bub(b2, 'Vocês podem me ajudar?', false, 300)}
      {typing > 0 && <div style={{ position: 'absolute', right: 26, top: 400, padding: '20px 26px', borderRadius: 26, background: C.coral, opacity: typing, display: 'flex', gap: 10 }}>{[0, 1, 2].map(i => <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: '#fff', opacity: .45 + .55 * Math.max(0, Math.sin(t * 7 - i * .9)) }} />)}</div>}
    </div></div>;
}

// pergunta grande sobre a cena (o cliente no centro da conversa)
function Question({ t, a, n, lines, key1 }) {
  return <>
    <Label t={t} t0={a} top={290}>{`PERGUNTE · ${n}/4`}</Label>
    <Rise t={t} t0={a + .05}><Center top={330} style={font(160, 700, { color: C.coral, lineHeight: .9, ...shadow })}>“</Center></Rise>
    {lines.map((l, i) => <Rise key={i} t={t} t0={a + .1 + i * .15}><Center top={470 + i * 118} style={font(lines.length > 1 ? 100 : 112, 700, { color: '#fff', ...shadow })}>
      {l.split(' ').map((w, j) => { const plain = w.replace(/[?,.]/g, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        return <span key={j}>{plain === key1 ? <K t={t} at={W(['s07', 's08', 's09', 's10'][n - 1], key1)}>{w}</K> : w}{' '}</span>; })}</Center></Rise>)}
  </>;
}

// ---------- 3D: o ícone Zissou ----------
function Env() { const { gl, scene } = useThree(); useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .9; }, [gl, scene]); return null; }
function buildIcon(shape) {
  const mat = new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .26, clearcoat: 1, clearcoatRoughness: .06, sheen: .4, sheenColor: '#ffc9bd' });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const ig = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 10, curveSegments: 24 }); ig.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(ig, mat)); icon.userData.w = 1.667 + .24; return icon;
}
function iconState(t) {
  if (t < 6.5) { const k = eo(pr(t, .35, 2.2)), push = eio(pr(t, 5.35, 1.0));
    return { x: 960, y: 360 - 40 * (1 - k), w: (40 + 380 * backO(pr(t, .35, 2.2))) * (1 + push * 7), ry: (1 - eo(pr(t, .35, 2.7))) * Math.PI * 3 + Math.sin(t * 1.1) * .25, rx: .15 + (1 - k) * .5, op: 1 - pr(t, 5.95, .35) }; }
  const a = END + .9; if (t > a) { const k = backO(pr(t, a, 1.1)); return { x: 960, y: 330, w: 260 * k, ry: (1 - eo(pr(t, a, 1.7))) * -Math.PI * 2 + Math.sin(t * 1.1) * .28, rx: .12 }; }
  return null;
}
function Scene3D({ t, icon }) {
  const s2 = iconState(t);
  if (!s2 || s2.w < 2 || (s2.op ?? 1) < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s2.x), wy(s2.y + Math.sin(t * 1.4) * 5), 0); icon.rotation.set(s2.rx || 0, s2.ry || 0, 0); icon.scale.setScalar(s2.w * U / icon.userData.w); }
  return (<><Env /><ambientLight intensity={.35} /><directionalLight position={[3, 5, 8]} intensity={1.6} /><directionalLight position={[-7, 4, -6]} intensity={2.2} color="#FFB9AC" /><directionalLight position={[8, -3, -5]} intensity={1.2} color="#BFD0F0" /><primitive object={icon} /></>);
}

// ---------- janelas das cenas [entra, sai] ----------
const B = c => CH[c] + CARD - .05; // primeira cena depois do cartão
const S = {
  O: [0, 6.35], A1: [6.25, V.s02 - .08], A2: [V.s02 - .1, V.s03 - .3], A3: [V.s03 - .35, CH[1] + .1],
  B1: [B(1), W('s04', 'chama') - .25], B2: [W('s04', 'chama') - .3, V.s05 - .3], B3: [V.s05 - .35, CH[2] + .1],
  C1: [B(2), V.s08 - .3], C2: [V.s08 - .35, V.s09 - .3], C3: [V.s09 - .35, V.s10 - .3], C4: [V.s10 - .35, CH[3] + .1],
  D1: [B(3), V.s12 - .3], D2: [V.s12 - .35, V.s13 - .3], D3: [V.s13 - .35, CH[4] + .1],
  E1: [B(4), V.s15 - .3], E2: [V.s15 - .35, V.s16 - .3], E3: [V.s16 - .35, CH[5] + .1],
  F1: [B(5), V.s18 - .3], F2: [V.s18 - .35, V.s19 - .3], F3: [V.s19 - .35, V.s20 - .3], F4: [V.s20 - .35, V.s21 - .3],
  G1: [V.s21 - .35, V.s24 - .3], G2: [V.s24 - .35, V.s25 - .3], G3: [V.s25 - .35, V.s26 - .12], G4: [V.s26 - .15, END + .35], H: [END + .25, D],
};
const LIGHT = ['A3', 'B2', 'D2', 'E1', 'F3'];
const FAST = new Set(['A1', 'A2', 'C2', 'C3', 'C4', 'D2', 'E2', 'F2', 'G1', 'G2', 'G3', 'G4']);
const CAM = { A3: 1, B2: -1, D2: 1, E1: -1, E3: 1, F1: -1, F3: 1, G1: -1, H: 1 };
const G2C = [W('s24', 'conversa') - .12, W('s24', 'oportunidade') - .12]; // cortes no ritmo das palavras
const WHIPS = [V.s08 - .33, V.s09 - .33, V.s10 - .33, V.s12 - .33, V.s15 - .33, V.s19 - .33, ...G2C];
const HITS = [W('s02', 'rapido'), V.s18, V.s21, V.s22, V.s23, V.s26];
const FLASH = [W('s02', 'rapido'), V.s23, V.s26];
export const SCENES = S;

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
  const e = Object.fromEntries(Object.entries(S).map(([k, [a, b]]) => [k, env(t, a, b, FAST.has(k) ? .1 : .35, FAST.has(k) ? .1 : .35)]));
  const lightBg = Math.max(...LIGHT.map(k => e[k]));
  const shake = (() => { for (const t0 of HITS) { const k = t - t0; if (k >= 0 && k < .6) { const a = 13 * Math.exp(-k * 7); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px)`; } } return ''; })();
  const whip = (() => { for (const t0 of WHIPS) { const k = (t - t0) / .2; if (k > -1 && k < 1) { const x = k < 0 ? -260 * Math.pow(k + 1, 2) : 260 * Math.pow(1 - k, 2); return { x, b: 34 * (1 - Math.abs(k)), s: 1 - Math.abs(k) }; } } return null; })();
  const cam = k => CAM[k] ? camT(t, S[k][0], S[k][1], CAM[k]) : undefined;
  const L = (k, children) => e[k] > 0 ? <AbsoluteFill style={{ opacity: e[k], transform: cam(k) }}>{children}</AbsoluteFill> : null;
  const big = (s, col = '#fff', extra = {}) => font(s, 700, { color: col, ...shadow, ...extra });
  const navy = (s, col = C.navy) => font(s, 700, { color: col });

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: lightBg, background: C.bg }}><AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 50% 0%, ${C.coralL} 0%, rgba(251,233,230,0) 60%), radial-gradient(1200px 800px at 50% 110%, ${C.slateL} 0%, rgba(227,233,243,0) 60%)` }} />{lightBg > 0 && <Orbs t={t} />}</AbsoluteFill>
      <AbsoluteFill style={{ transform: `${shake} ${whip ? `translateX(${whip.x}px)` : ''}`, filter: whip ? `blur(${whip.b}px)` : 'none' }}>

      {/* O · abertura: o ícone 3D entra */}
      {L('O', <Dark>
        <div style={{ position: 'absolute', left: 260, top: -340, width: 1400, height: 1400, borderRadius: '50%', opacity: eo(pr(t, 1.6, 1.2)), background: 'radial-gradient(closest-side, rgba(228,121,111,.30), rgba(228,121,111,0))' }} />
        {[0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: -900 + ((t - .2 - i * .55) * 1500), top: -200, width: 260, height: 1500, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,220,200,0), rgba(255,220,200,.07), rgba(255,220,200,0))' }} />)}
        <Dust t={t} a={clamp(t - .3)} />
        {(() => { const k = pr(t, 2.4, 1.1); if (k <= 0 || k >= 1) return null; return <div style={{ position: 'absolute', left: 960 - 1100 * eo(k), top: 358, width: 2200 * eo(k), height: 4, borderRadius: 2, background: 'linear-gradient(90deg, rgba(228,121,111,0), rgba(255,230,220,.95), rgba(228,121,111,0))', opacity: 1 - k, boxShadow: '0 0 30px rgba(255,200,180,.8)' }} />; })()}
        <Label t={t} t0={2.6} t1={5.5} top={600}>PARA O TIME DE VENDAS</Label>
        <Rise t={t} t0={3.1} t1={5.5}><Center top={660} style={font(84, 700, { color: '#fff' })}>Um dos maiores <span style={{ color: C.blush }}>segredos de vendas.</span></Center></Rise>
      </Dark>)}

      {/* A1 · time, hoje eu quero compartilhar (loja cheia) */}
      {L('A1', <>
        <Clip src="broll/h4_black.mp4" from={6.25} dur={S.A1[1] - 6.25} z0={1.14} z1={1.04} />
        <Grade a={.56} />
        <Punch t={t} t0={V.s01 - .05} top={360} style={big(150)}>Time,</Punch>
        <Rise t={t} t0={W('s01', 'hoje') - .2}><Center top={545} style={big(76, 'rgba(255,255,255,.92)')}>hoje eu quero compartilhar com vocês</Center></Rise>
        <Rise t={t} t0={W('s01', 'um') - .2}><Center top={650} style={big(92)}>um dos maiores <K t={t} at={W('s01', 'segredos')} to={C.blush}>segredos</K> de vendas.</Center></Rise>
        <Letterbox k={eo(pr(t, 6.25, .7))} />
      </>)}

      {/* A2 · vender rápido / vender devagar */}
      {L('A2', <Dark><Glow r={640} a={.2} />
        {(() => { const k = pr(t, W('s02', 'rapido') - .25, .5); return k > 0 && k < 1 && [0, 1, 2, 3, 4, 5].map(i => <div key={i} style={{ position: 'absolute', top: 260 + i * 46, left: -800 + 3600 * eio(k) - i * 120, width: 700, height: 4, borderRadius: 2, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.7))' }} />); })()}
        <Rise t={t} t0={V.s02 - .05} d={.35}><Center top={250} style={font(72, 700, { color: 'rgba(255,255,255,.85)' })}>Para vender</Center></Rise>
        {(() => { const k = eo5(pr(t, W('s02', 'rapido') - .08, .22)); return k > 0 && <Center top={330} style={{ ...font(190, 700, { color: '#fff', letterSpacing: -4, fontStyle: 'italic' }), transform: `translateX(${(1 - k) * -500}px) skewX(${-14 * (1 - k)}deg)`, opacity: k, filter: `blur(${(1 - k) * 18}px)` }}>RÁPIDO,</Center>; })()}
        <Rise t={t} t0={W('s02', 'precisamos') - .2}><Center top={575} style={font(64, 700, { color: 'rgba(255,255,255,.85)' })}>precisamos aprender a vender</Center></Rise>
        {(() => { const a = W('s02', 'devagar') - .1, k = eo(pr(t, a, 1.6)); return t > a && <Center top={665} style={{ ...font(170, 700, { color: C.coral, textShadow: '0 0 60px rgba(228,121,111,.45)' }), letterSpacing: -4 + 34 * k, opacity: clamp(k * 3) }}>DEVAGAR.</Center>; })()}
      </Dark>)}

      {/* A3 · mas o que isso significa? */}
      {L('A3', <>
        {(() => { const k = backO(pr(t, V.s03 - .1, .6)); return k > 0 && <Center top={200} style={{ ...font(300, 700, { color: C.coral }), transform: `rotate(${(1 - k) * -30 + Math.sin(t * 2) * 4}deg) scale(${k})` }}>?</Center>; })()}
        <Rise t={t} t0={V.s03 - .05}><Center top={600} style={navy(104)}>Mas o que isso <span style={{ color: C.coral }}>significa?</span></Center></Rise>
      </>)}

      <ChapterCard t={t} n={1} title="Sem pressa" />

      {/* B1 · quando o cliente entra na loja */}
      {L('B1', <>
        <Clip src="broll/h3_chegada.mp4" from={S.B1[0]} dur={S.B1[1] - S.B1[0]} z0={1.06} z1={1.16} />
        <Grade a={.45} />
        <Rise t={t} t0={V.s04 - .05}><Center top={780} style={big(78)}>Quando um cliente entra na nossa loja…</Center></Rise>
        <Letterbox />
      </>)}

      {/* B2 · ou chama pelo WhatsApp: não tenham pressa */}
      {L('B2', <>
        <Phone t={t} t0={S.B2[0]} x={590} />
        <Rise t={t} t0={S.B2[0] + .1}><div style={{ position: 'absolute', left: 900, top: 330, width: 900, ...font(34, 600, { color: C.slate, letterSpacing: 6 }) }}>OU CHAMA NO WHATSAPP…</div></Rise>
        <Rise t={t} t0={W('s04', 'nao') - .2}><div style={{ position: 'absolute', left: 900, top: 400, width: 960, ...navy(110) }}>Não tenham</div></Rise>
        <Rise t={t} t0={W('s04', 'pressa') - .2}><div style={{ position: 'absolute', left: 900, top: 520, width: 960, ...navy(140) }}><K t={t} at={W('s04', 'pressa')} base={C.navy}>pressa</K></div></Rise>
        <Rise t={t} t0={W('s04', 'vender') - .2}><div style={{ position: 'absolute', left: 900, top: 680, width: 960, ...navy(80, C.slate) }}>para vender.</div></Rise>
      </>)}

      {/* B3 · tenham vontade de conhecer aquela pessoa */}
      {L('B3', <>
        <Clip src="broll/loja_vendedor_tablet.mp4" from={S.B3[0]} dur={S.B3[1] - S.B3[0]} start={.5} z0={1.04} z1={1.12} />
        <Grade a={.55} />
        <Rise t={t} t0={V.s05 - .05}><Center top={400} style={big(84)}>Tenham vontade de</Center></Rise>
        <Rise t={t} t0={W('s05', 'conhecer') - .2}><Center top={505} style={big(116)}><K t={t} at={W('s05', 'conhecer')} to={C.blush}>conhecer</K> aquela pessoa.</Center></Rise>
        <Letterbox />
      </>)}

      <ChapterCard t={t} n={2} title="Pergunte" />

      {/* C1..C4 · as perguntas */}
      {L('C1', <>
        <Clip src="broll/h6_noite.mp4" from={S.C1[0]} dur={S.C1[1] - S.C1[0]} blur={3} z0={1.1} z1={1.02} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,16,32,.72), rgba(10,16,32,.55))' }} />
        <Glow x={1560} y={230} r={260} a={.35} col="200,215,255" />
        <Punch t={t} t0={V.s06 - .05} t1={V.s07 - .3} top={430} style={big(170, C.coral)}>Perguntem:</Punch>
        <Question t={t} a={V.s07 - .15} n={1} lines={['Como você tem dormido?']} key1="dormido" />
      </>)}
      {L('C2', <>
        <Clip src="broll/sp_amanhecer.mp4" from={S.C2[0]} dur={S.C2[1] - S.C2[0]} start={1} z0={1.04} z1={1.1} />
        <Grade a={.5} />
        <Question t={t} a={V.s08 - .15} n={2} lines={['Você acorda descansado?']} key1="descansado" />
      </>)}
      {L('C3', <>
        <Clip src="broll/lumo_loja.mp4" from={S.C3[0]} dur={S.C3[1] - S.C3[0]} blur={2} z0={1.12} z1={1.04} />
        <Grade a={.6} />
        <Question t={t} a={V.s09 - .15} n={3} lines={['O que mais te incomoda', 'no seu colchão atual?']} key1="incomoda" />
      </>)}
      {L('C4', <>
        <Clip src="broll/h2_travesseiros.mp4" from={S.C4[0]} dur={S.C4[1] - S.C4[0]} z0={1.04} z1={1.12} />
        <Grade a={.58} />
        <Question t={t} a={V.s10 - .15} n={4} lines={['O que você gostaria de', 'melhorar nas suas noites?']} key1="melhorar" />
      </>)}

      <ChapterCard t={t} n={3} title="Escute" />

      {/* D1 · escutem, se interessem, criem conexão */}
      {L('D1', <>
        <Clip src="broll/fechamento_costas.mp4" from={S.D1[0]} dur={S.D1[1] - S.D1[0]} z0={1.04} z1={1.12} />
        <Grade a={.6} />
        {[0, 1, 2].map(i => { const k = pr(t, W('s11', 'escutem') + i * .5, 2.2); return k > 0 && k < 1 && <div key={i} style={{ position: 'absolute', left: 960 - 900 * k, top: 520 - 900 * k, width: 1800 * k, height: 1800 * k, borderRadius: '50%', border: '3px solid rgba(255,211,204,.5)', opacity: 1 - k }} />; })}
        <Punch t={t} t0={W('s11', 'escutem') - .08} top={300} style={big(124)}>Escute.</Punch>
        <Punch t={t} t0={W('s11', 'se') - .08} top={450} style={big(124)}>Se interesse.</Punch>
        <Punch t={t} t0={W('s11', 'criem') - .08} top={600} style={big(124, C.blush)}>Crie conexão.</Punch>
        <Letterbox />
      </>)}

      {/* D2 · problema antes da solução */}
      {L('D2', <>
        <Rise t={t} t0={V.s12 - .05}><Center top={230} style={navy(74)}>Entendam o <span style={{ color: C.coral }}>problema</span></Center></Rise>
        <Rise t={t} t0={W('s12', 'antes') - .2}><Center top={322} style={navy(74, C.slate)}>antes de apresentar a solução.</Center></Rise>
        {[['1º', 'ENTENDA', 'o problema', W('s12', 'problema'), C.navy, 420], ['2º', 'APRESENTE', 'a solução', W('s12', 'solucao'), C.coral, 1060]].map(([n, h, s2, at, col, x]) => { const k = backO(pr(t, at - .1, .55));
          return k > 0 && <div key={h} style={{ position: 'absolute', left: x, top: 480, width: 440, height: 330, borderRadius: 36, background: col, boxShadow: '0 30px 80px rgba(41,60,77,.2)', transform: `scale(${k})`, textAlign: 'center', boxSizing: 'border-box', paddingTop: 44 }}>
            <div style={font(84, 700, { color: 'rgba(255,255,255,.55)' })}>{n}</div><div style={{ marginTop: 18, ...font(56, 700, { color: '#fff', letterSpacing: 2 }) }}>{h}</div><div style={{ marginTop: 10, ...font(40, 600, { color: 'rgba(255,255,255,.85)' }) }}>{s2}</div></div>; })}
        {(() => { const k = eo(pr(t, W('s12', 'apresentar') - .1, .5)); return k > 0 && <div style={{ position: 'absolute', left: 885, top: 625, width: 150 * k, height: 8, borderRadius: 4, background: C.slate }}><div style={{ position: 'absolute', right: -6, top: -14, width: 0, height: 0, borderTop: '18px solid transparent', borderBottom: '18px solid transparent', borderLeft: `26px solid ${C.slate}`, opacity: k }} /></div>; })()}
      </>)}

      {/* D3 · especialistas que ajudam */}
      {L('D3', <>
        <Clip src="broll/abertura.mp4" from={S.D3[0]} dur={S.D3[1] - S.D3[0]} z0={1.04} z1={1.14} />
        <Grade a={.62} />
        <Rise t={t} t0={V.s13 - .05}><Center top={250} style={big(70, 'rgba(255,255,255,.9)')}>Mostrem que vocês são</Center></Rise>
        <Pill k={pr(t, W('s13', 'especialistas') - .1, .45)} size={64} style={{ position: 'absolute', top: 360, width: 1920, textAlign: 'center' }}>ESPECIALISTAS</Pill>
        <Pill k={pr(t, W('s13', 'conhecem') - .1, .45)} bg={C.navy} size={44} style={{ position: 'absolute', top: 520, width: 1920, textAlign: 'center' }}>QUE CONHECEM NOSSOS PRODUTOS</Pill>
        <Rise t={t} t0={W('s13', 'principalmente') - .1}><Center top={680} style={big(54, C.blush)}>e, principalmente,</Center></Rise>
        <Rise t={t} t0={W('s13', 'estao') - .2}><Center top={760} style={big(104)}>que estão ali para <K t={t} at={W('s13', 'ajudar')}>ajudar.</K></Center></Rise>
        <Letterbox />
      </>)}

      <ChapterCard t={t} n={4} title="Confiança" />

      {/* E1 · quando o cliente percebe que você se preocupa */}
      {L('E1', <>
        <Rise t={t} t0={V.s14 - .05}><Center top={250} style={navy(78)}>Quando o cliente percebe</Center></Rise>
        <Rise t={t} t0={W('s14', 'que') - .2}><Center top={355} style={navy(78)}>que você realmente se</Center></Rise>
        <Rise t={t} t0={W('s14', 'preocupa') - .25}><Center top={470} style={navy(118)}><K t={t} at={W('s14', 'preocupa')} base={C.navy}>preocupa</K> com ele,</Center></Rise>
        <Punch t={t} t0={W('s14', 'negociacao') - .1} top={660} style={navy(96, C.coral)}>a negociação muda.</Punch>
      </>)}

      {/* E2 · a confiança aumenta (aperto de mão) */}
      {L('E2', <>
        <Clip src="broll/h5_aperto.mp4" from={S.E2[0]} dur={S.E2[1] - S.E2[0]} z0={1.04} z1={1.13} />
        <Grade a={.55} />
        <Rise t={t} t0={V.s15 - .05}><Center top={250} style={big(112)}>A confiança <K t={t} at={W('s15', 'aumenta')} to={C.blush}>aumenta.</K></Center></Rise>
        {(() => { const k = eo(pr(t, W('s15', 'aumenta') - .1, 1.1)), w = 900, fill = .28 + .72 * k; if (t < V.s15) return null;
          return <div style={{ position: 'absolute', left: 960 - w / 2, top: 410, width: w, height: 26, borderRadius: 13, background: 'rgba(255,255,255,.18)', opacity: clamp(pr(t, V.s15, .3)) }}>
            <div style={{ height: 26, width: w * fill, borderRadius: 13, background: `linear-gradient(90deg, ${C.slate}, ${C.coral})`, boxShadow: `0 0 ${30 * k}px rgba(228,121,111,.7)` }} />
            <div style={{ position: 'absolute', left: 0, top: 40, width: w, textAlign: 'center', ...font(24, 600, { color: 'rgba(255,255,255,.75)', letterSpacing: 8 }) }}>CONFIANÇA</div></div>; })()}
        <Rise t={t} t0={W('s15', 'fechamento') - .3}><Center top={600} style={big(76, 'rgba(255,255,255,.92)')}>E o fechamento se torna</Center></Rise>
        <Rise t={t} t0={W('s15', 'muito') - .2}><Center top={700} style={big(110)}>muito mais <K t={t} at={W('s15', 'natural')}>natural.</K></Center></Rise>
        <Letterbox />
      </>)}

      {/* E3 · nunca prometam; sejam transparentes */}
      {L('E3', <Dark>
        <Glow x={620} y={640} r={420} a={.32} /><Glow x={1320} y={700} r={380} a={.26} col="90,113,150" />
        <Rise t={t} t0={V.s16 - .05}><Center top={250} style={font(70, 700, { color: '#fff' })}><span style={{ color: C.coral }}>Nunca</span> prometam aquilo que</Center></Rise>
        <Rise t={t} t0={W('s16', 'nosso') - .2}><Center top={345} style={font(70, 700, { color: 'rgba(255,255,255,.85)' })}>nosso produto não pode entregar.</Center></Rise>
        {(() => { const k = eo5(pr(t, W('s16', 'sejam') - .2, .8)); return k > 0 && <div style={{ position: 'absolute', left: 310, top: 520 + (1 - k) * 40, width: 1300, height: 260, borderRadius: 44, background: 'rgba(255,255,255,.08)', border: '2px solid rgba(255,255,255,.28)', backdropFilter: 'blur(22px)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), 0 40px 100px rgba(0,0,0,.35)', opacity: k, textAlign: 'center', boxSizing: 'border-box', paddingTop: 72 }}>
          <div style={font(104, 700, { color: '#fff' })}>Sejam <K t={t} at={W('s16', 'transparentes')}>transparentes.</K></div></div>; })()}
      </Dark>)}

      <ChapterCard t={t} n={5} title="Propósito" />

      {/* F1 · não somos simplesmente vendedores de colchões */}
      {L('F1', <Dark><Glow r={560} a={.16} />
        <Rise t={t} t0={V.s17 - .05}><Center top={360} style={font(78, 700, { color: 'rgba(255,255,255,.85)' })}>Nós não somos simplesmente</Center></Rise>
        <Rise t={t} t0={W('s17', 'vendedores') - .2}><Center top={470} style={font(118, 700, { color: '#fff' })}>vendedores de colchões.</Center></Rise>
        <Strike t={t} t0={W('s17', 'colchoes') + .35} top={535} w={1340} />
      </Dark>)}

      {/* F2 · transformar noites e melhorar dias (a noite vira dia) */}
      {L('F2', <>
        <Clip src="broll/h6_noite.mp4" from={S.F2[0]} dur={S.F2[1] - S.F2[0]} start={1} z0={1.08} z1={1.14} />
        {(() => { const k = eio(pr(t, W('s18', 'melhorar') - .15, .9)); return k > 0 && <AbsoluteFill style={{ clipPath: `inset(0 ${(1 - k) * 100}% 0 0)` }}>
          <Clip src="broll/sp_amanhecer.mp4" from={S.F2[0]} dur={S.F2[1] - S.F2[0]} z0={1.04} z1={1.12} />
          <div style={{ position: 'absolute', top: 0, left: `${k * 100}%`, width: 8, height: 1080, marginLeft: -4, background: 'rgba(255,230,200,.9)', boxShadow: '0 0 60px 20px rgba(255,190,140,.6)', opacity: k < 1 ? 1 : 0 }} /></AbsoluteFill>; })()}
        <Grade a={.5} />
        <Rise t={t} t0={V.s18 - .05}><Center top={260} style={big(76, 'rgba(255,255,255,.92)')}>Somos especialistas em</Center></Rise>
        <Rise t={t} t0={W('s18', 'transformar') - .2}><Center top={380} style={big(124)}>transformar <K t={t} at={W('s18', 'noites')} to={C.blush}>noites</K></Center></Rise>
        <Rise t={t} t0={W('s18', 'e') - .15}><Center top={530} style={big(124)}>e melhorar <K t={t} at={W('s18', 'dias')} to={C.gold}>dias.</K></Center></Rise>
        <Letterbox />
      </>)}

      {/* F3 · por trás de cada orçamento, uma pessoa */}
      {L('F3', <>
        <Label t={t} t0={V.s19 - .05} top={170} color={C.slate}>POR TRÁS DE CADA ORÇAMENTO</Label>
        {(() => { const k = eo5(pr(t, V.s19 - .05, .7)), turn = eio(pr(t, W('s19', 'pessoa') - .35, .5)), ang = turn * 180;
          return k > 0 && <div style={{ position: 'absolute', left: 960 - 330, top: 240 + (1 - k) * 50, width: 660, height: 380, perspective: 1600, opacity: k }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 32, background: '#fff', boxShadow: '0 30px 80px rgba(41,60,77,.14)', transform: `rotateY(${ang}deg)`, backfaceVisibility: 'hidden', padding: 44, boxSizing: 'border-box' }}>
              <div style={font(34, 700, { color: C.navy, letterSpacing: 6 })}>ORÇAMENTO</div>
              {[.92, .7, .82, .55].map((w, i) => <div key={i} style={{ marginTop: i ? 26 : 40, width: `${w * 100}%`, height: 20, borderRadius: 10, background: i === 3 ? C.coralL : '#ECEEF2' }} />)}</div>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 32, background: C.coral, boxShadow: '0 30px 80px rgba(228,121,111,.3)', transform: `rotateY(${ang - 180}deg)`, backfaceVisibility: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="220" height="240" viewBox="0 0 220 240"><circle cx="110" cy="70" r="56" fill="#fff" /><path d="M10 236c0-62 45-104 100-104s100 42 100 104z" fill="#fff" /></svg></div></div>; })()}
        {[['UMA PESSOA', 'pessoa', 380], ['UMA HISTÓRIA', 'historia', 960], ['UMA NECESSIDADE', 'necessidade', 1540]].map(([s2, w, x], i) => <Pill key={w} k={pr(t, W('s19', w) - .1, .45)} bg={i === 2 ? C.coral : C.navy} size={40} style={{ position: 'absolute', top: 700, left: x - 400, width: 800, textAlign: 'center' }}>{s2}</Pill>)}
      </>)}

      {/* F4 · fazer a diferença na vida das pessoas */}
      {L('F4', <>
        <Clip src="broll/h1_amanhecer.mp4" from={S.F4[0]} dur={2.9} />
        <Clip src="broll/h2_travesseiros.mp4" from={S.F4[0] + 2.9} dur={2.8} start={1.6} />
        <Clip src="broll/sp_amanhecer.mp4" from={S.F4[0] + 5.7} dur={S.F4[1] - S.F4[0] - 5.7} start={.5} />
        <Grade a={.55} />
        <Rise t={t} t0={W('s20', 'deixamos') - .2} t1={W('s20', 'comecamos') - .3}><Center top={380} style={big(78, 'rgba(255,255,255,.9)')}>deixamos de simplesmente</Center></Rise>
        <Rise t={t} t0={W('s20', 'vender') - .2} t1={W('s20', 'comecamos') - .3}><Center top={480} style={big(116)}>vender produtos</Center>
          <Strike t={t} t0={W('s20', 'produtos') + .3} top={540} w={900} /></Rise>
        <Rise t={t} t0={V.s20 - .05} t1={W('s20', 'deixamos') - .3}><Center top={460} style={big(88)}>E quando entendemos isso…</Center></Rise>
        <Rise t={t} t0={W('s20', 'comecamos') - .15}><Center top={360} style={big(84, 'rgba(255,255,255,.92)')}>e começamos a fazer a</Center></Rise>
        <Rise t={t} t0={W('s20', 'diferenca') - .25}><Center top={470} style={big(140)}><K t={t} at={W('s20', 'diferenca')} to={C.blush}>diferença</K></Center></Rise>
        <Rise t={t} t0={W('s20', 'na') - .15}><Center top={640} style={big(84)}>na vida das pessoas.</Center></Rise>
        <Letterbox />
      </>)}

      {/* G1 · o mantra */}
      {L('G1', <Dark>
        <Rays t={t} t0={V.s21} cx={960} cy={520} k0={.7} />
        {[['s21', 'Antes de vender,', 'ajude.', 300], ['s22', 'Antes de oferecer,', 'entenda.', 450], ['s23', 'Antes de negociar,', 'conquiste a confiança.', 600]].map(([k, a, b, y], i) => {
          const next = i < 2 ? V[['s22', 's23'][i]] : 1e9, dim = t > next ? .45 : 1;
          return <Punch key={k} t={t} t0={V[k] - .06} top={y} dim={dim} style={font(76, 700, { color: '#fff' })}>{a} <span style={{ color: C.coral }}>{b}</span></Punch>; })}
      </Dark>)}

      {/* G2 · em cada atendimento, conversa, oportunidade */}
      {L('G2', <>
        <Clip src="broll/loja_vendedor_tablet.mp4" from={S.G2[0]} dur={G2C[0] - S.G2[0]} start={2} />
        <Clip src="broll/posvenda.mp4" from={G2C[0]} dur={G2C[1] - G2C[0]} start={.5} />
        <Clip src="broll/h3_chegada.mp4" from={G2C[1]} dur={S.G2[1] - G2C[1]} start={1.5} />
        <Grade a={.55} />
        <Rise t={t} t0={V.s24 - .05} t1={G2C[0] - .05} d={.4}><Center top={300} style={big(64, 'rgba(255,255,255,.9)')}>Façam isso</Center></Rise>
        <Punch t={t} t0={W('s24', 'atendimento') - .12} t1={G2C[0] - .05} top={420} style={big(130)}>em cada <span style={{ color: C.blush }}>atendimento,</span></Punch>
        <Punch t={t} t0={G2C[0] + .02} t1={G2C[1] - .05} top={420} style={big(130)}>em cada <span style={{ color: C.blush }}>conversa,</span></Punch>
        <Punch t={t} t0={G2C[1] + .02} top={420} style={big(124)}>em cada <span style={{ color: C.blush }}>oportunidade.</span></Punch>
        <Letterbox />
      </>)}

      {/* G3 · resultados ainda mais especiais */}
      {L('G3', <>
        <Clip src="broll/maos_time.mp4" from={S.G3[0]} dur={S.G3[1] - S.G3[0]} z0={1.04} z1={1.14} />
        <Grade a={.55} />
        <Rise t={t} t0={V.s25 - .05}><Center top={330} style={big(74, 'rgba(255,255,255,.92)')}>Tenho certeza de que nossos</Center></Rise>
        <Rise t={t} t0={W('s25', 'resultados') - .2}><Center top={430} style={big(110)}>resultados serão</Center></Rise>
        <Rise t={t} t0={W('s25', 'ainda') - .2}><Center top={560} style={big(124)}>ainda mais <K t={t} at={W('s25', 'especiais')} to={C.gold}>especiais.</K></Center></Rise>
        <Letterbox />
      </>)}

      {/* G4 · BORA VENDER, TIME! */}
      {L('G4', <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 50% 45%, ${C.coral} 0%, ${C.coralD} 75%)` }}>
        <Rays t={t} t0={V.s26} cx={960} cy={520} col="255,255,255" /><Burst t={t} t0={V.s26} cy={520} n={140} /><Burst t={t} t0={W('s26', 'time') + .1} cx={560} cy={420} n={70} /><Burst t={t} t0={W('s26', 'time') + .25} cx={1360} cy={420} n={70} />
        {(() => { const k = backO(pr(t, V.s26 - .06, .45)), k2 = backO(pr(t, W('s26', 'time') - .08, .4)); return <>
          {k > 0 && <Center top={290} style={{ transform: `scale(${k})`, ...font(210, 700, { color: '#fff', letterSpacing: -5, textShadow: '0 12px 60px rgba(120,30,20,.35)' }) }}>BORA VENDER,</Center>}
          {k2 > 0 && <Center top={530} style={{ transform: `scale(${k2})`, ...font(230, 700, { color: C.navy, letterSpacing: 4 }) }}>TIME!</Center>}</>; })()}
      </AbsoluteFill>)}

      {/* H · cartão final */}
      {L('H', <Dark><Glow y={360} r={560} a={.22} /><Dust t={t} a={.6} />
        <Rise t={t} t0={END + 1.9} d={.9}><div style={{ position: 'absolute', left: 960 - 170, top: 545, width: 340 }}><Img src={staticFile('logo.png')} style={{ width: 340, filter: 'brightness(0) invert(1)' }} /></div></Rise>
        <Rise t={t} t0={END + 2.5}><Center top={700} style={font(46, 600, { color: C.blush })}>Especialistas em transformar noites e melhorar dias.</Center></Rise>
        <Label t={t} t0={END + 3.0} top={800}>TIME DE VENDAS ZISSOU</Label>
      </Dark>)}

      {/* luz quente nos cortes para as cenas */}
      {[[6.25, 1], [S.B1[0], -1], [S.B3[0], 1], [S.C1[0], -1], [S.D1[0], 1], [S.D3[0], -1], [S.E2[0], 1], [S.F2[0], -1], [S.F4[0], 1], [S.G2[0], -1], [S.G3[0], 1]].map(([t0, s2], i) => <Leak key={i} t={t} t0={t0} side={s2} />)}
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: shake }}>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} icon={icon} />
        </ThreeCanvas>
      </AbsoluteFill>
      {whip && <AbsoluteFill style={{ pointerEvents: 'none', opacity: whip.s * .5, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,240,230,.9) 50%, rgba(255,255,255,0))' }} />}
      {[...HITS, 2.42, END + .95].map((t0, i) => <Flare key={'fl' + i} t={t} t0={t0} y={t0 > END ? 330 : t0 < 3 ? 358 : 520} />)}
      {FLASH.map((t0, i) => t > t0 - .05 && t < t0 + .5 ? <AbsoluteFill key={i} style={{ background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.95), rgba(255,255,255,0) 60%)', opacity: 1 - pr(t, t0, .45), pointerEvents: 'none' }} /> : null)}
      {/* mergulho no ícone da abertura: flash branco para a primeira cena */}
      {t > 5.75 && t < 6.85 && <AbsoluteFill style={{ background: '#fff', opacity: Math.sin(pr(t, 5.75, 1.1) * Math.PI) * .9, pointerEvents: 'none' }} />}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,.22) 100%)', pointerEvents: 'none' }} />
      <Grain frame={frame} />
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(1 - eo(pr(t, 0, .9)), eio(pr(t, D - 1.2, 1.2))), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

export const Filme = () => <AbsoluteFill style={{ background: '#000' }}><Audio src={staticFile('mix.wav')} /><Main /></AbsoluteFill>;
