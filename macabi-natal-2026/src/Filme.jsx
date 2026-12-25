// Stories de Natal do Macabi Holambra (9:16, 1080x1920, 12 s).
// Uma árvore de Natal se monta com medalhas 3D do escudo do clube (esmalte e borda de metal), com bolinhas de futebol como enfeite;
// o escudo maior pousa no topo como estrela, as luzinhas acendem e entra "O Macabi Holambra deseja a todos um Feliz Natal".
// Fundo: fotografia do campo à noite, com os refletores desfocados; no ar, um brilho suave caindo.
import { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const D = 12.0;
const W = 1080, H = 1920;
const C = { night: '#0A0F2C', navy: '#121440', blue: '#416FBD', blueL: '#8FB0E6', silver: '#D9DEE6', white: '#FFFFFF', warm: '#FFE2B0' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, p) => a + (b - a) * p;
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// tempos
const BUILD = [.45, 3.9];          // medalhas chegam de baixo para cima
const STAR = 4.35;                  // o escudo maior desce até o topo
const FLASH = STAR + .62;           // brilho quando ele pousa
const LIGHTS = FLASH + .05;         // luzinhas acendem em espiral, de baixo para cima
const TXT1 = 5.75, TXT2 = 6.55;     // textos

// ---------- 3D ----------
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.16, 'rgba(255,255,255,.8)'); r.addColorStop(.42, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// bola de futebol clássica (gomos pretos de 5 lados e brancos de 6), pintada numa textura esférica
function ballTex() { const w = 1024, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), p = (1 + Math.sqrt(5)) / 2;
  const P = [], X = [], nz = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  for (const a of [-1, 1]) for (const b of [-1, 1]) { P.push(nz([0, a, b * p]), nz([a, b * p, 0]), nz([b * p, 0, a])); X.push(nz([0, a / p, b * p]), nz([a / p, b * p, 0]), nz([b * p, 0, a / p])); for (const c2 of [-1, 1]) X.push(nz([a, b, c2])); }
  const all = [...P.map(v => [v, 1]), ...X.map(v => [v, 0])];
  for (let y = 0; y < h; y++) { const th = y / h * Math.PI; for (let x = 0; x < w; x++) { const ph = x / w * Math.PI * 2, d = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)];
    let b1 = -2, b2 = -2, pent = 0; for (const [v, isP] of all) { const q = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) * (isP ? 1.035 : 1); if (q > b1) { b2 = b1; b1 = q; pent = isP; } else if (q > b2) b2 = q; }
    const seam = clamp((b1 - b2) / .012), col = pent ? 26 : 242, v = lerp(70, col, seam), i = (y * w + x) * 4; im.data[i] = v; im.data[i + 1] = v; im.data[i + 2] = v + (pent ? 6 : 2); im.data[i + 3] = 255; } }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const metal = (color, rough = .18) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, clearcoat: .6, clearcoatRoughness: .1 });

