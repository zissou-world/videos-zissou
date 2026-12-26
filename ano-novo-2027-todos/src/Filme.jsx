import { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import TM from './timing.json';

// "De novo." Filme de Ano Novo da Zissou para todo o time (16:9, 1080p).
// Curta de cinema: faixas escuras com legendas, cortes secos nos diálogos, fusões quando o tempo passa,
// a cena abrindo de dentro do ícone Zissou nas viradas da história e o ícone 3D no cartão final.
export const D = TM.D;
export const FPS = 24;   // os clipes são 24 qps: render em 24 evita a trepidação da conversão para 30
const LS = TM.LS, SH = TM.SH, CAPS = TM.CAPS;
const C = { night: '#0C111D', ink: '#101725', slate: '#5A7196', coral: '#E4796F', coralD: '#C95F56', cream: '#F6EADF', paper: '#FBF6F0', sand: '#EFE3D6' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, p) => a + (b - a) * p;
const F = (size, w = 600, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, ...extra });

// palavras da narração final (para o texto entrar junto com a voz)
const S = Object.fromEntries(SH.map(s => [s[0], { id: s[0], src: s[1], a: s[2], b: s[3], from: s[4], rate: s[5], z0: s[6], z1: s[7] }]));

// ---------- momentos ----------
const TITLE = 25.0;                 // cartela "De novo."
const WIPES = { B1: S.B1.a, P1: S.P1.a };   // estas cenas abrem de dentro do ícone
const END = S.F3.b - 1.0;           // cartão final abre de dentro do ícone
const DISS = { A2b: .7, C2: .9, D1a: .9, G1: .5, DR: .7, E2: 1.3, F1: .8, E1b: .3, K9: .4, E1: .5 };  // fusões (segundos)
const SHIFT = { P1: 92, A3: 105, A5: 110, F4: 70, F3: 60, F1: 85 };   // desce o quadro para a fachada não ficar sob a faixa de cima
const ORIG = { E2: '50% 8%', K4b: '22% 62%', K6b: '52% 26%', A2: '46% 80%', A2b: '46% 80%', DR: '52% 58%', F1: '62% 70%' };
const CARDS = [['No dia seguinte', S.B1.a + .9, S.B1.a + 4.2], ['Alguns dias depois', S.C2.a + .3, S.C2.a + 3.4], ['Uma semana depois', S.P1.a + 1.0, S.P1.a + 4.2], ['31 de dezembro', S.E2.a + .5, S.E2.b + .3]];
const WIPE = 1.0;

// ---------- ícone ----------
let ICON = null;
function iconSvg(shape) { const xs = shape.pts.map(p => p[0]), ys = shape.pts.map(p => p[1]); const x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys);
  const d = 'M' + shape.pts.map(p => `${((p[0] - x0) * 1000).toFixed(1)} ${((y1 - p[1]) * 1000).toFixed(1)}`).join(' L') + ' Z', vb = `0 0 ${(w * 1000).toFixed(0)} ${(h * 1000).toFixed(0)}`;
  return { ar: h / w, url: `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}'><path d='${d}' fill='white'/></svg>`)}")` }; }
const maskStyle = (w, cy = 540) => ({ WebkitMaskImage: ICON.url, WebkitMaskSize: `${w}px ${w * ICON.ar}px`, WebkitMaskPosition: `${960 - w / 2}px ${cy - w * ICON.ar / 2}px`, WebkitMaskRepeat: 'no-repeat' });
const wipeW = (t, t0) => { const p = pr(t, t0, WIPE); return 30 * Math.pow(170, ei(p) * .72 + p * .28); };
const wipe = (t, t0) => (t0 != null && t < t0 + WIPE) ? maskStyle(wipeW(t, t0)) : {};
const WipeGlow = ({ t, t0 }) => { if (t < t0 || t > t0 + WIPE) return null; const p = pr(t, t0, WIPE);
  return <AbsoluteFill style={{ ...maskStyle(wipeW(t, t0) * 1.07), background: 'linear-gradient(180deg,#FFF4EA,#F3B9A6)', opacity: .85 * (1 - p) * sm(pr(t, t0, .15)), filter: 'blur(9px)', mixBlendMode: 'screen' }} />; };

