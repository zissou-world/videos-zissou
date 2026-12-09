import { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { Marca, MARCA_DUR } from './Marca';

// "A Zissou chegou no Rio": comercial de ~35 s. Planos de IA (Higgsfield) + marca em código.
// Cada plano: [início, fim] no filme, de onde começa o clipe (s) e o enquadramento (desce/zoom para não cortar a cabeça nas faixas).
export const SHOTS = [
  { k: 'p1', a: 0.0, b: 4.7, from: 0.0, y: 80, z: 1.06 },
  { k: 'p2', a: 4.7, b: 9.0, from: 0.3, y: 0, z: 1.0 },
  { k: 'p3', a: 9.0, b: 12.4, from: 1.2, y: 75, z: 1.05 },
  { k: 'p4', a: 12.4, b: 16.9, from: 0.2, y: 45, z: 1.02 },
  { k: 'p5', a: 16.9, b: 19.6, from: 0.8, y: 0, z: 1.0 },
  { k: 'p6', a: 19.6, b: 21.9, from: 0.8, y: 0, z: 1.0 },
];
export const M0 = 21.9; // começo da sequência da marca
export const DUR = M0 + MARCA_DUR;
// como cada plano ENTRA: fade (cruzamento lento), flash (clarão quente), whip (chicote lateral), push (zoom de passagem)
const TR = { p2: 'fade', p3: 'flash', p4: 'whip', p5: 'push', p6: 'whip' };
export const VO = { l1: .5, l2: 4.95, l3: 9.3, l4: 12.85, l5: M0 + 3.0 };
const TXT = [{ t: 17.3, b: 19.45, s: 'Ele esperou 95 anos.' }, { t: 19.95, b: 21.7, s: 'A Zissou levou 10 para chegar.' }];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const BAR = 100;
const PRE = .18, POST = .35;

function style(t, i) {
  const s = SHOTS[i], nx = SHOTS[i + 1], ti = TR[s.k], to = nx ? TR[nx.k] : 'dip';
  if (t < s.a - PRE - (ti === 'fade' ? .5 : 0) || t > s.b + PRE + (to === 'fade' ? .5 : 0)) return null;
  const pi = pr(t, s.a - PRE, PRE + POST), po = pr(t, s.b - POST, PRE + POST);
  let op = 1, tf = '', bl = 0, hb = 0;
  if (ti && pi < 1) {
    if (ti === 'fade') op = eio(pr(t, s.a - .5, 1));
    if (ti === 'push') { op = eio(pi * 1.4); tf += `scale(${1.2 - .2 * eo5(pi)}) `; bl += (1 - eo(pi)) * 16; }
    if (ti === 'whip') { op = clamp(pi * 3); tf += `translateX(${900 * (1 - eo5(pi))}px) `; hb += (1 - eo(pi)) * 70; }
    if (ti === 'flash') { op = clamp((pi - .3) * 4); tf += `scale(${1.08 - .08 * eo5(pi)}) `; }
  }
  if (po > 0) {
    if (to === 'push') { tf += `scale(${1 + .3 * eio(po)}) `; bl += eio(po) * 18; op *= 1 - clamp((po - .55) * 2.2); }
    if (to === 'whip') { tf += `translateX(${-900 * eio(po)}px) `; hb += eio(po) * 70; op *= 1 - clamp((po - .7) * 3); }
    if (to === 'flash') { tf += `scale(${1 + .06 * eio(po)}) `; op *= 1 - clamp((po - .55) * 4); }
    if (to === 'dip') { op *= 1 - eio(clamp(po * 1.6)); }
  }
  return { op, tf, bl, hb };
}

const Shot = ({ t, i }) => {
  const s = SHOTS[i], st = style(t, i); if (!st || st.op <= .001) return null;
  const p = pr(t, s.a, s.b - s.a), drift = 1 + .035 * p; // empurrão de câmera lento
  const id = `wb_${s.k}`, filt = [st.hb > .5 ? `url(#${id})` : '', st.bl > .3 ? `blur(${st.bl.toFixed(1)}px)` : ''].join(' ').trim() || 'none';
  const start = Math.max(0, Math.round((s.a - PRE - .5) * 30));
  return <AbsoluteFill style={{ opacity: st.op, transform: st.tf, filter: filt, overflow: 'hidden' }}>
    {st.hb > .5 && <svg width="0" height="0" style={{ position: 'absolute' }}><filter id={id} x="-20%" y="0" width="140%" height="100%"><feGaussianBlur stdDeviation={`${st.hb.toFixed(1)} 0`} /></filter></svg>}
    <Sequence from={start} layout="none">
      <OffthreadVideo src={staticFile(`ia/${s.k}.mp4`)} muted startFrom={Math.max(0, Math.round((s.from - (s.a - start / 30)) * 30))}
        style={{ position: 'absolute', width: 1920, height: 1080, transform: `translateY(${s.y}px) scale(${s.z * drift})`, transformOrigin: '50% 50%' }} />
    </Sequence>
  </AbsoluteFill>;
};

const Caption = ({ t, c }) => { const k = eo5(pr(t, c.t, .8)), o = 1 - eio(pr(t, c.b - .35, .35)); if (t < c.t || t > c.b) return null;
  return <div style={{ position: 'absolute', left: 0, width: 1920, top: 872, textAlign: 'center', fontFamily: 'Zona', fontWeight: 600, fontSize: 54, letterSpacing: `${.02 + .05 * (1 - k)}em`, color: '#fff',
    opacity: k * o, transform: `translateY(${(1 - k) * 24}px)`, filter: `blur(${(1 - k) * 6}px)`, textShadow: '0 4px 30px rgba(0,0,0,.6)' }}>{c.s}</div>; };

// gradação de cor de cinema por cima dos planos de IA: contraste suave, vinheta, sombras frias e altas quentes
const Grade = () => <>
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.42) 100%)' }} />
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,40,80,.10), rgba(255,170,120,.05))', mixBlendMode: 'soft-light' }} />
</>;

const Flash = ({ t, t0 }) => <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, rgba(255,230,205,1), rgba(255,170,140,.55) 45%, rgba(0,0,0,0) 80%)', mixBlendMode: 'screen', opacity: Math.exp(-Math.pow((t - t0) / .11, 2)) * .9 }} />;

const Grain = ({ frame }) => <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .1, overflow: 'hidden' }}>
  <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>;

export const Filme = ({ mudo = false }) => {
  const frame = useCurrentFrame(), t = frame / 30;
  const [ok, setOk] = useState(false); const [h] = useState(() => delayRender('fonte'));
  useEffect(() => { new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' }).load().then(f => { document.fonts.add(f); setOk(true); continueRender(h); }); }, [h]);
  if (!ok) return null;
  return <AbsoluteFill style={{ background: '#000' }}>
    <AbsoluteFill style={{ filter: 'contrast(1.06) saturate(1.04)' }}>{SHOTS.map((s, i) => <Shot key={s.k} t={t} i={i} />)}</AbsoluteFill>
    {t < M0 && <Grade />}
    {SHOTS.filter(s => TR[s.k] === 'flash').map(s => <Flash key={s.k} t={t} t0={s.a + .04} />)}
    {TXT.map((c, i) => <Caption key={i} t={t} c={c} />)}
    {t < M0 && <Grain frame={frame} />}
    <Sequence from={Math.round(M0 * 30)}><Marca /></Sequence>
    {t < M0 && <><div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: BAR, background: '#000' }} /><div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: BAR, background: '#000' }} /></>}
    {!mudo && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;
