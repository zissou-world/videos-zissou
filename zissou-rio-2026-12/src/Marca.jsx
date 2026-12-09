import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// "A Zissou chegou no Rio": sequência da marca, feita em código (planos 6 a 8 do roteiro)
// 0,35 s batida: o ícone 3D vem do fundo girando · 2,7 s ele atravessa a câmera · 3,0 s tipografia · 7,3 s logo oficial
export const MARCA_DUR = 12;
const C = { coral: '#E4796F', coralD: '#C9584E', blush: '#FFD3CC', navy: '#16233F', ink: '#05070D', silver: '#DCE1EA' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;
const BAR = 100; // faixas de cinema (cerca de 2,2:1)

export const T = { hit: .35, settle: 2.2, dive: 2.65, w1: 3.0, w2: 3.55, w3: 4.15, out: 6.9, logo: 7.35 };
export const HITS = [T.hit, T.w1, T.w2, T.w3, T.logo];

const Grain = ({ frame }) => <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .12, overflow: 'hidden' }}>
  <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>;

// luzes da cidade à noite, bem desfocadas, subindo devagar (o Rio lá embaixo)
const City = ({ t, a = 1 }) => <>{Array.from({ length: 34 }, (_, i) => {
  const r = 14 + (i * 37) % 46, x = (i * 397 + 60) % 2000 - 40 + Math.sin(t * .15 + i) * 18, y = 640 + (i * 233) % 420 - t * (6 + i % 4 * 3);
  const col = i % 5 === 0 ? '228,121,111' : i % 3 ? '255,200,130' : '255,230,185', tw = .5 + .5 * Math.pow(.5 + .5 * Math.sin(t * (.7 + i % 5 * .2) + i * 1.7), 2);
  return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', filter: `blur(${5 + i % 4 * 3}px)`, background: `radial-gradient(circle, rgba(${col},.5) 0%, rgba(${col},.25) 60%, rgba(${col},0) 72%)`, opacity: a * tw * .8 }} />; })}</>;

const Flare = ({ t, t0, y = 540, col = '255,214,190', s = 1 }) => { const k = pr(t, t0 - .04, .9); if (k <= 0 || k >= 1) return null; const a = (1 - k) * (1 - k), w = (600 + 1800 * eo(k)) * s;
  return <div style={{ position: 'absolute', left: 960 - w / 2, top: y - 60, width: w, height: 120, mixBlendMode: 'screen', opacity: a }}>
    <div style={{ position: 'absolute', left: 0, top: 58, width: w, height: 4, borderRadius: 2, background: `linear-gradient(90deg, rgba(${col},0), rgba(255,255,255,1) 50%, rgba(${col},0))` }} />
    <div style={{ position: 'absolute', left: w * .15, top: 25, width: w * .7, height: 70, background: `radial-gradient(closest-side, rgba(${col},.6), rgba(${col},0))` }} /></div>; };

function Env() { const { gl, scene } = useThree(); useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .75; }, [gl, scene]); return null; }
function buildIcon(shape) {
  const mat = new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .05, sheen: .5, sheenColor: '#ffd0c4', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 12, curveSegments: 28 }); g.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(g, mat)); icon.userData.w = 1.667 + .22; return icon;
}
// trajetória do ícone: vem do fundo girando, assenta, atravessa a câmera; volta pequeno no encerramento
function iconState(t) {
  if (t >= T.hit && t < T.dive + .36) {
    const k = eo5(pr(t, T.hit, T.settle - T.hit)), d = ei(pr(t, T.dive, .45));
    const z = -60 * (1 - k) + 9.2 * d, ry = (1 - eo(pr(t, T.hit, 2.4))) * Math.PI * 4 + Math.sin(t * 1.3) * .22 + d * 1.2, rx = .18 * (1 - k) + Math.sin(t * .9) * .05;
    return { x: 960, y: 540, z: Math.min(z, 6.5), w: 300, ry, rx, op: clamp(pr(t, T.hit, .12)) * (1 - pr(t, T.dive + .22, .12)) };
  }
  if (t >= T.logo) { const k = eo5(pr(t, T.logo + .1, 1.3)); return { x: 960, y: 395 + 40 * (1 - k), z: -6 * (1 - k), w: 150, ry: (1 - eo(pr(t, T.logo, 1.8))) * -Math.PI * 2 + Math.sin(t * 1.1) * .3, rx: .1, op: k * (1 - pr(t, MARCA_DUR - .7, .6)) }; }
  return null;
}
function Scene3D({ t, icon }) {
  const s = iconState(t);
  if (!s || s.op < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s.x), wy(s.y + Math.sin(t * 1.4) * 4), s.z); icon.rotation.set(s.rx, s.ry, 0); icon.scale.setScalar(s.w * U / icon.userData.w); icon.children[0].material.opacity = s.op; }
  const sweep = Math.sin(t * .9) * 8; // luz que passa pela superfície
  return (<><Env /><ambientLight intensity={.2} /><directionalLight position={[sweep, 4, 8]} intensity={2.2} /><directionalLight position={[-7, 3, -6]} intensity={3} color="#FFB9AC" /><directionalLight position={[8, -3, -5]} intensity={2} color="#9DB6F0" /><primitive object={icon} /></>);
}

