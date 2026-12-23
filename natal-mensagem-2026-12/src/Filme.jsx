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

// Mensagem de Natal da Zissou para o time (16:9, 1080p). Uma noite: a vila 3D acende janela por janela, a câmera entra numa janela
// e a noite vira cenas de cinema (atendimento, detalhe, conforto, abraço, ceia, sono), enfeites 3D, lembranças em fotos e o ícone 3D no fim.
const VO = { n1, n2, n3, n4, n5, n6, n7, n8, n9 };
const LS = TM.LS;
export const D = TM.D;
const C = { night: '#0B1120', navy: '#16233F', ink: '#101725', blue: '#5A7196', coral: '#E4796F', cream: '#F6EADF', gold: '#E9C17A', goldL: '#F8E2B4', warm: '#FFC777' };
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
const HERO_WIN = { x: 0, y: .86, z: .711, w: .62, h: .5 };   // janela da casa principal (onde os clipes entram e saem)

function buildModels(shape) {
  const R = rng(7), GT = glowTex();
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .3, clearcoat: .8, clearcoatRoughness: .2, ...o });
  // ----- vila -----
  const village = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), std('#26375A', { roughness: .95 })); ground.rotation.x = -Math.PI / 2; village.add(ground);
  const roofGeo = (w, d) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2 - .14, 0), new THREE.Vector2(w / 2 + .14, 0), new THREE.Vector2(0, w * .42)]); const g = new THREE.ExtrudeGeometry(s, { depth: d + .24, bevelEnabled: false }); g.translate(0, 0, -(d + .24) / 2); return g; };
  const WALLS = ['#EFE4D6', '#E9D9C6', '#C9D4E6', '#EBC2B6', '#F3EBDD'], ROOFS = ['#8A4B3B', '#7A4436', '#2B3A5C', '#9A5A44'];
  const houses = [], lights = [];
  const mkHouse = (x, z, ry, sc, hero) => {
    const g = new THREE.Group(), w = hero ? 1.9 : 1.5 + R() * .5, h = hero ? 1.35 : 1.05 + R() * .35, d = 1.4;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(hero ? '#F1E6D6' : WALLS[Math.floor(R() * WALLS.length)])); body.position.y = h / 2; g.add(body);
    const roof = new THREE.Mesh(roofGeo(w, d), std(ROOFS[Math.floor(R() * ROOFS.length)], { roughness: .7 })); roof.position.y = h; g.add(roof);
    if (R() < .55 || hero) { const ch = new THREE.Mesh(new THREE.BoxGeometry(.18, .42, .18), std('#6B3A2E')); ch.position.set(w * .25, h + .3, -.2); g.add(ch); }
    const wm = new THREE.MeshBasicMaterial({ color: '#141C2E' }), glows = [];
    const wins = hero ? [[0, .86, .62, .5]] : (w > 1.75 ? [[-w * .27, h * .58, .34, .3], [w * .27, h * .58, .34, .3]] : [[-w * .22, h * .58, .32, .3], [w * .24, h * .4, .26, .52]]);
    wins.forEach(([wx, wy, ww, wh], i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), wm); p.position.set(wx, wy, d / 2 + .011); g.add(p);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(ww + .07, wh + .07), std('#5B3B2C')); fr.position.set(wx, wy, d / 2 + .006); g.add(fr);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: C.warm, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.position.set(wx, wy, d / 2 + .12); s.scale.setScalar(Math.max(ww, wh) * 3.2); g.add(s); glows.push(s);
      if (!hero) { const bm = new THREE.MeshBasicMaterial({ color: '#4A3022' }); const v1 = new THREE.Mesh(new THREE.PlaneGeometry(.025, wh), bm); v1.position.set(wx, wy, d / 2 + .013); g.add(v1); const h1 = new THREE.Mesh(new THREE.PlaneGeometry(ww, .025), bm); h1.position.set(wx, wy, d / 2 + .013); g.add(h1); } });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.1, d * 2.1), new THREE.MeshBasicMaterial({ map: GT, color: '#000', transparent: true, opacity: .55, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .012; g.add(sh);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, 1.9), new THREE.MeshBasicMaterial({ map: GT, color: C.warm, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, .015, d / 2 + .8); g.add(pool); glows.push(pool);
    if (hero) { const door = new THREE.Mesh(new THREE.PlaneGeometry(.36, .7), std('#4A2E22')); door.position.set(-.68, .35, d / 2 + .011); g.add(door);
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(.09, .035, 10, 24), std('#2E5A44')); wreath.position.set(-.68, .58, d / 2 + .04); g.add(wreath); }
    // luzinhas no beiral
    const nL = hero ? 26 : 12, pts = [];
    if (hero || R() < .6) for (let i = 0; i < nL; i++) { const u = i / (nL - 1), sx = lerp(-w / 2 - .1, w / 2 + .1, u); pts.push(new THREE.Vector3(sx, h - .04 - Math.sin(u * Math.PI * (hero ? 6 : 3)) * .05, d / 2 + .14)); }
    g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(sc); village.add(g);
    const hs = { g, wm, glows, on: 0, x, z, pts: [] };
    pts.forEach(p => { const v = p.clone().multiplyScalar(sc).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(x, 0, z)); hs.pts.push(v); lights.push({ v, h: hs, c: [C.warm, '#FFE9B8', C.coral, '#FFD48A'][Math.floor(R() * 4)], ph: R() * 6 }); });
    houses.push(hs); return hs; };
  mkHouse(0, 0, 0, 1, true);
  for (let row = 0; row < 7; row++) { const z = -3.2 - row * 3.1 - R() * .8, n = 5 + row * 2;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (3.0 + row * .25) + (R() - .5) * 1.2; if (Math.abs(x) < 2.6 && row === 0) continue;
      mkHouse(x, z, (R() - .5) * .5, .9 + R() * .25, false); } }
  [[-4.2, 1.2], [3.9, .6], [5.6, 2.4], [-6.3, 2.8], [-3, 3.6], [3.2, 4.4]].forEach(([x, z]) => mkHouse(x, z, (R() - .5) * .6, .95, false));
  houses.forEach((h, i) => { h.dist = Math.hypot(h.x, h.z); h.tOn = i === 0 ? LS.n1 + .5 : 6.2 + h.dist * .16 + R() * .5; });
  // pinheiros
  const pineM = std('#1E3D37', { roughness: .9 }), trunkM = std('#4A3326');
  for (let i = 0; i < 46; i++) { const x = (R() - .5) * 46, z = -R() * 30 + 3; if (Math.abs(x) < 3 && z > -3) continue; const p = new THREE.Group(), s = .7 + R() * .7;
    [[0, .55, .55], [0, .95, .42], [0, 1.28, .28]].forEach(([, y, r]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, .7, 9), pineM); c.position.y = y; p.add(c); });
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .3, 6), trunkM); tr.position.y = .15; p.add(tr); p.position.set(x, 0, z); p.scale.setScalar(s); village.add(p); }
  // luzinhas (pontos)
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lights.flatMap(l => [l.v.x, l.v.y, l.v.z]), 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(lights.length * 3).fill(0), 3));
  const lpts = new THREE.Points(lg, new THREE.PointsMaterial({ size: .16, map: GT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); village.add(lpts);
  const moon = new THREE.Group(); const mb = new THREE.Mesh(new THREE.SphereGeometry(1.4, 48, 32), new THREE.MeshBasicMaterial({ color: '#F6EEDD', fog: false })); moon.add(mb);
  const mg = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: '#C9D6F2', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55, fog: false })); mg.scale.setScalar(13); moon.add(mg);
  moon.position.set(-9, 15, -45); village.add(moon);
  const heroLight = new THREE.PointLight(C.warm, 0, 7, 1.6); heroLight.position.set(0, .9, 1.4); village.add(heroLight);
  // ----- céu, poeira de luz -----
  const sky = new THREE.Group(); const R2 = rng(3), sp = [], sc = [];
  for (let i = 0; i < 1400; i++) { const th = R2() * Math.PI * 2, ph = R2() * Math.PI * .46, r = 120; sp.push(r * Math.cos(ph) * Math.sin(th), 4 + r * Math.sin(ph), -r * Math.cos(ph) * Math.cos(th)); const b = .45 + R2() * .55; sc.push(b, b, b * (1.05 + R2() * .1)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.05, map: GT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sky.add(stars);
  const NDU = 700, dust = []; for (let i = 0; i < NDU; i++) dust.push([(R2() - .5) * 30, R2() * 12, -R2() * 26 + 8, .2 + R2() * .5, R2() * 6]);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(NDU * 3).fill(0), 3));
  const dustP = new THREE.Points(dg, new THREE.PointsMaterial({ size: .07, map: GT, color: '#FFF4DE', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8 }));
  // ----- enfeites -----
  const metal = (color, rough = .16) => new THREE.MeshPhysicalMaterial({ color, metalness: .82, roughness: rough, clearcoat: 1, clearcoatRoughness: .08 });
  const goldM = metal('#D8B064', .22);
  const bauble = (color, r, L, rough) => { const g = new THREE.Group(); const th = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, L, 6), goldM); th.position.y = -L / 2; g.add(th);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .17, r * .2, r * .26, 20), goldM); cap.position.y = -L - r * .1; g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .07, r * .025, 8, 16), goldM); ring.position.y = -L + r * .06; g.add(ring);
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 56, 40), metal(color, rough)); b.position.y = -L - r * .2 - r; g.add(b); return g; };
  const ORN = [[-3.7, 4.6, -1.2, 2.3, .62, C.coral], [-2.2, 4.6, -4.5, 1.9, .5, '#D8B064'], [-5.6, 4.6, -6, 2.1, .6, '#C8CCD6'], [2.0, 4.6, -.8, 2.0, .52, '#1F3466'], [4.4, 4.6, -2.8, 1.6, .7, '#F0E4D2'],
    [5.7, 4.6, -6.5, 2.4, .58, C.coral], [.4, 4.6, -10, .8, .66, '#1F3466'], [-1.2, 4.6, -7.5, 1.6, .45, C.coral], [1.9, 4.6, -5.5, 1.3, .44, '#D8B064']];
  const ornaments = new THREE.Group(); const orns = ORN.map(([x, y, z, L, r, c], i) => { const o = bauble(c, r, L, i % 3 === 2 ? .38 : .14); o.position.set(x, y, z); o.userData.ph = i * 1.3; ornaments.add(o); return o; });
  // ----- ícone e presentes -----
  const iconMat = new THREE.MeshPhysicalMaterial({ color: '#F5F0E8', roughness: .34, metalness: 0, clearcoat: .55, clearcoatRoughness: .25, sheen: 1, sheenRoughness: .45, sheenColor: '#F2D29B', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const ig = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 14, curveSegments: 32 }); ig.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(ig, iconMat)); icon.userData.w = 1.667 + .22;
  const gift = (body, rib, w, h, d) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, .04), phys(body, { roughness: .55, clearcoat: .3 })));
    const rm = metal(rib, .25); const a = new THREE.Mesh(new THREE.BoxGeometry(w + .02, h + .02, w * .14), rm); g.add(a); const b2 = new THREE.Mesh(new THREE.BoxGeometry(w * .14, h + .02, d + .02), rm); g.add(b2);
    [-1, 1].forEach(sd => { const loop = new THREE.Mesh(new THREE.TorusGeometry(w * .14, w * .04, 10, 24), rm); loop.position.set(sd * w * .13, h / 2 + w * .1, 0); loop.rotation.set(0, sd * .5, sd * .55); loop.scale.set(1, .75, 1); g.add(loop); });
    return g; };
  const gifts = [gift('#1E2D5A', '#D9DEE6', 1.0, .7, 1.0), gift('#E4796F', '#F6EADF', .8, .6, .8), gift('#F0E4D2', '#D8B064', .7, .55, .7)];
  const orn2 = [[-3.6, 4.4, -1.5, 2.6, .5, C.coral], [3.5, 4.4, -1.8, 2.2, .55, '#D8B064'], [-5.2, 4.4, -4.5, 1.7, .45, '#1F3466'], [5.3, 4.4, -4, 3.0, .5, '#F0E4D2']]
    .map(([x, y, z, L, r, c], i) => { const o = bauble(c, r, L, .16); o.position.set(x, y, z); o.userData = { ph: i * 1.7, x, y }; return o; });
  const NSP = 260, spk = []; const R3 = rng(11); for (let i = 0; i < NSP; i++) spk.push([R3() * Math.PI * 2, 1.4 + R3() * 3.2, (R3() - .5) * 3, .3 + R3() * .8, R3()]);
  const spg = new THREE.BufferGeometry(); spg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(NSP * 3).fill(0), 3));
  const sparks = new THREE.Points(spg, new THREE.PointsMaterial({ size: .09, map: GT, color: '#FFE3A8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  return { village, houses, lights, lpts, heroLight, sky, stars, dust, dustP, ornaments, orns, icon, gifts, orn2, spk, sparks };
}

// câmera da vila: desce do céu, passeia e entra na janela; depois sai da janela e mostra a vila inteira acesa
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CAMV = [[0, V(0, 7.5, 15), V(-4, 13, -30)], [1.2, V(0, 7.5, 15), V(-4, 13, -30)], [LS.n1 + .6, V(0, 2.7, 13.5), V(0, 1.9, -6)], [W1 - 1.5, V(0, 1.7, 6.2), V(0, 1.55, 0)], [W1, V(0, .9, 2.3), V(0, .86, 0)],
  [E2, V(0, 1.45, 6.4), V(0, 1.25, 0)], [E2 + .6, V(0, 1.5, 6.7), V(0, 1.25, 0)], [X6 + .1, V(1.8, 5.2, 19), V(0, .9, -5)]];
function camV(t) { let i = 0; while (i < CAMV.length - 2 && t >= CAMV[i + 1][0]) i++; const [a, pa, qa] = CAMV[i], [b, pb, qb] = CAMV[i + 1], e = eio(pr(t, a, b - a));
  return { p: pa.clone().lerp(pb, e), q: qa.clone().lerp(qb, e) }; }
const PCAM = new THREE.PerspectiveCamera(30, 16 / 9, .1, 400);
function winRect(t) { const c = camV(t); PCAM.position.copy(c.p); PCAM.lookAt(c.q); PCAM.updateMatrixWorld(); PCAM.updateProjectionMatrix();
  const xs = [], ys = []; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { const v = V(HERO_WIN.x + sx * HERO_WIN.w / 2, HERO_WIN.y + sy * HERO_WIN.h / 2, HERO_WIN.z).project(PCAM); xs.push((v.x + 1) * 960); ys.push((1 - v.y) * 540); });
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; }

function Env() { const { gl, scene } = useThree(); useState(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .7; return 1; }); return null; }
function CamSet({ p, q, fov = 30 }) { const { camera } = useThree(); camera.fov = fov; camera.near = .1; camera.far = 400; camera.position.copy(p); camera.lookAt(q); camera.updateProjectionMatrix(); return null; }

