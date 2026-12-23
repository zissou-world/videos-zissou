import { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import TM from './timing.json';
import n1 from './vo/n1.json';
import n2 from './vo/n2.json';
import n3 from './vo/n3.json';
import n4 from './vo/n4.json';
import n5 from './vo/n5.json';
import n6 from './vo/n6.json';
import n7 from './vo/n7.json';
import n8 from './vo/n8.json';
import n9 from './vo/n9.json';

// Mensagem de Natal da Zissou para o time (16:9, 1080p). Edição premium: tudo claro, branco e creme, azul-marinho e dourado-champanhe como detalhe.
// Uma noite: a vila 3D acende janela por janela, a câmera entra numa janela
// e a noite vira cenas de cinema (atendimento, detalhe, conforto, abraço, ceia, sono), enfeites 3D, lembranças em fotos e o ícone 3D no fim.
const VO = { n1, n2, n3, n4, n5, n6, n7, n8, n9 };
const LS = TM.LS;
export const D = TM.D;
const C = { night: '#0B1120', navy: '#16233F', ink: '#16233F', blue: '#5A7196', coral: '#E4796F', cream: '#F6EADF', gold: '#C9A46A', goldL: '#F8E2B4', warm: '#FFC777', paper: '#F8F5F0', pearl: '#F6F2EA', champ: '#D6B67C', silver: '#CBD0D8', navyB: '#1F2E55' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, p) => a + (b - a) * p;
const env = (t, a, b, fi = .4, fo = .4) => (t < a || t > b) ? 0 : sm(pr(t, a, fi)) * (1 - sm(pr(t, b - fo, fo)));
const F = (size, w = 600, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, ...extra });
const show = s => s.replace(/Ziçu/g, 'Zissou');

// palavras de cada fala com o tempo em que são ditas
const WORDS = {};
for (const k in VO) { const d = VO[k], tx = d.text.replace(/\s*\.\.\.\s*/g, ' '); let i = 0; WORDS[k] = [];
  for (const w of tx.trim().split(/\s+/)) { const j = d.text.indexOf(w, i); WORDS[k].push({ w: show(w), t: LS[k] + d.character_start_times_seconds[j] }); i = j + w.length; } }
const END = k => LS[k] + VO[k].character_end_times_seconds[VO[k].character_end_times_seconds.length - 1];
const cue = (k, w) => (WORDS[k].find(x => x.w.toLowerCase().startsWith(w.toLowerCase())) || WORDS[k][0]).t;

// ---------- cenas ----------
const W1 = cue('n2', 'Em') - .4;            // a câmera entra na janela: começa o atendimento
const B2 = cue('n2', 'detalhe') - .15, B3 = cue('n2', 'conforto') - .1;
const X3 = LS.n3 - .75;                      // clarão: enfeites e título
const X4 = LS.n4 - .3;                       // ícone abre para o abraço
const D2 = cue('n4', 'bem') - .3;            // ceia
const X5 = LS.n5 - .35;                      // janela da casa
const E2 = cue('n5', 'esteja') - .05;        // a janela volta para a vila
const X6 = LS.n6 - .4;                       // sono
const F2 = cue('n6', 'momentos') - .3;       // lembranças
const X7 = LS.n7 - .5;                       // ícone 3D
const X8 = LS.n8 - .25;                      // Feliz Natal
const X9 = LS.n9 - .3;                       // Com carinho