function buildModels(logo, ballImg) {
  const GT = glowTex();
  // medalha: o escudo exatamente como no arquivo (sem luz, reflexo ou filtro por cima), dos dois lados;
  // o volume vem da espessura, com a lateral no azul do próprio escudo
  const face = new THREE.MeshBasicMaterial({ map: logo, toneMapped: false });
  const edge = new THREE.MeshStandardMaterial({ color: '#416FBD', roughness: .42, metalness: .25 });
  const TH = .16, fg = new THREE.CircleGeometry(1, 128), eg = new THREE.CylinderGeometry(.998, .998, TH, 128, 1, true);
  const badge = () => { const g = new THREE.Group(); const f = new THREE.Mesh(fg, face); f.position.z = TH / 2 + .001; g.add(f);
    const bk = new THREE.Mesh(fg, face); bk.rotation.y = Math.PI; bk.position.z = -TH / 2 - .001; g.add(bk);
    const e = new THREE.Mesh(eg, edge); e.rotation.x = Math.PI / 2; g.add(e); return g; };
  // árvore: fileiras de medalhas em volta de um cone, de frente para fora e inclinadas como galhos
  const tree = new THREE.Group(), items = [], ROWS = 8, R0 = .93, Y0 = -.86, HT = 2.1;
  for (let k = 0; k < ROWS; k++) { const q = k / (ROWS - 1), R = R0 * (1 - q * .84) + .05, d = lerp(.37, .22, q), n = Math.max(4, Math.round(Math.PI * 2 * R / (d * .93)));
    for (let j = 0; j < n; j++) { const a = (j + (k % 2) * .5) / n * Math.PI * 2, o = badge(); o.rotation.order = 'YXZ';
      o.userData = { x: Math.sin(a) * R, y: Y0 + q * HT, z: Math.cos(a) * R, a, s: d / 2, k, j: j / n, kind: 'b' }; tree.add(o); items.push(o); } }
  // bolinhas de futebol entre as medalhas
  // a bola vem da mesma fotografia dos presentes (luz real), em miniatura
  const ballS = new THREE.SpriteMaterial({ map: ballImg, alphaTest: .5, toneMapped: false }), R1 = rng(7);
  for (let k = 0; k < ROWS - 1; k++) { const q = (k + .5) / (ROWS - 1), R = R0 * (1 - q * .84) + .1, n = Math.max(3, Math.round(4.2 * R / .5));
    for (let j = 0; j < n; j++) { const a = (j + .25 + R1() * .4) / n * Math.PI * 2, o = new THREE.Sprite(ballS);
      o.userData = { x: Math.sin(a) * R, y: Y0 + q * HT - .02, z: Math.cos(a) * R, a, s: lerp(.15, .095, q), k: k + .5, j: j / n, kind: 'o' }; tree.add(o); items.push(o); } }
  // estrela: o escudo maior, com aro mais largo
  const star = badge(); const STAR_Y = Y0 + HT + .3;
  // luzinhas em espiral (duas guirlandas) e faíscas no ar
  const NL = 230, lights = []; const R2 = rng(3); for (let i = 0; i < NL; i++) lights.push([i / NL, i % 2, R2()]);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(NL * 3).fill(0), 3));
  const lpts = new THREE.Points(lg, new THREE.PointsMaterial({ size: .11, map: GT, color: '#FFE6B8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: '#CFE0FF', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  // presentes ao pé da árvore
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .45, clearcoat: .4, ...o });
  const gift = (bodyC, rib, w, h, d) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, .03), phys(bodyC)));
    const rm = metal(rib, .22); g.add(new THREE.Mesh(new THREE.BoxGeometry(w + .01, h + .01, w * .14), rm)); g.add(new THREE.Mesh(new THREE.BoxGeometry(w * .14, h + .01, d + .01), rm));
    [-1, 1].forEach(sd => { const loop = new THREE.Mesh(new THREE.TorusGeometry(w * .14, w * .04, 10, 24), rm); loop.position.set(sd * w * .13, h / 2 + w * .1, 0); loop.rotation.set(0, sd * .5, sd * .55); loop.scale.set(1, .75, 1); g.add(loop); });
    return g; };
  const gifts = [gift('#121440', '#DCE1E8', .5, .36, .5), gift('#EDEFF3', '#2E4F9A', .38, .3, .38), gift('#2B4C93', '#EDEFF3', .32, .42, .32)];
  return { tree, items, star, STAR_Y, lights, lpts, halo, gifts, Y0, HT, R0 };
}

function Env() { const { gl, scene } = useThree(); useState(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; return 1; }); return null; }
function CamSet({ p, q, fov }) { const { camera } = useThree(); camera.fov = fov; camera.near = .1; camera.far = 100; camera.position.copy(p); camera.lookAt(q); camera.updateProjectionMatrix(); return null; }

