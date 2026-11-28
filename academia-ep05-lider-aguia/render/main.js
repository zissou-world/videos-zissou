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
const CHAPS = [['01', 'A loja em uma tela'], ['02', 'Abas do painel'], ['03', 'Central Águia']];
function chrome(c, t, a) {
  if (a <= 0) return; c.save(); c.globalAlpha = a;
  if (IMG.icon) { c.drawImage(IMG.iconC, TX, 74, 34, 34 * IMG.icon.height / IMG.icon.width); }
  txt(c, 'ZISSOU WORLD ACADEMY', TX + 48, 98, 18, C.ink, { ls: 5 }); const tw1 = tw(c, 'ZISSOU WORLD ACADEMY', 18, 700, 5); txt(c, '·  EP. 05 · PAINEL DO LÍDER E CENTRAL ÁGUIA', TX + 48 + tw1 + 18, 98, 18, C.slate, { ls: 4 });
  const starts = [...TCH(), SC[18].voStart - .8];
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
function qr(cc, x, y, size, seed) {   // decorative, changing QR-like code
  const n = 25, s = size / n; let r = seed * 9301 + 49297; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  cc.fillStyle = '#fff'; cc.fillRect(x, y, size, size); cc.fillStyle = '#141B26';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const f = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9); if (!f && rnd() > .52) cc.fillRect(x + i * s, y + j * s, s + .5, s + .5); }
  for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) { cc.fillRect(x + fx * s, y + fy * s, 7 * s, 7 * s); cc.fillStyle = '#fff'; cc.fillRect(x + (fx + 1) * s, y + (fy + 1) * s, 5 * s, 5 * s); cc.fillStyle = '#141B26'; cc.fillRect(x + (fx + 2) * s, y + (fy + 2) * s, 3 * s, 3 * s); }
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
  if (k3 > 0) { pill(c, 'EPISÓDIO 05  ·  PAINEL DO LÍDER E CENTRAL ÁGUIA', 960, 840, 24, C.coral, '#fff', k3, { al: 'center' }); }
  c.restore();
  return eio(pr(t, 5.7, .8));
}
function endCard(c, t, te) {   // series finale card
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
  pill(c, 'Série completa · Boas vendas!', 960, 836, 26, C.coral, '#fff', pr(t, te + 1.9, .6), { al: 'center' });
  confetti(c, t, te + 1.9);
}
// ---------- main composition ----------
// ---------- EP05 · Painel do Líder e Central Águia ----------
// demo data only: fictional values over the demo store screens
const SELL = [['KA', 'Kevin Almeida', 'R$ 112.400', '14', '31', '45%', 'R$ 8.029'], ['AM', 'Amanda Mariano', 'R$ 96.800', '12', '34', '35%', 'R$ 8.067'], ['LG', 'Lucas Gonçalves', 'R$ 74.900', '10', '27', '37%', 'R$ 7.490'],
  ['GM', 'Gabriel Monteiro', 'R$ 58.300', '9', '22', '41%', 'R$ 6.478'], ['ME', 'Maria Eduarda', 'R$ 42.200', '7', '12', '58%', 'R$ 6.029']];