// palavra que sobe de dentro de uma máscara, com o espaçamento fechando
const Word = ({ t, t0, children, size, color = '#fff', grad, track = -.02 }) => {
  const k = eo5(pr(t, t0, .7)), tr = track + .12 * (1 - eo(pr(t, t0, 1.4)));
  const fill = grad ? { backgroundImage: grad, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', backgroundSize: '220% 100%', backgroundPosition: `${100 - 100 * eio(pr(t, t0 + .2, 1.6))}% 0` } : { color };
  return <div style={{ overflow: 'hidden', padding: '0 20px', lineHeight: 1.02 }}>
    <div style={{ fontFamily: 'Zona', fontWeight: 700, fontSize: size, letterSpacing: `${tr}em`, transform: `translateY(${(1 - k) * 105}%)`, filter: `blur(${(1 - k) * 8}px)`, whiteSpace: 'nowrap', ...fill }}>{children}</div></div>;
};

export const Marca = ({ t0 = 0 }) => {
  const frame = useCurrentFrame(); const t = frame / 30 - t0;
  const [icon, setIcon] = useState(null);
  const [handle] = useState(() => delayRender('fonts and 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    setIcon(buildIcon(await (await fetch(staticFile('icon_shape.json'))).json())); continueRender(handle);
  })(); }, [handle]);
  if (!icon) return null;

  const shake = (() => { for (const h of HITS) { const k = t - h; if (k >= 0 && k < .45) { const a = 7 * Math.exp(-k * 9); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px)`; } } return ''; })();
  // tipografia: entra em 3,0 s, sai empurrando (zoom + desfoque) em 6,9 s
  const tk = t >= T.w1 - .05 && t < T.out + .6, to = eio(pr(t, T.out, .5));
  const glow = .35 + .25 * Math.sin(t * 1.3);
  const logoK = eo5(pr(t, T.logo + .35, 1.2)), sweepX = -30 + 160 * eio(pr(t, T.logo + .6, 1.6));
  const subK = eo(pr(t, T.logo + 1.3, 1)), fade = 1 - pr(t, MARCA_DUR - .7, .6);

  return <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
    <AbsoluteFill style={{ transform: shake }}>
      {/* fundo: azul-noite com brilho coral e as luzes do Rio desfocadas */}
      <AbsoluteFill style={{ opacity: clamp(pr(t, T.hit - .05, .5)) * fade, background: `radial-gradient(ellipse 70% 60% at 50% 55%, rgba(30,46,84,.9) 0%, rgba(14,20,38,.95) 45%, ${C.ink} 80%)` }} />
      <AbsoluteFill style={{ opacity: (t < T.logo ? .55 : .35) * clamp(pr(t, T.hit, 1)) * fade }}><City t={t} /></AbsoluteFill>
      <div style={{ position: 'absolute', left: 960 - 700, top: 540 - 500, width: 1400, height: 1000, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(228,121,111,${glow * .35}), rgba(228,121,111,0))`, opacity: clamp(pr(t, T.hit, .6)) * fade }} />

      {/* planos 6 e 8: ícone 3D */}
      <AbsoluteFill>
        <ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 200 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Scene3D t={t} icon={icon} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Flare t={t} t0={T.hit + .9} y={540} />
      <Flare t={t} t0={T.dive + .3} y={540} s={1.3} />

      {/* plano 7: A ZISSOU / CHEGOU / NO RIO. */}
      {tk && <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + .04 * pr(t, T.w1, 4) + .5 * to})`, filter: `blur(${to * 20}px)`, opacity: 1 - clamp((pr(t, T.out, .5) - .3) * 1.6) }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textShadow: '0 10px 60px rgba(0,0,0,.45)' }}>
          <Word t={t} t0={T.w1} size={120} track={.02}>A ZISSOU</Word>
          <Word t={t} t0={T.w2} size={120} track={.02}>CHEGOU</Word>
          <Word t={t} t0={T.w3} size={232} track={-.01} grad={`linear-gradient(100deg, ${C.coral} 0%, ${C.coral} 38%, #FFE3DC 50%, ${C.coral} 62%, ${C.coralD} 100%)`}>NO RIO.</Word>
        </div>
      </AbsoluteFill>}
      <Flare t={t} t0={T.w3 + .05} y={720} col="255,190,175" />

      {/* plano 8: logo oficial com reflexo de luz passando */}
      {t >= T.logo && <AbsoluteFill style={{ opacity: fade }}>
        <div style={{ position: 'absolute', left: 960 - 330, top: 540 - 12 + 30 * (1 - logoK), width: 660, height: 202, opacity: logoK, filter: `blur(${(1 - logoK) * 10}px)` }}>
          <Img src={staticFile('logo.png')} style={{ width: 660, height: 202, filter: 'drop-shadow(0 8px 40px rgba(228,121,111,.25))' }} />
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: `linear-gradient(105deg, rgba(255,255,255,0) ${sweepX - 12}%, rgba(255,220,205,.95) ${sweepX}%, rgba(255,255,255,0) ${sweepX + 12}%)` }} />
        </div>
        <div style={{ position: 'absolute', left: 0, width: 1920, top: 790, textAlign: 'center', fontFamily: 'Zona', fontWeight: 600, fontSize: 34, letterSpacing: `${.42 - .1 * subK}em`, color: C.silver, opacity: subK * .9 }}>CHEGOU NO RIO</div>
      </AbsoluteFill>}
    </AbsoluteFill>
    {/* clarão de entrada e respiro no preto antes do logo */}
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 50%, rgba(255,226,205,1), rgba(255,170,150,.6) 40%, rgba(0,0,0,0) 75%)', mixBlendMode: 'screen', opacity: Math.exp(-Math.pow((t - T.dive - .32) / .1, 2)) * .9 }} />
    <AbsoluteFill style={{ background: '#000', opacity: Math.max(0, 1 - Math.abs(t - (T.out + .45)) / .25) * .95 }} />
    <Grain frame={frame} />
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: BAR, background: '#000' }} />
    <div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: BAR, background: '#000' }} />
  </AbsoluteFill>;
};
