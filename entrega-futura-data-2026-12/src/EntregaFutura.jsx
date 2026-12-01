import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import T from './timeline.json';
import WORDS from './words.json';

// ---------- Zissou palette: blue as the main colour, coral for details ----------
const C = { blue: '#5A7196', blueD: '#3F5677', blueL: '#E3E9F3', navy: '#293C4D', ink: '#141B26', coral: '#E4796F', coralL: '#FBE9E6', bg: '#F6F7F9' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const Wl = (line, w, n = 1) => { let k = 0; for (const x of WORDS) if (x.line === line && x.w === w && ++k === n) return x.t; throw new Error('word ' + line + ' ' + w); };
const V = k => T.vo[k];
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;
const font = (size, w = 700, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, letterSpacing: -size * .02, lineHeight: 1.06, ...extra });
const env = (t, a, b, fi = .5, fo = .5) => (t < a - .01 || t > b + .01) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));
const Rise = ({ t, t0, t1 = 1e9, children, style, d = .65, dy = 34 }) => {
  const k = eo5(pr(t, t0, d)), ko = eio(pr(t, t1, .4));
  if (k <= 0 || ko >= 1) return null;
  return <div style={{ ...style, opacity: clamp(k * 1.25) * (1 - ko), transform: `translateY(${(1 - k) * dy - ko * 14}px)`, filter: `blur(${(1 - k) * 10 + ko * 6}px)` }}>{children}</div>;
};
// scene boundaries
const S1 = [0, 7.0], S2 = [6.8, 14.75], S3 = [14.6, 20.9], S4 = [20.75, 32.0], S5 = [31.85, T.duration];