function buildIcon(shape) {
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 16, curveSegments: 36 }); g.center();
  const mat = new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .26, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, sheen: .6, sheenRoughness: .4, sheenColor: '#FFD9CC' });
  const m = new THREE.Mesh(g, mat); const grp = new THREE.Group(); grp.add(m); return grp;
}
function Env() { const { gl, scene } = useThree(); useState(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .8; return 1; }); return null; }
function CamSet() { const { camera } = useThree(); camera.fov = 30; camera.near = .1; camera.far = 100; camera.position.set(0, 0, 10); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); return null; }
// medidas do cartão final
const LH = { W: 1920, H: 1080, iy0: 300, iy1: 112, is1: .42, ik: 1, y2027: 470, s2027: 190, rec: 700, hist: 784, sline: 62, feliz: 520, sfeliz: 140, carinho: 700, logo: 790,
  NC: 5, NW: 376, NH: 44, NY: 262, nfs: 33, hy: 196, hfs: 42, cfs: 50 };
let LAY = LH;
const ICON_Y = 300;
// durante os nomes do time o ícone sobe e diminui para abrir espaço
const iconMove = t => eio(pr(t, TM.T.NAMES - .8, 1.3));
const iconY = t => lerp(LAY.iy0, LAY.iy1, iconMove(t)), iconS = t => lerp(1, LAY.is1, iconMove(t));
// clarões dos fogos refletidos no ícone
const fogo = t => .25 + .75 * Math.max(0, Math.sin(t * 2.3)) ** 6 + .5 * Math.max(0, Math.sin(t * 3.7 + 1.3)) ** 8;
function IconScene({ t, icon }) {
  const k = eo5(pr(t, ICON0, 1.9)) * (1 - ei(pr(t, NE - .7, .8))), y = (LAY.H / 2 - iconY(t)) / (LAY.H / 5.359);
  icon.position.set(0, y + (1 - k) * -.5 + Math.sin(t * .9) * .03, 0);
  icon.rotation.set(.12 * (1 - k) + Math.sin(t * .6) * .04, -1.6 * (1 - k) + Math.sin(t * .45) * .22, 0);
  icon.scale.setScalar(.56 * LAY.ik * iconS(t) * (.4 + .6 * k)); icon.children[0].material.opacity = 1;
  icon.visible = k > .002;
  return <><CamSet /><Env /><ambientLight intensity={.3} /><directionalLight position={[2, 4, 9]} intensity={1.6} color="#FFF4EA" />
    <directionalLight position={[-6, 2, -4]} intensity={1.5} color="#FFFFFF" /><directionalLight position={[5, -3, -4]} intensity={.8} color="#D8E1F0" /><pointLight position={[2.5, 3, 4]} intensity={fogo(t) * 40} distance={30} color="#FFB070" /><primitive object={icon} /></>;
}