function VillageScene({ t, m }) {
  const c = camV(t), allOn = t > X5;
  m.houses.forEach((h, i) => { const k = allOn ? 1 : sm(pr(t, h.tOn, .5)), fl = .92 + .08 * Math.sin(t * 7 + i * 2.1);
    h.wm.color.set('#141C2E').lerp(new THREE.Color(i === 0 ? '#FFD08A' : C.warm), k * fl); h.glows.forEach((s, j) => { s.material.opacity = (j === h.glows.length - 1 ? .45 : .75) * k * fl; }); h.on = k; });
  const col = m.lpts.geometry.attributes.color, tmp = new THREE.Color();
  m.lights.forEach((l, i) => { const k = l.h.on * (.55 + .45 * Math.max(0, Math.sin(t * 2.2 + l.ph))); tmp.set(l.c).multiplyScalar(k); col.setXYZ(i, tmp.r, tmp.g, tmp.b); }); col.needsUpdate = true;
  m.heroLight.intensity = 2.4 * m.houses[0].on;
  const dp = m.dustP.geometry.attributes.position;
  m.dust.forEach(([x, y, z, sp, ph], i) => { const yy = ((y - t * sp * .35) % 12 + 12) % 12; dp.setXYZ(i, x + Math.sin(t * .4 + ph) * .6, yy, z); }); dp.needsUpdate = true;
  m.stars.material.opacity = .85 + .15 * Math.sin(t * 1.3);
  return <><CamSet p={c.p} q={c.q} /><fog attach="fog" args={['#1C2949', 9, 55]} /><ambientLight intensity={.35} color="#8EA2C8" /><hemisphereLight args={['#5D74A6', '#0E1424', .9]} />
    <directionalLight position={[-9, 15, -20]} intensity={1.4} color="#B7C8EE" /><directionalLight position={[6, 8, 12]} intensity={.35} color="#FFD9A8" />
    <primitive object={m.village} /><primitive object={m.sky} /><primitive object={m.dustP} /></>;
}
function OrnScene({ t, m }) {
  const p = pr(t, X3, X4 - X3);
  m.orns.forEach((o, i) => { o.rotation.z = .045 * Math.sin(t * .9 + o.userData.ph); o.rotation.x = .03 * Math.sin(t * .7 + o.userData.ph * 1.7); o.children[o.children.length - 1].rotation.y = t * .25 + i; });
  return <><CamSet p={V(lerp(-.4, .4, p), lerp(.15, -.05, p), lerp(10.5, 9.2, eo(p)))} q={V(0, .2, -3)} /><Env /><ambientLight intensity={.15} />
    <directionalLight position={[5, 4, 8]} intensity={2.2} color="#FFE2B8" /><directionalLight position={[-7, 3, -5]} intensity={2.6} color={C.coral} /><directionalLight position={[3, -4, -6]} intensity={1.4} color="#9DB5EA" />
    <primitive object={m.ornaments} /></>;
}
function iconState(t) {
  const k = eo5(pr(t, X7 + .5, 2.2)), lift = eio(pr(t, X8, 1.2)), fin = eio(pr(t, X9, 1.2));
  return { x: 0, y: lerp(lerp(-1.4, 1.05, k), lerp(1.2, 1.1, fin), lift), s: lerp(.55, 1, k) * lerp(1, .78, lift), ry: (1 - k) * -2.6 + Math.sin(t * .55) * .14, op: clamp(pr(t, X7 + .45, .8)) };
}
function IconScene({ t, m }) {
  const s = iconState(t), ic = m.icon, W = 2.35;
  ic.position.set(s.x, s.y + Math.sin(t * 1.1) * .04, 0); ic.rotation.set(.08, s.ry, 0); ic.scale.setScalar(s.s * W / ic.userData.w); ic.children[0].material.opacity = s.op;
  m.orn2.forEach((o, i) => { const d = eo5(pr(t, X7 + .9 + i * .25, 1.6)); o.position.y = o.userData.y + (1 - d) * 5; o.rotation.z = .05 * Math.sin(t * .9 + o.userData.ph); o.children[o.children.length - 1].rotation.y = t * .3; });
  [[-4.9, -1.45, -1.2], [5.0, -1.35, -2.0], [-5.9, .5, -4]].forEach(([x, y, z], i) => { const g = m.gifts[i], d = eo5(pr(t, X7 + 1.4 + i * .3, 2)); g.position.set(x, y - (1 - d) * 4 + Math.sin(t * .9 + i) * .08, z); g.rotation.set(.25 + Math.sin(t * .4 + i) * .1, t * .22 + i * 1.3, .08 * Math.sin(t * .5 + i)); g.scale.setScalar(.85); });
  const sp = m.sparks.geometry.attributes.position, burst = pr(t, X8, 2.4);
  m.spk.forEach(([a, r, z, v, ph], i) => { const ang = a + t * v * .35, rr = r + ei(burst) * 0 + eo(burst) * 6 * (1 - burst * .4) * (ph > .5 ? 1 : .4), yy = Math.sin(t * .8 + ph * 6) * .5;
    sp.setXYZ(i, Math.cos(ang) * rr, s.y + Math.sin(ang) * rr * .55 + yy, z); }); sp.needsUpdate = true;
  m.sparks.material.opacity = clamp(pr(t, X7 + .6, 1.2)) * (.65 + .35 * Math.sin(t * 3)) ;
  return <><CamSet p={V(Math.sin(t * .2) * .3, 0, 10)} q={V(0, 0, 0)} /><Env /><ambientLight intensity={.18} />
    <directionalLight position={[4, 5, 8]} intensity={2.4} color="#FFE6C2" /><directionalLight position={[-7, 2, -5]} intensity={3} color={C.coral} /><directionalLight position={[6, -3, -5]} intensity={1.6} color="#AFC3F2" />
    <primitive object={ic} />{m.orn2.map((o, i) => <primitive key={i} object={o} />)}{m.gifts.map((g, i) => <primitive key={'g' + i} object={g} />)}<primitive object={m.sparks} /></>;
}
const Canvas3D = ({ children }) => <AbsoluteFill><ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 400 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>{children}</ThreeCanvas></AbsoluteFill>;

