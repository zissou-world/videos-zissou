import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import T from './timeline.json';
import WORDS from './words.json';

// ---------- Zissou palette ----------
const C = { coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', slate: '#5A7196', slateL: '#E3E9F3', navy: '#293C4D', ink: '#141B26', bg: '#F7F5F2' };
const HIT = T.hit, HORN = T.horn;
const TEAM = ['alex', 'bernardo', 'camila', 'cecilia', 'daiani', 'lucas', 'margarida', 'silvia', 'tatiane', 'yasmin'];

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const W_ = (w, n = 1) => { let k = 0; for (const x of WORDS) if (x.w === w && ++k === n) return x.t; throw new Error('word ' + w); };
const Wl = (line, w, n = 1) => { let k = 0; for (const x of WORDS) if (x.line === line && x.w === w && ++k === n) return x.t; throw new Error('word ' + line + ' ' + w); };
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;           // world units per pixel (camera z=10, fov 30)
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;

// text that rises in with a soft blur
const Rise = ({ t, t0, t1 = 1e9, children, style, d = .6, dy = 40 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .35));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.3) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 20}px)`, filter: `blur(${(1 - k) * 10 + ko * 6}px)` }}>{children}</div>;
};
const font = (size, w = 700, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, letterSpacing: -size * .02, lineHeight: 1.02, ...extra });

// ---------- 3D: icon + "1.000" ----------
function Env() {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .9; }, [gl, scene]);
  return null;
}
const MAT = {
  coral: new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .26, clearcoat: 1, clearcoatRoughness: .06, sheen: .4, sheenColor: '#ffc9bd' }),
  coralSide: new THREE.MeshPhysicalMaterial({ color: '#B9483F', roughness: .32, clearcoat: .8, clearcoatRoughness: .1 }),
  navy: new THREE.MeshPhysicalMaterial({ color: C.navy, roughness: .3, clearcoat: 1, clearcoatRoughness: .08 }),
};
function iconGeo(pts) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 10, curveSegments: 24 }); g.center(); return g;
}
function iconState(t) {   // position (px), size (px wide), spin, visibility
  // A: hero at the top, 0–4.4s
  if (t < 4.6) {
    const k = backO(pr(t, .1, 1.1)), ko = eio(pr(t, 3.95, .55));
    return { x: 960, y: 330 - ko * 120, w: 360 * k * (1 - ko), ry: (1 - eo(pr(t, .1, 1.4))) * Math.PI * 2 + Math.sin(t * 1.3) * .35 - ko * 2, rx: .12 + Math.sin(t * .9) * .05 };
  }
  // E: next to the final message, 19–25s
  if (t > 18.95) {
    const k = backO(pr(t, 19.05, 1.0)), bump = 1 + .14 * Math.exp(-Math.pow((t - HORN - .1) * 5, 2)), spin = eio(pr(t, HORN - .05, .9)) * Math.PI * 2;
    return { x: 520, y: 520 + Math.sin(t * 1.6) * 10, w: 520 * k * bump, ry: (1 - eo(pr(t, 19.05, 1.3))) * -Math.PI * 2 + Math.sin(t * 1.1) * .3 + spin, rx: .1 + Math.sin(t * .8) * .05 };
  }
  return null;
}
function Scene3D({ t, shape, digits }) {
  const icon = useMemo(() => iconGeo(shape.pts), [shape]);
  const st = iconState(t);
  const iconW = 1.667 + .24;   // geometry width in world units before scaling
  // 3D number
  const kN = pr(t, HIT, .5), koN = eio(pr(t, 12.75, .35));
  const numOn = t >= HIT - .02 && koN < 1;
  return (
    <>
      <Env />
      <ambientLight intensity={.35} />
      <directionalLight position={[3, 5, 8]} intensity={1.6} />
      <directionalLight position={[-7, 4, -6]} intensity={2.2} color="#FFB9AC" />
      <directionalLight position={[8, -3, -5]} intensity={1.2} color="#BFD0F0" />
      {st && st.w > 1 && (
        <mesh geometry={icon} material={MAT.coral} position={[wx(st.x), wy(st.y), 0]} rotation={[st.rx, st.ry, Math.sin(t * .8) * .03]} scale={st.w * U / iconW} />
      )}
      {numOn && digits && (() => {
        const sz = (.86 + .14 * backO(pr(t, HIT, .45))) + .12 * Math.exp(-Math.pow((t - HIT - .1) * 6, 2)) + .015 * Math.max(0, Math.sin((t - HIT) * Math.PI * 4)) * (t < 12.6 ? 1 : 0);
        const ry = (1 - eo(pr(t, HIT, 1.2))) * .45 * Math.cos((t - HIT) * 3) - .14 + Math.sin(t * 1.1) * .06;
        return (
          <group position={[0, wy(digits.cy) + koN * 1.2, 0]} rotation={[.06 + Math.sin(t * .9) * .03, ry, 0]} scale={[digits.s * sz, digits.s * sz, digits.s * Math.max(.02, backO(kN)) * (1 - koN * .5)]}>
            <mesh geometry={digits.geo} material={[MAT.coral, MAT.coralSide]} />
          </group>
        );
      })()}
    </>
  );
}

// ---------- 2D layers ----------
const Wave = ({ t, t0, color, amp = 70, th = 150, y = 560, op = .9, dur = 1.4, len = 1500 }) => {
  const k = pr(t, t0, dur); if (k <= 0 || k >= 1) return null;
  const fx = -200 + eio(k) * (1920 + len + 200), ph = (t - t0) * 5, N = 80, x0 = fx - len;
  const yy = (x, s) => y + Math.sin(x / 1920 * Math.PI * 2.2 + ph) * amp + s * th / 2 * (.55 + .45 * Math.sin(x / 700 + ph));
  let d = ''; for (let i = 0; i <= N; i++) { const x = x0 + len * i / N; d += (i ? ' L ' : 'M ') + x + ' ' + yy(x, -1); } for (let i = N; i >= 0; i--) { const x = x0 + len * i / N; d += ' L ' + x + ' ' + yy(x, 1); } d += ' Z';
  const id = 'g' + Math.round(t0 * 100);
  return <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op * Math.min(1, Math.sin(k * Math.PI) * 1.6) }}>
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x0} x2={fx} y1={0} y2={0}><stop offset="0" stopColor={color} stopOpacity="0" /><stop offset=".75" stopColor={color} stopOpacity=".9" /><stop offset="1" stopColor={color} stopOpacity="1" /></linearGradient></defs>
    <path d={d} fill={`url(#${id})`} /></svg>;
};
const Confetti = ({ t, t0 }) => {
  const k = t - t0; if (k < 0) return null; const cols = [C.coral, C.slate, C.navy, '#F2B45A', C.coralL];
  return <>{Array.from({ length: 90 }, (_, i) => {
    const a = (i * 137.5) * Math.PI / 180, sp = 420 + (i * 53 % 460), x = 520 + Math.cos(a) * sp * Math.min(k, 1.1) * .95, y = 500 - Math.sin(a) * sp * Math.min(k, 1.1) * .75 + 300 * k * k * .5;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: 16, height: 7, borderRadius: 2, background: cols[i % 5], opacity: clamp(1.7 - k * .55), transform: `rotate(${k * 300 + i * 40}deg)` }} />;
  })}</>;
};