// ---------- imagem ----------
const Grade = () => <><AbsoluteFill style={{ background: 'rgba(255,226,200,.06)', mixBlendMode: 'soft-light' }} />
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse 78% 72% at 50% 50%, rgba(0,0,0,0) 52%, rgba(12,10,8,.30) 100%)' }} /></>;
function Shot({ t, s, style }) {
  const d = DISS[s.id] || 0, vs = s.a - d, ve = s.b + (WIPES[nextOf(s.id)] != null ? WIPE : 0) + (DISS[nextOf(s.id)] ? .05 : 0) + (s.id === 'F3' ? WIPE : 0);
  if (t < vs - .05 || t > ve + .05) return null;
  const p = pr(t, s.a, s.b - s.a), sc = lerp(s.z0, s.z1, p), op = d ? sm(pr(t, vs, d)) : 1;
  const tf = { transform: `translateY(${SHIFT[s.id] || 0}px) scale(${sc})`, transformOrigin: ORIG[s.id] || '50% 50%' };
  let body;
  if (s.src.startsWith('img:')) body = <Img src={staticFile(`img/${s.src.slice(4)}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', ...tf }} />;
  else { const from = Math.max(0, s.from - d * s.rate);
    // se a fusão começa antes do início do clipe, segura o primeiro quadro em vez de adiantar o vídeo
    // (senão o clipe acaba antes do plano e a imagem congela no fim; nas falas, a boca sai do tempo do som)
    const lead = s.from < d * s.rate ? (d * s.rate - s.from) / s.rate : 0;
    const still = lead && t < vs + lead ? <Img src={staticFile(`img/first/${s.src}.jpg`)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', ...tf, filter: 'contrast(1.03) saturate(.94) brightness(1.02)' }} /> : null;
    body = <>{still}<Sequence from={Math.round((vs + lead) * FPS)} durationInFrames={Math.max(1, Math.round((ve - vs - lead) * FPS) + 3)} layout="none">
      <OffthreadVideo src={staticFile(`clips/${s.src}.mp4`)} trimBefore={Math.round(from * FPS)} playbackRate={s.rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', ...tf, filter: 'contrast(1.03) saturate(.94) brightness(1.02)' }} /></Sequence></>; }
  return <AbsoluteFill style={{ opacity: op, overflow: 'hidden', ...style }}>{body}<Grade /></AbsoluteFill>;
}
const ORDER = SH.map(s => s[0]);
const nextOf = id => ORDER[ORDER.indexOf(id) + 1];

// ---------- camadas de interface ----------
const Leak = ({ k, x = 960, y = 540, c = '255,214,190', s = 1 }) => k < .01 ? null : <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
  <div style={{ position: 'absolute', left: x - 1300 * s, top: y - 900 * s, width: 2600 * s, height: 1800 * s, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(255,248,240,${k}), rgba(${c},${k * .7}) 35%, rgba(${c},0) 100%)` }} /></AbsoluteFill>;
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const Bokeh = ({ t, n = 30, seed = 5, op = 1 }) => { const R = rng(seed); return <AbsoluteFill style={{ opacity: op * .6 }}>{[...Array(n)].map((_, i) => {
  const x = R() * 1920, y = R() * 1080, s = 40 + R() * 160, sp = .2 + R(), ph = R() * 6, c = R() < .6 ? '228,121,111' : '214,182,124', a = .05 + R() * .12;
  return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t * .15 * sp + ph) * 40 - s / 2, top: y - (t * 14 * sp) % 1200 + Math.cos(t * .2 * sp + ph) * 20 - s / 2 + (y - (t * 14 * sp) % 1200 < -200 ? 1300 : 0), width: s, height: s, borderRadius: '50%', background: `radial-gradient(circle, rgba(${c},${a}) 0%, rgba(${c},${a * .7}) 55%, rgba(${c},0) 72%)`, filter: 'blur(3px)' }} />; })}</AbsoluteFill>; };
// lembrete no celular da Lu (dados de exemplo)
const Lembrete = ({ t, t0 }) => { const k = eo5(pr(t, t0, .7)), ko = 1 - sm(pr(t, t0 + 3.4, .5)); if (t < t0 || ko <= 0) return null;
  return <div style={{ position: 'absolute', left: 960 - 400, top: 172 + (1 - k) * -60, width: 800, height: 118, borderRadius: 30, background: 'rgba(250,246,240,.86)', backdropFilter: 'blur(18px)', boxShadow: '0 20px 60px rgba(0,0,0,.28)', opacity: k * ko, display: 'flex', alignItems: 'center', padding: '0 26px', boxSizing: 'border-box', gap: 22 }}>
    <div style={{ width: 66, height: 66, borderRadius: 16, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 40, height: 40 * ICON.ar, background: '#FFF', WebkitMaskImage: ICON.url, WebkitMaskSize: '100% 100%' }} /></div>
    <div style={{ flex: 1 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ ...F(22, 700), color: C.ink, letterSpacing: '.04em' }}>LEMBRETE</span><span style={{ ...F(20, 600), color: '#8A8F9A' }}>agora</span></div>
      <div style={{ ...F(26, 600), color: C.ink, marginTop: 4, whiteSpace: 'nowrap' }}>Ligar para a Ana · dúvida entre os dois colchões</div></div></div>; };