// ---------- camadas 2D ----------
const Bokeh = ({ t, n = 26, seed = 5, op = 1, warm = 1, y0 = 0, y1 = 1080 }) => { const R = rng(seed); return <AbsoluteFill style={{ opacity: op, mixBlendMode: 'screen' }}>{[...Array(n)].map((_, i) => {
  const x = R() * 1920, y = y0 + R() * (y1 - y0), s = 40 + R() * 170, b = 6 + R() * 22, sp = .2 + R(), ph = R() * 6, c = R() < warm * .75 ? (R() < .5 ? '255,205,140' : '255,170,120') : '170,195,255', a = .1 + R() * .28;
  return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t * .15 * sp + ph) * 40 - s / 2, top: y - t * 6 * sp % 60 + Math.cos(t * .2 * sp + ph) * 20 - s / 2, width: s, height: s, borderRadius: '50%', background: `radial-gradient(circle, rgba(${c},${a}) 0%, rgba(${c},${a * .8}) 55%, rgba(${c},0) 72%)`, filter: `blur(${b * .25}px)`, opacity: .7 + .3 * Math.sin(t * sp + ph) }} />; })}</AbsoluteFill>; };
const Leak = ({ k, x = 960, y = 540, c = '255,190,120', s = 1 }) => k < .01 ? null : <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
  <div style={{ position: 'absolute', left: x - 1300 * s, top: y - 900 * s, width: 2600 * s, height: 1800 * s, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(255,248,232,${k}), rgba(${c},${k * .75}) 35%, rgba(${c},0) 100%)` }} /></AbsoluteFill>;
const Grade = ({ warm = .12 }) => <><AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(255,170,90,${warm * .5}), rgba(255,140,80,${warm}))`, mixBlendMode: 'soft-light' }} />
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 45%, rgba(5,8,18,.55) 100%)' }} /></>;
// clipe de cinema: tela inteira (ou dentro de um retângulo), leve aproximação contínua
const Clip = ({ t, src, a, b, rate = 1, from = 0, z0 = 1.03, z1 = 1.1, ox = 0, rect, op = 1, style }) => {
  if (t < a - .05 || t > b + .05) return null; const p = pr(t, a, b - a), sc = lerp(z0, z1, p);
  const v = <Sequence from={Math.round(a * 30)} durationInFrames={Math.max(1, Math.round((b - a) * 30) + 2)} layout="none">
    <OffthreadVideo src={staticFile(`clips/${src}.mp4`)} trimBefore={Math.round(from * 30)} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${sc}) translateX(${ox * p}px)`, filter: 'contrast(1.05) saturate(1.06)' }} /></Sequence>;
  if (rect) { const [x, y, w, h] = rect; return <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', opacity: op, ...style }}>{v}</div>; }
  return <AbsoluteFill style={{ opacity: op, overflow: 'hidden', ...style }}>{v}<Grade /></AbsoluteFill>; };

// texto
const GOLD = { background: 'linear-gradient(180deg, #FFF3D6 0%, #F2CD86 55%, #D99E55 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
const Word = ({ w, k, gold, size, weight = 700, gap = .26 }) => <span style={{ display: 'inline-block', marginRight: `${gap}em`, opacity: k, transform: `translateY(${(1 - k) * .35}em)`, filter: `blur(${(1 - k) * 10}px)`, ...F(size, weight), ...(gold ? GOLD : { color: C.cream }) }}>{w}</span>;
const Line = ({ t, words, y, size, gold = [], t1, weight, dur = .7, shadow = true }) => { const ko = t1 ? 1 - sm(pr(t, t1 - .5, .5)) : 1; if (ko <= 0 || t < words[0].t - .3) return null;
  return <div style={{ position: 'absolute', left: 80, right: 80, top: y, textAlign: 'center', opacity: ko, lineHeight: 1.12, textShadow: shadow ? '0 4px 40px rgba(0,0,0,.45)' : 'none', letterSpacing: '-.015em' }}>
    {words.map((x, i) => <Word key={i} w={x.w} k={eo(pr(t, x.t - .12, dur))} gold={gold.includes(i)} size={size} weight={weight} />)}</div>; };
const sel = (k, a, b) => WORDS[k].slice(a, b);
// legenda na faixa de cinema
const BAR = 138;
const Caption = ({ t, k, i0 = 0, i1, barK }) => { const all = WORDS[k], ws = all.slice(i0, i1), a = ws[0].t - .2, b = i1 && i1 < all.length ? all[i1].t + .5 : END(k) + .9; if (t < a || t > b) return null; const ko = 1 - sm(pr(t, b - .5, .5));
  return <div style={{ position: 'absolute', left: 230, right: 230, top: 1080 - BAR * barK + 14, height: BAR - 28, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', opacity: ko * barK }}>
    <div style={{ lineHeight: 1.32 }}>{ws.map((x, i) => { const kk = eo(pr(t, x.t - .1, .45)); return <span key={i} style={{ display: 'inline-block', marginRight: '.28em', ...F(34, 600), color: `rgba(246,234,223,${.25 + .75 * kk})`, filter: `blur(${(1 - kk) * 3}px)` }}>{x.w}</span>; })}</div></div>; };

// lembranças em fotos
const POL = [['abraco', 1430, 360, 7, 360, F2 + .45], ['ceia', 1440, 690, -6, 360, F2 + .7], ['janela', 470, 350, -7, 360, F2 + .95], ['sofa', 460, 690, 5, 360, F2 + 1.2]];
const Polaroid = ({ x, y, w, rot, k, children, out = 0 }) => { const h = w * 9 / 16, z = lerp(1.8, 1, eo5(k)) * (1 + out * .35);
  return <div style={{ position: 'absolute', left: x - (w + 28) / 2, top: y - (h + 84) / 2, width: w + 28, height: h + 84, background: '#FBF7F0', borderRadius: 6, boxShadow: '0 30px 70px rgba(0,0,0,.5)', transform: `scale(${z}) rotate(${rot}deg)`, opacity: clamp(k * 2) * (1 - out), filter: `blur(${(1 - eo5(k)) * 14 + out * 10}px)`, padding: '14px 14px 70px 14px', boxSizing: 'border-box' }}>
    <div style={{ width: w, height: h, overflow: 'hidden', borderRadius: 2, position: 'relative', background: '#222' }}>{children}</div></div>; };

// máscara no formato do ícone
function iconSvg(shape) { const xs = shape.pts.map(p => p[0]), ys = shape.pts.map(p => p[1]); const x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys);
  const d = 'M' + shape.pts.map(p => `${((p[0] - x0) * 1000).toFixed(1)} ${((y1 - p[1]) * 1000).toFixed(1)}`).join(' L') + ' Z', vb = `0 0 ${(w * 1000).toFixed(0)} ${(h * 1000).toFixed(0)}`;
  return { d, vb, ar: h / w, url: `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}'><path d='${d}' fill='white'/></svg>`)}")` }; }