// ---------- 3D ----------
let ICON_PATH = null;
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.75)'); r.addColorStop(.45, 'rgba(255,255,255,.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

function buildModels(shape) {
  const GT = glowTex();
    const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .3, clearcoat: .8, clearcoatRoughness: .2, ...o });
  // ----- enfeites -----
  const metal = (color, rough = .16) => new THREE.MeshPhysicalMaterial({ color, metalness: .82, roughness: rough, clearcoat: 1, clearcoatRoughness: .08 });
  const goldM = metal('#D4B37A', .2);
  const bauble = (color, r, L, rough) => { const g = new THREE.Group(); const th = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, L, 6), goldM); th.position.y = -L / 2; g.add(th);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .17, r * .2, r * .26, 20), goldM); cap.position.y = -L - r * .1; g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .07, r * .025, 8, 16), goldM); ring.position.y = -L + r * .06; g.add(ring);
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 56, 40), color === 'pearl' ? new THREE.MeshPhysicalMaterial({ color: '#F7F3EC', roughness: .28, metalness: .05, clearcoat: 1, clearcoatRoughness: .1, sheen: 1, sheenRoughness: .35, sheenColor: '#E9D6B0', iridescence: .35, iridescenceIOR: 1.4 }) : metal(color, rough)); b.castShadow = true; b.position.y = -L - r * .2 - r; g.add(b); return g; };
  const ORN = [[-3.7, 4.6, -1.2, 2.6, .62, 'pearl'], [-2.2, 4.6, -4.5, 1.9, .5, C.champ], [-5.6, 4.6, -6, 2.1, .6, C.silver], [2.0, 4.6, -.8, 2.4, .52, C.navyB], [4.4, 4.6, -2.8, 2.25, .7, 'pearl'],
    [5.7, 4.6, -6.5, 2.4, .58, C.champ], [.4, 4.6, -10, .8, .66, C.navyB], [-1.2, 4.6, -7.5, 1.6, .45, 'pearl'], [1.9, 4.6, -5.5, 1.3, .44, C.champ]];
  const ornaments = new THREE.Group(); const orns = ORN.map(([x, y, z, L, r, c], i) => { const o = bauble(c, r, L, i % 3 === 2 ? .3 : .12); o.position.set(x, y, z); o.userData.ph = i * 1.3; ornaments.add(o); return o; });
  // ----- ícone e presentes -----
  const iconMat = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: .3, metalness: 0, clearcoat: .7, clearcoatRoughness: .18, sheen: 1, sheenRoughness: .4, sheenColor: '#E6CFA2', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const ig = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 14, curveSegments: 32 }); ig.center();
  const icon = new THREE.Group(); const im = new THREE.Mesh(ig, iconMat); im.castShadow = true; icon.add(im); icon.userData.w = 1.667 + .22;
  const gift = (body, rib, w, h, d) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, .04), phys(body, { roughness: .5, clearcoat: .35 })));
    const rm = metal(rib, .25); g.userData.noShadow = 1; const a = new THREE.Mesh(new THREE.BoxGeometry(w + .02, h + .02, w * .14), rm); g.add(a); const b2 = new THREE.Mesh(new THREE.BoxGeometry(w * .14, h + .02, d + .02), rm); g.add(b2);
    [-1, 1].forEach(sd => { const loop = new THREE.Mesh(new THREE.TorusGeometry(w * .14, w * .04, 10, 24), rm); loop.position.set(sd * w * .13, h / 2 + w * .1, 0); loop.rotation.set(0, sd * .5, sd * .55); loop.scale.set(1, .75, 1); g.add(loop); });
    return g; };
  const gifts = [gift('#1E2D5A', '#D9DEE6', 1.0, .7, 1.0), gift('#FBF8F2', '#D4B37A', .8, .6, .8), gift('#E9DDC8', '#1F2E55', .7, .55, .7)];
  const orn2 = [[-3.6, 4.4, -1.5, 2.6, .5, 'pearl'], [3.5, 4.4, -1.8, 2.2, .55, C.champ], [-5.2, 4.4, -4.5, 1.7, .45, C.navyB], [5.3, 4.4, -4, 3.0, .5, C.silver]]
    .map(([x, y, z, L, r, c], i) => { const o = bauble(c, r, L, .16); o.traverse(q => { q.castShadow = false; }); o.position.set(x, y, z); o.userData = { ph: i * 1.7, x, y }; return o; });
  // árvore de Natal feita de ícones Zissou (pérola, champanhe, azul-marinho e prata), com o ícone dourado como estrela
  const ig2 = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 4, curveSegments: 10 }); ig2.center();
  const pearlM = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: .3, clearcoat: .7, clearcoatRoughness: .18, sheen: 1, sheenRoughness: .4, sheenColor: '#E6CFA2' });
  const tMats = [pearlM, metal('#D4B37A', .2), phys('#1F2E55', { roughness: .32, clearcoat: 1, clearcoatRoughness: .12 }), metal('#CBD0D8', .18)];
  // fileiras de ícones em volta de um cone, todos de frente para fora e inclinados como os galhos; cores alternadas por fileira
  const tree = new THREE.Group(), tIcons = [], ROWS = 9;
  for (let k = 0; k < ROWS; k++) { const q = k / (ROWS - 1), R = 1.12 * (1 - q * .86) + .04, w = lerp(.52, .3, q), n = Math.max(3, Math.round(Math.PI * 2 * R / (w * .9)));
    for (let j = 0; j < n; j++) { const a = (j + (k % 2) * .5) / n * Math.PI * 2, mi = (j + k * 2) % 7 === 0 ? 2 : k % 2 ? 1 : (j % 5 === 2 ? 3 : 0);
      const o = new THREE.Mesh(ig2, tMats[mi]); o.castShadow = true; o.rotation.order = 'YXZ';
      o.userData = { x: Math.sin(a) * R, y: -1.0 + q * 1.96, z: Math.cos(a) * R, a, s: w / 1.887, k, j: j / n }; tree.add(o); tIcons.push(o); } }
  const star = new THREE.Mesh(ig, metal('#DDBF86', .16)); star.castShadow = true;
  const NSP = 260, spk = []; const R3 = rng(11); for (let i = 0; i < NSP; i++) spk.push([R3() * Math.PI * 2, 1.4 + R3() * 3.2, (R3() - .5) * 3, .3 + R3() * .8, R3()]);
  const spg = new THREE.BufferGeometry(); spg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(NSP * 3).fill(0), 3));
  const sparks = new THREE.Points(spg, new THREE.PointsMaterial({ size: .07, map: GT, color: '#CFA867', transparent: true, depthWrite: false }));
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), new THREE.ShadowMaterial({ color: '#5A4632', opacity: .11 })); catcher.position.z = -2.2; catcher.receiveShadow = true;
  return { ornaments, orns, icon, gifts, orn2, spk, sparks, catcher, tree, tIcons, star };
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// bairro: fotografia de cinema em 4K, com a câmera virtual (enquadramento e zoom) e as luzes acendendo a partir da casa principal
const HW = { u0: .4575, u1: .5475, v0: .703, v1: .764 };            // janela da sala da casa principal (coordenadas da imagem, 0 a 1)
const HC = [(HW.u0 + HW.u1) / 2, (HW.v0 + HW.v1) / 2];
const VA = [[0, .40, .32, 1.6], [1.4, .41, .32, 1.6], [LS.n1 + .8, .5, .5, 1.04], [W1 - 1.5, .5025, .60, 1.5], [W1, HC[0], HC[1], 3.4]];
const VE = [[X5 - .9, HC[0], HC[1], 3.4], [X5 + .5, HC[0], .71, 2.6], [X6 + .1, .5, .48, 1.06]];
function view(t) { const K = t < (W1 + X5) / 2 ? VA : VE; let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const [a, ...A] = K[i], [b, ...B] = K[i + 1], e = eio(pr(t, a, b - a)), z = lerp(A[2], B[2], e);
  return { cx: clamp(lerp(A[0], B[0], e), .5 / z, 1 - .5 / z), cy: clamp(lerp(A[1], B[1], e), .5 / z, 1 - .5 / z), z }; }
