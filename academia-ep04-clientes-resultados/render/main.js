// Zissou World Academy · Portal do Vendedor · EP. 04 — Clientes e resultados. 1920x1080, cinematográfico: vídeo real + mockups + 3D.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 1920, H = 1080;
const C = { coral: '#E4796F', coralL: '#FBE9E6', ink: '#141B26', slate: '#5A7196', navy: '#293C4D', gray: '#C9CDD3', grayL: '#EEF0F2' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const out = document.getElementById('out'), ctx = out.getContext('2d');
const tmp = document.getElementById('tmp'), tctx = tmp.getContext('2d');
const glc = document.getElementById('gl');
const IMG = {};
let CUES, SC = [], TR = [], A = [];
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

// ---------- timeline helpers ----------
// word time inside a scene: Wd(scene, 'palavra', n)
function Wd(si, w, n = 1) {
  let k = 0; const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  for (const x of CUES.words) if (x.scene === si && norm(x.w) === norm(w) && ++k === n) return x.t;
  console.error('word not found', si, w, n); return SC[si].voStart;
}
const TRD = .85;
function camAt(t) {
  for (let i = 0; i < A.length; i++) {
    const s0 = i === 0 ? 0 : TR[i - 1] + TRD / 2, s1 = i === A.length - 1 ? 1e9 : TR[i] - TRD / 2;
    if (t <= s1) { const k = i === A.length - 1 ? pr(t, s0, 6) : pr(t, s0, s1 - s0); return { x: A[i].x + 36 * (k - .5), y: A[i].y, s: i }; }
    if (i < A.length - 1 && t < TR[i] + TRD / 2) {
      const k = eio(pr(t, s1, TRD));
      return { x: lerp(A[i].x + 18, A[i + 1].x - 18, k), y: lerp(A[i].y, A[i + 1].y, k), s: k < .5 ? i : i + 1, pan: k };
    }
  }
}
let CAM = { x: 960, y: 540 };

// ---------- 2D helpers ----------
function font(size, w = 700) { return `${w} ${size}px Zona`; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function tw(c, s, size, w = 700, ls = 0) { c.save(); c.font = font(size, w); c.letterSpacing = `${ls}px`; const m = c.measureText(s).width; c.restore(); return m; }
function txt(c, s, x, y, size, color, o = {}) {
  c.save(); c.font = font(size, o.w || 700); c.letterSpacing = `${o.ls || 0}px`;
  c.textAlign = o.al || 'left'; c.fillStyle = color; c.globalAlpha *= (o.a ?? 1);
  if (o.blur) c.filter = `blur(${o.blur}px)`;
  let sx = 1; if (o.mw) { const m = c.measureText(s).width; if (m > o.mw) sx = o.mw / m; }
  if (sx !== 1) { c.translate(x, y); c.scale(sx, 1); c.fillText(s, 0, 0); } else c.fillText(s, x, y);
  c.restore();
}
function ap(t, t0, d = .55) { const k = eo5(pr(t, t0, d)); return { a: clamp(k * 1.3), dy: (1 - k) * 30, blur: (1 - k) * 8, k }; }
// masked rise (Apple-like)
function rise(c, s, x, y, size, color, t, t0, o = {}) {
  const k = eo5(pr(t, t0, o.d || .65)); if (k <= 0) return;
  const ko = o.out ? eio(pr(t, o.out, .4)) : 0; if (ko >= 1) return;
  const w = tw(c, s, size, o.w || 700, o.ls || 0);
  const x0 = o.al === 'center' ? x - w / 2 : o.al === 'right' ? x - w : x;
  c.save(); c.beginPath(); c.rect(x0 - 20, y - size * 1.05, w + 40, size * 1.4); c.clip();
  txt(c, s, x, y + (1 - k) * size * 1.1 - ko * size * .4, size, color, { ...o, a: (o.a ?? 1) * clamp(k * 1.4) * (1 - ko), blur: (1 - k) * 3 + ko * 6 });
  c.restore();
}
function kicker(c, s, x, y, t, t0, o = {}) { const p = ap(t, t0, .6); txt(c, s, x, y + p.dy * .6, o.size || 26, o.color || C.coral, { ls: (o.size || 26) * .32, w: 700, a: p.a, blur: p.blur, al: o.al }); }
function card(c, x, y, w, h, o = {}) {
  c.save(); c.globalAlpha *= (o.a ?? 1);
  c.shadowColor = 'rgba(25,35,55,0.09)'; c.shadowBlur = 44; c.shadowOffsetY = 16;
  rr(c, x, y, w, h, o.r || 24); c.fillStyle = o.fill || '#fff'; c.fill(); c.restore();
}
function pill(c, s, x, y, size, bg, fg, k, o = {}) {
  if (k <= 0) return;
  const padX = size * .9, h = size * 2.2, w = tw(c, s, size, 700, o.ls || 0) + padX * 2;
  const px = o.al === 'center' ? x - w / 2 : x;
  c.save(); c.globalAlpha *= clamp(k * 1.5); const sc = .7 + .3 * backO(k);
  c.translate(px + w / 2, y + h / 2); c.scale(sc, sc); c.translate(-w / 2, -h / 2);
  if (o.shadow) { c.shadowColor = 'rgba(25,35,55,0.14)'; c.shadowBlur = 24; c.shadowOffsetY = 8; }
  rr(c, 0, 0, w, h, h / 2); c.fillStyle = bg; c.fill(); c.shadowColor = 'transparent';
  txt(c, s, w / 2, h / 2 + size * .36, size, fg, { al: 'center', ls: o.ls || 0 });
  c.restore();
}
// rolling number: value, decimals, prefix/suffix
function num(c, value, k, x, y, size, color, o = {}) {
  if (k <= 0) return;
  const e = o.static ? 1 : eo(k), v = value * e, dec = o.dec || 0;
  let s = dec ? v.toFixed(dec).replace('.', ',') : Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (k >= 1) s = dec ? value.toFixed(dec).replace('.', ',') : Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const full = (o.pre || '') + s + (o.suf || '');
  const p = clamp(k * 4);
  txt(c, full, x, y + (1 - eo5(p)) * 24, size, color, { al: o.al, a: p, blur: (1 - p) * 6, ls: o.ls ?? -size * .02 });
}
function hbar(c, x, y, wMax, h, frac, k, color, track = true) {
  if (track) { rr(c, x, y, wMax, h, h / 2); c.fillStyle = C.grayL; c.fill(); }
  const w = Math.max(h, wMax * frac * eo(k)); if (k <= 0) return;
  rr(c, x, y, w, h, h / 2); c.fillStyle = color; c.fill();
}
function check(c, x, y, s, k, color = C.coral) {
  if (k <= 0) return;
  c.save(); c.globalAlpha *= clamp(k * 2);
  const sc = .6 + .4 * backO(k); c.translate(x, y); c.scale(sc, sc);
  c.beginPath(); c.arc(0, 0, s / 2, 0, Math.PI * 2); c.fillStyle = color; c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = s * .12; c.lineCap = 'round'; c.lineJoin = 'round';
  const p = eo(pr(k, .3, .7));
  c.beginPath(); c.moveTo(-s * .2, 0); const m = [-s * .05, s * .15], e = [s * .22, -s * .15];
  if (p < .4) { c.lineTo(lerp(-s * .2, m[0], p / .4), lerp(0, m[1], p / .4)); }
  else { c.lineTo(m[0], m[1]); c.lineTo(lerp(m[0], e[0], (p - .4) / .6), lerp(m[1], e[1], (p - .4) / .6)); }
  c.stroke(); c.restore();
}
function person(c, x, y, s, color, k) {
  if (k <= 0) return;
  c.save(); c.globalAlpha *= clamp(k * 1.5); const sc = .6 + .4 * backO(k); c.translate(x, y); c.scale(sc, sc);
  c.fillStyle = color; c.beginPath(); c.arc(0, -s * .62, s * .26, 0, Math.PI * 2); c.fill();
  rr(c, -s * .38, -s * .28, s * .76, s * .62, [s * .38, s * .38, s * .1, s * .1]); c.fill(); c.restore();
}

// ---------- background ----------
function blob(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function drawBG(c, t) {
  c.fillStyle = '#F4F3F0'; c.fillRect(0, 0, W, H);
  blob(c, -60 + 40 * Math.sin(t * .15), -80, 900, '240,200,188', .5);
  blob(c, 1700 + 120 * Math.cos(t * .12), 1080, 900, '214,224,236', .55);
  blob(c, 1000, 540, 700, '255,255,255', .5);
}

// ---------- THREE ----------
const renderer = new THREE.WebGLRenderer({ canvas: glc, alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0, 0);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 1.0;
const D = 20;
const camera = new THREE.PerspectiveCamera(2 * Math.atan(5.4 / D) * 180 / Math.PI, W / H, .5, 200);
const key = new THREE.DirectionalLight(0xffffff, 1.8); key.castShadow = false; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.bias = -.0005;
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 });
scene.add(key); scene.add(key.target);
scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e2dc, .8));
const rim = new THREE.DirectionalLight(0xFFB9AC, 2.2); rim.position.set(-7, 5, -9); scene.add(rim);   // warm coral rim from behind
const rim2 = new THREE.DirectionalLight(0xCFE0FF, .9); rim2.position.set(8, -3, -6); scene.add(rim2);
const toU = px => px / 100;
function scenePos(i, sx, sy, z = 0) { return V(toU(A[i].x + sx - 960), -toU(A[i].y + sy - 540), z); }
const M = {
  white: new THREE.MeshPhysicalMaterial({ color: 0xfbf8f5, roughness: .28, clearcoat: .9, clearcoatRoughness: .12, sheen: .4, sheenColor: 0xffe6dc }),
  coral: new THREE.MeshPhysicalMaterial({ color: 0xE4796F, roughness: .3, clearcoat: 1, clearcoatRoughness: .08, sheen: .3, sheenColor: 0xffc9bd }),
  navy: new THREE.MeshPhysicalMaterial({ color: 0x22344A, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }),
  slate: new THREE.MeshPhysicalMaterial({ color: 0x5A7196, roughness: .3, clearcoat: .8, clearcoatRoughness: .12 }),
  shadow: new THREE.ShadowMaterial({ opacity: .16 }),
};
const sh = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); return g; };
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
function ext(shape, depth, bev, segs = 5) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: segs, curveSegments: 24 }); g.center(); return g; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function mBubbles() {
  const g = new THREE.Group();
  const bubble = (w, h, mat) => {
    const s = new THREE.Shape(); const r = h * .42;
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r * .3); s.lineTo(-w / 2 - r * .55, -h / 2 - r * .45); s.lineTo(-w / 2 + r * .6, -h / 2); s.closePath();
    return new THREE.Mesh(ext(s, .3, .12, 6), mat);
  };
  const b1 = bubble(2.5, 1.45, M.coral); b1.position.set(.35, -.35, .3); g.add(b1);
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(.13, 24, 16), M.white, .35 + (i - 1) * .48, -.35, .58));
  const b2 = bubble(2.0, 1.2, M.white); b2.position.set(-.55, 1.05, -.25); b2.rotation.y = Math.PI; g.add(b2);
  for (let i = 0; i < 2; i++) g.add(mesh(new RoundedBoxGeometry(i ? .85 : 1.3, .14, .05, 2, .03), M.slate, -.55 - (i ? .23 : 0), 1.2 - i * .3, .02));
  return sh(g);
}
function mQuote() {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(2.0, 2.6, .16, 4, .07), M.white));
  g.add(mesh(new RoundedBoxGeometry(2.0, .5, .17, 4, .07), M.coral, 0, 1.05, .01));
  [[.9, .45], [1.3, .1], [1.1, -.25], [.7, -.6]].forEach(([w, y], i) => g.add(mesh(new RoundedBoxGeometry(w, .12, .04, 2, .03), i ? M.slate : M.navy, -.95 + w / 2 + .25, y, .1)));
  const badge = new THREE.Group(); badge.position.set(.78, -1.08, .3);
  badge.add(mesh(new THREE.CylinderGeometry(.48, .48, .18, 48).rotateX(Math.PI / 2), M.coral));
  const ck = new THREE.Shape(); ck.moveTo(-.2, .02); ck.lineTo(-.06, -.14); ck.lineTo(.22, .16); ck.lineTo(.17, .21); ck.lineTo(-.06, -.03); ck.lineTo(-.15, .07); ck.closePath();
  badge.add(mesh(ext(ck, .04, .02, 2), M.white, .01, 0, .12)); g.add(badge);
  // link chain
  const ring = (x, y) => { const m = mesh(new THREE.TorusGeometry(.2, .065, 16, 40), M.navy, x, y, .25); m.scale.set(1.5, 1, 1); m.rotation.z = .7; return m; };
  g.add(ring(-.62, -1.1)); g.add(ring(-.3, -.82));
  g.userData.badge = badge;
  return sh(g);
}
function mStore() {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fb3d1, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05 });
  g.add(mesh(new RoundedBoxGeometry(3.0, 2.2, 1.6, 4, .06), M.white, 0, 0, 0));                 // body
  g.add(mesh(new RoundedBoxGeometry(3.25, .2, 1.85, 3, .07), M.white, 0, 1.2, 0));              // roof cornice
  g.add(mesh(new RoundedBoxGeometry(3.15, .12, 1.75, 3, .05), M.white, 0, -1.16, .05));         // base step
  // sign band: navy with white logo
  g.add(mesh(new RoundedBoxGeometry(2.3, .46, .08, 3, .04), M.navy, 0, .78, .82));
  const sign = canvasTex(1024, 220, x => { x.drawImage(IMG.logo, 232, 18, 560, 560 * IMG.logo.height / IMG.logo.width); });
  g.add(mesh(new THREE.PlaneGeometry(2.0, .43), new THREE.MeshBasicMaterial({ map: sign, transparent: true }), 0, .78, .87));
  // striped awning: slanted slats + rounded front edge
  const aw = new THREE.Group(); aw.position.set(0, .42, .82); aw.rotation.x = .55;
  for (let i = 0; i < 8; i++) aw.add(mesh(new RoundedBoxGeometry(.33, .06, .62, 2, .025), i % 2 ? M.white : M.coral, -1.155 + i * .33, 0, .31));
  for (let i = 0; i < 8; i++) { const sc = mesh(new THREE.CylinderGeometry(.165, .165, .07, 24, 1, false, 0, Math.PI), i % 2 ? M.white : M.coral, -1.155 + i * .33, 0, .62); sc.rotation.set(Math.PI / 2, 0, Math.PI / 2); sc.rotation.set(0, 0, 0); sc.rotation.x = Math.PI / 2; sc.rotation.z = Math.PI; g.add(sc); aw.add(sc); }
  g.add(aw);
  // door (left) with frame and handle
  g.add(mesh(new RoundedBoxGeometry(.78, 1.25, .06, 3, .03), M.white, -.82, -.48, .81));
  g.add(mesh(new RoundedBoxGeometry(.66, 1.15, .06, 3, .03), M.navy, -.82, -.5, .84));
  g.add(mesh(new THREE.SphereGeometry(.05, 16, 12), M.coral, -.6, -.5, .9));
  // shop window (right)
  g.add(mesh(new RoundedBoxGeometry(1.42, .98, .06, 3, .03), M.white, .5, -.36, .81));
  g.add(mesh(new RoundedBoxGeometry(1.3, .86, .05, 3, .03), glass, .5, -.36, .84));
  g.add(mesh(new RoundedBoxGeometry(.04, .86, .06, 2, .015), M.white, .5, -.36, .86));
  // little mattress in the window
  g.add(mesh(new RoundedBoxGeometry(.9, .14, .3, 3, .05), M.white, .5, -.68, .75));
  g.add(mesh(new RoundedBoxGeometry(.9, .06, .3, 2, .02), M.coral, .5, -.58, .75));
  return sh(g);
}
function mBell() {
  const g = new THREE.Group();
  const prof = [[0, 1.1], [.12, 1.08], [.2, 1.0], [.42, .9], [.6, .62], [.68, .2], [.78, -.25], [1.0, -.55], [1.08, -.66], [1.02, -.72], [0, -.72]].map(p => new THREE.Vector2(p[0], p[1]));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), M.coral));
  g.add(mesh(new THREE.TorusGeometry(.16, .06, 16, 32), M.coral, 0, 1.18, 0));
  g.add(mesh(new THREE.SphereGeometry(.2, 32, 20), M.navy, 0, -.86, 0));
  const badge = new THREE.Group(); badge.position.set(.72, .72, .45);
  badge.add(mesh(new THREE.SphereGeometry(.34, 32, 20), M.navy));
  g.add(badge); g.userData.badge = badge;
  return sh(g);
}
function mTag() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-1.25, -.7); s.lineTo(.5, -.7); s.lineTo(1.2, 0); s.lineTo(.5, .7); s.lineTo(-1.25, .7); s.closePath();
  const hole = new THREE.Path(); hole.absarc(.68, 0, .16, 0, Math.PI * 2, true); s.holes.push(hole);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelThickness: .09, bevelSize: .09, bevelSegments: 6, curveSegments: 32 }), M.coral);
  body.position.z = -.08; g.add(body);
  const ring = mesh(new THREE.TorusGeometry(.2, .045, 16, 40), M.white, .68, 0, .2); g.add(ring);
  const lab = canvasTex(512, 512, x => { x.fillStyle = '#ffffff'; x.font = '700 340px Zona'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('%', 256, 285); });
  g.add(mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: lab, transparent: true }), -.38, 0, .19));
  const curve = new THREE.CatmullRomCurve3([V(.68, 0, .05), V(1.05, .25, .1), V(1.35, .75, 0), V(1.2, 1.25, -.1), V(.85, 1.45, -.15)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, .035, 12, false), M.navy));
  return sh(g);
}
function mQuotes() {
  const g = new THREE.Group();
  const q = () => { const s = new THREE.Shape(); s.absarc(0, 0, .42, 0, Math.PI * 2, false);
    const geo = ext(s, .3, .08, 5); const m = new THREE.Mesh(geo, M.coral);
    const t = new THREE.Shape(); t.moveTo(.1, -.1); t.quadraticCurveTo(.45, -.6, -.15, -1.0); t.quadraticCurveTo(.2, -.55, -.32, -.2); t.closePath();
    const tm = new THREE.Mesh(ext(t, .3, .06, 4), M.coral); tm.position.set(.12, -.45, 0);
    const gg = new THREE.Group(); gg.add(m); gg.add(tm); return gg; };
  const a = q(); a.position.set(-.6, .25, 0); const b = q(); b.position.set(.6, .25, 0); g.add(a); g.add(b);
  return sh(g);
}
function mWatch() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.25, 1.25, .38, 64).rotateX(Math.PI / 2), M.white));
  g.add(mesh(new THREE.TorusGeometry(1.25, .13, 20, 72), M.coral));
  g.add(mesh(new THREE.CylinderGeometry(.16, .16, .32, 24), M.coral, 0, 1.52, 0));
  g.add(mesh(new RoundedBoxGeometry(.5, .16, .2, 2, .06), M.coral, 0, 1.72, 0));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(mesh(new RoundedBoxGeometry(.06, i % 3 ? .12 : .22, .03, 2, .015), M.slate, Math.sin(a) * .98, Math.cos(a) * .98, .2)).rotation.z = -a; }
  const hand = new THREE.Group(); hand.position.z = .23; hand.add(mesh(new RoundedBoxGeometry(.09, .82, .04, 2, .02), M.navy, 0, .36, 0)); g.add(hand);
  g.add(mesh(new THREE.CylinderGeometry(.1, .1, .1, 24).rotateX(Math.PI / 2), M.coral, 0, 0, .26));
  g.userData.hand = hand;
  return sh(g);
}
function mIcon(pts) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.Group(); g.add(new THREE.Mesh(ext(s, .3, .07, 6), M.coral)); return sh(g);
}