function TreeScene({ t, m }) {
  const T = m.tree, ry = -.35 + t * .2; T.rotation.y = ry; T.position.y = 0;
  const N = m.items.length;
  m.items.forEach((o, i) => { const u = o.userData, start = BUILD[0] + (u.k + u.j * .85) / 8.4 * BUILD[1], k = eo5(pr(t, start, .95)); o.visible = k > .002;
    const fly = (1 - k), ang = u.a + fly * 2.2, rr = Math.hypot(u.x, u.z) * (1 + fly * 1.4) + fly * .6;
    o.position.set(Math.sin(ang) * rr, u.y + fly * 1.6, Math.cos(ang) * rr);
    if (u.kind === 'b') { o.rotation.set(-.32 * k - fly * 1.2, ang + fly * 3.5, fly * .8); o.scale.setScalar(u.s * (.25 + .75 * k)); }
    else o.scale.setScalar(u.s * k); });
  const ks = eo5(pr(t, STAR, 1.0)), st = m.star; st.visible = ks > .002;
  st.position.set(0, m.STAR_Y + (1 - ks) * 1.6 + Math.sin(t * 1.3) * .012, .02); st.rotation.set(-.05, (1 - ks) * -6.3 + Math.sin(t * .7) * .22, 0); st.scale.setScalar(.26 * (.35 + .65 * ks));
  const fl = pr(t, FLASH - .05, .1) * (1 - eo(pr(t, FLASH + .05, 1.2)));
  m.halo.position.set(0, m.STAR_Y, -.15); m.halo.scale.setScalar(.9 + fl * 1.6 + .08 * Math.sin(t * 2)); m.halo.material.opacity = ks * (.32 + fl * .65);
  // luzinhas: acendem em espiral de baixo para cima e piscam de leve
  const lp = m.lpts.geometry.attributes.position, on = pr(t, LIGHTS, 1.3);
  m.lights.forEach(([h, side, ph], i) => { if (h > on * 1.02) { lp.setXYZ(i, 0, -50, 0); return; }
    const ang = h * Math.PI * 2 * 4.5 + side * Math.PI + ry, R = (m.R0 * (1 - h * .84) + .05) + .07;
    lp.setXYZ(i, Math.sin(ang) * R, m.Y0 + h * m.HT - .03, Math.cos(ang) * R); }); lp.needsUpdate = true;
  m.lpts.material.opacity = clamp(on * 3) * (.85 + .15 * Math.sin(t * 4.2));
  const cz = lerp(13.2, 11.4, eio(pr(t, 0, 7.5))) - pr(t, 7.5, 4.5) * .3, cx = Math.sin(t * .25) * .25;
  return <><CamSet p={new THREE.Vector3(cx, -.31, cz)} q={new THREE.Vector3(0, -.37, 0)} fov={30} /><Env /><ambientLight intensity={.12} />
    <directionalLight position={[2.5, 4, 8]} intensity={2.4} color="#FFF1DE" /><directionalLight position={[-6, 2.5, -4]} intensity={2.2} color="#9CB8F0" />
    <directionalLight position={[5, -2, -5]} intensity={1.0} color="#C9D8F5" /><pointLight position={[1.5, 1.6, 3.2]} intensity={2.2} distance={7} color="#FFE3BC" />
    <primitive object={T} /><primitive object={m.star} /><primitive object={m.halo} /><primitive object={m.lpts} /></>;
}