const proj = (u, v, w) => [960 + (u - w.cx) * 1920 * w.z, 540 + (v - w.cy) * 1080 * w.z];
function winRect(t) { const w = view(t), [x0, y0] = proj(HW.u0, HW.v0, w), [x1, y1] = proj(HW.u1, HW.v1, w); return [x0, y0, x1 - x0, y1 - y0]; }
const Bairro = ({ t, allOn }) => { const w = view(t), W = 1920 * w.z, H = 1080 * w.z, left = 960 - w.cx * W, top = 540 - w.cy * H, [hx, hy] = proj(HC[0], HC[1], w);
  const r = allOn ? 9999 : lerp(eo(pr(t, LS.n1 + .4, 1.4)) * 190 * w.z, 3200, eio(pr(t, 6.0, 3.6)));
  const img = (n, st) => <Img src={staticFile(`img/bairro_${n}.jpg`)} style={{ position: 'absolute', left, top, width: W, height: H, ...st }} />;
  return <AbsoluteFill style={{ overflow: 'hidden', background: '#1B2740' }}>{img('off')}{r > 1 && img('on', allOn ? {} : { WebkitMaskImage: `radial-gradient(circle at ${hx - left}px ${hy - top}px, #000 ${r * .55}px, rgba(0,0,0,0) ${r}px)` })}
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(18,28,52,.32) 0%, rgba(18,28,52,0) 38%)' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 60%, rgba(10,14,28,.22) 100%)' }} /></AbsoluteFill>; };

function Env() { const { gl, scene } = useThree(); useState(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .7; return 1; }); return null; }
function CamSet({ p, q, fov = 30 }) { const { camera } = useThree(); camera.fov = fov; camera.near = .1; camera.far = 400; camera.position.copy(p); camera.lookAt(q); camera.updateProjectionMatrix(); return null; }