const maskStyle = (w, cy = 540) => ({ WebkitMaskImage: ICON_PATH.url, WebkitMaskSize: `${w}px ${w * ICON_PATH.ar}px`, WebkitMaskPosition: `${960 - w / 2}px ${cy - w * ICON_PATH.ar / 2}px`, WebkitMaskRepeat: 'no-repeat' });

const SkyBG = () => <AbsoluteFill style={{ background: 'linear-gradient(180deg, #060A15 0%, #0C1530 45%, #1E2C4E 75%, #2A3A5E 100%)' }} />;
const NavyBG = ({ t }) => <AbsoluteFill style={{ background: 'radial-gradient(ellipse 90% 80% at 50% 42%, #1C2C52 0%, #111A33 50%, #070B16 100%)' }}>
  <div style={{ position: 'absolute', left: 960 - 700, top: 380 - 700, width: 1400, height: 1400, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(228,121,111,.16), rgba(0,0,0,0))', transform: `translateX(${Math.sin(t * .2) * 60}px)` }} /></AbsoluteFill>;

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
  // A · vila (0 → W1) e E · volta à vila (E2 → X6)
  const vA = t < W1 + .05, vE = t > E2 - 1.05 && t < X6 + .7;
  if (vA || vE) { const op = vE ? sm(pr(t, E2 - 1.0, .7)) * (1 - sm(pr(t, X6 - .2, .8))) : 1;
    L.push(<AbsoluteFill key="v" style={{ opacity: op }}><SkyBG /><Canvas3D><VillageScene t={t} m={m} /></Canvas3D>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,8,18,.55) 0%, rgba(5,8,18,0) 42%)' }} />
      <Line t={t} words={sel('n1', 0, 1)} y={285} size={96} t1={cue('n1', 'durante') + 1.6} />
      <Line t={t} words={sel('n1', 9, 16)} y={250} size={68} gold={[1, 2, 3]} t1={W1 - 1.1} />
      <Line t={t} words={sel('n5', 10, 19)} y={250} size={62} gold={[5, 6, 7, 8]} t1={X6 + .1} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.45) 100%)' }} /></AbsoluteFill>); }
  // janela → clipe do atendimento
  if (t > W1 - 1.5 && t < W1 + .05) { const e = eio(pr(t, W1 - 1.0, 1.0)), r = winRect(t), R = r.map((v, i) => lerp(v, [0, 0, 1920, 1080][i], e));
    L.push(<div key="wz" style={{ position: 'absolute', inset: 0 }}><div style={{ position: 'absolute', left: R[0], top: R[1], width: R[2], height: R[3], overflow: 'hidden', opacity: sm(pr(t, W1 - 1.45, .5)), boxShadow: `0 0 ${60 * (1 - e)}px rgba(255,200,120,.8)` }}>
      <Clip t={t} src="v5_consultora" a={W1 - 1.5} b={B2} from={.2} rect={[0, 0, R[2], R[3]]} />
      <div style={{ position: 'absolute', inset: 0, background: `rgba(255,190,110,${.65 * (1 - e)})`, mixBlendMode: 'screen' }} /></div></div>); }
  // B · atendimento, detalhe, conforto
  L.push(<Clip key="b1" t={t} src="v5_consultora" a={W1} b={B2 + .5} from={.2 + 1.5} z0={1.0} z1={1.07} />);
  L.push(<Clip key="b2" t={t} src="v6_embrulho" a={B2} b={B3 + .5} from={1.0} op={sm(pr(t, B2, .5))} z0={1.04} z1={1.1} />);
  L.push(<Clip key="b3" t={t} src="v3_sofa" a={B3} b={X3 + .4} from={.6} op={sm(pr(t, B3, .5))} z0={1.03} z1={1.12} />);
  // C · enfeites e título
  if (t > X3 - .3 && t < X4 + .9) { const op = sm(pr(t, X3 - .1, .5));
    L.push(<AbsoluteFill key="c" style={{ opacity: op }}><NavyBG t={t} /><Bokeh t={t} n={30} seed={9} op={.9} /><Canvas3D><OrnScene t={t} m={m} /></Canvas3D>
      <Line t={t} words={sel('n3', 0, 2)} y={335} size={46} weight={600} t1={X4 - .6} />
      <Line t={t} words={sel('n3', 2, 6)} y={405} size={46} weight={600} t1={X4 - .6} />
      <Line t={t} words={sel('n3', 6, 10)} y={470} size={128} gold={[0, 1, 2, 3]} t1={X4 - .5} dur={.9} /></AbsoluteFill>); }
  // ícone abre para o abraço
  if (t > X4 - .85 && t < X4 + .15) { const p = pr(t, X4 - .85, .95), W = 40 * Math.pow(120, ei(p) * .7 + p * .3);
    L.push(<AbsoluteFill key="iw" style={maskStyle(W, 560)}><Clip t={t} src="c2_abraco" a={X4 - .85} b={X4 + .2} from={0} z0={1.15} z1={1.08} /></AbsoluteFill>);
    L.push(<AbsoluteFill key="iwg" style={{ ...maskStyle(W * 1.08, 560), background: 'linear-gradient(180deg,#FFFBF0,#FFE1A8)', opacity: .9 * (1 - p) * sm(pr(t, X4 - .85, .2)), filter: 'blur(10px)', mixBlendMode: 'screen' }} />); }
  // D · abraço e ceia
  L.push(<Clip key="d1" t={t} src="c2_abraco" a={X4 + .1} b={D2 + .6} from={1.05} rate={.8} z0={1.08} z1={1.14} />);
  L.push(<Clip key="d2" t={t} src="c3_ceia" a={D2} b={X5 + .6} from={0} rate={.85} op={sm(pr(t, D2, .6))} z0={1.02} z1={1.1} ox={-50} />);
  // E · a janela da casa e de volta à vila
  const eRect = t > E2 - 1.05 ? (() => { const e = eio(pr(t, E2 - 1.0, 1.0)), r = winRect(Math.max(t, E2)); return r.map((v, i) => lerp([0, 0, 1920, 1080][i], v, e)); })() : null;
  if (t > X5 - .05 && t < E2 + 2.2) { const inWin = t > E2 - 1.05, gl = sm(pr(t, E2 + .3, 1.3));
    L.push(<Clip key="e1" t={t} src="c1_janela" a={X5} b={E2 + 2.2} from={0} rate={.9} op={sm(pr(t, X5, .6)) * (1 - gl)} z0={1.02} z1={1.12} rect={inWin ? eRect : null}
      style={inWin ? { boxShadow: `0 0 ${40 * pr(t, E2 - 1, 1)}px rgba(255,200,120,.9)` } : null} />);
    if (inWin) L.push(<div key="e1g" style={{ position: 'absolute', left: eRect[0], top: eRect[1], width: eRect[2], height: eRect[3], background: `rgba(255,200,125,${.18 * pr(t, E2 - .6, .6) + .55 * gl})`, mixBlendMode: 'screen' }} />); }
  // F · sono e lembranças
  if (t > X6 - .8 && t < X7 + .9) { const op = sm(pr(t, X6 - .6, .8)), pk = eio(pr(t, F2, 1.1)), out = ei(pr(t, X7 - .5, 1.2));
    const w = lerp(1920, 560, pk), hh = w * 9 / 16, cx = lerp(960, 950, pk), cy = lerp(540, 515, pk);
    L.push(<AbsoluteFill key="f" style={{ opacity: op }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 90% 85% at 50% 45%, #2A2018 0%, #140F0C 60%, #080606 100%)', opacity: pk }} /><Bokeh t={t} n={34} seed={21} op={pk} warm={1} />
      {POL.map(([img, x, y, rot, pw, t0], i) => <Polaroid key={i} x={x} y={y} w={pw} rot={rot} k={pr(t, t0, .9)} out={out}><Img src={staticFile(`img/${img}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'sepia(.12) contrast(1.03)' }} /></Polaroid>)}
      <div style={{ position: 'absolute', left: cx - w / 2 - 14 * pk, top: cy - hh / 2 - 14 * pk, width: w + 28 * pk, height: hh + 84 * pk, background: pk > .01 ? '#FBF7F0' : 'transparent', padding: `${14 * pk}px ${14 * pk}px ${70 * pk}px`, boxSizing: 'border-box', borderRadius: 6 * pk,
        transform: `rotate(${-3 * pk}deg) scale(${1 + out * .3})`, boxShadow: `0 40px 90px rgba(0,0,0,${.6 * pk})`, opacity: 1 - out, filter: `blur(${out * 10}px)` }}>
        <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}><Clip t={t} src="c4_sono" a={X6 - .8} b={X7 + .9} from={0} rate={.78} rect={[0, 0, '100%', '100%']} z0={1.04} z1={1.12} /></div></div>
      {pk < .99 && <Grade warm={.12 * (1 - pk)} />}
      <Line t={t} words={sel('n6', 9, 15)} y={858} size={44} gold={[4, 5]} t1={X7 - .2} /></AbsoluteFill>); }
  // G, H, I · ícone 3D, Feliz Natal, assinatura
  if (t > X7 - .6) { const op = sm(pr(t, X7 - .6, 1.1));
    L.push(<AbsoluteFill key="g" style={{ opacity: op }}><NavyBG t={t} /><Bokeh t={t} n={36} seed={33} op={.8} />
      <div style={{ position: 'absolute', left: 960 - 520, top: 300 - 520, width: 1040, height: 1040, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,214,150,.35), rgba(255,160,110,.08) 50%, rgba(0,0,0,0))', opacity: eo(pr(t, X7, 1.5)) * (.85 + .15 * Math.sin(t * 1.2)) }} />
      <Canvas3D><IconScene t={t} m={m} /></Canvas3D>
      <Line t={t} words={sel('n7', 0, 11)} y={610} size={44} weight={600} t1={X8 + .2} />
      <Line t={t} words={sel('n7', 11, 21)} y={675} size={44} weight={600} gold={[7, 8, 9]} t1={X8 + .2} />
      <Line t={t} words={sel('n8', 0, 2)} y={560} size={170} gold={[0, 1]} t1={X9 + .1} dur={1.0} />
      <Line t={t} words={sel('n8', 2, 7)} y={770} size={52} weight={600} t1={X9 + .1} />
      <Line t={t} words={sel('n9', 0, 2)} y={600} size={60} weight={600} />
      {t > X9 && (() => { const k = eo5(pr(t, cue('n9', 'Zissou') - .1, 1.4)), sw = -30 + 160 * eio(pr(t, cue('n9', 'Zissou') + .5, 1.6));
        return <div style={{ position: 'absolute', left: 960 - 260, top: 700 + 24 * (1 - k), width: 520, height: 159, opacity: k, filter: `blur(${(1 - k) * 8}px)` }}>
          <Img src={staticFile('logo.png')} style={{ width: 520, height: 159 }} />
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: `linear-gradient(105deg, rgba(255,255,255,0) ${sw - 12}%, rgba(255,226,170,.95) ${sw}%, rgba(255,255,255,0) ${sw + 12}%)` }} /></div>; })()}
    </AbsoluteFill>); }
  // luzes de passagem
  const leak = Math.max(flash(X3, .35) * .95, flash(W1 - .1, .25) * .5, flash(E2 + .9, .5) * .45, flash(X6 - .2, .45) * .6, flash(X7 - .1, .5) * .7);
  return <AbsoluteFill style={{ background: '#000' }}>
    {L}
    <Leak k={leak} />
    <Leak k={flash(X8 + .05, .3) * .95} y={380} c="255,205,140" s={.8} />
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .06, overflow: 'hidden' }}>
      <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>
    {/* faixas de cinema e legendas */}
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: BAR * barK, background: '#000' }} />
    <div style={{ position: 'absolute', left: 0, top: 1080 - BAR * barK, width: 1920, height: BAR * barK, background: '#000' }} />
    {[['n1', 1, 9], ['n2'], ['n4'], ['n5', 0, 10], ['n6', 0, 9]].map(([k, a, b]) => <Caption key={k} t={t} k={k} i0={a} i1={b} barK={barK} />)}
    <AbsoluteFill style={{ background: '#000', opacity: 1 - sm(pr(t, 0, 1.6)) + sm(pr(t, D - 1.8, 1.7)) }} />
    {!mudo && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;
