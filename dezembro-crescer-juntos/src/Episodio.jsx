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
import E from './ep.json';

// "Dezembro, vamos crescer juntos" · daily episode template (episode data in src/ep.json)
const C = { coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', slate: '#5A7196', slateL: '#E3E9F3', navy: '#293C4D', ink: '#141B26', bg: '#F7F5F2', dark: '#0E131C', dark2: '#1B2638', gold: '#F2B45A' };
const TOTAL = 30, EP = E.ep, V = E.vo;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const Wl = (line, w, n = 1) => { let k = 0; for (const x of E.words) if (x.line === line && x.w === w && ++k === n) return x.t; throw new Error('word ' + line + ' ' + w); };
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;
const font = (size, w = 700, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, letterSpacing: -size * .02, lineHeight: 1.06, ...extra });
const env = (t, a, b, fi = .45, fo = .45) => (t < a - .01 || t > b + .01) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));
const pad = n => String(n).padStart(2, '0');

const Rise = ({ t, t0, t1 = 1e9, children, style, d = .65, dy = 34 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .4));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.25) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 14}px)`, filter: `blur(${(1 - k) * 10 + ko * 6}px)` }}>{children}</div>;
};
const Center = ({ top, children, style }) => <div style={{ position: 'absolute', top, left: 0, width: 1920, textAlign: 'center', ...style }}>{children}</div>;
const shadow = { textShadow: '0 6px 34px rgba(0,0,0,.45)' };

// cinematic b-roll with slow push, optional depth-of-field blur, letterbox and grade
const ClipInner = ({ src, rate, dur, blur = 0, z0 = 1.04, z1 = 1.12 }) => { const f = useCurrentFrame(), k = f / (dur * 30);
  return <AbsoluteFill style={{ overflow: 'hidden' }}><OffthreadVideo src={staticFile(src)} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z0 + (z1 - z0) * k})`, filter: blur ? `blur(${blur}px)` : 'none' }} /></AbsoluteFill>; };
const Clip = ({ src, from, dur, rate = 1, blur = 0, z0, z1 }) => <Sequence from={Math.round(from * 30)} durationInFrames={Math.max(1, Math.round(dur * 30))} layout="none"><ClipInner src={src} rate={rate} dur={dur} blur={blur} z0={z0} z1={z1} /></Sequence>;
const Grade = ({ a = .5 }) => <AbsoluteFill style={{ background: `radial-gradient(1300px 820px at 50% 50%, rgba(14,19,28,${a * .7}) 0%, rgba(14,19,28,${a}) 72%)` }} />;
const Letterbox = ({ k = 1 }) => k <= 0 ? null : <><div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 120 * k, background: '#05070B' }} /><div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: 120 * k, background: '#05070B' }} /></>;
// warm cinema light leak used on cuts
const Leak = ({ t, t0, side = 1 }) => { const k = pr(t, t0 - .3, .9); if (k <= 0 || k >= 1) return null; const a = Math.sin(k * Math.PI);
  return <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen', opacity: a * .85, background: `radial-gradient(900px 700px at ${side > 0 ? 100 - k * 60 : k * 60}% 40%, rgba(255,170,120,.85), rgba(228,121,111,.35) 40%, rgba(228,121,111,0) 70%)` }} />; };
const Burst = ({ t, t0, cx = 960, cy = 520, n = 90 }) => { const k = t - t0; if (k < 0 || k > 2.6) return null; const cols = [C.coral, C.slate, C.navy, C.gold, '#fff'];
  return <>{Array.from({ length: n }, (_, i) => { const a = (i * 137.5) * Math.PI / 180, sp = 700 + (i * 71 % 700);
    const x = cx + Math.cos(a) * sp * (1 - Math.exp(-k * 3)), y = cy - Math.sin(a) * sp * (1 - Math.exp(-k * 3)) * .62 + 240 * k * k;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: i % 3 ? 18 : 10, height: i % 3 ? 8 : 10, borderRadius: i % 3 ? 2 : 5, background: cols[i % 5], opacity: clamp(1.6 - k * .65), transform: `rotate(${k * 400 + i * 33}deg)` }} />; })}</>; };