export const MilPedidos = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig(); const t = frame / fps;
  const [assets, setAssets] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D assets'));
  useEffect(() => {
    (async () => {
      const css = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }); const css2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
      document.fonts.add(await css.load()); document.fonts.add(await css2.load());
      const shape = await (await fetch(staticFile('icon_shape.json'))).json();
      const buf = await (await fetch(staticFile('ZonaPro-Bold.otf'))).arrayBuffer();
      const L = new TTFLoader(); L.reversed = true; const f = new Font(L.parse(buf));   // CFF outlines wind the other way
      const geo = new TextGeometry('1.000', { font: f, size: 1, depth: .28, curveSegments: 12, bevelEnabled: true, bevelThickness: .03, bevelSize: .018, bevelSegments: 4 });
      geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -(bb.max.z + bb.min.z) / 2);
      const hPx = 0.70 * 400;   // match the 2D counter digit height (Zona caps ≈ 0.70 em at 400px)
      setAssets({ shape, digits: { geo, s: hPx * U / (bb.max.y - bb.min.y), cy: 505 } });
      continueRender(handle);
    })();
  }, [handle]);
  if (!assets) return null;

  // ---- scene A: UM TIME / UMA CONQUISTA INCRÍVEL ----
  const A = t < 4.5;
  // ---- scene B/C: BATEMOS A INCRÍVEL MARCA DE… → counter ----
  const kUp = eio(pr(t, 7.45, .7));                       // headline moves up to make room for the number
  const headOut = eio(pr(t, 12.75, .35));
  const count = t < HIT ? Math.round(1000 * Math.pow(pr(t, 7.95, HIT - 7.95), 2.4)) : 1000;
  const fmt = n => n >= 1000 ? '1.000' : String(n);
  // ---- scene D: quick cuts ----
  const tD = W_('dedicacao') - .15, tP = W_('e') - .05, tV = W_('voces') - .1;
  const cuts = [
    ...[0, 1, 2].map(i => ({ s: 13.0 + i * (tD - 13.0) / 3, kind: 'photo', p: i })),
    { s: tD, kind: 'text', a: 'TEM', b: 'DEDICAÇÃO.', bg: C.slate },
    ...[3, 4, 5].map((p, i) => ({ s: tD + .95 + i * (tP - tD - .95) / 3, kind: 'photo', p })),
    { s: tP, kind: 'text', a: 'TEM', b: 'PARCERIA.', bg: C.coral },
    ...[6, 7].map((p, i) => ({ s: tP + .9 + i * (tV - tP - .9) / 2, kind: 'photo', p })),
    { s: tV, kind: 'text', a: 'TEM', b: 'VOCÊ.', bg: C.navy },
    ...[8, 9].map((p, i) => ({ s: tV + 1.0 + i * .42, kind: 'photo', p })),
  ];
  const inD = t >= 13.0 && t < 19.0;
  let cut = null; if (inD) for (let i = cuts.length - 1; i >= 0; i--) if (t >= cuts[i].s) { cut = { ...cuts[i], i, e: (cuts[i + 1]?.s ?? 19.0) }; break; }
  // ---- scene E: mosaic + final message ----
  const inE = t >= 18.9;

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: (() => { const k = t - HIT; if (k < 0 || k > .6) return 'none'; const a = 16 * Math.exp(-k * 7); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px) scale(${1 + .02 * Math.exp(-k * 6)})`; })() }}>
      <Audio src={staticFile('mix.wav')} />
      {/* soft light background */}
      <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 20% 10%, ${C.coralL} 0%, rgba(251,233,230,0) 60%), radial-gradient(1100px 900px at 90% 100%, ${C.slateL} 0%, rgba(227,233,243,0) 60%)` }} />

      {/* E: mosaic of the whole team behind the final message */}
      {inE && (
        <AbsoluteFill>
          {TEAM.map((n, i) => { const col = i % 5, row = Math.floor(i / 5), k = eo(pr(t, 18.95 + (col + row * 2) * .06, .6)), z = 1.0 + .06 * pr(t, 19, 6);
            return <div key={n} style={{ position: 'absolute', left: col * 384, top: row * 540, width: 384, height: 540, overflow: 'hidden', opacity: k }}>
              <Img src={staticFile(`fotos/${n}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 20%', transform: `scale(${z * (1.08 - .08 * k)})` }} /></div>; })}
          <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(247,245,242,.70) 0%, rgba(247,245,242,.80) 40%, rgba(247,245,242,.93) 58%, rgba(247,245,242,.95) 100%)', opacity: eo(pr(t, 18.95, .5)) }} />
        </AbsoluteFill>
      )}
      {/* contact shadow under the icon */}
      {(() => { const st = iconState(t); if (!st || st.w < 10) return null; return <div style={{ position: 'absolute', left: st.x - st.w * .45, top: st.y + st.w * .36, width: st.w * .9, height: st.w * .12, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(20,27,38,.22), rgba(20,27,38,0))' }} />; })()}
      {/* glow behind the icon */}
      {(() => { const st = iconState(t); if (!st || st.w < 10) return null; return <div style={{ position: 'absolute', left: st.x - st.w, top: st.y - st.w, width: st.w * 2, height: st.w * 2, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(228,121,111,.28), rgba(228,121,111,0))' }} />; })()}

      {/* C: blue waves on the beat */}
      <Wave t={t} t0={HIT - .15} color={C.slate} op={.95} amp={90} th={190} y={520} dur={1.25} />
      <Wave t={t} t0={HIT + .85} color={C.slate} op={.45} amp={70} th={110} y={600} dur={1.5} />
      <Wave t={t} t0={HIT + 2.35} color={C.slate} op={.3} amp={60} th={90} y={470} dur={1.7} />

      {/* A texts */}
      {A && <>
        <Rise t={t} t0={W_('time') + .05} t1={3.95} style={{ position: 'absolute', top: 600, width: '100%', textAlign: 'center', ...font(110, 700, { color: C.navy }) }}>UM TIME.</Rise>
        <Rise t={t} t0={W_('construiu') - .25} t1={4.0} style={{ position: 'absolute', top: 742, width: '100%', textAlign: 'center', ...font(96, 700, { color: C.coral }) }}>UMA CONQUISTA INCRÍVEL.</Rise>
      </>}

      {/* B: cada conversa / cada atendimento / cada pessoa */}
      {t > 4.1 && t < 7.9 && [['Cada conversa,', Wl('v2', 'cada'), C.navy], ['cada atendimento,', Wl('v2', 'cada', 2), C.coral], ['cada pessoa que fez acontecer…', Wl('v2', 'cada', 3), C.slate]].map(([s2, ts, col], i) => (
        <Rise key={i} t={t} t0={ts - .12} t1={7.45 + i * .06} d={.5} style={{ position: 'absolute', top: 330 + i * 150, width: '100%', textAlign: 'center', ...font(i === 2 ? 92 : 110, 700, { color: col }) }}>{s2}</Rise>))}
      {/* C: historic headline, word by word with the voice */}
      {t > 7.6 && t < 13.2 && (() => {
        const ws = [['BATEMOS', 'batemos'], ['A', 'a'], ['MARCA', 'marca'], ['HISTÓRICA', 'historica'], ['DE…', 'de']];
        const bump = 1 + .08 * Math.exp(-Math.pow((t - HIT - .05) * 7, 2));
        return <div style={{ position: 'absolute', top: 118, width: '100%', textAlign: 'center', whiteSpace: 'nowrap', opacity: 1 - headOut, transform: `scale(${bump})`, ...font(78, 700, { color: C.navy }) }}>
          {ws.map(([w, k], i) => { const q = backO(pr(t, Wl('v3a', k) - .06, .35)); if (q <= 0) return null;
            return <span key={i} style={{ display: 'inline-block', margin: '0 14px', transform: `translateY(${(1 - q) * 40}px) scale(${.7 + .3 * q})`, opacity: clamp(q * 2), color: w === 'HISTÓRICA' ? C.coral : undefined }}>{w}</span>; })}
        </div>; })()}
      {/* C: light rays behind the number */}
      {t > HIT - .05 && t < 13.2 && (() => { const k = eo(pr(t, HIT - .05, .5)) * (1 - headOut);
        return <div style={{ position: 'absolute', left: 960 - 1100, top: 505 - 1100, width: 2200, height: 2200, borderRadius: '50%', opacity: .55 * k, transform: `rotate(${(t - HIT) * 10}deg) scale(${.6 + .4 * k})`,
          background: `repeating-conic-gradient(from 0deg, rgba(228,121,111,.22) 0deg 6deg, rgba(228,121,111,0) 6deg 18deg)`, WebkitMaskImage: 'radial-gradient(closest-side, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 100%)' }} />; })()}
      {/* C: counter (2D) – hands over to the 3D number on the beat */}
      {t > 7.85 && t < HIT + .25 && (() => { const k = eo(pr(t, 7.85, .3)), ko = pr(t, HIT - .04, .1);
        return <div style={{ position: 'absolute', top: 505 - 200, width: '100%', textAlign: 'center', height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: k * (1 - ko), transform: `scale(${.9 + .1 * k + .1 * Math.pow(pr(t, 7.95, HIT - 7.95), 3)})`, ...font(400, 700, { color: C.navy, letterSpacing: -12, lineHeight: 1 }) }}>{fmt(count)}</div>; })()}
      {/* flash on the hit */}
      {t > HIT - .05 && t < HIT + .5 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,.9), rgba(255,255,255,0) 55%)', opacity: 1 - pr(t, HIT, .45) }} />}
      {/* hit: shockwaves + particle burst + sparkles */}
      {t > HIT && t < HIT + 1.4 && [0, .12, .26].map((d, i) => { const k = pr(t, HIT + d, 1.0); if (k <= 0 || k >= 1) return null; const r = 120 + 900 * eo(k);
        return <div key={'r' + i} style={{ position: 'absolute', left: 960 - r, top: 505 - r * .62, width: r * 2, height: r * 1.24, borderRadius: '50%', border: `${10 * (1 - k)}px solid ${[C.coral, C.slate, C.coral][i]}`, opacity: (1 - k) * .9 }} />; })}
      {t > HIT && t < HIT + 2.2 && Array.from({ length: 80 }, (_, i) => { const k = t - HIT, a = (i * 137.5) * Math.PI / 180, sp = 700 + (i * 71 % 700), cols = [C.coral, C.slate, C.navy, '#F2B45A', C.coralD];
        const x = 960 + Math.cos(a) * sp * (1 - Math.exp(-k * 3.2)) * .9, y = 505 - Math.sin(a) * sp * (1 - Math.exp(-k * 3.2)) * .6 + 260 * k * k;
        return <div key={'p' + i} style={{ position: 'absolute', left: x, top: y, width: i % 3 ? 18 : 10, height: i % 3 ? 8 : 10, borderRadius: i % 3 ? 2 : 5, background: cols[i % 5], opacity: clamp(1.6 - k * .8), transform: `rotate(${k * 400 + i * 33}deg)` }} />; })}
      {t > HIT + .2 && t < 12.9 && [[560, 300, 0], [1390, 330, .4], [1320, 640, .8], [600, 650, 1.2], [960, 260, 1.6]].map(([x, y, d], i) => { const k = ((t - HIT - .2 - d) % 1.6 + 1.6) % 1.6 / 1.6, s2 = Math.sin(k * Math.PI);
        return <svg key={'s' + i} width={80} height={80} style={{ position: 'absolute', left: x - 40, top: y - 40, opacity: s2 * (1 - headOut), transform: `scale(${.4 + .8 * s2}) rotate(${k * 90}deg)` }}><path d="M40 0 C43 30 50 37 80 40 C50 43 43 50 40 80 C37 50 30 43 0 40 C30 37 37 30 40 0 Z" fill={i % 2 ? C.slate : '#F2B45A'} /></svg>; })}
      <Rise t={t} t0={W_('pedidos') - .1} t1={12.75} style={{ position: 'absolute', top: 760, width: '100%', textAlign: 'center', ...font(92, 700, { color: C.coral }) }}>PEDIDOS EM NOVEMBRO!</Rise>

      {/* 3D layer */}
      <AbsoluteFill>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} shape={assets.shape} digits={assets.digits} />
        </ThreeCanvas>
      </AbsoluteFill>

      {/* D: quick cuts */}
      {inD && cut && (() => {
        const lt = t - cut.s, k = eo5(pr(lt, 0, .22));
        if (cut.kind === 'text') {
          return <AbsoluteFill style={{ background: cut.bg, justifyContent: 'center', alignItems: 'center', clipPath: `inset(0 ${(1 - eo(pr(lt, 0, .18))) * 100}% 0 0)` }}>
            <div style={{ textAlign: 'center', transform: `scale(${1.12 - .12 * k + .03 * pr(lt, 0, 1)})` }}>
              <div style={font(120, 600, { color: 'rgba(255,255,255,.75)', letterSpacing: 8 })}>{cut.a}</div>
              <div style={font(230, 700, { color: '#fff' })}>{cut.b}</div></div></AbsoluteFill>;
        }
        const n = TEAM[cut.p], side = [-1, 1, 0][cut.p % 3], blk = [C.coral, C.slate, C.navy][cut.p % 3], rot = [-3, 2.5, -1.5][cut.p % 3];
        return <AbsoluteFill>
          <div style={{ position: 'absolute', left: 960 + side * 330 - 330 + 70, top: 170, width: 660, height: 800, borderRadius: 48, background: blk, transform: `rotate(${rot + 4}deg) scale(${.9 + .1 * k})`, opacity: .95 }} />
          <div style={{ position: 'absolute', left: 960 + side * 330 - 320, top: 120, width: 640, height: 800, borderRadius: 40, overflow: 'hidden', boxShadow: '0 40px 80px rgba(20,27,38,.25)', transform: `rotate(${rot}deg) scale(${1.1 - .1 * k}) translateY(${(1 - k) * 40}px)`, opacity: clamp(k * 1.5) }}>
            <Img src={staticFile(`fotos/${n}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.04 + .05 * pr(lt, 0, .6)})` }} /></div>
        </AbsoluteFill>;
      })()}

      {/* E: final message */}
      {inE && <>
        <Rise t={t} t0={19.25} style={{ position: 'absolute', left: 900, top: 300, ...font(132, 700, { color: C.navy }) }}>ESSA<br />CONQUISTA</Rise>
        <Rise t={t} t0={19.5} style={{ position: 'absolute', left: 900, top: 572, ...font(132, 700, { color: C.coral }) }}>É NOSSA.</Rise>
        {(() => { const k = backO(pr(t, W_('buzina') - .15, .55)); if (k <= 0) return null; const shake = t > HORN && t < HORN + .5 ? Math.sin((t - HORN) * 70) * 6 * (1 - pr(t, HORN, .5)) : 0;
          return <div style={{ position: 'absolute', left: 900, top: 760, transform: `scale(${k}) translateX(${shake}px)`, transformOrigin: '0 50%' }}>
            <span style={{ display: 'inline-block', padding: '24px 42px', borderRadius: 80, background: C.coral, boxShadow: '0 24px 60px rgba(228,121,111,.35)', ...font(50, 700, { color: '#fff', letterSpacing: 1 }) }}>PODE TOCAR A BUZINA, TIME!</span></div>; })()}
        {/* horn rings + confetti */}
        {t > HORN && [0, .18, .36].map((d, i) => { const k = pr(t, HORN + d, 1.0); if (k <= 0 || k >= 1) return null; const r = 200 + 520 * eo(k);
          return <div key={i} style={{ position: 'absolute', left: 520 - r, top: 520 - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${6 * (1 - k)}px solid ${i === 1 ? C.slate : C.coral}`, opacity: 1 - k }} />; })}
        <Confetti t={t} t0={HORN + .02} />
      </>}
      </AbsoluteFill>
      {/* fade in / out */}
      <AbsoluteFill style={{ background: '#0E131C', opacity: Math.max(1 - eo(pr(t, 0, .5)), eio(pr(t, T.duration - .35, .35)) * .0), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