// ---------- 3D models ----------
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const MAT = () => ({
  white: new THREE.MeshPhysicalMaterial({ color: '#FBFAF8', roughness: .32, clearcoat: .6, clearcoatRoughness: .2, sheen: .3 }),
  blue: new THREE.MeshPhysicalMaterial({ color: C.blue, roughness: .26, clearcoat: 1, clearcoatRoughness: .07 }),
  navy: new THREE.MeshPhysicalMaterial({ color: C.navy, roughness: .32, clearcoat: .9, clearcoatRoughness: .1 }),
  coral: new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .28, clearcoat: 1, clearcoatRoughness: .07, sheen: .3, sheenColor: '#ffc9bd' }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#DDE6F2', roughness: .08, clearcoat: 1, metalness: .1 }),
});
const mk = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
function buildModels(shape) {
  const M = MAT();
  // Zissou icon in Zissou blue, coral rim from the lights
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const ig = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 10, curveSegments: 24 }); ig.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(ig, M.blue)); icon.userData.w = 1.667 + .24;
  // calendar
  const cal = new THREE.Group();
  cal.add(mk(new RoundedBoxGeometry(2.2, 2.35, .34, 4, .1), M.white));
  cal.add(mk(new RoundedBoxGeometry(2.2, .64, .36, 4, .1), M.blue, 0, .86, .01));
  for (const x of [-.55, .55]) cal.add(mk(new THREE.TorusGeometry(.16, .05, 14, 32), M.coral, x, 1.19, 0));
  const ct = canvasTex(512, 512, x => { x.fillStyle = '#ffffff'; x.font = '700 64px Zona'; x.textAlign = 'center'; x.fillText('DATA', 256, 96); x.fillStyle = C.navy; x.font = '700 240px Zona'; x.fillText('10', 256, 392); x.fillStyle = C.coral; x.beginPath(); x.roundRect(176, 430, 160, 14, 7); x.fill(); });
  cal.add(mk(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshBasicMaterial({ map: ct, transparent: true }), 0, 0, .18)); cal.userData.w = 2.3;
  // phone
  const ph = new THREE.Group();
  ph.add(mk(new RoundedBoxGeometry(1.25, 2.4, .2, 6, .18), M.navy));
  const pt = canvasTex(400, 760, x => { const g = x.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, '#F3F6FA'); g.addColorStop(1, '#E3E9F3'); x.fillStyle = g; x.fillRect(0, 0, 400, 760);
    x.fillStyle = C.coral; x.beginPath(); x.arc(200, 300, 90, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.moveTo(160, 255); x.quadraticCurveTo(150, 330, 230, 350); x.stroke();
    x.fillStyle = C.navy; x.font = '700 40px Zona'; x.textAlign = 'center'; x.fillText('PÓS-VENDA', 200, 470); x.fillStyle = C.blue; x.font = '600 30px Zona'; x.fillText('chamando…', 200, 520);
    x.fillStyle = '#1FA06A'; x.beginPath(); x.arc(200, 650, 46, 0, Math.PI * 2); x.fill(); });
  ph.add(mk(new THREE.PlaneGeometry(1.08, 2.16), new THREE.MeshBasicMaterial({ map: pt }), 0, 0, .105)); ph.userData.w = 1.3;
  // truck
  const tr = new THREE.Group();
  tr.add(mk(new RoundedBoxGeometry(2.3, 1.35, 1.3, 4, .1), M.white, -.45, .2, 0));
  tr.add(mk(new RoundedBoxGeometry(2.32, .16, 1.32, 2, .05), M.coral, -.45, -.05, 0));
  tr.add(mk(new RoundedBoxGeometry(1.05, 1.0, 1.25, 4, .14), M.blue, 1.25, .02, 0));
  tr.add(mk(new RoundedBoxGeometry(.5, .42, 1.27, 3, .06), M.glass, 1.5, .25, 0));
  for (const [x, z] of [[-1.15, .62], [0, .62], [1.25, .62], [-1.15, -.62], [0, -.62], [1.25, -.62]]) tr.add(mk(new THREE.CylinderGeometry(.27, .27, .2, 28).rotateX(Math.PI / 2), M.navy, x, -.55, z));
  tr.userData.w = 3.3;
  return { icon, cal, ph, tr };
}
function Env() {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .95; }, [gl, scene]);
  return null;
}
// object states: pixel position (centre), width in px, rotation — every object has its own space, nothing on top of text
function states(t) {
  const st = {};
  if (t < S2[0] + .3) { const k = backO(pr(t, .15, 1.1)), ko = eio(pr(t, S2[0] - .35, .45));
    st.icon = { x: 960, y: 300, w: 300 * k * (1 - ko), ry: (1 - eo(pr(t, .15, 1.6))) * Math.PI * 2 + Math.sin(t * 1.2) * .3, rx: .12 }; }
  const tEnd = Wl('e5', 'contamos') - .45;
  if (t > tEnd) { const k = backO(pr(t, tEnd + .1, 1.0));
    st.icon = { x: 960, y: 400, w: 360 * k, ry: (1 - eo(pr(t, tEnd + .1, 1.6))) * -Math.PI * 2 + Math.sin(t * 1.1) * .28, rx: .12 }; }
  if (t > S2[0] && t < S3[0] + .3) { const k = backO(pr(t, S2[0] + .2, .8)), ko = eio(pr(t, S3[0] - .35, .45));
    st.cal = { x: 960, y: 300, w: 250 * k * (1 - ko), ry: -.3 + .25 * Math.sin(t * .9) + (1 - eo(pr(t, S2[0] + .2, 1.2))) * 2, rx: .08 }; }
  if (t > S4[0] && t < S5[0] + .3) { const k = backO(pr(t, Wl('e4', 'receber') - .4, .7)), ko = eio(pr(t, S5[0] - .3, .4));
    st.tr = { x: 590, y: 225, w: 240 * k * (1 - ko), ry: -.5 + .08 * Math.sin(t), rx: .1 }; }
  if (t > S4[0] && t < S5[0] + .3) { const k = backO(pr(t, Wl('e4', 'registre') - .3, .7)), ko = eio(pr(t, S5[0] - .3, .4)), ring = Math.sin(t * 40) * .05 * Math.max(0, Math.sin((t - Wl('e4', 'contato')) * 3));
    st.ph = { x: 1330, y: 215, w: 110 * k * (1 - ko), ry: .35 + .1 * Math.sin(t * .8), rx: .05, rz: ring }; }
  return st;
}
function Scene3D({ t, models }) {
  const st = states(t);
  const place = (obj, s2) => { if (!s2 || s2.w < 2) { obj.visible = false; return; } obj.visible = true; obj.position.set(wx(s2.x), wy(s2.y + Math.sin(t * 1.4 + s2.x) * 5), 0); obj.rotation.set(s2.rx || 0, s2.ry || 0, s2.rz || 0); obj.scale.setScalar(s2.w * U / obj.userData.w); };
  place(models.icon, st.icon); place(models.cal, st.cal); place(models.ph, st.ph); place(models.tr, st.tr);
  return (<>
    <Env />
    <ambientLight intensity={.4} />
    <directionalLight position={[3, 5, 8]} intensity={1.5} />
    <directionalLight position={[-7, 4, -6]} intensity={2.0} color="#FFB9AC" />
    <directionalLight position={[8, -3, -5]} intensity={1.3} color="#BFD0F0" />
    <primitive object={models.icon} /><primitive object={models.cal} /><primitive object={models.ph} /><primitive object={models.tr} />
  </>);
}
const Glow = ({ s2, col = '90,113,150', a = .3 }) => !s2 || s2.w < 10 ? null : <div style={{ position: 'absolute', left: s2.x - s2.w * 1.1, top: s2.y - s2.w * 1.1, width: s2.w * 2.2, height: s2.w * 2.2, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(${col},${a}), rgba(${col},0))` }} />;
const Pill = ({ k, children, bg = C.coral, fg = '#fff', size = 40, style }) => k <= 0 ? null :
  <div style={{ ...style, transform: `scale(${backO(k)})` }}><span style={{ display: 'inline-block', padding: `${size * .45}px ${size * .9}px`, borderRadius: 100, background: bg, boxShadow: '0 18px 50px rgba(20,27,38,.14)', ...font(size, 700, { color: fg, letterSpacing: 0 }) }}>{children}</span></div>;
const Center = ({ top, children, style }) => <div style={{ position: 'absolute', top, left: 0, width: 1920, textAlign: 'center', ...style }}>{children}</div>;
// cinematic b-roll: full bleed, slow push, graded
const ClipInner = ({ src, rate, dur, blur = 0 }) => { const f = useCurrentFrame(), k = f / (dur * 30);
  return <AbsoluteFill style={{ overflow: 'hidden' }}><OffthreadVideo src={staticFile(src)} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.04 + .07 * k})`, filter: blur ? `blur(${blur}px)` : 'none' }} /></AbsoluteFill>; };