// ---------- 2D ----------
// brilho no ar: partículas de luz desfocadas caindo devagar, uma camada atrás e outra na frente da árvore
const Snow = ({ t, n, seed, front }) => { const R = rng(seed); return <AbsoluteFill style={{ pointerEvents: 'none' }}>{[...Array(n)].map((_, i) => {
  const x0 = R() * W, sp = (front ? 70 : 28) + R() * (front ? 70 : 40), s = front ? 8 + R() * 18 : 3 + R() * 6, ph = R() * 10, y = ((R() * (H + 200) + t * sp) % (H + 200)) - 100, x = x0 + Math.sin(t * .6 + ph) * (front ? 40 : 18);
  const b = front ? s * .35 : s * .15, a = front ? .25 + R() * .35 : .35 + R() * .45;
  return <div key={i} style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,250,236,${a}) 0%, rgba(255,232,190,${a * .6}) 45%, rgba(255,232,190,0) 72%)`, filter: `blur(${b}px)`, opacity: .6 + .4 * Math.sin(t * 2.5 + ph) }} />; })}</AbsoluteFill>; };
const Bokeh = ({ t, n = 14, seed = 9 }) => { const R = rng(seed); return <AbsoluteFill style={{ mixBlendMode: 'screen' }}>{[...Array(n)].map((_, i) => {
  const x = R() * W, y = R() * H * .7, s = 80 + R() * 220, c = R() < .55 ? '120,160,235' : (R() < .5 ? '255,226,180' : '230,238,255'), a = .05 + R() * .1, ph = R() * 6;
  return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t * .2 + ph) * 30 - s / 2, top: y + Math.cos(t * .25 + ph) * 20 - s / 2, width: s, height: s, borderRadius: '50%', background: `radial-gradient(circle, rgba(${c},${a}) 0%, rgba(${c},${a * .75}) 58%, rgba(${c},0) 72%)`, opacity: .75 + .25 * Math.sin(t * .8 + ph) }} />; })}</AbsoluteFill>; };
const Grain = ({ f }) => <AbsoluteFill style={{ backgroundImage: `url(${staticFile(`fx/grain_${f % 4}.png`)})`, backgroundSize: '512px 512px', opacity: .07, mixBlendMode: 'overlay' }} />;
const SERIF = { fontFamily: 'Cormorant', fontStyle: 'italic', fontWeight: 600 }, SANS = { fontFamily: 'Montserrat', fontWeight: 600 };
const SILVER = { background: 'linear-gradient(180deg, #FFFFFF 0%, #EEF3FB 45%, #B9CBEA 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
const Letters = ({ t, text, t0, step, style, wrap }) => <div style={wrap}>{[...text].map((ch, i) => { const k = eo(pr(t, t0 + i * step, .7));
  return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: k, transform: `translateY(${(1 - k) * 22}px)`, filter: `blur(${(1 - k) * 8}px)`, ...style }}>{ch}</span>; })}</div>;

export const Filme = ({ mudo }) => {
  const f = useCurrentFrame(), t = f / 30;
  const [m, setM] = useState(null);
  const [h] = useState(() => delayRender('modelos'));
  useEffect(() => { (async () => {
    for (const [fam, file, w, st] of [['Cormorant', 'cormorant-garamond-latin-600-italic', 600, 'italic'], ['Cormorant', 'cormorant-garamond-latin-500-normal', 500, 'normal'], ['Montserrat', 'montserrat-latin-500-normal', 500, 'normal'], ['Montserrat', 'montserrat-latin-600-normal', 600, 'normal']]) {
      const ff = new FontFace(fam, `url(${staticFile(`fonts/${file}.woff2`)})`, { weight: String(w), style: st }); await ff.load(); document.fonts.add(ff); }
    const tex = await new THREE.TextureLoader().loadAsync(staticFile('img/macabi.png')); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const bt = await new THREE.TextureLoader().loadAsync(staticFile('img/bola.png')); bt.colorSpace = THREE.SRGBColorSpace;
    setM(buildModels(tex, bt)); continueRender(h); })(); }, []);
  const fin = sm(pr(t, 0, .8)), push = lerp(1.04, 1.12, pr(t, 0, D));
  const fl = pr(t, FLASH - .05, .08) * (1 - eo(pr(t, FLASH + .03, 1.1)));
  const lift = 0;
  return <AbsoluteFill style={{ background: C.night }}>
    {!mudo && <Audio src={staticFile('mix.wav')} />}
    <AbsoluteFill style={{ opacity: fin }}>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: '50% 60%' }}><Img src={staticFile('img/fundo.jpg')} style={{ width: W, height: H, objectFit: 'cover', filter: 'blur(1px) brightness(.95) saturate(1.04)' }} /></AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(8,12,40,.35) 0%, rgba(8,12,40,0) 28%, rgba(8,12,40,0) 55%, rgba(6,9,30,.72) 100%)' }} />
      <Bokeh t={t} />
      <Snow t={t} n={70} seed={21} />
      {/* luz quente no chão, sombra de contato e reflexo */}
      <div style={{ position: 'absolute', left: W / 2 - 520, top: 1180 - 170, width: 1040, height: 300, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,214,160,.30), rgba(255,214,160,.08) 60%, rgba(255,214,160,0))', opacity: .6 + .4 * pr(t, LIGHTS, 1) }} />
      <div style={{ position: 'absolute', left: W / 2 - 330, top: 1250 - 34, width: 560, height: 64, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,12,.55), rgba(0,0,12,0))', filter: 'blur(6px)', opacity: pr(t, .6, 1.5) }} />
      <AbsoluteFill style={{ transform: `translateY(${-210 * lift}px)` }}>
        {m && <ThreeCanvas width={W} height={H} flat camera={{ fov: 30, position: [0, 0, 10] }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}><TreeScene t={t} m={m} /></ThreeCanvas>}
      </AbsoluteFill>
      {/* presentes e bola: fotografia real recortada, na frente da árvore, com sombra de contato no gramado */}
      {(() => { const k = eo5(pr(t, .15, 1.3)), w = 560, hh = w * 1141 / 1958; return <>
        <div style={{ position: 'absolute', left: W / 2 - 330, top: 1282, width: 660, height: 46, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,4,10,.7), rgba(0,4,10,0))', filter: 'blur(5px)', opacity: k }} />
        <Img src={staticFile('img/presentes.png')} style={{ position: 'absolute', left: W / 2 - w / 2, top: 1300 - hh + (1 - k) * 40, width: w, height: hh, opacity: k, filter: `brightness(${.94 + .1 * pr(t, LIGHTS, 1)}) blur(${(1 - k) * 6}px)` }} /></>; })()}
      <Snow t={t} n={16} seed={5} front />
      {/* brilho quando a estrela pousa */}
      {fl > .01 && <AbsoluteFill style={{ mixBlendMode: 'screen' }}><div style={{ position: 'absolute', left: W / 2 - 700, top: 290 - 700, width: 1400, height: 1400, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(255,255,255,${fl * .85}), rgba(170,200,255,${fl * .35}) 40%, rgba(120,160,240,0))` }} /></AbsoluteFill>}
      {/* texto */}
      <Letters t={t} text="O MACABI HOLAMBRA DESEJA A TODOS UM" t0={TXT1} step={.022} style={{ ...SANS, fontSize: 34, letterSpacing: '.16em', color: 'rgba(240,245,255,.92)', textShadow: '0 2px 18px rgba(0,0,20,.6)' }}
        wrap={{ position: 'absolute', left: 40, right: 40, top: 1372, textAlign: 'center' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1424, textAlign: 'center', ...SERIF, fontSize: 196, lineHeight: 1, color: 'rgba(150,185,255,.55)', filter: 'blur(26px)', opacity: eo(pr(t, TXT2 + .2, 1.4)) }}>Feliz Natal</div>
      <Letters t={t} text="Feliz Natal" t0={TXT2} step={.06} style={{ ...SERIF, fontSize: 196, lineHeight: 1, ...SILVER, paddingBottom: 18 }} wrap={{ position: 'absolute', left: 0, right: 0, top: 1424, textAlign: 'center' }} />
      <div style={{ position: 'absolute', left: W / 2 - 160, top: 1664, width: 320, height: 1.5, background: 'linear-gradient(90deg, rgba(200,215,240,0), rgba(200,215,240,.75), rgba(200,215,240,0))', transform: `scaleX(${eo(pr(t, TXT2 + .7, 1.2))})` }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 90% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(2,4,18,.45) 100%)' }} />
      <Grain f={f} />
    </AbsoluteFill>
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;