// ---------- extra 3D models ----------
function mFunnel() {
  const g = new THREE.Group();
  const prof = [[0, -1.2], [.22, -1.2], [.24, -1.15], [.24, -.25], [1.15, .75], [1.25, .95], [1.28, 1.05], [1.2, 1.1], [1.08, .98], [.12, -.18], [0, -.18]].map(p => new THREE.Vector2(p[0], p[1]));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 72), M.coral));
  g.add(mesh(new THREE.TorusGeometry(1.2, .07, 16, 72).rotateX(Math.PI / 2), M.white, 0, 1.03, 0));
  g.userData.balls = [];
  for (let i = 0; i < 3; i++) { const b = mesh(new THREE.SphereGeometry(.17, 24, 16), i === 1 ? M.navy : M.white, -.45 + i * .45, 1.55, 0); g.add(b); g.userData.balls.push(b); }
  return sh(g);
}
function mShield() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(0, 1.25); s.bezierCurveTo(.5, 1.0, .95, .98, 1.1, .95); s.bezierCurveTo(1.1, .1, .9, -.75, 0, -1.3); s.bezierCurveTo(-.9, -.75, -1.1, .1, -1.1, .95); s.bezierCurveTo(-.95, .98, -.5, 1.0, 0, 1.25);
  g.add(new THREE.Mesh(ext(s, .32, .12, 6), M.navy));
  const ck = new THREE.Shape(); ck.moveTo(-.45, .02); ck.lineTo(-.12, -.32); ck.lineTo(.5, .32); ck.lineTo(.38, .44); ck.lineTo(-.12, -.07); ck.lineTo(-.33, .15); ck.closePath();
  const ckm = mesh(ext(ck, .1, .05, 3), M.coral, 0, -.02, .32); g.add(ckm); g.userData.check = ckm;
  return sh(g);
}
function mTrend() {
  const g = new THREE.Group();
  g.userData.bars = [];
  [.6, 1.0, 1.5].forEach((h, i) => { const b = mesh(new RoundedBoxGeometry(.42, h, .42, 3, .07), M.white, -.7 + i * .62, 0, 0); b.geometry.translate(0, h / 2, 0); b.position.y = -1.0; g.add(b); g.userData.bars.push(b); });
  const s = new THREE.Shape(); s.moveTo(-1.2, -.35); s.lineTo(-.35, .35); s.lineTo(.05, -.02); s.lineTo(.75, .65); s.lineTo(.55, .82); s.lineTo(1.25, .95); s.lineTo(1.1, .25); s.lineTo(.92, .45); s.lineTo(.05, -.38); s.lineTo(-.35, -.02); s.lineTo(-1.05, -.55); s.closePath();
  const ar = mesh(ext(s, .16, .05, 3), M.coral, 0, .3, .35); g.add(ar); g.userData.arrow = ar;
  return sh(g);
}