const Clip = ({ src, from, dur, rate = 1, blur = 0 }) => <Sequence from={Math.round(from * 30)} durationInFrames={Math.round(dur * 30)} layout="none"><ClipInner src={src} rate={rate} dur={dur} blur={blur} /></Sequence>;
const Grade = ({ a = .62 }) => <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 50% 50%, rgba(20,27,38,${a * .75}) 0%, rgba(20,27,38,${a}) 70%), linear-gradient(180deg, rgba(41,60,77,.25), rgba(20,27,38,.35))` }} />;
// month strip for the example: days 8..21, centred
function MonthStrip({ t, t0, top }) {
  const days = Array.from({ length: 14 }, (_, i) => 8 + i), cw = 104, x0 = 960 - (days.length * cw - 12) / 2;
  return <div style={{ position: 'absolute', left: 0, top, width: 1920 }}>
    <Rise t={t} t0={t0} style={{ position: 'absolute', left: 0, width: 1920, textAlign: 'center', top: -50, ...font(24, 600, { color: C.blue, letterSpacing: 10 }) }}>DEZEMBRO</Rise>
    {days.map((d, i) => { const q = eo(pr(t, t0 + i * .04, .4)), inR = d >= 10 && d <= 13, isD = d === 20, kR = eo(pr(t, Wl('e4', 'dez') - .1 + (d - 10) * .12, .35)), kD = eo(pr(t, Wl('e4', 'vinte') - .1, .4));
      const on = (isD && kD > 0) || (inR && kR > 0), bg = isD && kD > 0 ? C.navy : inR && kR > 0 ? C.coral : '#fff';
      return <div key={d} style={{ position: 'absolute', left: x0 + i * cw, top: 0, width: cw - 12, height: 92, borderRadius: 22, background: bg, opacity: q, transform: `translateY(${(1 - q) * 20}px)`, boxShadow: '0 10px 30px rgba(20,27,38,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...font(36, 700, { color: on ? '#fff' : C.navy, letterSpacing: 0 }) }}>{d}</div>; })}
  </div>;
}

export const EntregaFutura = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig(); const t = frame / fps;
  const [models, setModels] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shape = await (await fetch(staticFile('icon_shape.json'))).json();
    setModels(buildModels(shape)); continueRender(handle);
  })(); }, [handle]);
  if (!models) return null;
  const st = states(t);
  const e1 = env(t, ...S1), e2 = env(t, ...S2), e3 = env(t, ...S3), e4 = env(t, ...S4), e5 = env(t, S5[0], S5[1], .5, .01);
  const dark = Math.max(e1, e2, e5);

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      <Audio src={staticFile('mix.wav')} />
      <AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 50% 0%, ${C.blueL} 0%, rgba(227,233,243,0) 60%), radial-gradient(1100px 700px at 50% 110%, ${C.coralL} 0%, rgba(251,233,230,0) 60%)` }} />

      {/* 1 · opening over a cinematic shot */}
      {e1 > 0 && <AbsoluteFill style={{ opacity: e1 }}>
        <Clip src="broll/tablet_data.mp4" from={0} dur={7.2} rate={.72} blur={7 * eo(pr(t, 1.3, 1.2))} />
        <Grade a={.62 + .1 * eo(pr(t, 1.3, 1.2))} />
        <Glow s2={st.icon} col="255,255,255" a={.18} />
        <Rise t={t} t0={Wl('e1', 'atencao') - .2} t1={S2[0] - .3}><Center top={520} style={font(28, 600, { color: C.coral, letterSpacing: 14 })}>TIME, ATENÇÃO!</Center></Rise>
        <Rise t={t} t0={Wl('e1', 'entrega') - .15} t1={S2[0] - .3}><Center top={565} style={font(116, 700, { color: '#fff' })}>Entrega futura:</Center></Rise>
        <Rise t={t} t0={Wl('e1', 'data') - .2} t1={S2[0] - .3}><Center top={700} style={font(96, 700, { color: '#FFD3CC' })}>qual data preencher?</Center></Rise>
      </AbsoluteFill>}

      {/* 2 · the date = when after-sales calls (agent on a call) */}
      {e2 > 0 && <AbsoluteFill style={{ opacity: e2 }}>
        <Clip src="broll/posvenda.mp4" from={S2[0]} dur={8.0} rate={.64} blur={4 * eo(pr(t, Wl('e2', 'posvenda') - .4, 1))} />
        <Grade a={.6} />
        <Glow s2={st.cal} col="255,255,255" a={.16} />
        <Rise t={t} t0={Wl('e2', 'posvenda') - .3}><Center top={500} style={font(30, 600, { color: C.coral, letterSpacing: 14 })}>O QUE ESSA DATA SIGNIFICA</Center></Rise>
        <Rise t={t} t0={Wl('e2', 'posvenda') - .2}><Center top={550} style={font(96, 700, { color: '#fff' })}>Data registrada</Center></Rise>
        <Rise t={t} t0={Wl('e2', 'contato') - .2}><Center top={665} style={font(96, 700, { color: '#FFD3CC' })}>= contato do pós-venda</Center></Rise>
        <Pill k={pr(t, Wl('e2', 'nao') - .2, .5)} bg="#fff" fg={C.navy} size={36} style={{ position: 'absolute', top: 820, width: 1920, textAlign: 'center' }}><span style={{ color: C.coral }}>✕</span>&nbsp; Não é a data em que o pedido chega</Pill>
      </AbsoluteFill>}

      {/* 3 · the rule: 7 to 10 days before (light, centred) */}
      {e3 > 0 && <AbsoluteFill style={{ opacity: e3 }}>
        <Rise t={t} t0={V('e3') - .1}><Center top={230} style={font(30, 600, { color: C.coral, letterSpacing: 14 })}>A REGRA PRÁTICA</Center></Rise>
        <Rise t={t} t0={Wl('e3', 'contato') - .3}><Center top={280} style={font(116, 700, { color: C.navy })}>Contato: <span style={{ color: C.coral }}>7 a 10 dias antes</span></Center></Rise>
        {(() => { const X0 = 360, X1 = 1560, Y = 640, k = eio(pr(t, V('e3') + .2, 1.2)), kD = backO(pr(t, Wl('e3', 'receber') - .3, .6)), kB = eo(pr(t, Wl('e3', 'sete') - .2, 1.0));
          const xD = 1400, xb0 = xD - 10 * 90, xb1 = xD - 7 * 90;
          return <>
            <div style={{ position: 'absolute', left: X0, top: Y - 4, width: (X1 - X0) * k, height: 8, borderRadius: 4, background: '#D7DEE9' }} />
            {Array.from({ length: 13 }, (_, i) => { const x = X0 + 60 + i * 90; if (x > X0 + (X1 - X0) * k) return null; return <div key={i} style={{ position: 'absolute', left: x - 3, top: Y - 14, width: 6, height: 28, borderRadius: 3, background: '#C3CCDA' }} />; })}
            {kB > .03 && <div style={{ position: 'absolute', left: xb0, top: Y - 66, width: (xb1 - xb0) * kB, height: 132, borderRadius: 30, background: 'rgba(228,121,111,.14)', border: `4px solid ${C.coral}` }} />}
            {kB > .6 && <div style={{ position: 'absolute', left: (xb0 + xb1) / 2 - 260, width: 520, whiteSpace: 'nowrap', top: Y + 90, textAlign: 'center', opacity: pr(kB, .6, .4), ...font(38, 700, { color: C.coral, letterSpacing: 0 }) }}>contato do pós-venda</div>}
            {kD > 0 && <><div style={{ position: 'absolute', left: xD - 44, top: Y - 44, width: 88, height: 88, borderRadius: '50%', background: C.navy, transform: `scale(${kD})`, boxShadow: '0 14px 40px rgba(20,27,38,.2)' }} />
              <div style={{ position: 'absolute', left: xD - 220, width: 440, top: Y + 90, textAlign: 'center', opacity: clamp(kD), ...font(38, 700, { color: C.navy, letterSpacing: 0 }) }}>cliente deseja receber</div></>}
            {kB > .3 && <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: pr(kB, .3, .5) }}>
              <path d={`M ${xD - 40} ${Y - 70} C ${xD - 140} ${Y - 170}, ${xb1 + 60} ${Y - 170}, ${xb1 - 6} ${Y - 84}`} fill="none" stroke={C.blue} strokeWidth="5" strokeDasharray="6 12" />
              <polygon points={`${xb1 - 6},${Y - 70} ${xb1 - 22},${Y - 98} ${xb1 + 10},${Y - 94}`} fill={C.blue} /></svg>}
          </>; })()}
      </AbsoluteFill>}

      {/* 4 · example: both dates together (light, centred). 3D truck and phone sit above their blocks */}
      {e4 > 0 && <AbsoluteFill style={{ opacity: e4 }}>
        <Glow s2={st.tr} col="41,60,77" a={.12} /><Glow s2={st.ph} col="228,121,111" a={.16} />
        {[[260, 590, C.navy, 'Deseja receber', 'dia 20', Wl('e4', 'receber') - .35], [1000, 1330, C.coral, 'Registrar contato', 'dia 10 a 13', Wl('e4', 'registre') - .2]].map(([x, cx, col, a, b, t0], i) => { const q = eo5(pr(t, t0, .6)); if (q <= 0) return null;
          return <div key={i} style={{ position: 'absolute', left: x, top: 330 + (1 - q) * 40, width: 660, height: 250, borderRadius: 40, background: col, opacity: q, boxShadow: '0 30px 80px rgba(20,27,38,.14)', textAlign: 'center', paddingTop: 44, boxSizing: 'border-box' }}>
            <div style={font(40, 600, { color: 'rgba(255,255,255,.88)', letterSpacing: 0 })}>{a}:</div>
            <div style={font(104, 700, { color: '#fff', letterSpacing: -3, whiteSpace: 'nowrap' })}>{b}</div></div>; })}
        {(() => { const k = eo(pr(t, Wl('e4', 'registre') - .3, .6)); if (k <= 0) return null; return <svg width={80} height={60} style={{ position: 'absolute', left: 920, top: 425, opacity: k }}><path d="M6 30 L66 30 M44 8 L70 30 L44 52" fill="none" stroke={C.blue} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></svg>; })()}
        <MonthStrip t={t} t0={Wl('e4', 'vinte') - .6} top={700} />
        <Pill k={pr(t, Wl('e4', 'assim') - .1, .5)} bg={C.blue} size={32} style={{ position: 'absolute', top: 840, width: 1920, textAlign: 'center' }}>O pós-venda alinha os próximos passos e confirma o prazo</Pill>
      </AbsoluteFill>}

      {/* 5 · closing: the delivery, then a clean end card with the icon */}
      {e5 > 0 && (() => { const tEnd = Wl('e5', 'contamos') - .45, kE = eio(pr(t, tEnd - .2, .6)); return <AbsoluteFill style={{ opacity: e5 }}>
        {kE < 1 && <AbsoluteFill style={{ opacity: 1 - kE }}>
          <Clip src="broll/entrega.mp4" from={S5[0]} dur={T.duration - S5[0] + .1} rate={.73} blur={2.5 * eo(pr(t, Wl('e5', 'time') - .3, 1))} />
          <Grade a={.3 + .18 * eo(pr(t, Wl('e5', 'data') - .2, .8))} />
          <Rise t={t} t0={Wl('e5', 'data') - .15}><Center top={430} style={font(80, 700, { color: '#fff', textShadow: '0 6px 30px rgba(0,0,0,.45)' })}>Data certa no registro.</Center></Rise>
          <Rise t={t} t0={Wl('e5', 'time') - .15}><Center top={545} style={font(60, 700, { color: '#fff', textShadow: '0 6px 30px rgba(0,0,0,.45)' })}>Time alinhado. <span style={{ color: '#FFD3CC' }}>Cliente bem atendido.</span></Center></Rise>
        </AbsoluteFill>}
        {kE > 0 && <AbsoluteFill style={{ opacity: kE }}>
          <div style={{ position: 'absolute', left: 960 - 480, top: 400 - 480, width: 960, height: 960, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(90,113,150,.2), rgba(90,113,150,0))' }} />
          <Pill k={pr(t, tEnd + .5, .5)} bg={C.coral} size={44} style={{ position: 'absolute', top: 610, width: 1920, textAlign: 'center' }}>Confira a data antes de salvar</Pill>
          <Rise t={t} t0={tEnd + .9}><Center top={730} style={font(46, 600, { color: C.blue, letterSpacing: 0 })}>Contamos com vocês!</Center></Rise>
        </AbsoluteFill>}
      </AbsoluteFill>; })()}

      {/* 3D layer */}
      <AbsoluteFill>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} models={models} />
        </ThreeCanvas>
      </AbsoluteFill>
      {/* film vignette + fades */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(0,0,0,.14) 100%)', opacity: .5 + .5 * dark, pointerEvents: 'none' }} />
      <AbsoluteFill style={{ background: '#0E131C', opacity: Math.max(1 - eo(pr(t, 0, .6)), eio(pr(t, T.duration - .8, .8))), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
