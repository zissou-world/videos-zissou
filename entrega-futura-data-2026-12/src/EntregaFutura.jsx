import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender } from 'remotion';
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
// object states: pixel position, width in px, rotation, visibility
function states(t) {
  const st = {};
  // icon: opening (big centre → right) and closing (centre)
  if (t < S2[0] + .3) { const k = backO(pr(t, .1, 1.0)), mv = eio(pr(t, 1.2, .9)), ko = eio(pr(t, S2[0] - .3, .5));
    st.icon = { x: 960 + 420 * mv, y: 470 - 120 * mv, w: (480 - 230 * mv) * k * (1 - ko), ry: (1 - eo(pr(t, .1, 1.5))) * Math.PI * 2 + Math.sin(t * 1.2) * .3, rx: .12 }; }
  if (t > S5[0]) { const k = backO(pr(t, S5[0] + .1, 1.0));
    st.icon = { x: 960, y: 320, w: 420 * k, ry: (1 - eo(pr(t, S5[0] + .1, 1.6))) * -Math.PI * 2 + Math.sin(t * 1.1) * .28 + eio(pr(t, Wl('e5', 'contamos'), .9)) * Math.PI * 2, rx: .12 }; }
  // calendar: S1 (next to the icon) → S2 (left, linked to the phone)
  if (t > 1.6 && t < S3[0] + .4) { const k = backO(pr(t, 1.7, .8)), m2 = eio(pr(t, S2[0], .9)), ko = eio(pr(t, S3[0] - .35, .45));
    st.cal = { x: 1500 + (620 - 1500) * m2, y: 620 + (500 - 620) * m2, w: 300 * k * (1 + .2 * m2) * (1 - ko), ry: -.35 + .2 * Math.sin(t * .9) + (1 - eo(pr(t, 1.7, 1.2))) * 2, rx: .08 }; }
  // phone: S2 right side, rings on "pós-venda"
  if (t > S2[0] && t < S3[0] + .4) { const k = backO(pr(t, Wl('e2', 'posvenda') - .3, .7)), ko = eio(pr(t, S3[0] - .35, .45)), ring = t > Wl('e2', 'contato') ? Math.sin(t * 40) * .06 * Math.max(0, Math.sin((t - Wl('e2', 'contato')) * 3)) : 0;
    st.ph = { x: 1300, y: 500, w: 210 * k * (1 - ko), ry: .35 + .15 * Math.sin(t * .8), rx: .05, rz: ring }; }
  // truck: S2 "não é a data em que o pedido vai chegar" (small, crossed), S4 next to "deseja receber"
  if (t > Wl('e2', 'nao') - .4 && t < S3[0] + .3) { const k = backO(pr(t, Wl('e2', 'nao') - .3, .6)), ko = eio(pr(t, S3[0] - .35, .4));
    st.tr = { x: 960, y: 770, w: 300 * k * (1 - ko), ry: -.55 + .1 * Math.sin(t), rx: .12 }; }
  if (t > S4[0] && t < S5[0] + .3) { const k = backO(pr(t, Wl('e4', 'receber') - .4, .7)), ko = eio(pr(t, S5[0] - .3, .4));
    st.tr = { x: 700, y: 245, w: 230 * k * (1 - ko), ry: -.5 + .08 * Math.sin(t), rx: .1, drive: t }; }
  if (t > S4[0] && t < S5[0] + .3) { const k = backO(pr(t, Wl('e4', 'contato') - .4, .7)), ko = eio(pr(t, S5[0] - .3, .4)), ring = Math.sin(t * 40) * .05 * Math.max(0, Math.sin((t - Wl('e4', 'contato')) * 3));
    st.ph = { x: 1600, y: 255, w: 120 * k * (1 - ko), ry: .35 + .1 * Math.sin(t * .8), rx: .05, rz: ring }; }
  return st;
}
function Scene3D({ t, models }) {
  const st = states(t);
  const place = (obj, s2) => { if (!s2 || s2.w < 2) { obj.visible = false; return; } obj.visible = true; obj.position.set(wx(s2.x), wy(s2.y + Math.sin(t * 1.4 + s2.x) * 6), 0); obj.rotation.set(s2.rx || 0, s2.ry || 0, s2.rz || 0); obj.scale.setScalar(s2.w * U / obj.userData.w); };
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
const Shadow = ({ s2 }) => !s2 || s2.w < 10 ? null : <div style={{ position: 'absolute', left: s2.x - s2.w * .45, top: s2.y + s2.w * .55, width: s2.w * .9, height: s2.w * .12, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(20,27,38,.18), rgba(20,27,38,0))' }} />;

// ---------- 2D pieces ----------
const Pill = ({ k, children, bg = C.coral, fg = '#fff', size = 40, style }) => k <= 0 ? null :
  <div style={{ ...style, transform: `scale(${backO(k)})` }}><span style={{ display: 'inline-block', padding: `${size * .45}px ${size * .9}px`, borderRadius: 100, background: bg, boxShadow: '0 18px 50px rgba(20,27,38,.12)', ...font(size, 700, { color: fg, letterSpacing: 0 }) }}>{children}</span></div>;
function Captions({ t }) {   // burned-in subtitles, short chunks
  const chunks = useMemo(() => { const out = []; let cur = [];
    for (const w of WORDS) { if (cur.length && (w.line !== cur[cur.length - 1].line || [...cur, w].map(x => x.raw).join(' ').length > 46 || /[.!?:,]$/.test(cur[cur.length - 1].raw) && cur.map(x => x.raw).join(' ').length > 18)) { out.push(cur); cur = []; } cur.push(w); }
    out.push(cur); return out.map((c, i) => ({ a: c[0].t - .05, b: Math.min(c[c.length - 1].e + .35, i + 1 < out.length ? out[i + 1][0].t - .05 : 1e9), s: c.map(x => x.raw).join(' ') })); }, []);
  const c = chunks.find(x => t >= x.a && t <= x.b); if (!c) return null; const k = eo(pr(t, c.a, .15)) * (1 - pr(t, c.b - .12, .12));
  return <div style={{ position: 'absolute', bottom: 58, width: '100%', textAlign: 'center', opacity: k }}>
    <span style={{ display: 'inline-block', padding: '12px 26px', borderRadius: 14, background: 'rgba(20,27,38,.78)', ...font(36, 600, { color: '#fff', letterSpacing: 0, lineHeight: 1.25 }) }}>{c.s}</span></div>;
}
// month strip for the example: days 8..21
function MonthStrip({ t, t0 }) {
  const days = Array.from({ length: 14 }, (_, i) => 8 + i), cw = 104, x0 = 960 - days.length * cw / 2;
  return <div style={{ position: 'absolute', left: 0, top: 650, width: 1920 }}>
    <Rise t={t} t0={t0} style={{ position: 'absolute', left: x0, top: -52, ...font(26, 600, { color: C.blue, letterSpacing: 8 }) }}>DEZEMBRO</Rise>
    {days.map((d, i) => { const q = eo(pr(t, t0 + i * .04, .4)), inR = d >= 10 && d <= 13, isD = d === 20, kR = eo(pr(t, Wl('e4', 'dez') - .1 + (d - 10) * .12, .35)), kD = eo(pr(t, Wl('e4', 'vinte') - .1, .4));
      const bg = isD && kD > 0 ? C.navy : inR && kR > 0 ? C.coral : '#fff', fg = (isD && kD > 0) || (inR && kR > 0) ? '#fff' : C.navy;
      return <div key={d} style={{ position: 'absolute', left: x0 + i * cw, top: 0, width: cw - 12, height: 96, borderRadius: 22, background: bg, opacity: q, transform: `translateY(${(1 - q) * 20}px) scale(${1 + .08 * ((isD ? kD : 0) + (inR ? kR : 0)) * (1 - pr(t, Wl('e4', 'assim'), .4))})`, boxShadow: '0 10px 30px rgba(20,27,38,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...font(38, 700, { color: fg, letterSpacing: 0 }) }}>{d}</div>; })}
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

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      <Audio src={staticFile('mix.wav')} />
      <AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 85% 15%, ${C.blueL} 0%, rgba(227,233,243,0) 60%), radial-gradient(900px 700px at 8% 95%, ${C.coralL} 0%, rgba(251,233,230,0) 60%)` }} />
      {/* soft light sweep for a cinematic feel */}
      <div style={{ position: 'absolute', left: -800 + (t * 90) % 3400, top: -300, width: 420, height: 1800, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.55), rgba(255,255,255,0))' }} />
      <Shadow s2={st.icon} /><Shadow s2={st.cal} /><Shadow s2={st.ph} /><Shadow s2={st.tr} />

      {/* 1 · opening */}
      {e1 > 0 && <AbsoluteFill style={{ opacity: e1 }}>
        <Rise t={t} t0={Wl('e1', 'atencao') - .2} style={{ position: 'absolute', left: 150, top: 300, ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>TIME, ATENÇÃO!</Rise>
        <Rise t={t} t0={Wl('e1', 'entrega') - .15} style={{ position: 'absolute', left: 140, top: 350, ...font(124, 700, { color: C.navy }) }}>Entrega futura:</Rise>
        <Rise t={t} t0={Wl('e1', 'data') - .2} style={{ position: 'absolute', left: 140, top: 490, ...font(104, 700, { color: C.blue }) }}>qual data<br />preencher?</Rise>
      </AbsoluteFill>}

      {/* 2 · the date = when after-sales calls */}
      {e2 > 0 && <AbsoluteFill style={{ opacity: e2 }}>
        <Rise t={t} t0={V('e2') - .1} style={{ position: 'absolute', top: 110, width: '100%', textAlign: 'center', ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>O QUE ESSA DATA SIGNIFICA</Rise>
        <Rise t={t} t0={Wl('e2', 'posvenda') - .2} style={{ position: 'absolute', top: 160, width: '100%', textAlign: 'center', ...font(84, 700, { color: C.navy }) }}>Data registrada <span style={{ color: C.coral }}>=</span> <span style={{ color: C.blue }}>contato do pós-venda</span></Rise>
        {/* link calendar → phone */}
        {(() => { const k = eo(pr(t, Wl('e2', 'posvenda'), 1.0)); if (k <= 0) return null; const xa = 790, xb = 1170, y = 500, xe = xa + (xb - xa) * k;
          return <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <line x1={xa} y1={y} x2={xe} y2={y} stroke={C.blue} strokeWidth="6" strokeDasharray="4 16" strokeLinecap="round" strokeDashoffset={-t * 60} />
            <circle cx={xa + (xb - xa) * ((t * .8) % 1) * k} cy={y} r="11" fill={C.coral} />
          </svg>; })()}
        <Pill k={pr(t, Wl('e2', 'nao') - .2, .5)} bg={C.navy} size={38} style={{ position: 'absolute', top: 878, width: '100%', textAlign: 'center' }}>✕ &nbsp;Não é a data em que o pedido chega</Pill>
      </AbsoluteFill>}

      {/* 3 · the rule: 7 to 10 days before */}
      {e3 > 0 && <AbsoluteFill style={{ opacity: e3 }}>
        <Rise t={t} t0={V('e3') - .1} style={{ position: 'absolute', left: 150, top: 170, ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>A REGRA PRÁTICA</Rise>
        <Rise t={t} t0={Wl('e3', 'contato') - .3} style={{ position: 'absolute', left: 140, top: 220, ...font(120, 700, { color: C.navy }) }}>Contato: <span style={{ color: C.coral }}>7 a 10 dias antes</span></Rise>
        {(() => { const X0 = 200, X1 = 1720, Y = 640, k = eio(pr(t, V('e3') + .2, 1.2)), kD = backO(pr(t, Wl('e3', 'receber') - .3, .6)), kB = eo(pr(t, Wl('e3', 'sete') - .2, 1.0));
          const xD = 1500, xb0 = xD - 10 * 100, xb1 = xD - 7 * 100;
          return <>
            <div style={{ position: 'absolute', left: X0, top: Y - 4, width: (X1 - X0) * k, height: 8, borderRadius: 4, background: C.blueL }} />
            {Array.from({ length: 16 }, (_, i) => { const x = X0 + 100 + i * 100; if (x > X0 + (X1 - X0) * k) return null; return <div key={i} style={{ position: 'absolute', left: x - 3, top: Y - 14, width: 6, height: 28, borderRadius: 3, background: '#C9D2E0' }} />; })}
            {/* contact window */}
            {kB > .03 && <div style={{ position: 'absolute', left: xb0, top: Y - 70, width: (xb1 - xb0) * kB, height: 140, borderRadius: 30, background: 'rgba(228,121,111,.16)', border: `4px solid ${C.coral}` }} />}
            {kB > .6 && <div style={{ position: 'absolute', left: xb0, width: xb1 - xb0, top: Y + 92, textAlign: 'center', opacity: pr(kB, .6, .4), ...font(40, 700, { color: C.coral, letterSpacing: 0 }) }}>contato do pós-venda</div>}
            {/* desired delivery */}
            {kD > 0 && <><div style={{ position: 'absolute', left: xD - 46, top: Y - 46, width: 92, height: 92, borderRadius: '50%', background: C.navy, transform: `scale(${kD})`, boxShadow: '0 14px 40px rgba(20,27,38,.2)' }} />
              <div style={{ position: 'absolute', left: xD - 230, width: 460, top: Y - 150, textAlign: 'center', opacity: clamp(kD), ...font(40, 700, { color: C.navy, letterSpacing: 0 }) }}>cliente deseja receber</div></>}
            {kB > .3 && <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: pr(kB, .3, .5) }}>
              <path d={`M ${xD - 60} ${Y - 110} C ${xD - 200} ${Y - 200}, ${xb1 + 40} ${Y - 200}, ${xb1 - 10} ${Y - 90}`} fill="none" stroke={C.blue} strokeWidth="5" strokeDasharray="6 12" />
              <polygon points={`${xb1 - 10},${Y - 76} ${xb1 - 24},${Y - 104} ${xb1 + 6},${Y - 100}`} fill={C.blue} /></svg>}
          </>; })()}
      </AbsoluteFill>}

      {/* 4 · example: both dates visible together */}
      {e4 > 0 && <AbsoluteFill style={{ opacity: e4 }}>
        <Rise t={t} t0={V('e4') - .1} style={{ position: 'absolute', top: 95, width: '100%', textAlign: 'center', ...font(30, 600, { color: C.coral, letterSpacing: 12 }) }}>EXEMPLO</Rise>
        {[[180, C.navy, 'Deseja receber', 'dia 20', Wl('e4', 'receber') - .35], [1020, C.coral, 'Registrar contato', 'dia 10 a 13', Wl('e4', 'registre') - .2]].map(([x, col, a, b, t0], i) => { const q = eo5(pr(t, t0, .6)); if (q <= 0) return null;
          return <div key={i} style={{ position: 'absolute', left: x, top: 160 + (1 - q) * 40, width: 720, height: 360, borderRadius: 44, background: col, opacity: q, boxShadow: '0 30px 80px rgba(20,27,38,.14)', padding: '150px 56px 0', boxSizing: 'border-box' }}>
            <div style={font(46, 600, { color: 'rgba(255,255,255,.88)', letterSpacing: 0 })}>{a}:</div>
            <div style={font(110, 700, { color: '#fff', letterSpacing: -3, whiteSpace: 'nowrap' })}>{b}</div></div>; })}
        {(() => { const k = eo(pr(t, Wl('e4', 'registre') - .3, .6)); if (k <= 0) return null; return <svg width={140} height={80} style={{ position: 'absolute', left: 900, top: 300, opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}><path d="M10 40 L110 40 M80 12 L114 40 L80 68" fill="none" stroke={C.blue} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" /></svg>; })()}
        <MonthStrip t={t} t0={Wl('e4', 'vinte') - .6} />
        <Pill k={pr(t, Wl('e4', 'assim') - .1, .5)} bg={C.blue} size={34} style={{ position: 'absolute', top: 820, width: '100%', textAlign: 'center' }}>O pós-venda alinha os próximos passos e confirma o prazo</Pill>
      </AbsoluteFill>}

      {/* 5 · closing */}
      {e5 > 0 && <AbsoluteFill style={{ opacity: e5 }}>
        <div style={{ position: 'absolute', left: 960 - 420, top: 320 - 420, width: 840, height: 840, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(90,113,150,.22), rgba(90,113,150,0))' }} />
        {[['Data certa no registro.', 'data', C.navy, 560], ['Time alinhado.', 'time', C.blue, 650], ['Cliente bem atendido.', 'cliente', C.coral, 650]].map(([s2, w, col, y], i) => { const q = eo5(pr(t, Wl('e5', w) - .15, .5)); if (q <= 0) return null;
          const x = i === 0 ? 960 : i === 1 ? 960 - 330 : 960 + 300;
          return <div key={i} style={{ position: 'absolute', top: y, left: x, transform: `translateX(-50%) translateY(${(1 - q) * 30}px)`, opacity: q, filter: `blur(${(1 - q) * 8}px)`, whiteSpace: 'nowrap', ...font(66, 700, { color: col }) }}>{s2}</div>; })}
        <Pill k={pr(t, Wl('e5', 'contamos') - .3, .5)} bg={C.coral} size={44} style={{ position: 'absolute', top: 790, width: '100%', textAlign: 'center' }}>Confira a data antes de salvar</Pill>
      </AbsoluteFill>}

      {/* 3D layer */}
      <AbsoluteFill>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} models={models} />
        </ThreeCanvas>
      </AbsoluteFill>
      {/* the truck in scene 2 is "not the delivery date": coral cross over it */}
      {st.tr && t < S3[0] + .3 && (() => { const k = backO(pr(t, Wl('e2', 'nao') + .15, .4)); if (k <= 0) return null; const s2 = st.tr;
        return <svg width={140} height={140} style={{ position: 'absolute', left: s2.x + s2.w * .35, top: s2.y - s2.w * .45, transform: `scale(${k})` }}><circle cx="70" cy="70" r="62" fill={C.coral} /><path d="M45 45 L95 95 M95 45 L45 95" stroke="#fff" strokeWidth="14" strokeLinecap="round" /></svg>; })()}
      <Captions t={t} />
      <AbsoluteFill style={{ background: '#fff', opacity: Math.max(1 - eo(pr(t, 0, .5)), eio(pr(t, T.duration - .8, .8))), pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