function mCalendar() {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(2.2, 2.3, .34, 4, .1), M.white));
  g.add(mesh(new RoundedBoxGeometry(2.2, .62, .36, 4, .1), M.coral, 0, .84, .01));
  for (const x of [-.55, .55]) { const r = mesh(new THREE.TorusGeometry(.16, .05, 14, 32), M.navy, x, 1.17, 0); g.add(r); }
  const tex = canvasTex(512, 512, x => { x.fillStyle = '#ffffff'; x.font = '700 70px Zona'; x.textAlign = 'center'; x.fillText('DEZ', 256, 100); x.fillStyle = '#141B26'; x.font = '700 250px Zona'; x.fillText('12', 256, 400); });
  g.add(mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshBasicMaterial({ map: tex, transparent: true }), 0, 0, .18));
  return sh(g);
}
function mTruck() {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(2.3, 1.35, 1.3, 4, .1), M.white, -.45, .2, 0));
  g.add(mesh(new RoundedBoxGeometry(2.32, .16, 1.32, 2, .05), M.coral, -.45, -.05, 0));
  g.add(mesh(new RoundedBoxGeometry(1.05, 1.0, 1.25, 4, .14), M.coral, 1.25, .02, 0));
  g.add(mesh(new RoundedBoxGeometry(.5, .42, 1.27, 3, .06), M.slate, 1.5, .25, 0));
  g.userData.wheels = [];
  for (const [x, z] of [[-1.15, .62], [.0, .62], [1.25, .62], [-1.15, -.62], [0, -.62], [1.25, -.62]]) { const w = mesh(new THREE.CylinderGeometry(.27, .27, .2, 28).rotateX(Math.PI / 2), M.navy, x, -.55, z); g.add(w); g.userData.wheels.push(w); }
  const sign = canvasTex(1024, 300, x => { x.drawImage(IMG.logo, 162, 40, 700, 700 * IMG.logo.height / IMG.logo.width); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#293C4D'; x.fillRect(0, 0, 1024, 300); });
  g.add(mesh(new THREE.PlaneGeometry(1.5, .44), new THREE.MeshBasicMaterial({ map: sign, transparent: true }), -.45, .35, .66));
  return sh(g);
}
function mHouse() {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(1.8, 1.3, 1.4, 4, .06), M.white, 0, -.2, 0));
  const r = new THREE.Shape(); r.moveTo(-1.1, 0); r.lineTo(1.1, 0); r.lineTo(0, .85); r.closePath();
  const roof = mesh(ext(r, 1.5, .05, 3), M.coral, 0, .85, 0); g.add(roof);
  g.add(mesh(new RoundedBoxGeometry(.42, .7, .06, 3, .03), M.navy, -.4, -.5, .72));
  g.add(mesh(new RoundedBoxGeometry(.5, .4, .06, 3, .03), M.slate, .38, -.1, .72));
  const prof = [[0, .8], [.06, .8], [.32, -.3], [.42, -.3], [.42, -.36], [0, -.36]].map(p => new THREE.Vector2(p[0], p[1]));
  const cone = new THREE.Group(); cone.position.set(1.35, -.5, .5);
  cone.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 40), M.coral)); cone.add(mesh(new THREE.CylinderGeometry(.2, .24, .14, 40), M.white, 0, .28, 0)); cone.scale.setScalar(.65); g.add(cone);
  return sh(g);
}

function mRobot() {
  const g = new THREE.Group();
  const head = mesh(new RoundedBoxGeometry(2.2, 1.7, 1.4, 6, .45), M.white, 0, .35, 0); g.add(head);
  const face = mesh(new RoundedBoxGeometry(1.75, 1.15, .1, 5, .3), M.navy, 0, .35, .68); g.add(face);
  const eyes = []; for (const x of [-.4, .4]) { const e = mesh(new THREE.CapsuleGeometry(.12, .16, 8, 16), new THREE.MeshBasicMaterial({ color: 0x8CF0D2 }), x, .42, .75); g.add(e); eyes.push(e); }
  const smile = mesh(new THREE.TorusGeometry(.22, .045, 10, 32, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8CF0D2 }), 0, .14, .75); smile.rotation.z = Math.PI; g.add(smile);
  g.add(mesh(new THREE.CylinderGeometry(.05, .05, .45, 16), M.navy, 0, 1.4, 0)); g.add(mesh(new THREE.SphereGeometry(.16, 24, 16), M.coral, 0, 1.68, 0));
  for (const x of [-1.18, 1.18]) g.add(mesh(new THREE.CylinderGeometry(.22, .22, .2, 24).rotateZ(Math.PI / 2), M.coral, x, .35, 0));
  const body = mesh(new RoundedBoxGeometry(1.5, .75, 1.0, 5, .3), M.white, 0, -.95, 0); g.add(body);
  g.add(mesh(new RoundedBoxGeometry(.5, .22, .06, 3, .06), M.coral, 0, -.9, .52));
  g.userData.eyes = eyes;
  return sh(g);
}
function mBox() {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(2.0, 1.5, 1.6, 4, .08), new THREE.MeshPhysicalMaterial({ color: 0xE9C9A3, roughness: .7 }), 0, -.1, 0));
  g.add(mesh(new RoundedBoxGeometry(.36, 1.52, 1.62, 2, .04), M.coral, 0, -.1, 0));
  const lbl = canvasTex(512, 300, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 300); x.drawImage(IMG.logo, 96, 40, 320, 320 * IMG.logo.height / IMG.logo.width); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#293C4D'; x.fillRect(0, 0, 512, 300); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#141B26'; for (let i = 0; i < 4; i++) x.fillRect(80, 190 + i * 22, i % 2 ? 260 : 350, 10); });
  g.add(mesh(new THREE.PlaneGeometry(.8, .48), new THREE.MeshBasicMaterial({ map: lbl }), .55, -.25, .815));
  return sh(g);
}
function mTrophy() {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.position.y = -.85; g.add(inner);
  const prof = [[0, .5], [.35, .55], [.7, .85], [.88, 1.3], [.92, 1.78], [.84, 1.78], [.8, 1.33], [.62, .95], [.3, .7], [0, .68]].map(p => new THREE.Vector2(p[0], p[1]));
  inner.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 72), M.coral));
  inner.add(mesh(new THREE.CylinderGeometry(.12, .16, .55, 32), M.coral, 0, .25, 0));
  for (const x of [-.98, .98]) inner.add(mesh(new THREE.TorusGeometry(.3, .07, 16, 40), M.coral, x, 1.35, 0));
  inner.add(mesh(new RoundedBoxGeometry(1.3, .34, .9, 3, .07), M.navy, 0, -.15, 0));
  inner.add(mesh(new RoundedBoxGeometry(.8, .14, .06, 2, .03), M.white, 0, -.15, .46));
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .13 : .3, a = Math.PI / 2 + i * Math.PI / 5; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath();
  inner.add(mesh(ext(st, .06, .03, 2), M.white, 0, 1.2, .84));
  return sh(g);
}

function mTarget() {
  const g = new THREE.Group(), rot = Math.PI / 2;
  [[1.3, M.white, 0], [1.0, M.coral, .07], [.68, M.white, .14], [.36, M.coral, .21]].forEach(([r, m, z]) => g.add(mesh(new THREE.CylinderGeometry(r, r, .3, 72).rotateX(rot), m, 0, 0, z)));
  const dart = new THREE.Group(); dart.position.set(.05, .05, .4); dart.rotation.set(-.5, .55, 0);
  dart.add(mesh(new THREE.CylinderGeometry(.05, .05, 1.5, 16).rotateX(rot), M.navy, 0, 0, .75));
  dart.add(mesh(new THREE.ConeGeometry(.09, .3, 16).rotateX(-rot), M.navy, 0, 0, -.05));
  for (let i = 0; i < 3; i++) { const f = mesh(new RoundedBoxGeometry(.04, .34, .42, 2, .015), M.coral, 0, 0, 1.38); f.rotation.z = i * Math.PI * 2 / 3; f.geometry.translate(0, .17, 0); dart.add(f); }
  g.add(dart); return sh(g);
}
function mPlus() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.15, 1.15, .42, 72).rotateX(Math.PI / 2), M.navy));
  g.add(mesh(new THREE.TorusGeometry(1.15, .1, 20, 72), M.coral));
  g.add(mesh(new RoundedBoxGeometry(1.1, .28, .2, 3, .1), M.white, 0, 0, .27));
  g.add(mesh(new RoundedBoxGeometry(.28, 1.1, .2, 3, .1), M.white, 0, 0, .27));
  g.add(mesh(new RoundedBoxGeometry(1.1, .28, .2, 3, .1), M.white, 0, 0, -.27)); g.add(mesh(new RoundedBoxGeometry(.28, 1.1, .2, 3, .1), M.white, 0, 0, -.27));
  return sh(g);
}
function mPerson() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(.55, 48, 32), M.white, -.2, .62, 0));
  const prof = [[0, -1.05], [1.0, -1.05], [1.05, -.95], [1.0, -.55], [.82, -.18], [.5, 0], [0, .02]].map(p => new THREE.Vector2(p[0], p[1]));
  g.add(mesh(new THREE.LatheGeometry(prof, 64), M.white, -.2, 0, 0));
  const lens = new THREE.Group(); lens.position.set(.75, -.35, .65); lens.rotation.z = -.6;
  lens.add(mesh(new THREE.TorusGeometry(.42, .11, 20, 56), M.coral));
  lens.add(mesh(new THREE.CircleGeometry(.36, 48), new THREE.MeshPhysicalMaterial({ color: 0xd8e6ff, roughness: .05, transmission: .6, transparent: true, opacity: .55, clearcoat: 1 }), 0, 0, -.01));
  lens.add(mesh(new RoundedBoxGeometry(.2, .7, .2, 3, .08), M.navy, 0, -.82, 0));
  g.add(lens); return sh(g);
}

function mPillow() {   // soft pillow: rounded slab with puffy top, coral piping and label
  const g = new THREE.Group();
  const body = mesh(new RoundedBoxGeometry(2.7, .62, 1.75, 10, .3), M.white); g.add(body);
  const top = mesh(new THREE.SphereGeometry(1, 64, 32), M.white, 0, .12, 0); top.scale.set(1.25, .3, .78); g.add(top);
  g.add(mesh(new RoundedBoxGeometry(2.74, .05, 1.79, 4, .025), M.coral, 0, 0, 0));
  g.add(mesh(new RoundedBoxGeometry(.5, .22, .04, 2, .03), M.coral, .95, -.08, .9));
  g.rotation.set(.75, -.35, .08); const w = new THREE.Group(); w.add(g); return sh(w);
}
function mBolt() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.2, 1.2, .36, 72).rotateX(Math.PI / 2), M.navy));
  g.add(mesh(new THREE.TorusGeometry(1.2, .08, 16, 72), M.coral));
  const s = new THREE.Shape(); s.moveTo(.32, 1.0); s.lineTo(-.55, -.08); s.lineTo(-.04, -.08); s.lineTo(-.3, -1.0); s.lineTo(.6, .16); s.lineTo(.07, .16); s.closePath();
  g.add(mesh(ext(s, .2, .06, 4), M.coral, 0, 0, .3));
  return sh(g);
}
function mCard() {
  const g = new THREE.Group();
  const cd = new THREE.Group(); cd.rotation.z = .12;
  cd.add(mesh(new RoundedBoxGeometry(2.8, 1.8, .12, 4, .1), M.navy));
  cd.add(mesh(new RoundedBoxGeometry(2.8, .3, .13, 2, .05), M.coral, 0, .45, .005));
  cd.add(mesh(new RoundedBoxGeometry(.5, .38, .06, 2, .05), new THREE.MeshPhysicalMaterial({ color: 0xE8C27A, roughness: .25, metalness: .6, clearcoat: 1 }), -.85, -.1, .08));
  for (let i = 0; i < 4; i++) cd.add(mesh(new RoundedBoxGeometry(.38, .09, .03, 2, .02), M.white, -.85 + i * .48 + .55, -.55, .075));
  g.add(cd);
  const coin = new THREE.Group(); coin.position.set(1.05, -.7, .55);
  coin.add(mesh(new THREE.CylinderGeometry(.62, .62, .16, 64).rotateX(Math.PI / 2), M.coral));
  const tx = canvasTex(256, 256, x => { x.fillStyle = '#fff'; x.font = '700 112px Zona'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('R$', 128, 138); });
  coin.add(mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: tx, transparent: true }), 0, 0, .09));
  g.add(coin); return sh(g);
}
function mPlane() {
  const g = new THREE.Group();
  const N = [1.5, .15, 0], L = [-1.1, .15, 1.05], R = [-1.1, .15, -1.05], Cc = [-.6, .15, 0], K = [-.85, -.45, 0];
  const tri = (pts, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, mat); };
  const wm = M.white.clone(); wm.side = THREE.DoubleSide; const cm = M.coral.clone(); cm.side = THREE.DoubleSide;
  const nm = M.navy.clone(); nm.side = THREE.DoubleSide; g.add(tri([N, L, Cc], cm)); g.add(tri([N, Cc, R], cm)); g.add(tri([N, Cc, K], nm)); g.add(tri([N, K, Cc], nm));
  g.rotation.set(1.0, -.75, .25); const w = new THREE.Group(); w.add(g); return sh(w);
}