function OrnScene({ t, m }) {
  const p = pr(t, X3, X4 - X3); m.ornaments.position.y = -.42;
  m.orns.forEach((o, i) => { o.rotation.z = .045 * Math.sin(t * .9 + o.userData.ph); o.rotation.x = .03 * Math.sin(t * .7 + o.userData.ph * 1.7); o.children[o.children.length - 1].rotation.y = t * .25 + i; });
  return <><CamSet p={V(lerp(-.4, .4, p), lerp(.15, -.05, p), lerp(10.5, 9.2, eo(p)))} q={V(0, .2, -3)} /><Env /><ambientLight intensity={.15} />
    <directionalLight position={[5, 4, 8]} intensity={2.0} color="#FFF1DC" /><directionalLight position={[-7, 3, -5]} intensity={1.8} color="#FFFFFF" /><directionalLight position={[3, -4, -6]} intensity={.9} color="#DDE5F3" />
    <primitive object={m.ornaments} /></>;
}
// árvore: monta de baixo para cima, a estrela pousa no topo; no Feliz Natal ela sobe e diminui um pouco para dar lugar ao texto
function treeState(t) { const lift = eio(pr(t, X8 - .6, 1.0)); return { y: lerp(.33, .715, lift), s: lerp(1, .84, lift) }; }
const STAR_Y = 1.18, BUILD = [X7 + .1, 2.6], STAR_T = X7 + 2.55;
function IconScene({ t, m }) {
  const ts = treeState(t), T = m.tree, n = m.tIcons.length, ry = .5 + t * .22;
  T.position.set(0, ts.y, 0); T.scale.setScalar(ts.s); T.rotation.y = ry;
  m.tIcons.forEach(o => { const u = o.userData, k = eo5(pr(t, BUILD[0] + (u.k + u.j * .6) / 9.6 * BUILD[1], .9)); o.visible = k > .002;
    o.position.set(u.x * (1 + (1 - k) * .6), u.y + (1 - k) * .9, u.z * (1 + (1 - k) * .6)); o.rotation.set(-.42 * k, u.a + (1 - k) * 1.6, 0); o.scale.setScalar(u.s * (.2 + .8 * k)); });
  const ks = eo5(pr(t, STAR_T, 1.3)), st = m.star; st.visible = ks > .002;
  st.position.set(0, ts.y + (STAR_Y + (1 - ks) * 1.3) * ts.s + Math.sin(t * 1.1) * .025, .2); st.rotation.set(.06, (1 - ks) * -3.2 + Math.sin(t * .55) * .28, 0); st.scale.setScalar(.9 * ts.s * (.3 + .7 * ks) / 1.887);
  m.orn2.forEach((o, i) => { const d = eo5(pr(t, X7 + .9 + i * .25, 1.6)); o.position.y = o.userData.y + (1 - d) * 5; o.rotation.z = .05 * Math.sin(t * .9 + o.userData.ph); o.children[o.children.length - 1].rotation.y = t * .3; });
  [[-4.3, -.6, -1.2], [4.4, -.55, -2.0], [-5.6, .75, -4.5]].forEach(([x, y, z], i) => { const g = m.gifts[i], d = eo5(pr(t, X7 + 1.4 + i * .3, 2)); g.position.set(x, y - (1 - d) * 4 + Math.sin(t * .9 + i) * .08, z); g.rotation.set(.25 + Math.sin(t * .4 + i) * .1, t * .22 + i * 1.3, .08 * Math.sin(t * .5 + i)); g.scale.setScalar(.85); });
  // luzinhas: duas guirlandas em espiral na árvore, acendendo conforme ela monta, e algumas faíscas soltas no ar
  const sp = m.sparks.geometry.attributes.position, bp = pr(t, BUILD[0] + .5, BUILD[1]);
  m.spk.forEach(([a, r, z, v, ph], i) => {
    if (i % 4 === 0) { const ang = a + t * v * .3, rr = 1.7 + r * .6, yy = ((ph * 4 + t * .12 * v) % 4) - 1.6; sp.setXYZ(i, Math.cos(ang) * rr, ts.y + yy, Math.sin(ang) * rr * .6 - 1); return; }
    const h = ph * .95, ang = h * Math.PI * 2 * 5.5 + (i % 2) * Math.PI + ry + (a - Math.PI) * .03, R = (1.12 * (1 - h * .86) + .04 + .2) * ts.s;
    if (h > bp) { sp.setXYZ(i, 0, -100, 0); return; }
    sp.setXYZ(i, Math.sin(ang) * R, ts.y + (-1.0 + h * 1.96 - .05) * ts.s, Math.cos(ang) * R); }); sp.needsUpdate = true;
  m.sparks.material.opacity = clamp(pr(t, X7 + .6, 1.2)) * (.7 + .3 * Math.sin(t * 3));
  return <><CamSet p={V(Math.sin(t * .2) * .3, 0, 10)} q={V(0, 0, 0)} /><Env /><ambientLight intensity={.25} />
    <directionalLight castShadow position={[1.2, 3.2, 10]} intensity={2.2} color="#FFF3E2" shadow-mapSize={[1024, 1024]} shadow-bias={-.0006} shadow-radius={8}
      shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-near={1} shadow-camera-far={30} />
    <directionalLight position={[-7, 2, -5]} intensity={1.8} color="#FFFFFF" /><directionalLight position={[6, -3, -5]} intensity={.9} color="#DDE5F3" />
    <primitive object={m.catcher} /><primitive object={T} /><primitive object={m.star} />{m.orn2.map((o, i) => <primitive key={i} object={o} />)}{m.gifts.map((g, i) => <primitive key={'g' + i} object={g} />)}<primitive object={m.sparks} /></>;
}
const Canvas3D = ({ children, shadows = false }) => <AbsoluteFill><ThreeCanvas width={1920} height={1080} flat shadows={shadows ? 'soft' : false} camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 400 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>{children}</ThreeCanvas></AbsoluteFill>;

// ---------- camadas 2D ----------
const Bokeh = ({ t, n = 26, seed = 5, op = 1, warm = 1, y0 = 0, y1 = 1080 }) => { const R = rng(seed); return <AbsoluteFill style={{ opacity: op * .55 }}>{[...Array(n)].map((_, i) => {
  const x = R() * 1920, y = y0 + R() * (y1 - y0), s = 40 + R() * 170, b = 6 + R() * 22, sp = .2 + R(), ph = R() * 6, c = R() < warm * .75 ? (R() < .5 ? '214,180,124' : '226,198,150') : '170,182,204', a = .06 + R() * .16;
  return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t * .15 * sp + ph) * 40 - s / 2, top: y - t * 6 * sp % 60 + Math.cos(t * .2 * sp + ph) * 20 - s / 2, width: s, height: s, borderRadius: '50%', background: `radial-gradient(circle, rgba(${c},${a}) 0%, rgba(${c},${a * .8}) 55%, rgba(${c},0) 72%)`, filter: `blur(${b * .25}px)`, opacity: .7 + .3 * Math.sin(t * sp + ph) }} />; })}</AbsoluteFill>; };