const Rays = ({ t, t0, cx, cy, k0 = 1, col = '228,121,111' }) => { const k = eo(pr(t, t0, .6)) * k0; if (k <= 0) return null;
  return <div style={{ position: 'absolute', left: cx - 1100, top: cy - 1100, width: 2200, height: 2200, borderRadius: '50%', opacity: .5 * k, transform: `rotate(${(t - t0) * 9}deg) scale(${.6 + .4 * k})`, background: `repeating-conic-gradient(from 0deg, rgba(${col},.22) 0deg 6deg, rgba(${col},0) 6deg 18deg)`, WebkitMaskImage: 'radial-gradient(closest-side, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 100%)' }} />; };
const Pill = ({ k, children, bg = C.coral, fg = '#fff', size = 40, style }) => k <= 0 ? null :
  <div style={{ ...style, transform: `scale(${backO(k)})` }}><span style={{ display: 'inline-block', padding: `${size * .45}px ${size * .95}px`, borderRadius: 100, background: bg, boxShadow: '0 18px 50px rgba(20,27,38,.18)', ...font(size, 700, { color: fg, letterSpacing: 1 }) }}>{children}</span></div>;
// the series signature: 30 chapter dots
const Chapters = ({ t, t0, top, done, next = true, size = 26, dark = true }) => { const gap = 16, w = TOTAL * size + (TOTAL - 1) * gap, x0 = 960 - w / 2;
  return <>{Array.from({ length: TOTAL }, (_, i) => { const q = eo(pr(t, t0 + i * .025, .35)), isDone = i < done, isNext = next && i === done, pulse = isNext ? .5 + .5 * Math.sin(t * 5) : 0;
    return <div key={i} style={{ position: 'absolute', left: x0 + i * (size + gap), top, width: size, height: size, borderRadius: '50%', opacity: q, transform: `scale(${(.6 + .4 * q) * (isNext ? 1 + .25 * pulse : 1)})`,
      background: isDone ? C.coral : isNext ? 'rgba(242,180,90,.95)' : dark ? 'rgba(255,255,255,.14)' : 'rgba(41,60,77,.14)', boxShadow: isDone ? '0 0 18px rgba(228,121,111,.7)' : isNext ? `0 0 ${20 + 20 * pulse}px rgba(242,180,90,.8)` : 'none' }} />; })}</>; };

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
  cal.add(Object.assign(new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.35, .34, 4, .1), M.white)));
  const hdr = new THREE.Mesh(new RoundedBoxGeometry(2.2, .64, .36, 4, .1), M.coral); hdr.position.set(0, .86, .01); cal.add(hdr);
  for (const x of [-.55, .55]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.16, .05, 14, 32), M.navy); r.position.set(x, 1.19, 0); cal.add(r); }
  const ct = canvasTex(512, 512, x => { x.fillStyle = '#fff'; x.font = '700 64px Zona'; x.textAlign = 'center'; x.fillText('DEZ', 256, 96); x.fillStyle = C.navy; x.font = '700 260px Zona'; x.fillText(String(EP), 256, 400); });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshBasicMaterial({ map: ct, transparent: true })); pl.position.z = .18; cal.add(pl); cal.userData.w = 2.3;
  return { icon, num, cal };
}
// positions in px; every object owns its space
function states(t) {
  const st = {};
  if (t < 4.75) { const k = eo(pr(t, .35, 2.1)), push = eio(pr(t, 3.85, .8));   // opening fly-in
    st.icon = { x: 960, y: 400 - 40 * (1 - k), w: (40 + 460 * backO(pr(t, .35, 2.1))) * (1 + push * 5), ry: (1 - eo(pr(t, .35, 2.6))) * Math.PI * 3 + Math.sin(t * 1.1) * .25, rx: .15 + (1 - k) * .5, op: 1 - pr(t, 4.2, .35) }; }
  if (t > V.s10 - .3 && t < V.s11 - .1) { const k = backO(pr(t, V.s10 - .2, .9)), up = eo(pr(t, V.s10, 2.5)), ko = eio(pr(t, V.s11 - .5, .4));
    st.icon = { x: 960, y: 420 - 90 * up, w: 300 * k * (1 + .15 * up) * (1 - ko), ry: (1 - eo(pr(t, V.s10 - .2, 1.4))) * Math.PI * 2 + Math.sin(t) * .3, rx: .12 }; }
  if (t > E.voEnd + .6) { const a = E.voEnd + .7, k = backO(pr(t, a, 1.1));
    st.icon = { x: 960, y: 300, w: 260 * k, ry: (1 - eo(pr(t, a, 1.6))) * -Math.PI * 2 + Math.sin(t * 1.1) * .28, rx: .12 }; }
  if (t > V.s3 - .05 && t < V.s4) { const k = pr(t, V.s3, .55), ko = eio(pr(t, V.s4 - .5, .4));
    st.num = { x: 1010, y: 400, h: 300 * (.86 + .14 * backO(k)) * (1 + .1 * Math.exp(-Math.pow((t - V.s3 - .1) * 6, 2))) * (1 - ko * .3), zk: Math.max(.02, backO(k)), ry: (1 - eo(pr(t, V.s3, 1.4))) * .5 * Math.cos((t - V.s3) * 3) - .12 + Math.sin(t) * .05, op: 1 - ko }; }
  if (t > V.s6 - .3 && t < V.s7) { const k = backO(pr(t, V.s6 - .2, .8)), ko = eio(pr(t, V.s7 - .45, .4));
    st.cal = { x: 960, y: 300, w: 260 * k * (1 - ko), ry: -.3 + .25 * Math.sin(t * .9) + (1 - eo(pr(t, V.s6 - .2, 1.2))) * 2, rx: .08 }; }
  return st;
}
function Scene3D({ t, models }) {
  const st = states(t);
  const place = (obj, s2, wKey = 'w') => { if (!s2 || (s2.w ?? s2.h) < 2 || (s2.op ?? 1) < .02) { obj.visible = false; return; } obj.visible = true; obj.position.set(wx(s2.x), wy(s2.y + Math.sin(t * 1.4 + s2.x) * 5), 0); obj.rotation.set(s2.rx || 0, s2.ry || 0, 0); obj.scale.setScalar(s2.w * U / obj.userData.w); };
  place(models.icon, st.icon); place(models.cal, st.cal);
  if (st.num && st.num.op > .02) { const n = models.num, s2 = st.num, sc = s2.h * U / n.userData.h; n.visible = true; n.position.set(wx(s2.x), wy(s2.y), 0); n.rotation.set(.05, s2.ry, 0); n.scale.set(sc, sc, sc * s2.zk); } else models.num.visible = false;
  return (<><Env /><ambientLight intensity={.35} /><directionalLight position={[3, 5, 8]} intensity={1.6} /><directionalLight position={[-7, 4, -6]} intensity={2.2} color="#FFB9AC" /><directionalLight position={[8, -3, -5]} intensity={1.2} color="#BFD0F0" />
    <primitive object={models.icon} /><primitive object={models.num} /><primitive object={models.cal} /></>);
}