// legendas na faixa de baixo e cartelas de tempo na faixa de cima
const BAR = 136;
const Captions = ({ t, barK }) => { const c = CAPS.find(c => t >= c[1] && t <= c[2]); if (!c) return null; const k = sm(pr(t, c[1], .1)) * (1 - sm(pr(t, c[2] - .1, .1)));
  return <div style={{ position: 'absolute', left: 140, right: 140, top: 1080 - BAR * barK, height: BAR, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', opacity: k * barK }}>
    <div style={{ ...F(42, 600), color: C.cream, lineHeight: 1.16, letterSpacing: '.005em' }}>{c[3]}</div></div>; };
const TimeCard = ({ t, barK }) => { const c = CARDS.find(c => t >= c[1] && t <= c[2]); if (!c) return null; const k = sm(pr(t, c[1], .45)) * (1 - sm(pr(t, c[2] - .45, .45)));
  return <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: BAR * barK, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: k }}>
    <div style={{ ...F(27, 600), color: C.cream, letterSpacing: `${.42 - .06 * k}em`, textTransform: 'uppercase', opacity: .9 }}>{c[0]}</div></div>; };


// os nomes de todo o time (só o primeiro nome; public/nomes.json fica fora do git)
let NOMES = [];

const Names = ({ t }) => { const T0 = TM.T.NAMES, T1 = NE; if (!NOMES.length || t < T0 - .1 || t > T1) return null;
  const out = 1 - sm(pr(t, T1 - .7, .7)), R = rng(41), order = NOMES.map((_, i) => [R(), i]).sort((a, b) => a[0] - b[0]), when = []; order.forEach(([, i], j) => { when[i] = T0 + .7 + j * .042; });
  const { NC, NW, NH, NY } = LAY; const rows = Math.ceil(NOMES.length / NC), kh = eo(pr(t, T0, .9)), kc = eo(pr(t, T0 + 5.4, 1.0));
  return <AbsoluteFill style={{ opacity: out }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: LAY.hy, textAlign: 'center', ...F(LAY.hfs, 600), color: '#F08C80', textShadow: '0 2px 20px rgba(0,0,0,.5)', letterSpacing: '.02em', opacity: kh, transform: `translateY(${(1 - kh) * 14}px)` }}>2026 foi escrito por</div>
    {NOMES.map((n, i) => { const r = Math.floor(i / NC), c = i % NC, inRow = r === rows - 1 ? NOMES.length - r * NC : NC, x = LAY.W / 2 + (c - (inRow - 1) / 2) * NW, k = eo(pr(t, when[i], .8));
      return <div key={i} style={{ position: 'absolute', left: x - NW / 2, width: NW, top: NY + r * NH, textAlign: 'center', ...F(LAY.nfs, 600), color: C.cream, textShadow: '0 2px 18px rgba(0,0,0,.5)', opacity: k, filter: `blur(${(1 - k) * 6}px)`, transform: `translateY(${(1 - k) * 10}px)`, whiteSpace: 'nowrap' }}>{n}</div>; })}
    <div style={{ position: 'absolute', left: 0, right: 0, top: NY + rows * NH + 18, textAlign: 'center', ...F(LAY.cfs, 700), color: C.cream, textShadow: '0 3px 24px rgba(0,0,0,.5)', opacity: kc, filter: `blur(${(1 - kc) * 8}px)`, letterSpacing: '-.01em' }}>E <span style={{ color: '#F08C80' }}>2027</span> também vai ser.</div>
  </AbsoluteFill>; };

// texto do cartão final, palavra a palavra com a voz
const Word = ({ w, k, color, size, weight = 700 }) => <span style={{ display: 'inline-block', marginRight: '.24em', opacity: k, transform: `translateY(${(1 - k) * .3}em)`, filter: `blur(${(1 - k) * 8}px)`, ...F(size, weight), color, textShadow: '0 4px 32px rgba(0,0,0,.5)' }}>{w}</span>;
const Line = ({ t, words, y, size, weight, t1, hi = [] }) => { const ko = t1 ? 1 - sm(pr(t, t1 - .5, .5)) : 1; if (ko <= 0 || t < words[0][1] - .3) return null;
  return <div style={{ position: 'absolute', left: 80, right: 80, top: y, textAlign: 'center', opacity: ko, lineHeight: 1.1, letterSpacing: '-.02em' }}>
    {words.map(([w, t0], i) => <Word key={i} w={w} k={eo(pr(t, t0 - .1, .7))} color={hi.includes(i) ? '#F08C80' : C.cream} size={size} weight={weight} />)}</div>; };