const Leak = ({ k, x = 960, y = 540, c = '255,226,190', s = 1 }) => k < .01 ? null : <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
  <div style={{ position: 'absolute', left: x - 1300 * s, top: y - 900 * s, width: 2600 * s, height: 1800 * s, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(255,248,232,${k}), rgba(${c},${k * .75}) 35%, rgba(${c},0) 100%)` }} /></AbsoluteFill>;
// tratamento de cor premium: pretos levemente erguidos, branco limpo e quente, vinheta quase invisível
const Grade = ({ warm = .12 }) => <><AbsoluteFill style={{ background: `rgba(255,236,214,${warm * .5})`, mixBlendMode: 'soft-light' }} />
  <AbsoluteFill style={{ background: 'rgba(248,240,230,.05)', mixBlendMode: 'screen' }} />
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(40,30,20,.16) 100%)' }} /></>;
// clipe de cinema: tela inteira (ou dentro de um retângulo), leve aproximação contínua
const Clip = ({ t, src, a, b, rate = 1, from = 0, z0 = 1.03, z1 = 1.1, ox = 0, rect, op = 1, style }) => {
  if (t < a - .05 || t > b + .05) return null; const p = pr(t, a, b - a), sc = lerp(z0, z1, p);
  const v = <Sequence from={Math.round(a * 30)} durationInFrames={Math.max(1, Math.round((b - a) * 30) + 2)} layout="none">
    <OffthreadVideo src={staticFile(`clips/${src}.mp4`)} trimBefore={Math.round(from * 30)} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${sc}) translateX(${ox * p}px)`, filter: 'contrast(1.02) saturate(.93) brightness(1.03)' }} /></Sequence>;
  if (rect) { const [x, y, w, h] = rect; return <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', opacity: op, ...style }}>{v}</div>; }
  return <AbsoluteFill style={{ opacity: op, overflow: 'hidden', ...style }}>{v}<Grade /></AbsoluteFill>; };