export const Episodio = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig(); const t = frame / fps;
  const [models, setModels] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shape = await (await fetch(staticFile('icon_shape.json'))).json();
    const L = new TTFLoader(); L.reversed = true; const fnt = new Font(L.parse(await (await fetch(staticFile('ZonaPro-Bold.otf'))).arrayBuffer()));
    setModels(buildModels(shape, fnt)); continueRender(handle);
  })(); }, [handle]);
  if (!models) return null;
  const st = states(t), END = E.voEnd + .6, D = E.duration;
  // scene windows
  const sc = { A: [0, 4.75], B: [4.6, V.s2 - .15], C: [V.s2 - .3, V.s3 - .15], D: [V.s3 - .25, V.s4 - .15], Ev: [V.s4 - .3, V.s5 - .1], F: [V.s5 - .15, V.s6 - .15], G: [V.s6 - .3, V.s7 - .15],
    H: [V.s7 - .3, V.s8 - .15], I: [V.s8 - .3, V.s9 - .2], J: [V.s9 - .45, V.s10 - .2], K: [V.s10 - .35, V.s11 - .2], L: [V.s11 - .35, V.s12 - .2], M: [V.s12 - .35, V.s13 - .15], N: [V.s13 - .15, END + .1], O: [END - .05, D] };
  const e = Object.fromEntries(Object.entries(sc).map(([k, [a, b]]) => [k, env(t, a, b, k === 'F' || k === 'N' ? .12 : .45, .45)]));
  const lightBg = Math.max(e.D, e.G, e.K);
  const shake = (() => { for (const t0 of [V.s3, V.s5, V.s13]) { const k = t - t0; if (k >= 0 && k < .6) { const a = 14 * Math.exp(-k * 7); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px)`; } } return 'none'; })();

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <Audio src={staticFile('mix.wav')} />
      <AbsoluteFill style={{ opacity: lightBg, background: C.bg }}><AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 50% 0%, ${C.coralL} 0%, rgba(251,233,230,0) 60%), radial-gradient(1200px 800px at 50% 110%, ${C.slateL} 0%, rgba(227,233,243,0) 60%)` }} /></AbsoluteFill>
      <AbsoluteFill style={{ transform: shake }}>

      {/* A · opening: the 3D icon flies in, series title */}
      {e.A > 0 && <AbsoluteFill style={{ opacity: e.A, background: `radial-gradient(1100px 700px at 50% 45%, ${C.dark2} 0%, ${C.dark} 72%)` }}>
        <div style={{ position: 'absolute', left: 960 - 700, top: 400 - 700, width: 1400, height: 1400, borderRadius: '50%', opacity: eo(pr(t, 1.6, 1.2)) * (1 - pr(t, 3.9, .5)), background: 'radial-gradient(closest-side, rgba(228,121,111,.30), rgba(228,121,111,0))' }} />
        {[0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: -900 + ((t - .2 - i * .55) * 1500), top: -200, width: 260, height: 1500, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,220,200,0), rgba(255,220,200,.07), rgba(255,220,200,0))' }} />)}
        {Array.from({ length: 40 }, (_, i) => { const a = i * 2.39996, r = 120 + (i * 53) % 700 + t * (20 + i % 7 * 6); return <div key={i} style={{ position: 'absolute', left: 960 + Math.cos(a) * r * 1.5, top: 400 + Math.sin(a) * r * .8, width: 2 + i % 4, height: 2 + i % 4, borderRadius: '50%', background: i % 3 ? 'rgba(255,200,185,.55)' : 'rgba(255,255,255,.5)', opacity: clamp(t - .3) * (1 - pr(t, 3.9, .5)) }} />; })}
        {(() => { const k = pr(t, 2.35, 1.1); if (k <= 0 || k >= 1) return null; return <div style={{ position: 'absolute', left: 960 - 1100 * eo(k), top: 398, width: 2200 * eo(k), height: 4, borderRadius: 2, background: 'linear-gradient(90deg, rgba(228,121,111,0), rgba(255,230,220,.95), rgba(228,121,111,0))', opacity: 1 - k, boxShadow: '0 0 30px rgba(255,200,180,.8)' }} />; })()}
        <Rise t={t} t0={2.45} t1={3.85}><Center top={640} style={font(30, 600, { color: C.coral, letterSpacing: 16 })}>DEZEMBRO · VAMOS CRESCER JUNTOS</Center></Rise>
        <Rise t={t} t0={2.7} t1={3.85}><Center top={690} style={font(86, 700, { color: '#fff' })}>{E.titulo}</Center></Rise>
        <Pill k={pr(t, 3.0, .45) * (1 - pr(t, 3.85, .3))} bg="rgba(255,255,255,.1)" size={26} style={{ position: 'absolute', top: 820, width: 1920, textAlign: 'center' }}>EPISÓDIO {pad(EP)}/{TOTAL}</Pill>
      </AbsoluteFill>}

      {/* B · good morning over São Paulo */}
      {e.B > 0 && <AbsoluteFill style={{ opacity: e.B }}>
        <Clip src="broll/sp_amanhecer.mp4" from={4.5} dur={V.s2 - 4.3} rate={.8} />
        <Grade a={.25} />
        <Rise t={t} t0={V.s1 - .05} d={.5}><Center top={420} style={font(150, 700, { color: '#fff', ...shadow })}>Bom dia, <span style={{ color: '#FFD3CC' }}>time!</span></Center></Rise>
        <Letterbox k={eo(pr(t, 4.6, .6))} />
      </AbsoluteFill>}

      {/* C · yesterday: celebrating November */}
      {e.C > 0 && <AbsoluteFill style={{ opacity: e.C }}>
        <Clip src="broll/h1_amanhecer.mp4" from={V.s2 - .3} dur={V.s3 - V.s2 + .2} rate={.85} blur={3 * eo(pr(t, Wl('s2', 'time') - .3, 1))} />
        <Grade a={.5} />
        <Rise t={t} t0={V.s2 + .1}><Center top={400} style={font(30, 600, { color: C.coral, letterSpacing: 16 })}>ONTEM · 1º DE DEZEMBRO</Center></Rise>
        <Rise t={t} t0={Wl('s2', 'time') - .2}><Center top={450} style={font(84, 700, { color: '#fff', ...shadow })}>Todo o time de vendas, reunido</Center></Rise>
        <Rise t={t} t0={Wl('s2', 'celebrar') - .2}><Center top={560} style={font(84, 700, { color: '#FFD3CC', ...shadow })}>para celebrar um novembro histórico.</Center></Rise>
        <Letterbox />
      </AbsoluteFill>}

      {/* D · the numbers (light stage, 3D 5,5) */}
      {e.D > 0 && <AbsoluteFill style={{ opacity: e.D }}>
        <Rays t={t} t0={V.s3 - .05} cx={960} cy={400} k0={1 - pr(t, V.s4 - .6, .5)} />
        {t < V.s3 + 1.4 && [0, .12, .26].map((d, i) => { const k = pr(t, V.s3 + d, 1.0); if (k <= 0 || k >= 1) return null; const r = 120 + 900 * eo(k);
          return <div key={i} style={{ position: 'absolute', left: 960 - r, top: 400 - r * .62, width: r * 2, height: r * 1.24, borderRadius: '50%', border: `${10 * (1 - k)}px solid ${[C.coral, C.slate, C.coral][i]}`, opacity: (1 - k) * .9 }} />; })}
        <Burst t={t} t0={V.s3} cy={400} />
        <Rise t={t} t0={V.s3 + .05} d={.5} style={{ position: 'absolute', left: 520, top: 255, ...font(110, 700, { color: C.navy }) }}>R$</Rise>
        <Rise t={t} t0={V.s3 + .3} d={.5}><Center top={580} style={font(64, 700, { color: C.navy, letterSpacing: 2 })}>MILHÕES EM FATURAMENTO</Center></Rise>
        <Rise t={t} t0={Wl('s3', 'mil') - .15}><Center top={690} style={font(58, 700, { color: C.slate, letterSpacing: 0 })}>1.045 pedidos</Center></Rise>
        <Pill k={pr(t, Wl('s3', 'recordes') - .15, .5)} size={38} style={{ position: 'absolute', top: 800, width: 1920, textAlign: 'center' }}>RECORDES QUEBRADOS</Pill>
      </AbsoluteFill>}

      {/* E · the special request */}
      {e.Ev > 0 && <AbsoluteFill style={{ opacity: e.Ev }}>
        <Clip src="broll/h4_black.mp4" from={V.s4 - .3} dur={V.s5 - V.s4 + .3} rate={.62} blur={5} />
        <Grade a={.62} />
        <Rise t={t} t0={Wl('s4', 'acoes') - .3} t1={Wl('s4', 'pedido') - .4}><Center top={460} style={font(76, 700, { color: '#fff', ...shadow })}>Nossas ações para dezembro.</Center></Rise>
        <Rise t={t} t0={Wl('s4', 'pedido') - .2}><Center top={330} style={font(32, 600, { color: C.coral, letterSpacing: 16 })}>UM PEDIDO ESPECIAL</Center></Rise>
        <Rise t={t} t0={Wl('s4', 'energia') - .25}><Center top={400} style={font(110, 700, { color: '#fff', ...shadow })}>Mesma energia.</Center></Rise>
        <Rise t={t} t0={Wl('s4', 'vontade') - .2}><Center top={540} style={font(80, 700, { color: '#FFD3CC', ...shadow })}>Mesma vontade de fazer acontecer.</Center></Rise>
        <Letterbox />
      </AbsoluteFill>}

      {/* F · "vocês representaram!" */}
      {e.F > 0 && <AbsoluteFill style={{ opacity: e.F, background: `radial-gradient(1200px 800px at 50% 45%, ${C.coral} 0%, ${C.coralD} 75%)` }}>
        <Rays t={t} t0={V.s5} cx={960} cy={500} col="255,255,255" />
        <Burst t={t} t0={Wl('s5', 'representaram') - .05} cy={500} n={110} />
        <Rise t={t} t0={V.s5 - .05} d={.4}><Center top={330} style={font(46, 600, { color: 'rgba(255,255,255,.9)', letterSpacing: 6 })}>E VOCÊS, MAIS UMA VEZ,</Center></Rise>
        {(() => { const k = backO(pr(t, Wl('s5', 'representaram') - .12, .5)); if (k <= 0) return null; return <Center top={410} style={{ transform: `scale(${k})`, ...font(190, 700, { color: '#fff', letterSpacing: -6, textShadow: '0 12px 60px rgba(120,30,20,.35)' }) }}>REPRESENTARAM!</Center>; })()}
      </AbsoluteFill>}

      {/* G · daily goal beaten on day 1 */}
      {e.G > 0 && <AbsoluteFill style={{ opacity: e.G }}>
        <Rise t={t} t0={Wl('s6', 'primeiro') - .2}><Center top={480} style={font(30, 600, { color: C.coral, letterSpacing: 16 })}>1º DE DEZEMBRO</Center></Rise>
        <Rise t={t} t0={Wl('s6', 'superamos') - .2}><Center top={530} style={font(104, 700, { color: C.navy })}>Meta diária <span style={{ color: C.coral }}>superada!</span></Center></Rise>
        {(() => { const k = eo(pr(t, Wl('s6', 'superamos') - .1, 1.4)), w = 1000, x0 = 960 - w / 2, fill = Math.min(1.12, 1.12 * k);
          return <div style={{ position: 'absolute', left: x0, top: 700, width: w, height: 34, borderRadius: 17, background: '#E4E8EE', opacity: clamp(k * 3) }}>
            <div style={{ position: 'absolute', left: 0, top: 0, height: 34, width: w * fill, borderRadius: 17, background: `linear-gradient(90deg, ${C.slate}, ${C.coral})`, boxShadow: fill > 1 ? `0 0 ${30 * (fill - 1) / .12}px rgba(228,121,111,.7)` : 'none' }} />
            <div style={{ position: 'absolute', left: w - 2, top: -16, width: 4, height: 66, background: C.navy, borderRadius: 2 }} />
            <div style={{ position: 'absolute', left: w - 60, width: 120, top: 56, textAlign: 'center', ...font(24, 700, { color: C.navy, letterSpacing: 2 }) }}>META</div>
            {fill > 1.02 && <div style={{ position: 'absolute', left: w * fill - 22, top: -8, width: 50, height: 50, borderRadius: '50%', background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(pr(fill, 1.02, .08))})`, ...font(30, 700, { color: '#fff' }) }}>✓</div>}
          </div>; })()}
      </AbsoluteFill>}

      {/* H · pride */}
      {e.H > 0 && <AbsoluteFill style={{ opacity: e.H }}>
        <Clip src="broll/h5_aperto.mp4" from={V.s7 - .3} dur={V.s8 - V.s7 + .2} rate={.82} blur={2} />
        <Grade a={.45} />
        <Rise t={t} t0={V.s7 - .05}><Center top={420} style={font(110, 700, { color: '#fff', ...shadow })}>Que orgulho</Center></Rise>
        <Rise t={t} t0={Wl('s7', 'construindo') - .25}><Center top={545} style={font(76, 700, { color: '#FFD3CC', ...shadow })}>do que estamos construindo juntos!</Center></Rise>
        <Letterbox />
      </AbsoluteFill>}

      {/* I · a warrior team (hands) */}
      {e.I > 0 && <AbsoluteFill style={{ opacity: e.I }}>
        <Clip src="broll/maos_time.mp4" from={V.s8 - .3} dur={V.s9 - V.s8 + .1} rate={.78} />
        <Grade a={.42} />
        {[['GUERREIRO.', 'guerreiro', 'unido'], ['UNIDO.', 'unido', 'acredita'], ['QUE ACREDITA.', 'acredita', 'sonha'], ['QUE SONHA GRANDE.', 'sonha', 'vontade'], ['VONTADE DE VENCER.', 'vontade', null]].map(([s2, w, nx], i) => {
          const t0 = Wl('s8', w) - .1, t1 = nx ? Wl('s8', nx) - .3 : V.s9 - .6; const k = eo5(pr(t, t0, .3)), ko = eio(pr(t, t1, .2)); if (k <= 0 || ko >= 1) return null;
          return <Center key={i} top={440} style={{ opacity: k * (1 - ko), transform: `scale(${1.25 - .25 * k + .04 * pr(t, t0, 1.5)})`, ...font(i === 4 ? 140 : 160, 700, { color: i === 4 ? '#FFD3CC' : '#fff', letterSpacing: 4, ...shadow }) }}>{s2}</Center>; })}
        <Rise t={t} t0={V.s8 - .05} t1={Wl('s8', 'guerreiro') - .3}><Center top={460} style={font(90, 700, { color: '#fff', ...shadow })}>Um time…</Center></Rise>
        <Letterbox />
      </AbsoluteFill>}

      {/* J · not just a bigger company */}
      {e.J > 0 && <AbsoluteFill style={{ opacity: e.J }}>
        <Clip src="broll/h6_noite.mp4" from={V.s9 - .45} dur={V.s10 - V.s9 + .3} rate={.55} blur={4} />
        <Grade a={.6} />
        <Rise t={t} t0={V.s9 + .1} t1={Wl('s9', 'apenas') - .55} d={.9}><Center top={470} style={font(80, 700, { color: '#fff', ...shadow })}>O que mais me motiva…</Center></Rise>
        <Rise t={t} t0={Wl('s9', 'apenas') - .3} t1={Wl('s9', 'estamos', 2) - .4}><Center top={460} style={font(84, 700, { color: '#fff', ...shadow })}>Não apenas uma empresa maior.</Center></Rise>
        {[['Oportunidades.', 'oportunidades', 330, '#fff'], ['Histórias.', 'historias', 450, '#fff'], ['Um futuro melhor para todos nós.', 'futuro', 590, '#FFD3CC']].map(([s2, w, y, col]) =>
          <Rise key={w} t={t} t0={Wl('s9', w) - .2} d={.8}><Center top={y} style={font(w === 'futuro' ? 84 : 110, 700, { color: col, ...shadow })}>{s2}</Center></Rise>)}
        <Letterbox />
      </AbsoluteFill>}

      {/* K · when Zissou grows, we all grow (light, icon rises) */}
      {e.K > 0 && <AbsoluteFill style={{ opacity: e.K }}>
        <div style={{ position: 'absolute', left: 960 - 500, top: 380 - 500, width: 1000, height: 1000, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(228,121,111,.22), rgba(228,121,111,0))' }} />
        <Rise t={t} t0={V.s10 + .1}><Center top={580} style={font(80, 700, { color: C.navy })}>Quando a Zissou cresce,</Center></Rise>
        <Rise t={t} t0={Wl('s10', 'todos') - .2}><Center top={680} style={font(96, 700, { color: C.coral })}>todos nós crescemos juntos.</Center></Rise>
      </AbsoluteFill>}

      {/* L · chapter 1 done, today is chapter 2 */}
      {e.L > 0 && <AbsoluteFill style={{ opacity: e.L, background: `radial-gradient(1200px 800px at 50% 45%, ${C.dark2} 0%, ${C.dark} 75%)` }}>
        <Rise t={t} t0={V.s11 - .1}><Center top={300} style={font(30, 600, { color: C.coral, letterSpacing: 16 })}>DEZEMBRO EM 30 CAPÍTULOS</Center></Rise>
        <Chapters t={t} t0={V.s11 + .1} top={400} done={EP} next={t > Wl('s11', 'hoje') - .2} size={30} />
        <Rise t={t} t0={Wl('s11', 'primeiro') - .2} t1={Wl('s11', 'hoje') - .35}><Center top={510} style={font(86, 700, { color: '#fff' })}>Ontem: o <span style={{ color: C.coral }}>capítulo {pad(EP)}</span>.</Center></Rise>
        <Rise t={t} t0={Wl('s11', 'hoje') - .2}><Center top={510} style={font(86, 700, { color: '#fff' })}>Hoje: <span style={{ color: C.gold }}>uma nova oportunidade</span></Center></Rise>
        <Rise t={t} t0={Wl('s11', 'fazer') - .2}><Center top={625} style={font(64, 700, { color: 'rgba(255,255,255,.8)' })}>de fazer acontecer.</Center></Rise>
      </AbsoluteFill>}

      {/* M · counting on you */}
      {e.M > 0 && <AbsoluteFill style={{ opacity: e.M }}>
        <Clip src="broll/h3_chegada.mp4" from={V.s12 - .35} dur={V.s13 - V.s12 + .25} rate={.85} blur={2} />
        <Grade a={.5} />
        <Rise t={t} t0={V.s12 - .05}><Center top={420} style={font(120, 700, { color: '#fff', ...shadow })}>Conto com vocês.</Center></Rise>
        <Rise t={t} t0={Wl('s12', 'energia') - .25}><Center top={560} style={font(64, 700, { color: '#FFD3CC', ...shadow })}>Essa energia faz desse time tão especial.</Center></Rise>
        <Letterbox />
      </AbsoluteFill>}

      {/* N · bora vender, time! */}
      {e.N > 0 && <AbsoluteFill style={{ opacity: e.N, background: `radial-gradient(1200px 800px at 50% 45%, ${C.coral} 0%, ${C.coralD} 75%)` }}>
        <Rays t={t} t0={V.s13} cx={960} cy={520} col="255,255,255" />
        <Burst t={t} t0={V.s13 + .05} cy={520} n={120} />
        {(() => { const k = backO(pr(t, V.s13 - .08, .5)), horn = Wl('s13', 'time') + .25, wob = t > horn && t < horn + .6 ? Math.sin((t - horn) * 60) * 6 * (1 - pr(t, horn, .6)) : 0; if (k <= 0) return null;
          return <Center top={390} style={{ transform: `scale(${k}) translateX(${wob}px)`, ...font(200, 700, { color: '#fff', letterSpacing: -6, textShadow: '0 12px 60px rgba(120,30,20,.35)' }) }}>BORA VENDER,<br />TIME!</Center>; })()}
      </AbsoluteFill>}

      {/* O · end card */}
      {e.O > 0 && <AbsoluteFill style={{ opacity: e.O, background: `radial-gradient(1200px 800px at 50% 40%, ${C.dark2} 0%, ${C.dark} 75%)` }}>
        <div style={{ position: 'absolute', left: 960 - 500, top: 300 - 500, width: 1000, height: 1000, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(228,121,111,.26), rgba(228,121,111,0))' }} />
        <Rise t={t} t0={END + .9}><Center top={470} style={font(28, 600, { color: C.coral, letterSpacing: 16 })}>DEZEMBRO · EPISÓDIO {pad(EP)}/{TOTAL}</Center></Rise>
        <Rise t={t} t0={END + 1.2}><Center top={520} style={font(84, 700, { color: '#fff' })}>O melhor de crescer é <span style={{ color: '#FFD3CC' }}>crescer juntos.</span></Center></Rise>
        <Rise t={t} t0={END + 1.6}><div style={{ position: 'absolute', left: 960 - 170, top: 650, width: 340 }}><Img src={staticFile('logo.png')} style={{ width: 340, filter: 'brightness(0) invert(1)' }} /></div></Rise>
        <Chapters t={t} t0={END + 1.9} top={800} done={EP} size={20} />
        <Rise t={t} t0={END + 2.4}><Center top={858} style={font(24, 600, { color: 'rgba(255,255,255,.7)', letterSpacing: 10 })}>AMANHÃ, MAIS UM CAPÍTULO DA NOSSA HISTÓRIA.</Center></Rise>
      </AbsoluteFill>}

      {/* cinema light leaks on the main cuts */}
      {[[4.6, 1], [V.s2 - .3, -1], [V.s4 - .3, 1], [V.s7 - .3, -1], [V.s9 - .45, 1], [V.s12 - .35, -1], [END - .05, 1]].map(([t0, s2], i) => <Leak key={i} t={t} t0={t0} side={s2} />)}
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: shake }}>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} models={models} />
        </ThreeCanvas>
      </AbsoluteFill>
      {/* flashes on the big moments */}
      {[V.s3, V.s5, V.s13].map((t0, i) => t > t0 - .05 && t < t0 + .5 ? <AbsoluteFill key={i} style={{ background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.95), rgba(255,255,255,0) 60%)', opacity: 1 - pr(t, t0, .45), pointerEvents: 'none' }} /> : null)}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,.2) 100%)', pointerEvents: 'none' }} />
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(1 - eo(pr(t, 0, .9)), eio(pr(t, D - 1.0, 1.0))), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