function useAssets() {
  const [icon, setIcon] = useState(null); const [h] = useState(() => delayRender('fontes e ícone'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    try { NOMES = (await (await fetch(staticFile('nomes.json'))).json()).slice().sort((a, b) => a.localeCompare(b, 'pt-BR')); } catch (e) { NOMES = []; }
    const shp = await (await fetch(staticFile('icon_shape.json'))).json(); ICON = iconSvg(shp); setIcon(buildIcon(shp)); continueRender(h);
  })(); }, [h]);
  return icon;
}
// cartão final (2027, nomes do time, Feliz Ano Novo); usa as medidas de LAY
// as cenas reais do final: Réveillon na praia (a Lu e o filho), o céu de fogos atrás dos nomes e o abraço
const ICON0 = TM.VW.y2027[0][1] - 1.0, NE = TM.T.FELIZ - 2.9;
const Sussurro = ({ t }) => { const [a, b] = TM.T.D17; if (t < a - .1 || t > TM.T.FELIZ + .2) return null; const k = sm(pr(t, a - .05, .35)) * (1 - sm(pr(t, Math.min(b + .5, TM.T.FELIZ - .3), .4)));
  return <div style={{ position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center', ...F(46, 600), color: C.cream, textShadow: '0 3px 24px rgba(0,0,0,.6)', opacity: k }}>“A gente veio mesmo, mãe.”</div>; };
const Plate = ({ t, id, a, b, rate, from = 0, blur = 0, dark = 0, fi = 0, z0 = 1.02, z1 = 1.08 }) => {
  if (t < a - .05 || t > b + .05) return null; const op = fi ? sm(pr(t, a, fi)) : 1, sc = lerp(z0, z1, pr(t, a, b - a));
  return <AbsoluteFill style={{ opacity: op, overflow: 'hidden' }}>
    <Sequence from={Math.round(a * FPS)} durationInFrames={Math.max(1, Math.round((b - a) * FPS) + 3)} layout="none">
      <OffthreadVideo src={staticFile(`clips/${id}.mp4`)} trimBefore={Math.round(from * FPS)} playbackRate={rate} muted
        style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${sc})`, filter: `blur(${blur}px) brightness(${1 - dark}) saturate(.96)` }} /></Sequence>
    <Grade /></AbsoluteFill>; };
const EndCard = ({ t, icon }) => { const f1 = sm(pr(t, ICON0 - .2, 1.4)), f3 = sm(pr(t, TM.T.FELIZ - .4, 1.2));
  return <>
      <AbsoluteFill style={{ background: C.night }} />
      <Plate t={t} id="R1" a={END} b={TM.T.NAMES - .2} rate={.9} blur={9 * f1} dark={.42 * f1} z0={1.0} z1={1.07} />
      <Plate t={t} id="R2" a={TM.T.NAMES - 1.0} b={NE + .5} rate={.46} blur={13} dark={.5} fi={1.0} z0={1.06} z1={1.12} />
      <Plate t={t} id="R3" a={NE - .5} b={D} rate={.89} blur={7 * f3} dark={.4 * f3} fi={1.1} z0={1.0} z1={1.08} />
      <AbsoluteFill><ThreeCanvas width={LAY.W} height={LAY.H} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 100 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}><IconScene t={t} icon={icon} /></ThreeCanvas></AbsoluteFill>
      <Line t={t} words={TM.VW.y2027} y={LAY.y2027} size={LAY.s2027} weight={700} hi={[0]} t1={TM.T.NAMES - .2} />
      <Line t={t} words={TM.VW.rec} y={LAY.rec} size={LAY.sline} weight={600} t1={TM.T.NAMES - .2} />
      <Line t={t} words={TM.VW.hist} y={LAY.hist} size={LAY.sline} weight={600} hi={[3]} t1={TM.T.NAMES - .2} />
      <Names t={t} />
      <Sussurro t={t} />
      <Line t={t} words={TM.VW.feliz} y={LAY.feliz} size={LAY.sfeliz} weight={700} />
      <Line t={t} words={TM.VW.carinho} y={LAY.carinho} size={50} weight={600} />
      {t > TM.T.LOGO - .2 && (() => { const k = eo5(pr(t, TM.T.LOGO, 1.4)), sw = -30 + 160 * eio(pr(t, TM.T.LOGO + .5, 1.6));
        return <div style={{ position: 'absolute', left: LAY.W / 2 - 230, top: LAY.logo + 20 * (1 - k), width: 460, height: 141, opacity: k, filter: `blur(${(1 - k) * 8}px)` }}>
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: C.cream }} />
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: `linear-gradient(105deg, rgba(228,121,111,0) ${sw - 12}%, rgba(228,121,111,1) ${sw}%, rgba(228,121,111,0) ${sw + 12}%)` }} /></div>; })()}

</>; };

export const Filme = ({ mudo = false }) => {
  LAY = LH;
  const frame = useCurrentFrame(), t = frame / FPS;
  const icon = useAssets();
  if (!icon) return null;
  const flash = (t0, w) => Math.exp(-Math.pow((t - t0) / w, 2));
  const barK = 1 - eio(pr(t, END + .2, 1.3));
  const L = [];
  for (const s of SH) { const o = S[s[0]]; const w = WIPES[o.id];
    // a primeira cena: o celular acende sobre o balcão
    let extra = null;
    if (o.id === 'A2') extra = <AbsoluteFill style={{ background: 'rgba(5,8,14,.55)', opacity: 1 - sm(pr(t, o.a + .5, .35)) }} />;
    L.push(<AbsoluteFill key={o.id} style={{ pointerEvents: 'none' }}><Shot t={t} s={o} style={wipe(t, w)} />{extra && t >= o.a && t < o.b ? extra : null}</AbsoluteFill>);
    if (w != null) L.push(<WipeGlow key={o.id + 'g'} t={t} t0={w} />);
  }
  // cartela do título
  if (t > TITLE - .1 && t < S.B1.a + WIPE + .1) { const op = sm(pr(t, TITLE, .9)), ko = 1 - sm(pr(t, S.B1.a - .45, .45)), k = eo5(pr(t, TITLE + .7, 1.8)) * ko, k2 = eo(pr(t, TITLE + 1.6, 1.0)) * ko;
    L.splice(L.findIndex(x => x.key === 'B1'), 0, <AbsoluteFill key="title" style={{ background: C.night, opacity: op, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
      <div style={{ ...F(176, 700), color: C.cream, letterSpacing: `${lerp(.5, .06, k)}em`, opacity: k, filter: `blur(${(1 - k) * 12}px)`, marginRight: `-${lerp(.5, .06, k)}em` }}>DE NOVO<span style={{ color: C.coral }}>.</span></div>
      <div style={{ ...F(26, 600), color: C.cream, letterSpacing: '.34em', marginTop: 30, opacity: k2 * .62, textTransform: 'uppercase' }}>Um filme de Ano Novo para o time Zissou</div></AbsoluteFill>); }
  // lembrete no celular
  L.push(<Lembrete key="lem" t={t} t0={S.B1.a + 1.7} />);
  // cartão final
  if (t > END - .05) {
    L.push(<AbsoluteFill key="end" style={{ ...wipe(t, END) }}>
      <EndCard t={t} icon={icon} />
    </AbsoluteFill>, <WipeGlow key="endg" t={t} t0={END} />); }
  // luzes de passagem: manhã, dias passando, pôr do sol, sonho virando praia, primeiro dia
  const leak = Math.max(flash(S.B1.a + 1.35, .3) * .3, flash(S.C2.a - .4, .45) * .45, flash(S.D1a.a - .35, .4) * .4, flash(S.E2.a - .6, .6) * .55, flash(S.F1.a - .3, .4) * .4, flash(S.P1.a + .1, .3) * .4, flash(S.K1.a + .05, .25) * .3);
  const fadeIn = 1 - sm(pr(t, .2, 1.6)), fadeOut = sm(pr(t, D - 1.25, 1.2));
  return <AbsoluteFill style={{ background: C.night }}>
    {L}
    <Leak k={leak} />
    <Leak k={flash(TM.T.FELIZ - .05, .3) * .7} y={420} c="255,200,180" s={.8} />
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .065, overflow: 'hidden' }}>
      <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: BAR * barK, background: C.night }} />
    <div style={{ position: 'absolute', left: 0, top: 1080 - BAR * barK, width: 1920, height: BAR * barK, background: C.night }} />
    <Captions t={t} barK={barK} /><TimeCard t={t} barK={barK} />
    <AbsoluteFill style={{ background: C.night, opacity: fadeIn }} />
    <AbsoluteFill style={{ background: C.night, opacity: fadeOut }} />
    {!mudo && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;