function uiIcon(c, kind, x, y, s, color) {
  c.save(); c.translate(x, y); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = s * .09; c.lineCap = 'round'; c.lineJoin = 'round';
  if (kind === 'doc') { rr(c, -s * .32, -s * .42, s * .64, s * .84, s * .1); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-s * .16, -s * .15 + i * s * .17); c.lineTo(s * .16, -s * .15 + i * s * .17); c.stroke(); } }
  if (kind === 'chat') { c.beginPath(); c.arc(0, -s * .04, s * .36, .6, Math.PI * 2 + .2); c.lineTo(-s * .28, s * .38); c.closePath(); c.stroke(); }
  if (kind === 'spark') { const st = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]; c.beginPath(); for (let i = 0; i < 8; i++) { const [px, py] = st(i % 2 ? s * .14 : s * .42, i * Math.PI / 4 - Math.PI / 2); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); c.fill(); }
  if (kind === 'clock') { c.beginPath(); c.arc(0, 0, s * .38, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(0, -s * .2); c.lineTo(0, 0); c.lineTo(s * .15, s * .1); c.stroke(); }
  if (kind === 'shield') { c.beginPath(); c.moveTo(0, -s * .42); c.lineTo(s * .34, -s * .28); c.quadraticCurveTo(s * .34, s * .22, 0, s * .44); c.quadraticCurveTo(-s * .34, s * .22, -s * .34, -s * .28); c.closePath(); c.stroke(); }
  c.restore();
}
function cursor(c, x, y, press) {
  c.save(); c.translate(x, y);
  if (press > 0 && press < 1) { c.globalAlpha = 1 - press; c.strokeStyle = C.coral; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 10 + 46 * eo(press), 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
  const s = 1 - .12 * Math.sin(Math.PI * clamp(press * 2));
  c.scale(s, s);
  c.shadowColor = 'rgba(0,0,0,0.25)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 40); c.lineTo(10, 30); c.lineTo(17, 46); c.lineTo(24, 43); c.lineTo(17, 27); c.lineTo(30, 27); c.closePath();
  c.fillStyle = '#fff'; c.fill(); c.shadowColor = 'transparent'; c.lineWidth = 3; c.strokeStyle = C.ink; c.stroke(); c.restore();
}
// cursor path: list of [t, x, y], clicks: times
function cursorAt(t, path) { if (t < path[0][0]) return null; for (let i = 0; i < path.length - 1; i++) if (t <= path[i + 1][0]) { const k = eio(pr(t, path[i][0], path[i + 1][0] - path[i][0])); return [lerp(path[i][1], path[i + 1][1], k), lerp(path[i][2], path[i + 1][2], k)]; } const e = path[path.length - 1]; return [e[1], e[2]]; }
function chip(c, label, count, x, y, k, o = {}) {
  if (k <= 0) return 0;
  const sz = o.size || 30, h = sz * 2.1, wl = tw(c, label, sz, 600), wc = tw(c, String(count), sz * .8, 700);
  const w = wl + wc + sz * 2.6;
  c.save(); c.globalAlpha *= clamp(k * 1.5); const sc = .7 + .3 * backO(k); c.translate(x + w / 2, y + h / 2); c.scale(sc, sc); c.translate(-w / 2, -h / 2);
  c.shadowColor = 'rgba(25,35,55,0.08)'; c.shadowBlur = 20; c.shadowOffsetY = 6;
  rr(c, 0, 0, w, h, h / 2); c.fillStyle = o.active ? C.navy : '#fff'; c.fill(); c.shadowColor = 'transparent';
  txt(c, label, sz * .9, h / 2 + sz * .36, sz, o.active ? '#fff' : C.ink, { w: 600 });
  rr(c, sz * 1.2 + wl, h / 2 - sz * .62, wc + sz * .9, sz * 1.24, sz * .62); c.fillStyle = o.active ? 'rgba(255,255,255,.18)' : C.coralL; c.fill();
  txt(c, String(count), sz * 1.65 + wl, h / 2 + sz * .3, sz * .8, o.active ? '#fff' : C.coral);
  c.restore();
  return w;
}
function checkbox(c, x, y, s, k) {
  rr(c, x, y, s, s, s * .28);
  if (k <= 0) { c.lineWidth = 3; c.strokeStyle = C.gray; c.stroke(); return; }
  c.fillStyle = C.navy; c.globalAlpha *= 1; c.fill();
  c.save(); c.strokeStyle = '#fff'; c.lineWidth = s * .13; c.lineCap = 'round'; c.lineJoin = 'round';
  const p = eo(k); c.beginPath(); c.moveTo(x + s * .25, y + s * .52);
  const m = [x + s * .43, y + s * .7], e = [x + s * .76, y + s * .32];
  if (p < .4) c.lineTo(lerp(x + s * .25, m[0], p / .4), lerp(y + s * .52, m[1], p / .4)); else { c.lineTo(m[0], m[1]); c.lineTo(lerp(m[0], e[0], (p - .4) / .6), lerp(m[1], e[1], (p - .4) / .6)); }
  c.stroke(); c.restore();
}
function button(c, label, x, y, w, h, k, o = {}) {
  if (k <= 0) return;
  c.save(); c.globalAlpha *= clamp(k * 1.5); const press = o.press || 0; const sc = (.85 + .15 * backO(k)) * (1 - .05 * Math.sin(Math.PI * clamp(press)));
  c.translate(x + w / 2, y + h / 2); c.scale(sc, sc); c.translate(-w / 2, -h / 2);
  c.shadowColor = 'rgba(20,27,38,0.22)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
  rr(c, 0, 0, w, h, h / 2); c.fillStyle = o.bg || C.ink; c.fill(); c.shadowColor = 'transparent';
  if (o.icon) uiIcon(c, o.icon, h * .62, h / 2, h * .5, '#fff');
  txt(c, label, o.icon ? h * 1.05 : w / 2, h / 2 + h * .17, h * .42, '#fff', { al: o.icon ? 'left' : 'center' });
  c.restore();
}

// ---------- scenes ----------

// ======================= ZISSOU WORLD ACADEMY · EP 01 =======================
const sp = (px, py, z = 0) => V(toU(px - W / 2), -toU(py - H / 2), z);
const ICONS = [];
function addIcon(model, x, y, scale, tIn, tOut, o = {}) { const grp = new THREE.Group(); grp.add(model); scene.add(grp); ICONS.push({ model, grp, x, y, scale, tIn, tOut, o }); }
let ZICON;
const HPOS = {};   // per-scene override [x, y, r]
function whiteIcon(pts) {   // premium hero logo: thick pearl-ceramic body, glossy coat, coral edge light from the rims
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const z = new THREE.Group();
  z.add(new THREE.Mesh(ext(s, .55, .14, 10), new THREE.MeshPhysicalMaterial({ color: 0xF4ECE6, roughness: .24, clearcoat: 1, clearcoatRoughness: .03, sheen: .5, sheenColor: 0xFF9F8C, sheenRoughness: .35, emissive: 0x3A1E1A, emissiveIntensity: .0, iridescence: .25, iridescenceIOR: 1.35 })));
  return sh(z);
}
function upd3D(t) {
  for (const ic of ICONS) {
    const vis = t > ic.tIn - .1 && t < ic.tOut + .6; ic.grp.visible = vis; ic.k = 0; if (!vis) continue;
    const kin = pr(t, ic.tIn, 1.0), kout = eio(pr(t, ic.tOut, .5)), k = backO(kin) * (1 - kout), lt = t - ic.tIn - 1;
    let ey = 0, ez = 0, sc = 1;
    if (ic.o.anim === 'spin' && lt > 0) ey = Math.PI * 2 * eio(pr((lt % 4) / 4, .6, .3));
    if (ic.o.anim === 'swing') ez = Math.sin(t * 2.2) * .18;
    if (ic.o.anim === 'beat' && lt > 0) sc = 1 + .1 * Math.pow(Math.max(0, Math.sin(t * 3.4)), 10);
    ic.grp.position.copy(sp(ic.x, ic.y, ic.o.z ?? 2)).add(V(0, Math.sin(t * 1.5 + ic.x) * .1 - (1 - eo(kin)) * 1.2 + kout * .7, 0));
    ic.t = t; ic.k = k; ic.grp.scale.setScalar(Math.max(.001, ic.scale * k * sc));
    ic.grp.rotation.set(.1 + Math.sin(t * .9) * .06, (ic.o.ry ?? .4) + Math.sin(t * .6 + ic.y) * .2 + (1 - eo(kin)) * Math.PI * 2 + ey + kout * 2, Math.sin(t * .8) * .04 + ez);
  }
}
function heroFX(c) {
  for (const ic of ICONS) { if (!ic.o.hero || !ic.grp.visible || !(ic.k > .01)) continue;
    const R = 125 * ic.o.r * clamp(ic.k), x = ic.x, y = ic.y + Math.sin(ic.t * 1.5 + ic.x) * 10;
    c.save();
    let g = c.createRadialGradient(x, y, 0, x, y, R * 1.9); g.addColorStop(0, 'rgba(240,140,125,.34)'); g.addColorStop(.45, 'rgba(240,150,135,.14)'); g.addColorStop(1, 'rgba(240,150,135,0)');
    c.fillStyle = g; c.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
    c.translate(x + R * .25, y + R * 1.02); c.scale(1, .2); g = c.createRadialGradient(0, 0, 0, 0, 0, R * .95); g.addColorStop(0, 'rgba(20,27,38,.30)'); g.addColorStop(1, 'rgba(20,27,38,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .95, 0, Math.PI * 2); c.fill();
    c.restore(); }
}
// ---------- b-roll frames ----------
const BR = { meta: {}, cache: new Map() };
async function brFrame(name, t, speed = 1) {
  const m = BR.meta[name]; const i = clamp(Math.floor(t * m.fps * speed), 0, m.n - 1) + 1, key = name + i;
  if (BR.cache.has(key)) return BR.cache.get(key);
  const img = await loadImg(`../out/fr/${name}/${String(i).padStart(4, '0')}.jpg`); if (BR.cache.size > 6) BR.cache.clear(); BR.cache.set(key, img); return img;
}
async function drawBroll(c, name, t, t0, o = {}) {
  const img = await brFrame(name, Math.max(0, t - t0), o.speed || 1); const z = 1.04 + .04 * pr(t, t0, o.dur || 8);
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.drawImage(img, -W / 2, -H / 2, W, H); c.restore();
  // cinematic grade + letterbox
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(20,12,10,.25)'); g.addColorStop(.6, 'rgba(20,12,10,0)'); g.addColorStop(1, 'rgba(20,12,10,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const lb = (o.letterbox ?? 1) * 92; c.fillStyle = '#0B0F16'; c.fillRect(0, 0, W, lb); c.fillRect(0, H - lb, W, lb);
}
// ---------- portal mockup on a tablet, with a camera that eases between focus points ----------
const VIEW = { x: 800, y: 150, w: 1000, h: 790 };       // right-hand stage
function camKey(t, keys) {   // keys: [[t, fx, fy, z], ...] in screenshot pixels
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (t <= b[0]) { const k = eio(pr(t, a[0], b[0] - a[0])); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; } }
  return keys[keys.length - 1].slice(1);
}
// returns a function that maps screenshot px -> canvas px for overlays
function tabletShot(c, img, t, keys, o = {}) {
  const V2 = o.view || VIEW, iw = img.width, ih = img.height;
  const bez = 26, tw0 = V2.w * .9, th0 = tw0 * ih / iw;
  const tx = V2.x + (V2.w - tw0) / 2, ty = V2.y + (V2.h - th0) / 2;
  const [fx, fy, z] = camKey(t, keys);
  const sx = tw0 / iw;                         // screenshot -> base tablet scale
  const focusX = tx + fx * sx, focusY = ty + fy * sx;   // focus in base coordinates
  const cx = V2.x + V2.w / 2, cy = V2.y + V2.h / 2;
  const map = (px, py) => [cx + (tx + px * sx - focusX) * z, cy + (ty + py * sx - focusY) * z];
  c.save();
  if (!o.noclip) { rr(c, V2.x, V2.y, V2.w, V2.h, 40); c.clip(); const bg = c.createLinearGradient(V2.x, V2.y, V2.x + V2.w, V2.y + V2.h); bg.addColorStop(0, '#FBF4EF'); bg.addColorStop(1, '#EEF1F5'); c.fillStyle = bg; c.fillRect(V2.x, V2.y, V2.w, V2.h); }
  c.translate(cx, cy); c.scale(z, z); c.translate(-focusX, -focusY);
  c.shadowColor = 'rgba(20,27,38,.28)'; c.shadowBlur = 50; c.shadowOffsetY = 22;
  rr(c, tx - bez, ty - bez, tw0 + bez * 2, th0 + bez * 2, 34); c.fillStyle = '#1C2230'; c.fill(); c.shadowColor = 'transparent';
  rr(c, tx - bez + 3, ty - bez + 3, tw0 + bez * 2 - 6, th0 + bez * 2 - 6, 31); c.lineWidth = 2; c.strokeStyle = '#3A4252'; c.stroke();
  c.beginPath(); c.arc(tx + tw0 / 2, ty - bez / 2, 3.5, 0, Math.PI * 2); c.fillStyle = '#0B0E14'; c.fill();
  c.save(); rr(c, tx, ty, tw0, th0, 6); c.clip(); c.drawImage(img, tx, ty, tw0, th0); if (o.draw) o.draw(c, tx, ty, sx); c.restore();
  c.restore();
  return map;
}
function ring(c, x, y, r, t, t0) {   // pulsing highlight
  const k = pr(t, t0, .5); if (k <= 0) return; const p = (t - t0) * 1.4 % 1;
  c.save(); rr(c, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 40); c.clip(); c.globalAlpha = clamp(k * 2); c.lineWidth = 5; c.strokeStyle = C.coral; c.beginPath(); c.arc(x, y, r * (.85 + .15 * backO(k)), 0, Math.PI * 2); c.stroke();
  c.globalAlpha = clamp(k * 2) * (1 - p); c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * (1 + .6 * p), 0, Math.PI * 2); c.stroke(); c.restore();
}
function boxHi(c, x0, y0, x1, y1, t, t0, t1 = 1e9) {
  const k = pr(t, t0, .45) * (1 - pr(t, t1, .3)); if (k <= 0) return;
  c.save(); rr(c, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 40); c.clip(); c.globalAlpha = clamp(k * 1.5); c.lineWidth = 5; c.strokeStyle = C.coral; rr(c, x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16, 16); c.stroke();
  c.fillStyle = 'rgba(228,121,111,.08)'; c.fill(); c.restore();
}
// ---------- text column ----------
const TX = 140;
function head(c, t, chap, title1, title2, t0, t1, o = {}) {
  if (t < t0 - .2 || t > t1 + .6) return;
  const ko = t1; kicker(c, chap, TX, 300, t, t0 - .2, { size: 22 });
  rise(c, title1, TX, 400, o.size || 70, C.ink, t, t0, { out: ko }); if (title2) rise(c, title2, TX, 400 + (o.size || 70) * 1.12, o.size || 70, C.coral, t, t0 + .1, { out: ko });
}
function bullet(c, t, txt1, txt2, y, t0, t1, o = {}) {
  const p = ap(t, t0, .5), ko = eio(pr(t, t1, .35)); if (p.a <= 0 || ko >= 1) return;
  c.save(); c.globalAlpha = p.a * (1 - ko); c.translate(p.dy, 0);
  c.beginPath(); c.arc(TX + 22, y - 12, 22, 0, Math.PI * 2); c.fillStyle = o.col || C.coralL; c.fill();
  if (o.icon) uiIcon(c, o.icon, TX + 22, y - 12, 26, C.coral); else txt(c, o.n || '•', TX + 22, y - 3, 22, C.coral, { al: 'center' });
  txt(c, txt1, TX + 62, y, 30, C.ink, { mw: 560 }); if (txt2) txt(c, txt2, TX + 62, y + 36, 22, C.slate, { w: 600, mw: 560 });
  c.restore();
}
function tag(c, t, s, t0, t1, o = {}) {   // "texto na tela" — the key phrase of the scene
  const k = pr(t, t0, .55) * (1 - pr(t, t1, .3)); if (k <= 0) return;
  const y = o.y || 860; pill(c, s, o.x || TX, y, o.size || 30, o.bg || C.ink, '#fff', k, { shadow: true, al: o.al });
}
function goldTip(c, t, s1, s2, t0, t1) {
  const p = ap(t, t0, .55), ko = eio(pr(t, t1, .35)); if (p.a <= 0 || ko >= 1) return;
  c.save(); c.globalAlpha = p.a * (1 - ko); c.translate(0, p.dy); card(c, TX - 10, 700, 600, 190, { r: 26, fill: '#FFF6E3' }); rr(c, TX - 10, 700, 10, 190, [26, 0, 0, 26]); c.fillStyle = '#E8B04A'; c.fill();
  txt(c, '★  DICA DE OURO', TX + 30, 748, 20, '#B07A12', { ls: 4 }); txt(c, s1, TX + 30, 798, 30, C.ink, { mw: 540 }); txt(c, s2, TX + 30, 840, 30, C.coral, { mw: 540 }); c.restore();
}
// ---------- persistent chrome: series tag + chapter progress ----------
const CHAPS = [['01', 'VIP e Minha Carteira'], ['02', 'Minha Evolução'], ['03', 'Zirank, feedback e check-in']];
function chrome(c, t, a) {
  if (a <= 0) return; c.save(); c.globalAlpha = a;
  if (IMG.icon) { c.drawImage(IMG.iconC, TX, 74, 34, 34 * IMG.icon.height / IMG.icon.width); }
  txt(c, 'ZISSOU WORLD ACADEMY', TX + 48, 98, 18, C.ink, { ls: 5 }); const tw1 = tw(c, 'ZISSOU WORLD ACADEMY', 18, 700, 5); txt(c, '·  EP. 04 · CLIENTES E RESULTADOS', TX + 48 + tw1 + 18, 98, 18, C.slate, { ls: 4 });
  const starts = [...TCH(), SC[10].voStart - .8];
  for (let i = 0; i < 3; i++) { const x = 1390 + i * 150, k = clamp((t - starts[i]) / (starts[i + 1] - starts[i])); rr(c, x, 88, 136, 6, 3); c.fillStyle = C.grayL; c.fill(); if (k > 0) { rr(c, x, 88, 136 * k, 6, 3); c.fillStyle = C.coral; c.fill(); }
    txt(c, CHAPS[i][0], x, 78, 14, k > 0 && k < 1 ? C.coral : C.slate, { ls: 2 }); }
  c.restore();
}
// ---------- chapter card ----------
function chapterCard(c, t, n, title, t0, dur = 3.2) {
  if (t < t0 || t > t0 + dur) return 0;
  const k = eo(pr(t, t0, .7)), ko = eio(pr(t, t0 + dur - .6, .6));
  c.save(); c.globalAlpha = 1 - ko;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#141B26'); g.addColorStop(1, '#22304A'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const gl = c.createRadialGradient(1500, 300, 0, 1500, 300, 900); gl.addColorStop(0, 'rgba(228,121,111,.28)'); gl.addColorStop(1, 'rgba(228,121,111,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
  txt(c, 'CAPÍTULO', 200, 420 + 20 * (1 - k), 26, C.coral, { ls: 10, a: k });
  txt(c, n, 190, 700 + 40 * (1 - k), 330, 'rgba(255,255,255,.95)', { a: k, ls: -10 });
  rise(c, title, 200, 820, 64, '#FFFFFF', t, t0 + .35);
  c.fillStyle = C.coral; c.fillRect(200, 860, 420 * eo(pr(t, t0 + .5, .8)), 6);
  c.restore(); return 1 - ko;
}
// ---------- EP04 scene drawings ----------
const SW = {};
function cover(cc, x, y, w, h, col) { cc.fillStyle = col; cc.fillRect(x, y, w, h); }
function withScreen(draw) { return (cc, x, y, sx) => { cc.save(); cc.translate(x, y); cc.scale(sx, sx); draw(cc); cc.restore(); }; }
function avatar(cc, x, y, r, ini, col = '#E9ECEF') { cc.beginPath(); cc.arc(x, y, r, 0, Math.PI * 2); cc.fillStyle = col; cc.fill(); txt(cc, ini, x, y + r * .36, r * .8, '#4A5568', { al: 'center' }); }
function mGift() {
  const g = new THREE.Group();
  const box = mesh(new RoundedBoxGeometry(1.9, 1.5, 1.9, 4, .08), M.white, 0, -.2, 0); g.add(box);
  g.add(mesh(new RoundedBoxGeometry(2.05, .32, 2.05, 4, .08), M.white, 0, .62, 0));
  g.add(mesh(new RoundedBoxGeometry(.34, 1.86, 1.96, 2, .05), M.coral, 0, -.04, 0)); g.add(mesh(new RoundedBoxGeometry(1.96, 1.86, .34, 2, .05), M.coral, 0, -.04, 0));
  for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(.32, .11, 16, 40), M.coral, s * .3, 1.0, 0); l.rotation.set(0, 0, s * .6); l.scale.set(1.2, .8, 1); g.add(l); }
  g.add(mesh(new THREE.SphereGeometry(.16, 24, 16), M.coral, 0, .9, 0));
  g.rotation.set(.35, -.5, 0); const w = new THREE.Group(); w.add(g); return sh(w);
}
// VIP list (vip.png, screen px)
function vipScreen(cc, t) {
  const kv = pr(t, SC[2].voStart + .2, .5); if (kv <= 0) return; cc.save(); cc.globalAlpha *= clamp(kv * 2);
  [[150, 214, '3'], [585, 214, 'R$ 48.600'], [1030, 214, 'R$ 16.200']].forEach(([x, y, v]) => { cover(cc, x, y, 220, 30, '#fff'); txt(cc, v, x + 5, y + 24, 22, '#141B26'); });
  cover(cc, 96, 330, 1312, 300, SW.vip);
  const rows = [['TR', 'Thiago Rangel', 'LTV R$ 21.400 · intenção: colchão king'], ['LM', 'Luiza Menezes', 'LTV R$ 15.400 · intenção: travesseiros'], ['HS', 'Henrique Salles', 'LTV R$ 11.800 · intenção: kit cama']];
  rows.forEach(([ini, n, d], i) => { const k = pr(t, SC[2].voStart + .4 + i * .25, .4); if (k <= 0) return; const y = 338 + i * 92, mine = i === 0 && t > Wd(2, 'pegue') + .2; cc.save(); cc.globalAlpha *= clamp(k * 2);
    rr(cc, 96, y, 1312, 80, 14); cc.fillStyle = mine ? '#FFF8EC' : '#fff'; cc.fill(); cc.lineWidth = 1.5; cc.strokeStyle = mine ? '#F2B45A' : '#E6E8EB'; cc.stroke(); avatar(cc, 140, y + 40, 22, ini, '#FFF1D6');
    txt(cc, n, 180, y + 36, 18, '#141B26'); txt(cc, d, 180, y + 60, 14, '#6B7280', { w: 600 }); rr(cc, 1040, y + 24, 120, 32, 16); cc.fillStyle = '#FFF1D6'; cc.fill(); txt(cc, '🔥 Lead quente', 1100, y + 45, 13, '#B8650B', { al: 'center' });
    rr(cc, 1180, y + 20, 200, 40, 20); cc.fillStyle = mine ? '#1F8A57' : '#141B26'; cc.fill(); txt(cc, mine ? '✓ No seu nome' : 'Pegar lead', 1280, y + 46, 15, '#fff', { al: 'center' }); cc.restore(); });
  cc.restore();
}
function presentScreen(cc, t) {
  const k = pr(t, SC[3].voStart + .2, .5); if (k <= 0) return; cc.save(); cc.globalAlpha *= clamp(k * 2);
  [[545, '3'], [753, '1'], [961, '0']].forEach(([x, v]) => { cover(cc, x - 30, 196, 60, 36, '#fff'); txt(cc, v, x, 226, 28, '#141B26', { al: 'center' }); });
  cc.restore();
  const km = pr(t, Wd(3, 'entregar') + .4, .5); if (km <= 0) return; cc.save(); cc.globalAlpha *= clamp(km * 2);
  cc.fillStyle = 'rgba(20,27,38,.35)'; cc.fillRect(64, 0, 1376, 842); rr(cc, 470, 170, 500, 480, 22); cc.fillStyle = '#fff'; cc.fill();
  txt(cc, 'Entregar presente', 500, 222, 22, '#141B26'); txt(cc, 'Confira o cliente pelo QR ou pelo código', 500, 250, 14, '#6B7280', { w: 600 });
  rr(cc, 500, 280, 200, 200, 16); cc.fillStyle = '#F6F7F9'; cc.fill(); qr(cc, 520, 300, 160, 7); txt(cc, 'ou código', 720, 330, 13, '#9AA1AB', { w: 600 });
  rr(cc, 720, 350, 220, 52, 12); cc.lineWidth = 2; cc.strokeStyle = '#141B26'; cc.stroke(); const code = 'BLK-4821'; txt(cc, code.slice(0, Math.floor(code.length * clamp(pr(t, Wd(3, 'codigo') - .4, .8)))), 740, 384, 20, '#141B26');
  const ok = pr(t, Wd(3, 'codigo') + .5, .4); if (ok > 0) { cc.save(); cc.globalAlpha *= clamp(ok * 2); rr(cc, 500, 510, 440, 110, 16); cc.fillStyle = '#E7F6EE'; cc.fill(); txt(cc, '✓  Cliente confirmado', 524, 552, 18, '#1F8A57'); txt(cc, 'Carolina Prado · retirada agendada hoje', 524, 582, 14, '#3B6B52', { w: 600 }); txt(cc, 'Presente entregue', 524, 606, 13, '#3B6B52', { w: 600 }); cc.restore(); }
  cc.restore();
}
function qr(cc, x, y, size, seed) {   // decorative, changing QR-like code
  const n = 25, s = size / n; let r = seed * 9301 + 49297; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  cc.fillStyle = '#fff'; cc.fillRect(x, y, size, size); cc.fillStyle = '#141B26';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const f = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9); if (!f && rnd() > .52) cc.fillRect(x + i * s, y + j * s, s + .5, s + .5); }
  for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) { cc.fillRect(x + fx * s, y + fy * s, 7 * s, 7 * s); cc.fillStyle = '#fff'; cc.fillRect(x + (fx + 1) * s, y + (fy + 1) * s, 5 * s, 5 * s); cc.fillStyle = '#141B26'; cc.fillRect(x + (fx + 2) * s, y + (fy + 2) * s, 3 * s, 3 * s); }
}
function qrScreen(cc, t) {
  const seed = Math.floor((t - SC[9].voStart) / 2.2) + 3; cover(cc, 314, 238, 388, 386, '#fff'); qr(cc, 334, 258, 348, seed);
  const left = 4 - Math.floor(((t - SC[9].voStart) % 2.2) / .55); cover(cc, 392, 774, 226, 30, '#fff'); rr(cc, 396, 776, 218, 26, 13); cc.fillStyle = '#F2F4F7'; cc.fill(); txt(cc, `novo código em ${Math.max(1, left)}s`, 505, 794, 13, '#141B26', { al: 'center' });
}
function feedbackScreen(cc, t) {
  cover(cc, 94, 104, 1320, 300, SW.fb);
  const items = [['RECONHECIMENTO', 'Parabéns pelo follow-up dos orçamentos desta semana!', 'Coordenação · Itaim Bibi · hoje', '#E7F6EE', '#1F8A57', 'reconhecimentos'], ['ORIENTAÇÃO', 'Ofereça o ritual completo nas vendas de colchão.', 'Liderança · ontem', '#FFF6E3', '#8A5A00', 'orientacoes']];
  items.forEach(([tg, msg, by, bg, col, w], i) => { const k = pr(t, Wd(8, w) - .3, .45); if (k <= 0) return; const y = 110 + i * 130; cc.save(); cc.globalAlpha *= clamp(k * 2);
    rr(cc, 96, y, 1312, 112, 16); cc.fillStyle = '#fff'; cc.fill(); cc.lineWidth = 1.5; cc.strokeStyle = '#E6E8EB'; cc.stroke(); rr(cc, 120, y + 22, tw(cc, tg, 12, 700) + 24, 26, 13); cc.fillStyle = bg; cc.fill(); txt(cc, tg, 132, y + 40, 12, col, { ls: 1 });
    txt(cc, msg, 120, y + 78, 20, '#141B26'); txt(cc, by, 1384, y + 40, 13, '#9AA1AB', { al: 'right', w: 600 }); cc.restore(); });
}
function summary(c, t) {
  const S = SC[10], t0 = S.voStart - .4, t1 = Wd(10, 'antes') - .4; if (t < t0 - .1 || t > t1 + .6) return;
  const ko = eio(pr(t, t1, .5)); c.save(); c.globalAlpha = 1 - ko;
  kicker(c, 'A SUA ROTINA', 960, 300, t, t0, { size: 24, al: 'center' });
  const st = [['TODO DIA', '1 VIP + 5 contatos', 'da carteira', 'vip'], ['1× POR DIA', 'Os seus números', 'conversão, receita, ticket', 'numeros'], ['1× POR SEMANA', 'O ranking', 'Zirank: só venda paga', 'semana']];
  st.forEach(([k1, a, b, w], i) => { const q = ap(t, Wd(10, w) - .25, .5); if (q.a <= 0) return; const x = 290 + i * 460, y = 390 + q.dy;
    c.save(); c.globalAlpha *= q.a; card(c, x, y, 420, 320, { r: 28 }); txt(c, k1, x + 34, y + 70, 20, C.coral, { ls: 4 }); txt(c, a, x + 34, y + 150, 38, C.ink, { mw: 360 }); txt(c, b, x + 34, y + 196, 22, C.slate, { w: 600, mw: 360 }); c.fillStyle = C.coral; c.fillRect(x + 34, y + 236, 60, 5); c.restore(); });
  c.restore();
}
function checklist(c, t) {
  const t0 = Wd(10, 'antes') - .2, t1 = SC[11].voStart - .6; if (t < t0 - .1 || t > t1 + .6) return;
  const p = ap(t, t0, .6), ko = eio(pr(t, t1, .5)); c.save(); c.globalAlpha = p.a * (1 - ko);
  card(c, 400, 200, 1120, 680, { r: 36 }); txt(c, 'CHECKLIST · FAÇA AGORA NO SEU PORTAL', 460, 275, 20, C.coral, { ls: 5 });
  const items = ['Peguei um VIP', 'Fiz contatos da carteira', 'Sei ler conversão e ticket', 'Sei ler a tendência nos gráficos', 'Sei minha posição no Zirank'];
  items.forEach((s, i) => { const tt = t0 + .6 + i * .6, y = 330 + i * 100; const k = pr(t, tt, .4);
    rr(c, 460, y, 1000, 78, 18); c.fillStyle = k > 0 ? '#F4FBF7' : '#F6F7F9'; c.fill(); checkbox(c, 488, y + 20, 38, pr(t, tt + .2, .4)); txt(c, s, 550, y + 50, 28, C.ink, { a: .4 + .6 * clamp(k * 2), mw: 880 }); });
  c.restore();
}
function confetti(c, t, t0) {   // celebration burst on the final card
  const k = t - t0; if (k < 0) return; const cols = [C.coral, '#F2B45A', '#FFFFFF', '#7FA7E0', '#3BA776'];
  for (let i = 0; i < 120; i++) { const a = (i * 137.5) * Math.PI / 180, sp = 380 + (i * 53 % 420), x = 960 + Math.cos(a) * sp * Math.min(k, 1.2) * .9, y = 470 - Math.sin(a) * sp * Math.min(k, 1.2) * .7 + 260 * k * k * .5;
    if (y > H + 40) continue; c.save(); c.globalAlpha = clamp(1.6 - k * .45); c.translate(x, y); c.rotate(k * 4 + i); c.fillStyle = cols[i % 5]; c.fillRect(-7, -3, 14, 6); c.restore(); }
}
// ---------- opening ----------
function opening(c, t) {
  if (t > 6.6) return;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0E131C'); g.addColorStop(1, '#1D2A40'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const pulse = .5 + .5 * Math.sin(t * 2), gl = c.createRadialGradient(960, 420, 0, 960, 420, 760); gl.addColorStop(0, `rgba(228,121,111,${.22 + .08 * pulse})`); gl.addColorStop(1, 'rgba(228,121,111,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = (-600 + (t * 380 + i * 520) % 3000); const gg = c.createLinearGradient(x, 0, x + 220, 0); gg.addColorStop(0, 'rgba(255,220,200,0)'); gg.addColorStop(.5, 'rgba(255,220,200,.07)'); gg.addColorStop(1, 'rgba(255,220,200,0)'); c.fillStyle = gg; c.save(); c.translate(x, 0); c.rotate(.25); c.fillRect(0, -200, 220, 1600); c.restore(); } c.restore();
}
function openingText(c, t) {
  if (t > 6.6) return;
  const k1 = pr(t, 1.6, .9), k2 = pr(t, 2.3, .8), k3 = pr(t, 3.6, .7), ko = eio(pr(t, 5.8, .6));
  c.save(); c.globalAlpha = 1 - ko;
  txt(c, 'ZISSOU WORLD ACADEMY', 960, 690, 64, '#FFFFFF', { al: 'center', ls: 6 + 18 * (1 - eo(k1)), a: clamp(k1 * 1.6) });
  c.fillStyle = C.coral; const lw = 560 * eo(k2); c.fillRect(960 - lw / 2, 722, lw, 4);
  txt(c, 'PORTAL DO VENDEDOR', 960, 780, 26, 'rgba(255,255,255,.8)', { al: 'center', ls: 10, a: clamp(k2 * 1.6) });
  if (k3 > 0) { pill(c, 'EPISÓDIO 04  ·  CLIENTES E RESULTADOS', 960, 840, 24, C.coral, '#fff', k3, { al: 'center' }); }
  c.restore();
  return eio(pr(t, 5.7, .8));
}
function endCard(c, t, te) {   // graduation card: end of the seller track
  const ke = eio(pr(t, te, 1.1)); if (ke <= 0) return;
  c.save(); c.globalAlpha = ke;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0E131C'); g.addColorStop(1, '#1D2A40'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const pulse = .5 + .5 * Math.sin(t * 2), gl = c.createRadialGradient(960, 440, 0, 960, 440, 760); gl.addColorStop(0, `rgba(228,121,111,${.26 + .08 * pulse})`); gl.addColorStop(1, 'rgba(228,121,111,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = (-600 + ((t - te) * 380 + i * 520) % 3000); const gg = c.createLinearGradient(x, 0, x + 220, 0); gg.addColorStop(0, 'rgba(255,220,200,0)'); gg.addColorStop(.5, 'rgba(255,220,200,.06)'); gg.addColorStop(1, 'rgba(255,220,200,0)'); c.fillStyle = gg; c.save(); c.translate(x, 0); c.rotate(.25); c.fillRect(0, -200, 220, 1600); c.restore(); }
  c.restore();
  renderer.render(scene, camera); c.save(); c.globalAlpha = ke; c.drawImage(glc, 0, 0); c.restore();
  rise(c, 'ZISSOU WORLD ACADEMY', 960, 712, 54, '#FFFFFF', t, te + .8, { al: 'center', ls: 12 });
  c.fillStyle = C.coral; const lw = 520 * eo(pr(t, te + 1.1, .8)); c.fillRect(960 - lw / 2, 742, lw, 4);
  rise(c, 'PORTAL DO VENDEDOR', 960, 790, 22, 'rgba(255,255,255,.78)', t, te + 1.3, { al: 'center', ls: 10 });
  pill(c, 'Trilha do vendedor concluída!', 960, 836, 26, C.coral, '#fff', pr(t, te + 1.9, .6), { al: 'center' });
  confetti(c, t, te + 1.9);
}
// ---------- main composition ----------
const TCH = () => { const S = SC; return [S[2].voStart - 3.4, S[4].voStart - 3.4, S[7].voStart - 3.4]; };
async function composite(c, t) {
  const S = SC, D_ = CUES.duration, tCh = TCH();
  const tB0 = 5.9, tTab0 = S[0].voStart - .35, tStage0 = S[1].voStart - .45, tClose = S[11].voStart - .5;
  const inOpen = t < 6.6, inBroll = t >= tB0 && t < tTab0 + .3, inTab = t >= tTab0 && t < tStage0 + .45, inClose = t >= tClose;
  drawBG(c, t); upd3D(t);
  const showStage = t >= tStage0 && t < tClose + .8;
  if (showStage) {
    chrome(c, t, eo(pr(t, tStage0, .6)) * (1 - eio(pr(t, S[10].voStart - .8, .5))));
    // 1 · intro
    if (t < tCh[0] + .5) {
      head(c, t, 'EPISÓDIO 04 · RESULTADOS', 'A base', 'também vende.', S[1].voStart - .3, S[1].voEnd + .8);
      bullet(c, t, 'Quem já comprou', 'e confia na Zissou', 600, Wd(1, 'comprou') - .3, S[1].voEnd + .8, { icon: 'spark' });
      bullet(c, t, 'Leia os seus números', 'como um gerente', 700, Wd(1, 'numeros') - .4, S[1].voEnd + .8, { icon: 'doc' });
      tag(c, t, 'A base também vende', Wd(1, 'novo') - .2, S[1].voEnd + .7, { y: 880 });
      tabletShot(c, IMG.carteira, t, [[tStage0, 720, 421, 1], [S[1].voEnd, 720, 400, 1.05]]);
    }
    // 2 · atendimento VIP
    if (t > tCh[0] + 2.4 && t < S[3].voStart) {
      head(c, t, 'CAPÍTULO 01', 'Atendimento', 'VIP.', S[2].voStart - .3, S[2].voEnd + .4);
      bullet(c, t, 'Alto valor e intenção real', 'de compra', 600, Wd(2, 'valor') - .2, S[2].voEnd + .4, { n: '1' });
      bullet(c, t, 'Pegue um e chame rápido', null, 690, Wd(2, 'pegue') - .2, S[2].voEnd + .4, { n: '2' });
      bullet(c, t, 'Registre resultado e motivo', null, 770, Wd(2, 'registre') - .2, S[2].voEnd + .4, { n: '3' });
      tag(c, t, 'Leads quentes', Wd(2, 'intencao') - .2, S[2].voEnd + .4, { y: 880, bg: C.coral });
      const map = tabletShot(c, IMG.vip, t, [[S[2].voStart - .6, 720, 421, 1], [S[2].voStart + .4, 740, 400, 1.25]], { draw: withScreen(cc => vipScreen(cc, t)) });
      const [px, py] = map(1280, 378); ring(c, px, py, 56, t, Wd(2, 'pegue') - .1);
      const cp = cursorAt(t, [[Wd(2, 'pegue') - .6, px - 200, py + 140], [Wd(2, 'pegue'), px, py], [S[2].voEnd, px, py]]); if (cp) cursor(c, cp[0], cp[1], pr(t, Wd(2, 'pegue') + .05, .4));
      const a = map(99, 283), b = map(430, 314); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(2, 'registre') - .2);
    }
    // 3 · minha carteira
    if (t > S[3].voStart - .8 && t < tCh[1]) {
      head(c, t, 'CAPÍTULO 01', 'Minha', 'Carteira.', S[3].voStart - .3, S[3].voEnd + .4);
      [['Aniversário', 'aniversario'], ['Hora de trocar o colchão', 'trocar'], ['Colchão sem travesseiro', 'travesseiro'], ['Quem sumiu', 'sumiu']].forEach(([s, w], i) => bullet(c, t, s, null, 590 + i * 62, Wd(3, w) - .2, S[3].voEnd + .4, { n: String(i + 1) }));
      tag(c, t, 'Escolha o motivo do contato', Wd(3, 'filtro') - .3, S[3].voEnd + .4, { y: 880, bg: C.coral });
      const map = tabletShot(c, IMG.carteira, t, [[S[3].voStart - .6, 720, 421, 1], [S[3].voStart + .3, 330, 420, 1.55], [Wd(3, 'sumiu') + .2, 330, 420, 1.55], [Wd(3, 'mensagem') - .3, 1150, 400, 1.6]]);
      [['aniversario', 295], ['trocar', 331], ['travesseiro', 403], ['sumiu', 511]].forEach(([w, y], i, arr) => { const a = map(76, y), b = map(301, y + 27); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(3, w) - .15, i < arr.length - 1 ? Wd(3, arr[i + 1][0]) - .15 : Wd(3, 'mensagem') - .5); });
      const [mx, my] = map(1220, 384); ring(c, mx, my, 60, t, Wd(3, 'mensagem') - .1);
      const a = map(1020, 414), b = map(1420, 450); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(3, 'registre') - .15);
    }
    // 5 · minha evolução
    if (t > tCh[1] + 2.4 && t < S[5].voStart) {
      head(c, t, 'CAPÍTULO 02', 'Minha', 'Evolução.', S[4].voStart - .3, S[4].voEnd + .4);
      [['Conversão', 'conversao'], ['Receita', 'receita'], ['Ticket médio', 'tiquete']].forEach(([s, w], i) => bullet(c, t, s, null, 600 + i * 70, Wd(4, w) - .2, S[4].voEnd + .4, { n: String(i + 1) }));
      tag(c, t, 'Conversão, receita, ticket', Wd(4, 'conversao') - .2, S[4].voEnd + .4, { y: 880 });
      const kp = [['tres', 923], ['seis', 966], ['ano', 1007]];
      const map = tabletShot(c, IMG.evolucao, t, [[S[4].voStart - .6, 720, 421, 1], [S[4].voStart + .3, 752, 200, 1.4], [Wd(4, 'periodo') - .4, 1000, 120, 1.9]], { draw: withScreen(cc => { const on = kp.filter(([w]) => t > Wd(4, w) - .1).pop(); if (on) { rr(cc, on[1] - 20, 68, 40, 28, 14); cc.fillStyle = '#141B26'; cc.fill(); txt(cc, on[0] === 'tres' ? '3m' : on[0] === 'seis' ? '6m' : '1a', on[1], 87, 14, '#fff', { al: 'center' }); } }) });
      [['conversao', 264], ['receita', 594], ['tiquete', 923]].forEach(([w, x]) => { const a = map(x, 129), b = map(x + 317, 235); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(4, w) - .15, Wd(4, 'periodo') - .5); });
      const a = map(898, 63), b = map(1068, 100); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(4, 'periodo') - .2);
    }
    // 6 · gráficos
    if (t > S[5].voStart - .8 && t < S[6].voStart) {
      head(c, t, 'CAPÍTULO 02', 'Leia a', 'tendência.', S[5].voStart - .3, S[5].voEnd + .4);
      bullet(c, t, 'Conversão caindo?', 'reveja o follow-up', 600, Wd(5, 'conversao') - .2, S[5].voEnd + .4, { icon: 'clock' });
      bullet(c, t, 'Ticket caindo?', 'ofereça o ritual completo', 700, Wd(5, 'tiquete') - .2, S[5].voEnd + .4, { icon: 'spark' });
      tag(c, t, 'Leia a tendência', Wd(5, 'tendencia') - .3, S[5].voEnd + .4, { y: 880, bg: C.coral });
      const map = tabletShot(c, IMG.graficos, t, [[S[5].voStart - .6, 720, 421, 1], [Wd(5, 'conversao') - .4, 750, 470, 1.35], [Wd(5, 'tiquete') - .4, 750, 740, 1.35]]);
      let a = map(262, 335), b = map(1241, 612); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(5, 'conversao') - .15, Wd(5, 'tiquete') - .4);
      a = map(262, 633); b = map(1241, 842); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(5, 'tiquete') - .15);
    }
    // 7 · top produtos
    if (t > S[6].voStart - .8 && t < tCh[2]) {
      head(c, t, 'CAPÍTULO 02', 'Os seus', 'produtos.', S[6].voStart - .3, S[6].voEnd + .4);
      bullet(c, t, 'O que você mais vende', null, 600, Wd(6, 'vende') - .3, S[6].voEnd + .4, { n: '1' });
      bullet(c, t, 'Onde você pode crescer', null, 680, Wd(6, 'crescer') - .4, S[6].voEnd + .4, { n: '2' });
      tag(c, t, 'Seus produtos', Wd(6, 'produtos') - .2, S[6].voEnd + .4, { y: 880 });
      const map = tabletShot(c, IMG.topprodutos, t, [[S[6].voStart - .6, 750, 470, 1.25]]);
      let a = map(262, 349), b = map(1241, 602); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(6, 'vende') - .2, Wd(6, 'crescer') - .3);
      a = map(262, 623); b = map(1241, 790); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(6, 'crescer') - .2);
    }
    // 8 · zirank
    if (t > tCh[2] + 2.4 && t < S[8].voStart) {
      head(c, t, 'CAPÍTULO 03', 'Zirank.', null, S[7].voStart - .3, S[7].voEnd + .4);
      bullet(c, t, 'Ranking e premiações', null, 520, Wd(7, 'ranking') - .2, S[7].voEnd + .4, { n: '1' });
      bullet(c, t, 'Só vendas pagas', 'descontados os reembolsos', 600, Wd(7, 'pagas') - .3, S[7].voEnd + .4, { n: '2' });
      bullet(c, t, 'Veja quanto falta', 'e suba no ranking', 700, Wd(7, 'falta') - .2, S[7].voEnd + .4, { n: '3' });
      tag(c, t, 'Zirank: só venda paga', Wd(7, 'pagas') - .2, S[7].voEnd + .4, { y: 880, bg: C.coral });
      const map = tabletShot(c, IMG.zirank, t, [[S[7].voStart - .6, 720, 421, 1], [S[7].voStart + .4, 750, 160, 1.2], [Wd(7, 'posicao') - .4, 750, 400, 1.3]], { draw: withScreen(cc => { cover(cc, 144, 34, 190, 22, SW.zr); txt(cc, 'PREMIAÇÃO DO MÊS', 147, 50, 13, '#E4796F', { ls: 2 }); }) });
      let a = map(96, 7), b = map(1408, 297); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(7, 'premiacoes') - .2, Wd(7, 'posicao') - .4);
      a = map(121, 371); b = map(1383, 428); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(7, 'posicao') - .15);
    }
    // 9 · feedback
    if (t > S[8].voStart - .8 && t < S[9].voStart) {
      head(c, t, 'CAPÍTULO 03', 'Feedback', 'da liderança.', S[8].voStart - .3, S[8].voEnd + .4);
      bullet(c, t, 'Orientações', null, 600, Wd(8, 'orientacoes') - .2, S[8].voEnd + .4, { icon: 'doc' });
      bullet(c, t, 'Reconhecimentos', null, 680, Wd(8, 'reconhecimentos') - .2, S[8].voEnd + .4, { icon: 'spark' });
      tag(c, t, 'Feedback da liderança', Wd(8, 'leia') - .3, S[8].voEnd + .4, { y: 880 });
      tabletShot(c, IMG.feedback, t, [[S[8].voStart - .6, 720, 421, 1], [S[8].voStart + .3, 740, 260, 1.12]], { draw: withScreen(cc => feedbackScreen(cc, t)) });
    }
    // 10 · qr check-in
    if (t > S[9].voStart - .8 && t < S[10].voStart - .2) {
      head(c, t, 'CAPÍTULO 03', 'Check-in', 'da auditoria.', S[9].voStart - .3, S[9].voEnd + .4);
      bullet(c, t, 'Coordenação chegou?', 'abra o QR Check-in', 600, Wd(9, 'auditoria') - .2, S[9].voEnd + .4, { n: '1' });
      bullet(c, t, 'Mostre a tela', 'o código muda sozinho', 700, Wd(9, 'mostre') - .2, S[9].voEnd + .4, { n: '2' });
      tag(c, t, 'Check-in da auditoria', Wd(9, 'abra') - .2, S[9].voEnd + .4, { y: 880 });
      const map = tabletShot(c, IMG.qrcheckin, t, [[S[9].voStart - .6, 720, 421, 1], [Wd(9, 'codigo') - .5, 520, 480, 1.4]], { draw: withScreen(cc => qrScreen(cc, t)) });
      const a = map(312, 236), b = map(704, 625); boxHi(c, a[0], a[1], b[0], b[1], t, Wd(9, 'codigo') - .2);
    }
    summary(c, t); checklist(c, t);
  }
  if (showStage) heroFX(c);
  renderer.render(scene, camera); if (showStage) c.drawImage(glc, 0, 0);
  let cardOn = 0; CHAPS.forEach(([n, title], i) => { cardOn = Math.max(cardOn, chapterCard(c, t, n, title, tCh[i])); }); if (cardOn > 0) { c.save(); c.globalAlpha = cardOn; c.drawImage(glc, 0, 0); c.restore(); }
  if (inBroll || inTab) {
    const aOut = 1 - eio(pr(t, tStage0, .45)); c.save(); c.globalAlpha = aOut;
    if (inBroll) { await drawBroll(c, 'abertura', t, tB0, { speed: .8, dur: 6 });
      const k = ap(t, tB0 + .9, .7); if (k.a > 0) { c.save(); c.globalAlpha *= k.a * (1 - pr(t, tTab0 - .4, .4)); txt(c, 'EPISÓDIO 04', 140, 830, 22, C.coral, { ls: 8 }); txt(c, 'Clientes e resultados', 136, 910, 76, '#FFFFFF'); c.restore(); } }
    if (inTab) { await drawBroll(c, 'tablet_cart', t, tTab0, { letterbox: .6, dur: 10 }); const a0 = 1 - clamp(pr(t, tTab0, .35)); if (a0 > 0) { c.save(); c.globalAlpha *= a0; await drawBroll(c, 'abertura', t, tB0, { speed: .8 }); c.restore(); }
      pill(c, 'A sua próxima venda', 140, 260, 28, C.coral, '#fff', pr(t, Wd(0, 'venda') - .2, .5), { shadow: true });
      pill(c, 'já está na sua lista de clientes', 140, 346, 28, 'rgba(20,27,38,.82)', '#fff', pr(t, Wd(0, 'lista') - .2, .5), { shadow: true });
      tag(c, t, 'O painel mostra onde crescer', Wd(0, 'painel') - .3, tStage0 + .4, { y: 860, bg: C.ink, size: 32 }); }
    c.restore();
  }
  if (inOpen) { opening(c, t); renderer.render(scene, camera); c.drawImage(glc, 0, 0); const kw = openingText(c, t);
    if (kw > 0) { c.save(); c.beginPath(); c.arc(960, 540, 1200 * kw, 0, Math.PI * 2); c.clip(); await drawBroll(c, 'abertura', t, tB0, { speed: .8 }); c.restore(); } }
  if (inClose) {
    const kc = eio(pr(t, tClose, .8)); c.save(); c.globalAlpha = kc; await drawBroll(c, 'fechamento', t, tClose, { speed: .75, dur: 8 }); c.restore();
    const k = ap(t, tClose + .7, .7); if (k.a > 0) { c.save(); c.globalAlpha = k.a * (1 - pr(t, D_ - 5.9, .5)); txt(c, 'PARABÉNS', 140, 760, 22, C.coral, { ls: 8 }); txt(c, 'Trilha do vendedor concluída', 136, 850, 72, '#FFFFFF'); txt(c, 'Líder? O vídeo 05 é o seu.', 140, 905, 28, 'rgba(255,255,255,.85)', { w: 600 }); c.restore(); }
    const te = D_ - 5.4; if (t > te) endCard(c, t, te);
  }
  const fi = 1 - eo(pr(t, 0, .6)), fo = eio(pr(t, D_ - 1.1, 1.1)); if (fi > 0 || fo > 0) { c.fillStyle = `rgba(10,14,20,${Math.max(fi, fo)})`; c.fillRect(0, 0, W, H); }
}
async function renderAt(t) { camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); await composite(ctx, t); return 1; }
window.makeScreen = () => '';
window.ready = (async () => {
  await document.fonts.load('700 40px Zona'); await document.fonts.load('600 40px Zona');
  CUES = await (await fetch('../cues.json')).json(); SC = CUES.scenes;
  BR.meta = await (await fetch('../out/fr/meta.json')).json().catch(() => ({}));
  IMG.logo = await loadImg('../assets/logo.png');
  { const c = document.createElement('canvas'); c.width = IMG.logo.width; c.height = IMG.logo.height; const g = c.getContext('2d'); g.drawImage(IMG.logo, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#293C4D'; g.fillRect(0, 0, c.width, c.height); IMG.logoN = c; }
  IMG.icon = await loadImg('../assets/icone.png').catch(() => null);
  if (IMG.icon) { const c = document.createElement('canvas'); c.width = IMG.icon.width; c.height = IMG.icon.height; const g = c.getContext('2d'); g.drawImage(IMG.icon, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#E4796F'; g.fillRect(0, 0, c.width, c.height); IMG.iconC = c; }
  for (const k of ['carteira', 'vip', 'presentes', 'evolucao', 'graficos', 'topprodutos', 'zirank', 'feedback', 'qrcheckin']) IMG[k] = await loadImg(`../telas/${k}.png`);
  { const px = (img, x, y) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(x, y, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; };
    Object.assign(SW, { vip: px(IMG.vip, 750, 640), fb: px(IMG.feedback, 750, 600), zr: px(IMG.zirank, 400, 45) }); }
  const shape = await (await fetch('../assets/icon_shape.json')).json();
  const S = SC, tCh = TCH();
  addIcon(whiteIcon(shape.pts), 960, 400, 2.1, .3, 5.6, { anim: 'spin', z: 3, ry: -.3 });
  addIcon(whiteIcon(shape.pts), 960, 470, 1.5, CUES.duration - 5.4, CUES.duration + 2, { anim: 'spin', z: 3, ry: -.3 });
  const chapIcons = [mTarget(), mTrend(), mTrophy()];
  chapIcons.forEach((m, i) => addIcon(m, 1480, 560, [1.25, 1.3, 1.4][i], tCh[i] + .25, tCh[i] + 2.6, { anim: i === 2 ? 'spin' : 'swing', z: 3, ry: -.4 }));
  const CS = [2, 4, 7], HX = 830, HY = 850, nxt = i => CS.includes(i + 1) ? tCh[CS.indexOf(i + 1)] - .7 : S[i + 1].voStart - .9;
  const tin = i => CS.includes(i) ? tCh[CS.indexOf(i)] + 2.7 : S[i].voStart - .5;
  const HERO = [[1, mBubbles, .88, 'beat'], [2, mTarget, 1.0, 'beat'], [3, mPerson, 1.05, 'beat'], [4, mCard, .95, 'beat'], [5, mTrend, 1.0, 'beat'], [6, mPillow, .95, 'beat'], [7, mTrophy, 1.1, 'spin'], [8, mQuotes, 1.05, 'beat'], [9, mShield, 1.05, 'beat']];
  for (const [i, mk, sc, anim] of HERO) { const p = (HPOS[i] || [HX, HY]); addIcon(mk(), p[0], p[1], sc, i === 1 ? tin(1) + .4 : tin(i), i === 9 ? S[10].voStart - 1.0 : nxt(i), { anim, z: 2.4, ry: .45, hero: true, r: p[2] || 1 }); }
  renderer.compile(scene, camera);
  return true;
})();
window.renderAt = renderAt;