// texto
const GOLD = { background: 'linear-gradient(180deg, #D8B57A 0%, #BC8F4E 58%, #9E733A 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
const GOLD_L = { background: 'linear-gradient(180deg, #FFF6E4 0%, #F3D9A6 55%, #E2B877 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
const Word = ({ w, k, gold, size, weight = 700, gap = .26, light }) => <span style={{ display: 'inline-block', marginRight: `${gap}em`, opacity: k, transform: `translateY(${(1 - k) * .35}em)`, filter: `blur(${(1 - k) * 10}px)`, ...F(size, weight), ...(gold ? (light ? GOLD_L : GOLD) : { color: light ? '#FFFFFF' : C.ink }) }}>{w}</span>;
const Line = ({ t, words, y, size, gold = [], t1, weight, dur = .7, shadow = false, light = false }) => { const ko = t1 ? 1 - sm(pr(t, t1 - .5, .5)) : 1; if (ko <= 0 || t < words[0].t - .3) return null;
  return <div style={{ position: 'absolute', left: 80, right: 80, top: y, textAlign: 'center', opacity: ko, lineHeight: 1.12, textShadow: light ? '0 2px 24px rgba(10,18,40,.35)' : 'none', letterSpacing: '-.02em' }}>
    {words.map((x, i) => <Word key={i} w={x.w} k={eo(pr(t, x.t - .12, dur))} gold={gold.includes(i)} size={size} weight={weight} light={light} />)}</div>; };
const sel = (k, a, b) => WORDS[k].slice(a, b);
// legenda na faixa de cinema
const BAR = 138;
const Caption = ({ t, k, i0 = 0, i1, barK }) => { const all = WORDS[k], ws = all.slice(i0, i1), a = ws[0].t - .2, b = i1 && i1 < all.length ? all[i1].t + .5 : END(k) + .9; if (t < a || t > b) return null; const ko = 1 - sm(pr(t, b - .5, .5));
  return <div style={{ position: 'absolute', left: 120, right: 120, top: 1080 - BAR * barK + 12, height: BAR - 24, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', opacity: ko * barK }}>
    <div style={{ lineHeight: 1.16 }}>{ws.map((x, i) => { const kk = eo(pr(t, x.t - .1, .45)); return <span key={i} style={{ display: 'inline-block', marginRight: '.28em', ...F(44, 600), color: `rgba(22,35,63,${.18 + .82 * kk})`, filter: `blur(${(1 - kk) * 3}px)` }}>{x.w}</span>; })}</div></div>; };

// lembranças em fotos
const POL = [['abraco', 1430, 360, 7, 360, F2 + .45], ['ceia', 1440, 690, -6, 360, F2 + .7], ['casa', 470, 350, -7, 360, F2 + .95], ['sofa', 460, 690, 5, 360, F2 + 1.2]];
const Polaroid = ({ x, y, w, rot, k, children, out = 0 }) => { const h = w * 9 / 16, z = lerp(1.8, 1, eo5(k)) * (1 + out * .35);
  return <div style={{ position: 'absolute', left: x - (w + 28) / 2, top: y - (h + 84) / 2, width: w + 28, height: h + 84, background: '#FFFFFF', borderRadius: 4, boxShadow: '0 26px 60px rgba(70,52,32,.2), 0 3px 10px rgba(70,52,32,.08)', transform: `scale(${z}) rotate(${rot}deg)`, opacity: clamp(k * 2) * (1 - out), filter: `blur(${(1 - eo5(k)) * 14 + out * 10}px)`, padding: '14px 14px 70px 14px', boxSizing: 'border-box' }}>
    <div style={{ width: w, height: h, overflow: 'hidden', borderRadius: 2, position: 'relative', background: '#EEE' }}>{children}</div></div>; };

// máscara no formato do ícone
function iconSvg(shape) { const xs = shape.pts.map(p => p[0]), ys = shape.pts.map(p => p[1]); const x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys);
  const d = 'M' + shape.pts.map(p => `${((p[0] - x0) * 1000).toFixed(1)} ${((y1 - p[1]) * 1000).toFixed(1)}`).join(' L') + ' Z', vb = `0 0 ${(w * 1000).toFixed(0)} ${(h * 1000).toFixed(0)}`;
  return { d, vb, ar: h / w, url: `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}'><path d='${d}' fill='white'/></svg>`)}")` }; }
const maskStyle = (w, cy = 540) => ({ WebkitMaskImage: ICON_PATH.url, WebkitMaskSize: `${w}px ${w * ICON_PATH.ar}px`, WebkitMaskPosition: `${960 - w / 2}px ${cy - w * ICON_PATH.ar / 2}px`, WebkitMaskRepeat: 'no-repeat' });

// passagem pelo ícone Zissou: a próxima cena abre de dentro do ícone, com um brilho dourado suave na borda
const WIPE = .95;
const wipeP = (t, t0) => pr(t, t0, WIPE), wipeW = (t, t0) => { const p = wipeP(t, t0); return 40 * Math.pow(120, ei(p) * .7 + p * .3); };
const wipe = (t, t0, cy = 540) => t < t0 + WIPE ? maskStyle(wipeW(t, t0), cy) : {};
const WipeGlow = ({ t, t0, cy = 540 }) => { if (t < t0 || t > t0 + WIPE) return null; const p = wipeP(t, t0);
  return <AbsoluteFill style={{ ...maskStyle(wipeW(t, t0) * 1.08, cy), background: 'linear-gradient(180deg,#FFFBF0,#FFE1A8)', opacity: .9 * (1 - p) * sm(pr(t, t0, .2)), filter: 'blur(10px)', mixBlendMode: 'screen' }} />; };
const NavyBG = ({ t }) => <AbsoluteFill style={{ background: 'radial-gradient(ellipse 95% 85% at 50% 40%, #FFFFFF 0%, #F8F4EE 50%, #E8E1D6 100%)' }}>
  <div style={{ position: 'absolute', left: 960 - 700, top: 380 - 700, width: 1400, height: 1400, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(236,214,176,.28), rgba(0,0,0,0))', transform: `translateX(${Math.sin(t * .2) * 60}px)` }} /></AbsoluteFill>;

export const Filme = ({ mudo = false }) => {
  const frame = useCurrentFrame(), t = frame / 30;
  const [m, setM] = useState(null); const [h] = useState(() => delayRender('fontes e 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shp = await (await fetch(staticFile('icon_shape.json'))).json(); ICON_PATH = iconSvg(shp); setM(buildModels(shp)); continueRender(h);
  })(); }, [h]);
  if (!m) return null;
  const flash = (t0, w) => Math.exp(-Math.pow((t - t0) / w, 2));
  const barK = 1 - eio(pr(t, X8 + .1, 1.4));
  const L = [];
  // A · o bairro ao entardecer (0 → W1): o céu, a câmera desce, a casa principal acende e a luz se espalha
  if (t < W1 + .05) L.push(<AbsoluteFill key="a"><Bairro t={t} allOn={false} />
      <Line t={t} words={sel('n1', 0, 1)} y={255} size={132} weight={600} t1={cue('n1', 'durante') + 1.6} light />
      <Line t={t} words={sel('n1', 9, 13)} y={175} size={84} gold={[1, 2, 3]} t1={W1 - 1.1} light />
      <Line t={t} words={sel('n1', 13, 16)} y={272} size={84} t1={W1 - 1.1} light /></AbsoluteFill>);
  // E · a ceia volta para a janela da casa e a câmera se afasta: o bairro inteiro aceso
  if (t > X5 - .95 && t < X6 + .7) { const op = 1 - sm(pr(t, X6 + .4, .25));
    L.push(<AbsoluteFill key="e" style={{ opacity: op }}><Bairro t={t} allOn />
      <Line t={t} words={sel('n5', 10, 14)} y={175} size={84} t1={X6 + .1} light />
      <Line t={t} words={sel('n5', 14, 19)} y={272} size={84} gold={[1, 2, 3, 4]} t1={X6 + .1} light /></AbsoluteFill>);
    if (t < X5 + 1.0) { const e = eio(pr(t, X5 - .9, 1.0)), rr = winRect(t), R = rr.map((v, i) => lerp([0, 0, 1920, 1080][i], v, e)), fade = sm(pr(t, X5 + .1, .8));
      L.push(<div key="e1" style={{ position: 'absolute', left: R[0], top: R[1], width: R[2], height: R[3], overflow: 'hidden', opacity: 1 - fade, boxShadow: `0 0 ${50 * e}px rgba(255,200,120,${.8 * e})` }}>
        <Clip t={t} src="c3_ceia" a={D2} b={X5 + 1.0} from={0} rate={.8} rect={[0, 0, R[2], R[3]]} z0={1.02} z1={1.1} ox={-50} />
        <div style={{ position: 'absolute', inset: 0, background: `rgba(255,205,140,${.45 * e})`, mixBlendMode: 'screen' }} /></div>); } }
  // janela → clipe do atendimento
  if (t > W1 - 1.5 && t < W1 + .05) { const e = eio(pr(t, W1 - 1.0, 1.0)), r = winRect(t), R = r.map((v, i) => lerp(v, [0, 0, 1920, 1080][i], e));
    L.push(<div key="wz" style={{ position: 'absolute', inset: 0 }}><div style={{ position: 'absolute', left: R[0], top: R[1], width: R[2], height: R[3], overflow: 'hidden', opacity: sm(pr(t, W1 - 1.45, .5)), boxShadow: `0 0 ${60 * (1 - e)}px rgba(255,200,120,.8)` }}>
      <Clip t={t} src="v5_consultora" a={W1 - 1.5} b={B2} from={.2} rect={[0, 0, R[2], R[3]]} />
      <div style={{ position: 'absolute', inset: 0, background: `rgba(255,190,110,${.65 * (1 - e)})`, mixBlendMode: 'screen' }} /></div></div>); }
  // B · atendimento, detalhe, conforto
  L.push(<Clip key="b1" t={t} src="v5_consultora" a={W1} b={B2 + 1.0} from={.2 + 1.5} z0={1.0} z1={1.07} />);
  L.push(<Clip key="b2" t={t} src="v6_embrulho" a={B2} b={B3 + 1.0} from={1.0} z0={1.16} z1={1.06} style={wipe(t, B2)} />, <WipeGlow key="b2g" t={t} t0={B2} />);
  L.push(<Clip key="b3" t={t} src="v3_sofa" a={B3} b={X3 + .4} from={.6} z0={1.15} z1={1.05} style={wipe(t, B3)} />, <WipeGlow key="b3g" t={t} t0={B3} />);
  // C · enfeites e título
  if (t > X3 - .3 && t < X4 + .9) { const op = sm(pr(t, X3 - .1, .5));
    L.push(<AbsoluteFill key="c" style={{ opacity: op }}><NavyBG t={t} /><Bokeh t={t} n={30} seed={9} op={.9} /><Canvas3D><OrnScene t={t} m={m} /></Canvas3D>
      <Line t={t} words={sel('n3', 0, 2)} y={394} size={62} weight={600} t1={X4 - .6} />
      <Line t={t} words={sel('n3', 2, 6)} y={472} size={62} weight={600} t1={X4 - .6} />
      <Line t={t} words={sel('n3', 6, 10)} y={556} size={144} gold={[0, 1, 2, 3]} t1={X4 - .5} dur={.9} /></AbsoluteFill>); }
  // ícone abre para o abraço
  if (t > X4 - .85 && t < X4 + .15) { const p = pr(t, X4 - .85, .95), W = 40 * Math.pow(120, ei(p) * .7 + p * .3);
    L.push(<AbsoluteFill key="iw" style={maskStyle(W, 560)}><Clip t={t} src="c2_abraco" a={X4 - .85} b={X4 + .2} from={0} z0={1.15} z1={1.08} /></AbsoluteFill>);
    L.push(<AbsoluteFill key="iwg" style={{ ...maskStyle(W * 1.08, 560), background: 'linear-gradient(180deg,#FFFBF0,#FFE1A8)', opacity: .9 * (1 - p) * sm(pr(t, X4 - .85, .2)), filter: 'blur(10px)', mixBlendMode: 'screen' }} />); }
  // D · abraço e ceia
  L.push(<Clip key="d1" t={t} src="c2_abraco" a={X4 + .1} b={D2 + 1.0} from={1.05} rate={.8} z0={1.08} z1={1.14} />);
  L.push(<Clip key="d2" t={t} src="c3_ceia" a={D2} b={X5 - .85} from={0} rate={.8} z0={1.02} z1={1.1} ox={-50} style={wipe(t, D2)} />, <WipeGlow key="d2g" t={t} t0={D2} />);
  // F · sono e lembranças
  if (t > X6 - .55 && t < X7 + .9) { const op = 1, pk = eio(pr(t, F2, 1.1)), out = ei(pr(t, X7 - .5, 1.2));
    const w = lerp(1920, 560, pk), hh = w * 9 / 16, cx = lerp(960, 950, pk), cy = lerp(540, 515, pk);
    L.push(<WipeGlow key="fg" t={t} t0={X6 - .5} />);
    L.splice(L.length - 1, 0, <AbsoluteFill key="f" style={{ opacity: op, ...wipe(t, X6 - .5) }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 95% 85% at 50% 42%, #FFFFFF 0%, #F6F1EA 55%, #E6DED2 100%)', opacity: pk }} /><Bokeh t={t} n={34} seed={21} op={pk} warm={1} />
      {POL.map(([img, x, y, rot, pw, t0], i) => <Polaroid key={i} x={x} y={y} w={pw} rot={rot} k={pr(t, t0, .9)} out={out}><Img src={staticFile(`img/${img}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'sepia(.12) contrast(1.03)' }} /></Polaroid>)}
      <div style={{ position: 'absolute', left: cx - w / 2 - 14 * pk, top: cy - hh / 2 - 14 * pk, width: w + 28 * pk, height: hh + 84 * pk, background: pk > .01 ? '#FFFFFF' : 'transparent', padding: `${14 * pk}px ${14 * pk}px ${70 * pk}px`, boxSizing: 'border-box', borderRadius: 6 * pk,
        transform: `rotate(${-3 * pk}deg) scale(${1 + out * .3})`, boxShadow: `0 34px 80px rgba(70,52,32,${.24 * pk})`, opacity: 1 - out, filter: `blur(${out * 10}px)` }}>
        <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}><Clip t={t} src="c4_sono" a={X6 - .8} b={X7 + .9} from={0} rate={.78} rect={[0, 0, '100%', '100%']} z0={1.04} z1={1.12} /></div></div>
      {pk < .99 && <Grade warm={.12 * (1 - pk)} />}
      <Line t={t} words={sel('n6', 9, 15)} y={848} size={60} gold={[4, 5]} t1={X7 - .2} /></AbsoluteFill>); }
  // G, H, I · ícone 3D, Feliz Natal, assinatura
  if (t > X7 - .6) { const op = sm(pr(t, X7 - .6, 1.1));
    L.push(<AbsoluteFill key="g" style={{ opacity: op }}><NavyBG t={t} /><Bokeh t={t} n={36} seed={33} op={.8} />
      <div style={{ position: 'absolute', left: 960 - 520, top: 250 - 520, width: 1040, height: 1040, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,240,214,.9), rgba(246,226,192,.25) 50%, rgba(255,255,255,0))', opacity: eo(pr(t, X7, 1.5)) * (.85 + .15 * Math.sin(t * 1.2)) }} />
      <Canvas3D shadows><IconScene t={t} m={m} /></Canvas3D>
      <Line t={t} words={sel('n7', 0, 11)} y={742} size={50} weight={600} t1={X8 + .2} />
      <Line t={t} words={sel('n7', 11, 21)} y={808} size={50} weight={600} gold={[7, 8, 9]} t1={X8 + .2} />
      <Line t={t} words={sel('n8', 0, 2)} y={645} size={150} gold={[0, 1]} t1={X9 + .1} dur={1.0} />
      <Line t={t} words={sel('n8', 2, 7)} y={818} size={60} weight={600} t1={X9 + .1} />
      <Line t={t} words={sel('n9', 0, 2)} y={650} size={66} weight={600} />
      {t > X9 && (() => { const k = eo5(pr(t, cue('n9', 'Zissou') - .1, 1.4)), sw = -30 + 160 * eio(pr(t, cue('n9', 'Zissou') + .5, 1.6));
        return <div style={{ position: 'absolute', left: 960 - 260, top: 740 + 24 * (1 - k), width: 520, height: 159, opacity: k, filter: `blur(${(1 - k) * 8}px)` }}>
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: C.ink }} />
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: `linear-gradient(105deg, rgba(201,164,106,0) ${sw - 12}%, rgba(214,180,120,1) ${sw}%, rgba(201,164,106,0) ${sw + 12}%)` }} /></div>; })()}
    </AbsoluteFill>); }
  // luzes de passagem
  const leak = Math.max(flash(X3, .35) * .95, flash(W1 - .1, .25) * .5, flash(X6 - .2, .45) * .6, flash(X7 - .1, .5) * .7);
  return <AbsoluteFill style={{ background: C.paper }}>
    {L}
    <Leak k={leak} />
    <Leak k={flash(X8 + .05, .3) * .95} y={380} c="255,205,140" s={.8} />
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .06, overflow: 'hidden' }}>
      <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>
    {/* faixas de cinema e legendas */}
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: BAR * barK, background: C.paper }} />
    <div style={{ position: 'absolute', left: 0, top: 1080 - BAR * barK, width: 1920, height: BAR * barK, background: C.paper }} />
    {[['n1', 1, 9], ['n2'], ['n4'], ['n5', 0, 10], ['n6', 0, 9]].map(([k, a, b]) => <Caption key={k} t={t} k={k} i0={a} i1={b} barK={barK} />)}
    <AbsoluteFill style={{ background: C.paper, opacity: 1 - sm(pr(t, 0, 1.6)) + sm(pr(t, D - 1.8, 1.7)) }} />
    {!mudo && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;