function tri(cc, x, y, s, col) { cc.save(); cc.beginPath(); cc.moveTo(x, y - s * .55); cc.lineTo(x + s * .55, y + s * .45); cc.lineTo(x - s * .55, y + s * .45); cc.closePath(); cc.lineWidth = 1.6; cc.strokeStyle = col; cc.stroke(); cc.restore(); }
function kpis(cc) {   // top KPI strip shared by resumo / equipe / orçamentos / etiquetas
  const X = [113, 328, 544, 759, 974, 1190];
  const v = [['R$ 12.480', '3 pedidos · online + loja', '#DB6B60'], ['R$ 384.600', '52 pedidos · online + loja', '#2B3648'], ['R$ 420.000', '92% atingido', '#2B3648'], ['R$ 7.396', 'mês corrente', '#2B3648'], ['8', '126 no mês', '#2B3648'], null];
  v.forEach((d, i) => { if (!d) return; const x = X[i]; cover(cc, x + 18, 185, 178, 29, '#fff'); cover(cc, x + 18, 214, 178, 18, '#fff'); txt(cc, d[0], x + 22, 208, 21, d[2]); txt(cc, d[1], x + 22, 227, 11, '#6B7280', { w: 600 }); });
}
function resumoScreen(cc, t, full) {
  kpis(cc);
  // contatos do dia: progress per seller (goal 20)
  const past = !full && SC.length && t > Wd(3, 'passado') - .1;
  const today = [20, 14, 20, 8, 17], days = past ? [17, 11, 14, 10, 6] : [18, 9, 15, 12, 4];
  cover(cc, 126, 366, 1252, 36, '#fff');
  SELL.forEach(([ini, n], i) => { const k = full ? 1 : pr(t, SC[3].voStart + .3 + i * .18, .4); if (k <= 0) return; const x = 128 + i * 250, y = 368, w = 238, f = today[i] / 20 * clamp(k * 1.2);
    cc.save(); cc.globalAlpha *= clamp(k * 2); rr(cc, x, y, w, 30, 15); cc.fillStyle = '#F3F4F6'; cc.fill(); rr(cc, x, y, Math.max(30, w * f), 30, 15); cc.fillStyle = today[i] >= 20 ? '#D6F2E3' : '#FBE3DF'; cc.fill();
    txt(cc, n.split(' ')[0], x + 14, y + 20, 13, '#141B26'); txt(cc, today[i] >= 20 ? '20/20 ✓' : `${today[i]}/20`, x + w - 14, y + 20, 13, today[i] >= 20 ? '#1F8A57' : '#B4443C', { al: 'right' }); cc.restore(); });
  cover(cc, 320, 430, 850, 24, '#fff'); txt(cc, 'dias em que bateu:  ' + SELL.map(([, n], i) => `${n.split(' ')[0]} ${days[i]}`).join('  ·  '), 330, 447, 13, '#6B7280', { w: 600 });
  if (past) { cover(cc, 1186, 426, 186, 34, '#fff'); rr(cc, 1186, 426, 186, 34, 8); cc.lineWidth = 1; cc.strokeStyle = '#E2E4E8'; cc.stroke(); rr(cc, 1266, 429, 103, 28, 6); cc.fillStyle = '#F1F2F4'; cc.fill(); txt(cc, 'Este mês', 1226, 448, 13, '#6B7280', { al: 'center', w: 600 }); txt(cc, 'Mês passado', 1318, 448, 13, '#141B26', { al: 'center' }); }
  // meta da loja (navy card)
  const g = cc.createLinearGradient(112, 0, 1392, 0); g.addColorStop(0, SW.mL); g.addColorStop(1, SW.mR); rr(cc, 112, 491, 1280, 116, 16); cc.fillStyle = g; cc.fill();
  txt(cc, 'META DA LOJA · NOVEMBRO', 132, 534, 11, '#C9D3E6', { ls: 1 }); txt(cc, 'R$ 420.000', 132, 580, 28, '#fff');
  const kb = full ? 1 : eo(pr(t, Wd(4, 'realizado') - .2, 1.2)); rr(cc, 132, 590, 520, 6, 3); cc.fillStyle = 'rgba(255,255,255,.18)'; cc.fill(); rr(cc, 132, 590, 520 * .92 * kb, 6, 3); cc.fillStyle = '#7FE0B0'; cc.fill();
  [['REALIZADO', 'R$ 384.600', '92% da meta', '#9FE3C1'], ['PROJEÇÃO', 'R$ 412.000', 'no ritmo atual', '#C9D3E6'], ['FALTA POR DIA', 'R$ 11.800', 'até o fim do mês', '#FFC9C2']].forEach(([l, v2, s2, sc], i) => { const x = 880 + i * 170;
    txt(cc, l, x, 534, 10, '#C9D3E6', { ls: 1 }); txt(cc, v2, x, 561, 19, '#fff'); txt(cc, s2, x, 581, 10, sc, { w: 600 }); });
  // indicators row
  [['126', null], ['41', '32% conv.'], ['R$ 7.396', null], [null, null], [null, null]].forEach(([v2, s2], i) => { if (!v2) return; const x = 113 + i * 258; cover(cc, x + 14, 654, 200, 28, '#fff'); txt(cc, v2, x + 18, 676, 19, '#141B26'); if (s2) { cover(cc, x + 14, 683, 200, 16, '#fff'); txt(cc, s2, x + 18, 696, 10, '#6B7280', { w: 600 }); } });
}
function atencaoScreen(cc) {
  [[129, 'Orçamento #1982 · R$ 26.800 sem retorno há 4 dias'], [755, 'Cliente esperando resposta no WhatsApp há 2 h']].forEach(([x, s]) => { rr(cc, x, 162, 620, 34, 6); cc.fillStyle = '#FDE2E1'; cc.fill(); cc.lineWidth = 1; cc.strokeStyle = '#F5B5B2'; cc.stroke(); tri(cc, x + 19, 180, 10, '#B4443C'); txt(cc, s, x + 33, 184, 13, '#B4443C', { w: 600 }); });
  [[282, '126', null, '#5B6475'], [595, '58', '46%', '#7B3FC4'], [908, '41', '32%', '#0E7A4F'], [1222, 'R$ 384.600', null, '#E0645A']].forEach(([cx, v, s2], i, a) => {
    cover(cc, cx - 110, 304, 220, 26, SW.fun[i]); txt(cc, v, cx, 327, 20, a[i][3], { al: 'center' }); if (s2) { cover(cc, cx - 40, 336, 80, 14, SW.fun[i]); txt(cc, s2, cx, 347, 10, a[i][3], { al: 'center', w: 600 }); } });
  SELL.slice(0, 3).forEach(([, , v, ped, vis, conv, tk], i) => { const dy = [0, 138, 277][i];
    cover(cc, 1240, 466 + dy, 124, 24, SW.row); txt(cc, v, 1362, 484 + dy, 15, '#141B26', { al: 'right' });
    [[150, vis], [457, `${ped} · ${conv}`], [764, tk]].forEach(([x, s]) => { cover(cc, x - 1, 521 + dy, 180, 17, SW.cell); txt(cc, s, x, 535 + dy, 12, '#141B26'); }); });
}
function equipeScreen(cc, t) {
  kpis(cc);
  cover(cc, 1200, 336, 196, 30, SW.pg); txt(cc, 'R$ 384.600', 1300, 358, 17, '#141B26', { al: 'right' }); txt(cc, '· 52 pedidos', 1392, 358, 15, '#4B5563', { al: 'right', w: 600 });
  cover(cc, 100, 390, 420, 34, SW.pg);
  rr(cc, 112, 392, 1280, 376, 14); cc.fillStyle = '#fff'; cc.fill(); cc.lineWidth = 1; cc.strokeStyle = '#E6E8EB'; cc.stroke();
  const COL = [[140, 'VENDEDOR'], [600, 'VENDAS'], [780, 'PEDIDOS'], [920, 'VISITAS'], [1060, 'CONVERSÃO'], [1240, 'TICKET']];
  COL.forEach(([x, l]) => txt(cc, l, x, 424, 11, '#6B7280', { ls: 1 })); cover(cc, 112, 438, 1280, 1, '#EEF0F2');
  SELL.forEach(([ini, n, v, ped, vis, conv, tk], i) => { const k = pr(t, SC[7].voStart + .6 + i * .2, .4); if (k <= 0) return; const y = 440 + i * 64;
    cc.save(); cc.globalAlpha *= clamp(k * 2); avatar(cc, 162, y + 32, 18, ini, '#FBE9E6'); txt(cc, n, 192, y + 38, 16, '#141B26');
    [[600, v], [780, ped], [920, vis], [1060, conv], [1240, tk]].forEach(([x, s]) => txt(cc, s, x, y + 38, 15, '#141B26', { w: 600 }));
    if (i < 4) cover(cc, 130, y + 63, 1244, 1, '#F1F2F4'); cc.restore(); });
  if (t > Wd(7, 'pdf') - .05) { rr(cc, 456, 330, 152, 36, 6); cc.fillStyle = '#141B26'; cc.fill(); txt(cc, '↓  Exportar PDF', 532, 354, 14, '#fff', { al: 'center' }); }
}
function orcScreen(cc, t) {
  kpis(cc);
  cover(cc, 455, 343, 140, 30, '#fff'); txt(cc, '2', 457, 366, 20, '#C77A0A');
  cover(cc, 777, 343, 200, 30, '#fff'); txt(cc, 'R$ 96.300', 779, 366, 20, '#1F8A57');
  const km = pr(t, Wd(8, 'transferir') + .25, .3); if (km <= 0) return; cc.save(); cc.globalAlpha *= clamp(km * 2);
  cc.shadowColor = 'rgba(20,27,38,.22)'; cc.shadowBlur = 24; cc.shadowOffsetY = 8; rr(cc, 1130, 622, 250, 204, 12); cc.fillStyle = '#fff'; cc.fill(); cc.shadowColor = 'transparent';
  txt(cc, 'TRANSFERIR PARA', 1150, 650, 11, '#6B7280', { ls: 1 });
  ['Amanda Mariano', 'Lucas Gonçalves', 'Gabriel Monteiro', 'Maria Eduarda'].forEach((n, i) => { const y = 662 + i * 40, on = i === 1 && t > Wd(8, 'transferir') + 1.0; if (on) { rr(cc, 1140, y, 230, 34, 8); cc.fillStyle = '#FBE9E6'; cc.fill(); } txt(cc, n, 1156, y + 23, 14, on ? '#C0554B' : '#141B26', { w: on ? 700 : 600 }); });
  cc.restore();
}
function etqScreen(cc, t) {
  kpis(cc);
  const ws = Wd(12, 'tamanho'), sel = t < ws - .1 ? 1 : t < ws + .5 ? 2 : t < ws + 1.0 ? 3 : t < ws + 1.5 ? 0 : 1;
  cover(cc, 108, 464, 520, 42, SW.pg);
  [[113, 224, 'Micro · 70/A4'], [233, 367, 'Pequena · 40/A4'], [376, 491, 'Média · 24/A4'], [500, 621, 'Grande · 15/A4']].forEach(([x0, x1, l], i) => { rr(cc, x0, 468, x1 - x0, 34, 17); cc.fillStyle = i === sel ? '#141B26' : '#fff'; cc.fill(); if (i !== sel) { cc.lineWidth = 1; cc.strokeStyle = '#E2E4E8'; cc.stroke(); } txt(cc, l, (x0 + x1) / 2, 490, 13, i === sel ? '#fff' : '#374151', { al: 'center', w: 600 }); });
  const per = [70, 40, 24, 15][sel], fol = Math.ceil(312 / per);
  cover(cc, 108, 530, 520, 34, SW.pg); txt(cc, `312 etiquetas · ${fol} folhas A4 (${per} por folha)`, 112, 552, 15, '#141B26', { w: 600 });
  const on = t > Wd(12, 'imprima') - .05; rr(cc, 1255, 526, 137, 44, 22); cc.fillStyle = on ? '#141B26' : '#9CA3AF'; cc.fill(); txt(cc, 'Imprimir', 1323, 554, 15, '#fff', { al: 'center' });
  // A4 sheets preview
  for (let s = 0; s < 3; s++) { const k = pr(t, SC[12].voStart + .8 + s * .25, .5); if (k <= 0) continue; const x = 112 + s * 250, y = 612 + (1 - eo(k)) * 40;
    cc.save(); cc.globalAlpha *= clamp(k * 2); cc.shadowColor = 'rgba(20,27,38,.12)'; cc.shadowBlur = 14; rr(cc, x, y, 220, 230, 6); cc.fillStyle = '#fff'; cc.fill(); cc.shadowColor = 'transparent';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { qr(cc, x + 16 + i * 50, y + 16 + j * 54, 38, s * 16 + i * 4 + j + 3); } cc.restore(); }
}
function aguiaCardsScreen(cc, t) {
  const kv = pr(t, Wd(16, 'ver') + .2, .3) * (1 - pr(t, Wd(16, 'entrar') - .4, .3));
  if (kv > 0) { cc.save(); cc.globalAlpha *= clamp(kv * 2); cc.shadowColor = 'rgba(20,27,38,.22)'; cc.shadowBlur = 24; cc.shadowOffsetY = 8; rr(cc, 137, 560, 369, 132, 12); cc.fillStyle = '#fff'; cc.fill(); cc.shadowColor = 'transparent';
    txt(cc, 'ÚLTIMAS MENSAGENS', 155, 586, 11, '#6B7280', { ls: 1 });
    rr(cc, 155, 598, 300, 38, 10); cc.fillStyle = '#E7F6EE'; cc.fill(); txt(cc, 'Vendedor: Oi! Conseguiu ver o orçamento?', 167, 622, 12, '#141B26', { w: 600 }); txt(cc, 'há 7 dias · sem resposta', 155, 660, 11, '#B4443C', { w: 600 }); cc.restore(); }
  if (t > Wd(16, 'entrar') + .15) { rr(cc, 137, 702, 369, 44, 8); cc.fillStyle = '#1F8A57'; cc.fill(); txt(cc, '✓  Você está apoiando', 321, 730, 16, '#fff', { al: 'center' }); }
}
function cacaOverlay(cc, t) {
  const k = pr(t, Wd(17, 'modo') - .1, .45) * (1 - pr(t, Wd(17, 'desempenho') - .3, .35)); if (k <= 0) return;
  cc.save(); cc.globalAlpha *= clamp(k * 1.5); cc.fillStyle = 'rgba(20,27,38,.55)'; cc.fillRect(64, 0, 1376, 842);
  const s = 1.1 * (.92 + .08 * eo(k)), w = 418 * s, h = 420 * s, x = 752 - w / 2, y = 420 - h / 2 + 20;
  cc.shadowColor = 'rgba(0,0,0,.35)'; cc.shadowBlur = 40; cc.drawImage(IMG.aguia, 112, 422, 418, 420, x, y, w, h); cc.shadowColor = 'transparent';
  rr(cc, 752 - 110, y - 52, 220, 36, 18); cc.fillStyle = '#fff'; cc.fill(); txt(cc, '1 de 12 · foco total', 752, y - 28, 14, '#141B26', { al: 'center' });
  cc.restore();
}
function approvalInfo(c, t) {
  const S = SC[10], X = 820, Y = 170, Wb = 1020;
  const p = ap(t, S.voStart - .3, .6), ko = eio(pr(t, S.voEnd + .5, .4)); if (p.a <= 0 || ko >= 1) return;
  c.save(); c.globalAlpha = p.a * (1 - ko); card(c, X, Y, Wb, 730, { r: 32 });
  txt(c, 'QUEM APROVA O DESCONTO', X + 50, Y + 70, 20, C.coral, { ls: 5 });
  const rows = [['Vendedor', 'dentro da alçada dele', .26, '#E3E9F3', C.slate, 'alcada'], ['Líder da loja', 'até 25%', .55, C.coral, '#fff', 'vinte'], ['Coordenação', 'até 31%', .7, '#F6C9A0', C.ink, 'coordenacao'], ['Superadmin', 'sem limite', 1, C.ink, '#fff', 'superadmin']];
  rows.forEach(([who, lim, f, bg, fg, w], i) => { const q = ap(t, Wd(10, w) - .3, .5); if (q.a <= 0) return; const y = Y + 120 + i * 120 + q.dy;
    c.save(); c.globalAlpha *= q.a; txt(c, who, X + 50, y + 34, 30, C.ink); txt(c, lim, X + 50, y + 72, 24, C.slate, { w: 600 });
    const bx = X + 360, bw = (Wb - 410) * f * eo(pr(t, Wd(10, w) - .1, .7)); rr(c, bx, y + 14, Wb - 410, 54, 27); c.fillStyle = '#F3F4F6'; c.fill(); rr(c, bx, y + 14, Math.max(54, bw), 54, 27); c.fillStyle = bg; c.fill();
    if (i === 1) { c.lineWidth = 4; c.strokeStyle = C.coral; rr(c, X + 30, y - 8, Wb - 60, 104, 22); c.stroke(); txt(c, 'VOCÊ', bx + Math.max(54, bw) - 24, y + 50, 18, fg, { al: 'right', ls: 3 }); }
    c.restore(); });
  const kr = ap(t, Wd(10, 'responda') - .3, .5); if (kr.a > 0) { c.save(); c.globalAlpha *= kr.a; pill(c, 'Responda rápido: o cliente está esperando', X + Wb / 2, Y + 680 + kr.dy, 26, C.ink, '#fff', 1, { al: 'center' }); c.restore(); }
  c.restore();
}
function escalaInfo(c, t) {
  const S = SC[11], X = 820, Y = 200, Wb = 1020;
  const p = ap(t, S.voStart - .3, .6), ko = eio(pr(t, SC[12].voStart - .9, .4)); if (p.a <= 0 || ko >= 1) return;
  c.save(); c.globalAlpha = p.a * (1 - ko); card(c, X, Y, Wb, 640, { r: 32 });
  txt(c, 'ESCALA DA SEMANA', X + 50, Y + 66, 20, C.coral, { ls: 5 });
  const days = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'], cx0 = X + 270, cw = 102;
  days.forEach((d, j) => txt(c, d, cx0 + j * cw + cw / 2 - 6, Y + 118, 16, C.slate, { al: 'center', ls: 2 }));
  const plan = ['TTTFTTT', 'TTTTFTF', 'FTTTTTT', 'EEEEEEE', 'TTFTTTT'], col = { T: ['#E3E9F3', C.slate], F: [C.coralL, C.coral], E: ['#FFF1D6', '#B07A12'] };
  SELL.forEach(([ini, n], i) => { const y = Y + 150 + i * 80; txt(c, n.split(' ')[0], X + 50, y + 42, 26, C.ink);
    [...plan[i]].forEach((ch, j) => { const k = pr(t, S.voStart + .2 + (i * 7 + j) * .03, .3); if (k <= 0) return; c.save(); c.globalAlpha *= clamp(k * 2); rr(c, cx0 + j * cw, y + 8, cw - 14, 50, 12); c.fillStyle = col[ch][0]; c.fill(); txt(c, ch === 'T' ? 'T' : ch === 'F' ? 'F' : 'Fé', cx0 + j * cw + (cw - 14) / 2, y + 42, 20, col[ch][1], { al: 'center' }); c.restore(); }); });
  [['Trabalho', 'T', 'trabalho'], ['Folga', 'F', 'folga'], ['Férias', 'E', 'ferias']].forEach(([l, ch, w], i) => { const q = ap(t, Wd(11, w) - .2, .4); if (q.a <= 0) return; const x = X + 270 + i * 220, y = Y + 590;
    c.save(); c.globalAlpha *= q.a; rr(c, x, y - 26, 40, 34, 10); c.fillStyle = col[ch][0]; c.fill(); txt(c, l, x + 54, y, 24, C.ink); c.restore(); });
  c.restore();
}
function summary(c, t) {
  const S = SC[18], t0 = S.voStart - .4, t1 = Wd(18, 'antes') - .4; if (t < t0 - .1 || t > t1 + .6) return;
  const ko = eio(pr(t, t1, .5)); c.save(); c.globalAlpha = 1 - ko;
  kicker(c, 'A ROTINA DO LÍDER', 960, 300, t, t0, { size: 24, al: 'center' });
  const st = [['AO ABRIR A LOJA', 'Contatos do dia', 'e Atenção do líder', 'abrir'], ['DURANTE O DIA', 'Aprovações', 'responda rápido', 'durante'], ['SEMPRE QUE POSSÍVEL', 'Central Águia', 'oportunidades em risco', 'sempre']];
  st.forEach(([k1, a, b, w], i) => { const q = ap(t, Wd(18, w) - .25, .5); if (q.a <= 0) return; const x = 290 + i * 460, y = 390 + q.dy;
    c.save(); c.globalAlpha *= q.a; card(c, x, y, 420, 320, { r: 28 }); txt(c, k1, x + 34, y + 70, 20, C.coral, { ls: 4 }); txt(c, a, x + 34, y + 150, 38, C.ink, { mw: 360 }); txt(c, b, x + 34, y + 196, 22, C.slate, { w: 600, mw: 360 }); c.fillStyle = C.coral; c.fillRect(x + 34, y + 236, 60, 5); c.restore(); });
  c.restore();
}
function checklist(c, t) {
  const t0 = Wd(18, 'antes') - .2, t1 = SC[19].voStart - .6; if (t < t0 - .1 || t > t1 + .6) return;
  const p = ap(t, t0, .6), ko = eio(pr(t, t1, .5)); c.save(); c.globalAlpha = p.a * (1 - ko);
  card(c, 400, 190, 1120, 700, { r: 36 }); txt(c, 'CHECKLIST · FAÇA AGORA NO SEU PAINEL', 460, 265, 20, C.coral, { ls: 5 });
  const items = ['Cobrei os 20 contatos do dia', 'Li a Atenção do líder', 'Conferi a meta e quanto falta por dia', 'Respondi as aprovações', 'Entrei como Águia em uma oportunidade'];
  items.forEach((s, i) => { const tt = t0 + .6 + i * .6, y = 320 + i * 108; const k = pr(t, tt, .4);
    rr(c, 460, y, 1000, 82, 18); c.fillStyle = k > 0 ? '#F4FBF7' : '#F6F7F9'; c.fill(); checkbox(c, 488, y + 22, 38, pr(t, tt + .2, .4)); txt(c, s, 550, y + 52, 30, C.ink, { a: .4 + .6 * clamp(k * 2), mw: 880 }); });
  c.restore();
}
// ---------- main composition ----------
const CS = [2, 7, 13];
const TCH = () => CS.map(i => SC[i].voStart - 3.4);
function scn(t, i, a = .8) { return t > SC[i].voStart - a && t < (i + 1 < SC.length ? SC[i + 1].voStart : 1e9); }
async function composite(c, t) {
  const S = SC, D_ = CUES.duration, tCh = TCH();
  const tB0 = 5.9, tTab0 = S[0].voStart - .35, tStage0 = S[1].voStart - .45, tClose = S[19].voStart - .5;
  const inOpen = t < 6.6, inBroll = t >= tB0 && t < tTab0 + .3, inTab = t >= tTab0 && t < tStage0 + .45, inClose = t >= tClose;
  drawBG(c, t); upd3D(t);
  const showStage = t >= tStage0 && t < tClose + .8;
  const E = (i, w, n) => Wd(i, w, n);
  if (showStage) {
    chrome(c, t, eo(pr(t, tStage0, .6)) * (1 - eio(pr(t, S[18].voStart - .8, .5))));
    // 1 · intro
    if (t < tCh[0] + .5) {
      head(c, t, 'EPISÓDIO 05 · LIDERANÇA', 'A loja', 'em uma tela.', S[1].voStart - .3, S[1].voEnd + .8);
      bullet(c, t, 'Líderes de loja', null, 600, E(1, 'lideres') - .3, S[1].voEnd + .8, { icon: 'spark' });
      bullet(c, t, 'e Líderes Águia', null, 680, E(1, 'lideres', 2) - .3, S[1].voEnd + .8, { icon: 'shield' });
      tag(c, t, 'Para líderes', E(1, 'video') - .2, S[1].voEnd + .7, { y: 880, bg: C.coral });
      tabletShot(c, IMG.resumo, t, [[tStage0, 720, 421, 1], [S[1].voEnd, 720, 400, 1.05]], { draw: withScreen(cc => resumoScreen(cc, t, true)) });
    }
    // 2 · visão da loja
    if (t > tCh[0] + 2.4 && t < S[3].voStart) {
      head(c, t, 'CAPÍTULO 01', 'Visão', 'da loja.', S[2].voStart - .3, S[2].voEnd + .4);
      [['Vendas de hoje e do mês', 'online + loja', 'vendas'], ['Meta e tíquete médio', null, 'meta'], ['Visitas e orçamentos abertos', null, 'visitas'], ['O olhinho esconde os valores', null, 'olhinho']].forEach(([a, b, w], i) => bullet(c, t, a, b, 570 + i * 78 + (i ? 20 : 0), E(2, w) - .2, S[2].voEnd + .4, { n: String(i + 1) }));
      tag(c, t, 'A loja em uma tela', E(2, 'numeros') - .2, S[2].voEnd + .4, { y: 900 });
      const map = tabletShot(c, IMG.resumo, t, [[S[2].voStart - .6, 720, 421, 1], [S[2].voStart + .3, 750, 350, 1.3], [E(2, 'olhinho') - .4, 1150, 250, 1.6]], { draw: withScreen(cc => resumoScreen(cc, t, true)) });
      [['vendas', 113, 530], ['meta', 544, 960], ['visitas', 974, 1391]].forEach(([w, x0, x1]) => { const a = map(x0, 151), b = map(x1, 246); boxHi(c, a[0], a[1], b[0], b[1], t, E(2, w) - .15, E(2, w) + 1.4); });
      const [ex, ey] = map(1363, 71); ring(c, ex, ey, 48, t, E(2, 'olhinho') - .1);
    }
    // 3 · contatos do dia
    if (scn(t, 3)) {
      head(c, t, 'CAPÍTULO 01', 'Contatos', 'do dia.', S[3].voStart - .3, S[3].voEnd + .4);
      bullet(c, t, '20 por vendedor, por dia', 'contados pelo envio na plataforma', 580, E(3, 'vinte') - .2, S[3].voEnd + .4, { n: '1' });
      bullet(c, t, 'Quem já bateu hoje', 'e quantos dias no mês', 690, E(3, 'bateu') - .3, S[3].voEnd + .4, { n: '2' });
      bullet(c, t, 'Este mês × Mês passado', null, 800, E(3, 'passado') - .3, S[3].voEnd + .4, { n: '3' });
      tag(c, t, '20 contatos por dia', E(3, 'vinte') - .2, S[3].voEnd + .4, { y: 900, bg: C.coral });
      const map = tabletShot(c, IMG.resumo, t, [[S[3].voStart - .6, 750, 380, 1.35], [E(3, 'bateu') - .4, 750, 390, 1.5], [E(3, 'passado') - .4, 1150, 430, 1.8]], { draw: withScreen(cc => resumoScreen(cc, t)) });
      let a = map(113, 307), b = map(1391, 478); boxHi(c, a[0], a[1], b[0], b[1], t, E(3, 'contatos') - .15, E(3, 'bateu') - .3);
      a = map(126, 364); b = map(1378, 402); boxHi(c, a[0], a[1], b[0], b[1], t, E(3, 'bateu') - .15, E(3, 'passado') - .3);
      const [px, py] = map(1318, 443); ring(c, px, py, 44, t, E(3, 'passado') - .1);
      const cp = cursorAt(t, [[E(3, 'passado') - .7, px + 160, py + 120], [E(3, 'passado') - .1, px, py], [E(3, 'cobranca'), px, py]]); if (cp) cursor(c, cp[0], cp[1], pr(t, E(3, 'passado') - .05, .4));
    }
    // 4 · meta da loja
    if (scn(t, 4)) {
      head(c, t, 'CAPÍTULO 01', 'Meta', 'da loja.', S[4].voStart - .3, S[4].voEnd + .4);
      [['Realizado', 'realizado'], ['Projeção no ritmo atual', 'projecao'], ['Quanto falta por dia', 'falta']].forEach(([a, w], i) => bullet(c, t, a, null, 580 + i * 72, E(4, w) - .2, S[4].voEnd + .4, { n: String(i + 1) }));
      bullet(c, t, 'Visitas, conversões, leads', 'e orçamentos logo abaixo', 820, E(4, 'visitas') - .3, S[4].voEnd + .4, { icon: 'spark' });
      tag(c, t, 'Quanto falta por dia', E(4, 'falta') - .2, S[4].voEnd + .4, { y: 920, bg: C.coral });
      const map = tabletShot(c, IMG.resumo, t, [[S[4].voStart - .6, 750, 549, 1.4], [E(4, 'realizado') - .4, 1050, 550, 1.75], [E(4, 'visitas') - .5, 750, 640, 1.3]], { draw: withScreen(cc => resumoScreen(cc, t, true)) });
      [['realizado', 870, 1035], ['projecao', 1040, 1205], ['falta', 1210, 1385]].forEach(([w, x0, x1]) => { const a = map(x0, 515), b = map(x1, 592); boxHi(c, a[0], a[1], b[0], b[1], t, E(4, w) - .15, E(4, w) + 1.2); });
      const a = map(113, 623), b = map(1391, 712); boxHi(c, a[0], a[1], b[0], b[1], t, E(4, 'visitas') - .15);
    }
    // 5 · atenção do líder
    if (scn(t, 5)) {
      head(c, t, 'CAPÍTULO 01', 'Atenção', 'do líder.', S[5].voStart - .3, S[5].voEnd + .4);
      [['Orçamento grande sem retorno', 'orcamento'], ['Cliente esperando', 'esperando'], ['Vendedor sem visita no mês', 'visita'], ['Sem meta cadastrada', 'cadastrada']].forEach(([a, w], i) => bullet(c, t, a, null, 570 + i * 70, E(5, w) - .2, S[5].voEnd + .4, { n: String(i + 1) }));
      tag(c, t, 'Resolva de cima para baixo', E(5, 'resolva') - .3, S[5].voEnd + .4, { y: 900, bg: C.coral });
      const map = tabletShot(c, IMG.atencao, t, [[S[5].voStart - .6, 720, 421, 1], [S[5].voStart + .3, 752, 330, 1.2]], { draw: withScreen(cc => atencaoScreen(cc)) });
      [['orcamento', 129, 162, 749, 196], ['esperando', 755, 162, 1375, 196], ['visita', 129, 42, 1375, 115], ['cadastrada', 129, 122, 1375, 155]].forEach(([w, x0, y0, x1, y1]) => { const a = map(x0, y0), b = map(x1, y1); boxHi(c, a[0], a[1], b[0], b[1], t, E(5, w) - .15, E(5, w) + 1.1); });
    }
    // 6 · funil e performance
    if (scn(t, 6) && t < tCh[1]) {
      head(c, t, 'CAPÍTULO 01', 'Funil e', 'performance.', S[6].voStart - .3, S[6].voEnd + .4);
      bullet(c, t, 'Funil da loja no mês', null, 580, E(6, 'funil') - .2, S[6].voEnd + .4, { n: '1' });
      bullet(c, t, 'Cada vendedor', 'visitas, conversão, tíquete, pipeline', 660, E(6, 'performance') - .2, S[6].voEnd + .4, { n: '2' });
      bullet(c, t, 'Ordene e veja', 'quem precisa da sua ajuda', 770, E(6, 'ordene') - .2, S[6].voEnd + .4, { n: '3' });
      tag(c, t, 'Quem precisa de ajuda?', E(6, 'ajuda') - .5, S[6].voEnd + .4, { y: 900 });
      const map = tabletShot(c, IMG.atencao, t, [[S[6].voStart - .6, 752, 305, 1.3], [E(6, 'performance') - .4, 752, 560, 1.2], [E(6, 'ordene') - .4, 1200, 430, 1.8]], { draw: withScreen(cc => atencaoScreen(cc)) });
      let a = map(113, 230), b = map(1391, 380); boxHi(c, a[0], a[1], b[0], b[1], t, E(6, 'funil') - .15, E(6, 'performance') - .3);
      a = map(129, 450); b = map(1375, 580); boxHi(c, a[0], a[1], b[0], b[1], t, E(6, 'performance') - .15, E(6, 'ordene') - .3);
      a = map(1085, 414); b = map(1375, 437); boxHi(c, a[0], a[1], b[0], b[1], t, E(6, 'ordene') - .15);
    }
    // 7 · equipe
    if (t > tCh[1] + 2.4 && t < S[8].voStart) {
      head(c, t, 'CAPÍTULO 02', 'Aba', 'Equipe.', S[7].voStart - .3, S[7].voEnd + .4);
      bullet(c, t, 'Cada vendedor no período', 'vendas, visitas, conversão, tíquete', 590, E(7, 'desempenho') - .2, S[7].voEnd + .4, { n: '1' });
      bullet(c, t, 'Escolha as datas', null, 700, E(7, 'datas') - .3, S[7].voEnd + .4, { n: '2' });
      bullet(c, t, 'Exporte em PDF', 'para a reunião com o time', 780, E(7, 'pdf') - .3, S[7].voEnd + .4, { n: '3' });
      tag(c, t, 'Cada vendedor', E(7, 'equipe') - .2, S[7].voEnd + .4, { y: 900, bg: C.coral });
      const map = tabletShot(c, IMG.equipe, t, [[S[7].voStart - .6, 720, 421, 1], [E(7, 'equipe') - .3, 280, 280, 2.1], [E(7, 'desempenho') - .4, 752, 560, 1.2], [E(7, 'datas') - .4, 360, 345, 1.9]], { draw: withScreen(cc => equipeScreen(cc, t)) });
      const [qx, qy] = map(276, 270); ring(c, qx, qy, 54, t, E(7, 'equipe') - .1);
      let a = map(112, 312), b = map(608, 366); boxHi(c, a[0], a[1], b[0], b[1], t, E(7, 'datas') - .15, E(7, 'pdf') - .3);
      const [px, py] = map(532, 348); const cp = cursorAt(t, [[E(7, 'pdf') - .6, px + 140, py + 110], [E(7, 'pdf') - .1, px, py], [S[7].voEnd + .4, px, py]]); if (cp) cursor(c, cp[0], cp[1], pr(t, E(7, 'pdf') - .05, .4));
    }
    // 8 · orçamentos
    if (scn(t, 8)) {
      head(c, t, 'CAPÍTULO 02', 'Aba', 'Orçamentos.', S[8].voStart - .3, S[8].voEnd + .4);
      bullet(c, t, 'Aberto, vencendo, convertidos', 'e o valor em aberto', 570, E(8, 'aberto') - .2, S[8].voEnd + .4, { n: '1' });
      bullet(c, t, 'Busque e filtre', 'os de maior valor, e cobre', 680, E(8, 'busque') - .2, S[8].voEnd + .4, { n: '2' });
      bullet(c, t, 'Transferir orçamento', 'para outro vendedor da loja', 790, E(8, 'transferir') - .3, S[8].voEnd + .4, { n: '3' });
      tag(c, t, 'Cobre o retorno', E(8, 'cobre') - .3, S[8].voEnd + .4, { y: 910, bg: C.coral });
      const map = tabletShot(c, IMG.orcamentos, t, [[S[8].voStart - .6, 720, 421, 1], [S[8].voStart + .3, 752, 350, 1.3], [E(8, 'busque') - .4, 752, 470, 1.25], [E(8, 'transferir') - .5, 1150, 640, 1.6]], { draw: withScreen(cc => orcScreen(cc, t)) });
      let a = map(112, 310), b = map(1392, 388); boxHi(c, a[0], a[1], b[0], b[1], t, E(8, 'aberto') - .15, E(8, 'busque') - .3);
      a = map(112, 404); b = map(1392, 466); boxHi(c, a[0], a[1], b[0], b[1], t, E(8, 'busque') - .15, E(8, 'maior') + .2);
      a = map(1180, 520); b = map(1270, 745); boxHi(c, a[0], a[1], b[0], b[1], t, E(8, 'maior') - .15, E(8, 'transferir') - .4);
      const [px, py] = map(1328, 604); const cp = cursorAt(t, [[E(8, 'transferir') - .7, px - 150, py + 120], [E(8, 'transferir') + .1, px, py], [E(8, 'transferir') + .7, px, py], [E(8, 'transferir') + 1.0, px - 120, py + 74], [S[8].voEnd + .4, px - 120, py + 74]]);
      if (cp) cursor(c, cp[0], cp[1], Math.max(pr(t, E(8, 'transferir') + .1, .3) * (1 - pr(t, E(8, 'transferir') + .5, .2)), pr(t, E(8, 'transferir') + 1.0, .3)));
    }
    // 9 · pipeline e visitas + top oportunidades
    if (scn(t, 9)) {
      head(c, t, 'CAPÍTULO 02', 'Pipeline', 'e Visitas.', S[9].voStart - .3, S[9].voEnd + .4);
      bullet(c, t, 'Em que etapa está', 'cada cliente do time', 590, E(9, 'etapa') - .3, S[9].voEnd + .4, { n: '1' });
      bullet(c, t, 'Visitas registradas', null, 700, E(9, 'registradas') - .4, S[9].voEnd + .4, { n: '2' });
      bullet(c, t, 'Top oportunidades', 'os maiores orçamentos abertos', 780, E(9, 'top') - .2, S[9].voEnd + .4, { icon: 'spark' });
      tag(c, t, 'Funil do time', E(9, 'etapa') - .3, S[9].voEnd + .4, { y: 900 });
      const tsw = E(9, 'resumo') - .3, kx = pr(t, tsw, .5);
      if (kx < 1) { const map = tabletShot(c, IMG.resumo, t, [[S[9].voStart - .6, 720, 421, 1], [S[9].voStart + .2, 580, 270, 2.0]], { draw: withScreen(cc => resumoScreen(cc, t, true)) });
        let a = map(486, 256), b = map(578, 286); boxHi(c, a[0], a[1], b[0], b[1], t, E(9, 'pipeline') - .15); a = map(596, 256); b = map(680, 286); boxHi(c, a[0], a[1], b[0], b[1], t, E(9, 'visitas') - .15); }
      if (kx > 0) { c.save(); c.globalAlpha = eo(kx); const map = tabletShot(c, IMG.pipeline, t, [[tsw, 752, 530, 1.3]]); c.restore();
        const a = map(129, 380), b = map(1375, 640); boxHi(c, a[0], a[1], b[0], b[1], t, E(9, 'top') - .15); }
    }
    // 10 · aprovações
    if (scn(t, 10)) {
      head(c, t, 'CAPÍTULO 02', 'Aprovações.', null, S[10].voStart - .3, S[10].voEnd + .4);
      bullet(c, t, 'Descontos acima da alçada', 'do vendedor chegam para você', 560, E(10, 'descontos') - .2, S[10].voEnd + .4, { icon: 'doc' });
      bullet(c, t, 'Você aprova até 25%', 'coordenação: até 31%', 670, E(10, 'vinte') - .3, S[10].voEnd + .4, { icon: 'shield' });
      bullet(c, t, 'Superadmin: sem limite', null, 780, E(10, 'superadmin') - .3, S[10].voEnd + .4, { icon: 'spark' });
      tag(c, t, 'Líder até 25%', E(10, 'vinte') - .2, S[10].voEnd + .4, { y: 900, bg: C.coral });
      approvalInfo(c, t);
    }
    // 11 · escala
    if (scn(t, 11)) {
      head(c, t, 'CAPÍTULO 02', 'Escala.', null, S[11].voStart - .3, S[11].voEnd + .4);
      bullet(c, t, 'Trabalho, folga e férias', 'do time, só por dias', 580, E(11, 'trabalho') - .3, S[11].voEnd + .4, { icon: 'clock' });
      tag(c, t, 'Escala do time', E(11, 'escala') - .2, S[11].voEnd + .4, { y: 900 });
      escalaInfo(c, t);
    }
    // 12 · etiquetas
    if (scn(t, 12) && t < tCh[2]) {
      head(c, t, 'CAPÍTULO 02', 'Etiquetas', 'QR.', S[12].voStart - .3, S[12].voEnd + .4);
      bullet(c, t, 'QR de todos os produtos', 'de uma vez', 580, E(12, 'qr') - .2, S[12].voEnd + .4, { n: '1' });
      bullet(c, t, 'Escolha o tamanho', 'e imprima em folhas A4', 690, E(12, 'tamanho') - .3, S[12].voEnd + .4, { n: '2' });
      bullet(c, t, 'O tablet lê a etiqueta', 'e o item vai para o carrinho', 800, E(12, 'tablet') - .3, S[12].voEnd + .4, { n: '3' });
      tag(c, t, 'Escaneou, entrou no carrinho', E(12, 'carrinho') - .6, S[12].voEnd + .4, { y: 910, bg: C.coral });
      const map = tabletShot(c, IMG.etiquetas, t, [[S[12].voStart - .6, 720, 421, 1], [S[12].voStart + .3, 752, 480, 1.25], [E(12, 'tamanho') - .4, 420, 500, 1.8], [E(12, 'imprima') - .4, 1000, 560, 1.5], [E(12, 'tablet') - .4, 500, 700, 1.4]], { draw: withScreen(cc => etqScreen(cc, t)) });
      let a = map(112, 310), b = map(1392, 372); boxHi(c, a[0], a[1], b[0], b[1], t, E(12, 'etiquetas') - .15, E(12, 'tamanho') - .3);
      const [px, py] = map(1323, 548); ring(c, px, py, 52, t, E(12, 'imprima') - .1);
    }
    // 13 · central águia
    if (t > tCh[2] + 2.4 && t < S[14].voStart) {
      head(c, t, 'CAPÍTULO 03', 'Central', 'Águia.', S[13].voStart - .3, S[13].voEnd + .4);
      bullet(c, t, 'Não substitui', 'o vendedor nem o líder da loja', 590, E(13, 'substitui') - .2, S[13].voEnd + .4, { n: '1' });
      bullet(c, t, 'Reforço em oportunidades', 'em risco, de qualquer loja', 700, E(13, 'reforco') - .3, S[13].voEnd + .4, { n: '2' });
      bullet(c, t, 'Devolve com o resultado', 'registrado', 810, E(13, 'devolve') - .2, S[13].voEnd + .4, { n: '3' });
      tag(c, t, 'Águia = reforço', E(13, 'reforco') - .2, S[13].voEnd + .4, { y: 910, bg: C.coral });
      const map = tabletShot(c, IMG.aguia, t, [[S[13].voStart - .6, 720, 421, 1], [S[13].voStart + .4, 520, 260, 1.6]]);
      const a = map(180, 112), b = map(690, 145); boxHi(c, a[0], a[1], b[0], b[1], t, E(13, 'substitui') - .15);
    }
    // 14 · números da central
    if (scn(t, 14)) {
      head(c, t, 'CAPÍTULO 03', 'Números', 'da Central.', S[14].voStart - .3, S[14].voEnd + .4);
      [['Oportunidades disponíveis', 'oportunidades'], ['Valor em risco', 'risco'], ['Em apoio agora', 'apoiando'], ['Recuperado hoje', 'recuperado']].forEach(([a, w], i) => bullet(c, t, a, null, 570 + i * 72, E(14, w) - .2, S[14].voEnd + .4, { n: String(i + 1) }));
      tag(c, t, 'Valor em risco', E(14, 'risco') - .2, S[14].voEnd + .4, { y: 900, bg: C.coral });
      const map = tabletShot(c, IMG.aguia, t, [[S[14].voStart - .6, 752, 330, 1.3], [E(14, 'risco') - .3, 752, 330, 1.35]]);
      [['oportunidades', 112], ['risco', 435], ['apoiando', 758], ['recuperado', 1081]].forEach(([w, x0]) => { const a = map(x0, 185), b = map(x0 + 311, 278); boxHi(c, a[0], a[1], b[0], b[1], t, E(14, w) - .15, E(14, w) + 1.2); });
    }
    // 15 · cards de oportunidade
    if (scn(t, 15)) {
      head(c, t, 'CAPÍTULO 03', 'Cards de', 'oportunidade.', S[15].voStart - .3, S[15].voEnd + .4, { size: 64 });
      bullet(c, t, 'Valor, produto, cliente', 'vendedor e líder da loja', 560, E(15, 'valor') - .2, S[15].voEnd + .4, { n: '1' });
      bullet(c, t, 'Quando vence', 'e a última interação', 660, E(15, 'vence') - .3, S[15].voEnd + .4, { n: '2' });
      bullet(c, t, 'Por que apareceu aqui', 'o motivo do alerta', 760, E(15, 'motivo') - .6, S[15].voEnd + .4, { n: '3' });
      tag(c, t, 'Crítica · Alta · Atenção', E(15, 'prioridade') - .2, S[15].voEnd + .4, { y: 900, bg: C.coral });
      const map = tabletShot(c, IMG.aguia, t, [[S[15].voStart - .6, 752, 560, 1.2], [E(15, 'valor') - .3, 330, 560, 1.8], [E(15, 'motivo') - 1.2, 330, 700, 1.8], [E(15, 'filtra') - .4, 420, 390, 1.6]]);
      [['valor', 137, 505, 340, 547], ['produto', 137, 545, 506, 588], ['vendedor', 137, 592, 506, 640], ['vence', 137, 648, 506, 684], ['motivo', 130, 692, 512, 842]].forEach(([w, x0, y0, x1, y1], i, arr) => { const a = map(x0, y0), b = map(x1, y1); boxHi(c, a[0], a[1], b[0], b[1], t, E(15, w) - .15, i < arr.length - 1 ? E(15, arr[i + 1][0]) - .2 : E(15, 'filtra') - .3); });
      let a = map(112, 372), b = map(313, 403); boxHi(c, a[0], a[1], b[0], b[1], t, E(15, 'filtra') - .1, E(15, 'prioridade') - .2);
      [['critica', 497, 561], ['alta', 568, 617], ['atencao', 624, 701]].forEach(([w, x0, x1]) => { const a2 = map(x0, 372), b2 = map(x1, 403); boxHi(c, a2[0], a2[1], b2[0], b2[1], t, E(15, w) - .15, E(15, w) + .9); });
    }
    // 16 · entrar como águia
    if (scn(t, 16)) {
      head(c, t, 'CAPÍTULO 03', 'Entrar como', 'Águia.', S[16].voStart - .3, S[16].voEnd + .4);
      bullet(c, t, 'Ver últimas mensagens', 'entenda a conversa', 580, E(16, 'ver') - .2, S[16].voEnd + .4, { n: '1' });
      bullet(c, t, 'Entrar como Águia', 'assuma o apoio', 690, E(16, 'entrar') - .2, S[16].voEnd + .4, { n: '2' });
      bullet(c, t, 'Bônus Águia estimado', null, 800, E(16, 'bonus') - .2, S[16].voEnd + .4, { icon: 'spark' });
      tag(c, t, 'O vendedor continua dono da venda', E(16, 'dono') - .9, S[16].voEnd + .4, { y: 900, bg: C.coral, size: 28 });
      const map = tabletShot(c, IMG.aguia_cards, t, [[S[16].voStart - .6, 720, 421, 1], [S[16].voStart + .2, 322, 560, 1.75], [E(16, 'entrar') - .4, 322, 660, 1.75]], { draw: withScreen(cc => aguiaCardsScreen(cc, t)) });
      const [vx, vy] = map(240, 540), [ex2, ey2] = map(321, 724);
      const cp = cursorAt(t, [[S[16].voStart + .3, vx + 160, vy + 120], [E(16, 'ver') - .05, vx, vy], [E(16, 'entrar') - .6, vx, vy], [E(16, 'entrar') - .05, ex2, ey2], [S[16].voEnd + .4, ex2, ey2]]);
      if (cp) cursor(c, cp[0], cp[1], Math.max(pr(t, E(16, 'ver'), .3) * (1 - pr(t, E(16, 'ver') + .4, .2)), pr(t, E(16, 'entrar'), .3)));
      const a = map(137, 661), b = map(506, 690); boxHi(c, a[0], a[1], b[0], b[1], t, E(16, 'bonus') - .15);
    }
    // 17 · modo caça, desempenho e configurações
    if (scn(t, 17)) {
      head(c, t, 'CAPÍTULO 03', 'Modo Caça', 'e Desempenho.', S[17].voStart - .3, S[17].voEnd + .4, { size: 64 });
      bullet(c, t, 'Modo Caça', 'uma oportunidade por vez', 580, E(17, 'modo') - .2, S[17].voEnd + .4, { n: '1' });
      bullet(c, t, 'Desempenho', 'seus resultados e bônus', 690, E(17, 'desempenho') - .2, S[17].voEnd + .4, { n: '2' });
      bullet(c, t, 'Configurações', 'as regras do Águia', 800, E(17, 'configuracoes') - .2, S[17].voEnd + .4, { n: '3' });
      tag(c, t, 'Foco total', E(17, 'foco') - .2, S[17].voEnd + .4, { y: 910, bg: C.coral });
      const map = tabletShot(c, IMG.aguia, t, [[S[17].voStart - .6, 720, 421, 1], [E(17, 'desempenho') - .4, 420, 330, 1.9]], { draw: withScreen(cc => cacaOverlay(cc, t)) });
      [['desempenho', 412, 552], ['configuracoes', 560, 692]].forEach(([w, x0, x1]) => { const a = map(x0, 302), b = map(x1, 349); boxHi(c, a[0], a[1], b[0], b[1], t, E(17, w) - .15, E(17, w) + 1.4); });
    }
    summary(c, t); checklist(c, t);
  }
  if (showStage) heroFX(c);
  renderer.render(scene, camera); if (showStage) c.drawImage(glc, 0, 0);
  let cardOn = 0; CHAPS.forEach(([n, title], i) => { cardOn = Math.max(cardOn, chapterCard(c, t, n, title, tCh[i])); }); if (cardOn > 0) { c.save(); c.globalAlpha = cardOn; c.drawImage(glc, 0, 0); c.restore(); }
  if (inBroll || inTab) {
    const aOut = 1 - eio(pr(t, tStage0, .45)); c.save(); c.globalAlpha = aOut;
    if (inBroll) { await drawBroll(c, 'abertura', t, tB0, { speed: .8, dur: 6 });
      const k = ap(t, tB0 + .9, .7); if (k.a > 0) { c.save(); c.globalAlpha *= k.a * (1 - pr(t, tTab0 - .4, .4)); txt(c, 'EPISÓDIO 05', 140, 790, 22, C.coral, { ls: 8 }); txt(c, 'Painel do Líder', 136, 870, 76, '#FFFFFF'); txt(c, 'e Central Águia', 140, 930, 40, 'rgba(255,255,255,.88)'); c.restore(); } }
    if (inTab) { await drawBroll(c, 'tablet_res', t, tTab0, { letterbox: .6, dur: 10 }); const a0 = 1 - clamp(pr(t, tTab0, .35)); if (a0 > 0) { c.save(); c.globalAlpha *= a0; await drawBroll(c, 'abertura', t, tB0, { speed: .8 }); c.restore(); }
      pill(c, 'Não descubra no fim do mês', 140, 260, 28, 'rgba(20,27,38,.82)', '#fff', pr(t, Wd(0, 'problema') - .2, .5), { shadow: true });
      pill(c, 'Descubra logo cedo', 140, 346, 28, C.coral, '#fff', pr(t, Wd(0, 'cedo') - .2, .5), { shadow: true });
      tag(c, t, 'Aqui, no Painel do Líder', Wd(0, 'aqui') - .3, tStage0 + .4, { y: 860, bg: C.ink, size: 32 }); }
    c.restore();
  }
  if (inOpen) { opening(c, t); renderer.render(scene, camera); c.drawImage(glc, 0, 0); const kw = openingText(c, t);
    if (kw > 0) { c.save(); c.beginPath(); c.arc(960, 540, 1200 * kw, 0, Math.PI * 2); c.clip(); await drawBroll(c, 'abertura', t, tB0, { speed: .8 }); c.restore(); } }
  if (inClose) {
    const kc = eio(pr(t, tClose, .8)); c.save(); c.globalAlpha = kc; await drawBroll(c, 'fechamento', t, tClose, { speed: .75, dur: 8 }); c.restore();
    const k = ap(t, tClose + .7, .7); if (k.a > 0) { c.save(); c.globalAlpha = k.a * (1 - pr(t, D_ - 5.9, .5)); txt(c, 'SÉRIE COMPLETA', 140, 760, 22, C.coral, { ls: 8 }); txt(c, 'Do começo do dia à Central Águia', 136, 850, 64, '#FFFFFF'); txt(c, 'Boas vendas!', 140, 905, 28, 'rgba(255,255,255,.85)', { w: 600 }); c.restore(); }
    const te = D_ - 5.4; if (t > te) endCard(c, t, te);
  }
  const fi = 1 - eo(pr(t, 0, .6)), fo = eio(pr(t, D_ - 1.1, 1.1)); if (fi > 0 || fo > 0) { c.fillStyle = `rgba(10,14,20,${Math.max(fi, fo)})`; c.fillRect(0, 0, W, H); }
}
async function renderAt(t) { camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); await composite(ctx, t); return 1; }
window.makeScreen = () => { const c = document.createElement('canvas'); c.width = IMG.resumo.width; c.height = IMG.resumo.height; const g = c.getContext('2d'); g.drawImage(IMG.resumo, 0, 0); resumoScreen(g, 1e9, true); return c.toDataURL('image/png'); };
window.ready = (async () => {
  await document.fonts.load('700 40px Zona'); await document.fonts.load('600 40px Zona');
  CUES = await (await fetch('../cues.json')).json(); SC = CUES.scenes;
  BR.meta = await (await fetch('../out/fr/meta.json')).json().catch(() => ({}));
  IMG.logo = await loadImg('../assets/logo.png');
  { const c = document.createElement('canvas'); c.width = IMG.logo.width; c.height = IMG.logo.height; const g = c.getContext('2d'); g.drawImage(IMG.logo, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#293C4D'; g.fillRect(0, 0, c.width, c.height); IMG.logoN = c; }
  IMG.icon = await loadImg('../assets/icone.png').catch(() => null);
  if (IMG.icon) { const c = document.createElement('canvas'); c.width = IMG.icon.width; c.height = IMG.icon.height; const g = c.getContext('2d'); g.drawImage(IMG.icon, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#E4796F'; g.fillRect(0, 0, c.width, c.height); IMG.iconC = c; }
  for (const k of ['resumo', 'atencao', 'equipe', 'orcamentos', 'pipeline', 'etiquetas', 'aguia', 'aguia_cards']) IMG[k] = await loadImg(`../telas/${k}.png`);
  { const px = (img, x, y) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(x, y, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; };
    Object.assign(SW, { mL: px(IMG.resumo, 122, 560), mR: px(IMG.resumo, 1385, 560), pg: px(IMG.equipe, 700, 600), row: px(IMG.atencao, 1300, 470), cell: px(IMG.atencao, 300, 530),
      fun: [px(IMG.atencao, 200, 330), px(IMG.atencao, 520, 330), px(IMG.atencao, 830, 330), px(IMG.atencao, 1150, 330)] }); }
  const shape = await (await fetch('../assets/icon_shape.json')).json();
  const S = SC, tCh = TCH();
  addIcon(whiteIcon(shape.pts), 960, 400, 2.1, .3, 5.6, { anim: 'spin', z: 3, ry: -.3 });
  addIcon(whiteIcon(shape.pts), 960, 470, 1.5, CUES.duration - 5.4, CUES.duration + 2, { anim: 'spin', z: 3, ry: -.3 });
  const chapIcons = [mStore(), mPlus(), mTarget()];
  chapIcons.forEach((m, i) => addIcon(m, 1480, 560, [1.2, 1.3, 1.25][i], tCh[i] + .25, tCh[i] + 2.6, { anim: i === 1 ? 'spin' : 'swing', z: 3, ry: -.4 }));
  const HX = 830, HY = 850, nxt = i => CS.includes(i + 1) ? tCh[CS.indexOf(i + 1)] - .7 : S[i + 1].voStart - .9;
  const tin = i => CS.includes(i) ? tCh[CS.indexOf(i)] + 2.7 : S[i].voStart - .5;
  Object.assign(HPOS, { 1: [870, 790], 7: [860, 800], 12: [900, 830], 16: [950, 800], 17: [870, 800] });
  const HERO = [[1, mStore, .82, 'beat'], [2, mTrend, 1.0, 'beat'], [3, mBubbles, .88, 'beat'], [4, mTarget, 1.0, 'beat'], [5, mBell, 1.0, 'swing'], [6, mFunnel, 1.0, 'beat'], [7, mPerson, .88, 'beat'], [8, mQuote, .95, 'beat'],
    [9, mBolt, 1.0, 'beat'], [10, mShield, 1.05, 'beat'], [11, mCalendar, 1.05, 'beat'], [12, mTag, .9, 'swing'], [13, mBolt, 1.0, 'beat'], [14, mCard, .95, 'beat'], [15, mTarget, 1.0, 'beat'], [16, mPerson, .88, 'beat'], [17, mWatch, .88, 'beat']];
  for (const [i, mk, sc, anim] of HERO) { const p = (HPOS[i] || [HX, HY]); addIcon(mk(), p[0], p[1], sc, i === 1 ? tin(1) + .4 : tin(i), i === 17 ? S[18].voStart - 1.0 : nxt(i), { anim, z: 2.4, ry: .45, hero: true, r: p[2] || 1 }); }
  renderer.compile(scene, camera);
  return true;
})();
window.renderAt = renderAt;
