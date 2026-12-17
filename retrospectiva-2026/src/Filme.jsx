import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// "2026 · O maior ano da nossa história": filme de 90 s, sem locução. Uma mensagem por tela.
// Cores Zissou para telão: azul-noite, azul Zissou, coral e creme; telas cheias de cor nos números fortes.
// O ícone 3D branco acetinado abre, faz duas transições e fecha o filme. Sem fotos de pessoas reais do time.
export const D = 91.5;
const C = { black: '#05070D', night: '#101725', navy: '#16233F', ink: '#0B1426', blue: '#5A7196', blueL: '#B4C2DC', blueB: '#8FB0F0', white: '#FFFFFF', coral: '#E4796F', coralD: '#C9584E', cream: '#F6EADF' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;
const fmt = n => Math.round(n).toLocaleString('pt-BR');

// ---------- roteiro: cada tela entra em a e sai em b ----------
// tipos: t = frase · n = número grande (de, label, pre, sub, count) · hard = corte seco sem animação de entrada
// telas cheias de cor (corte seco onde hard; senão a cor abre em círculo a partir do centro)
const FIELDS = [[14.6, 18.0, 'coral', 1], [23.4, 26.4, 'blue'], [38.6, 41.0, 'blue'], [50.0, 54.0, 'coral', 1], [75.6, 77.9, 'blue'], [87.2, 89.25, 'coral']];
const FIELD_BG = { coral: 'radial-gradient(ellipse 75% 70% at 50% 45%, #F0948A, #E4796F 45%, #C9584E)', blue: 'radial-gradient(ellipse 75% 70% at 50% 45%, #7389B0, #5A7196 45%, #3B4E74)' };
const fieldAt = t => FIELDS.some(([a, b]) => t >= a && t < b);
export const SCREENS = [
  { a: 2.5, b: 5.0, t: 'Todo grande sonho tem uma primeira noite.' },
  { a: 5.0, b: 7.0, t: '17 de junho de 2017.' },
  { a: 7.0, b: 9.0, t: 'Nosso primeiro colchão vendido.' },
  { a: 9.0, b: 10.7, t: 'Naquele ano inteiro:' },
  { a: 10.7, b: 12.9, n: 47, label: 'pedidos' },
  { a: 12.9, b: 14.6, t: 'Neste ano, em um único dia:' },
  { a: 14.6, b: 18.0, n: 71, label: 'pedidos', sub: '27 de novembro de 2026', hard: true },
  { a: 18.0, b: 20.2, t: 'E foi só uma parte do que fizemos.' },
  { a: 20.2, b: 23.4, n: 5537, label: 'pedidos', count: 1 },
  { a: 23.4, b: 26.4, n: 35, plus: '+', pct: '%', label: 'em relação a 2025', count: 1 },
  { a: 27.0, b: 29.2, n: 2682, label: 'colchões', count: 1 },
  { a: 29.2, b: 31.4, n: 5408, label: 'travesseiros', count: 1 },
  { a: 31.4, b: 33.6, n: 363, label: 'cidades', count: 1 },
  { a: 33.6, b: 36.0, t: 'O Brasil inteiro.', sub: '26 estados + Distrito Federal' },
  { a: 36.5, b: 38.6, n: 7, pre: 'Éramos', label: 'lojas' },
  { a: 38.6, b: 41.0, n: 12, pre: 'Agora somos', label: 'lojas', odo: true },
  { a: 41.0, b: 43.4, t: 'Novos endereços.' },
  { a: 43.4, b: 46.0, t: 'Mais perto de mais pessoas.' },
  { a: 46.0, b: 48.0, t: 'E quando chegou a Black…' },
  { a: 48.0, b: 50.0, t: 'o time foi gigante.' },
  { a: 50.0, b: 52.4, n: 38, plus: '+', pct: '%', pre: 'Novembro', huge: true, hard: true },
  { a: 52.4, b: 54.0, t: 'em relação à Black de 2025.', top: '+38%' },
  { a: 54.0, b: 57.4, n: 47816, label: 'conversas', count: 1 },
  { a: 57.4, b: 58.9, t: 'Ouvir.', big: true },
  { a: 58.9, b: 60.4, t: 'Entender.', big: true },
  { a: 60.4, b: 62.0, t: 'Cuidar.', big: true },
  { a: 62.5, b: 64.6, t: 'Nada disso acontece sozinho.' },
  { a: 64.6, b: 67.2, t: 'Somos mais de 70 pessoas.', up: 1 },
  { a: 67.2, b: 69.8, t: 'E seguimos crescendo.', up: 1 },
  { a: 69.8, b: 73.0, t: 'Cada pessoa fez esse ano acontecer.', up: 1 },
  { a: 73.7, b: 75.6, t: '2026.', huge: true },
  { a: 75.6, b: 77.9, t: 'O maior ano da nossa história.' },
  { a: 77.9, b: 80.0, t: 'Tem a marca de cada um de vocês.' },
  { a: 80.0, b: 82.8, t: 'Mais de 24 mil pessoas dormem melhor com a Zissou.' },
  { a: 82.8, b: 85.0, t: 'Isso vai muito além de vender.' },
  { a: 85.0, b: 87.2, t: 'Obrigado por fazer acontecer.' },
  { a: 87.2, b: 89.0, t: '2027. Vamos sonhar ainda maior.' },
];
// imagens por trás dos textos: v = vídeo, i = foto parada; cortes secos onde o roteiro pede ritmo
const M = [
  { a: 18.0, b: 20.2, v: 'loja_atendimento', from: .3, cap: 'Nas lojas' },
  { a: 20.2, b: 21.2, v: 'ia_atendimento', from: .6, cut: 1, cap: 'Atendimento' }, { a: 21.2, b: 22.3, i: 'logistica', cut: 1, cap: 'Preparação dos pedidos' }, { a: 22.3, b: 23.45, v: 'ia_entrega', from: 2.2, cut: 1, cap: 'Entregas' },
  { a: 26.4, b: 27.0, v: 'v1_caixa', from: 1.6, cut: 1, zin: 1, cap: 'Embalagem Zissou' }, { a: 27.0, b: 29.2, i: 'cama_lumo_real', cut: 1, zout: 1, cap: 'Colchões Zissou' }, { a: 29.2, b: 31.4, v: 'h2_travesseiros', from: .6, cut: 1, cap: 'Travesseiros Zissou' },
  { a: 36.05, b: 39.2, v: 'loja_abertura', from: .2, cut: 1, dim: .6, cap: 'Nossas lojas' },
  { a: 62.05, b: 64.75, v: 'loja_time', from: 0, rate: .8, cut: 1, dim: .62, cap: 'O time' },
  { a: 41.0, b: 42.0, v: 'h6_noite', from: .5, name: 'Itaim' }, { a: 42.0, b: 43.0, v: 'v7_loja', from: 1, name: 'CasaShopping', cut: 1 }, { a: 43.0, b: 44.0, v: 'loja_abertura', from: 1.2, name: 'Morumbi', cut: 1 },
  { a: 44.0, b: 45.0, v: 'h3_chegada', from: 2.6, name: 'Barra', cut: 1 }, { a: 45.0, b: 46.1, v: 'h1_amanhecer', from: 1, name: 'BH', cut: 1 },
  { a: 46.0, b: 48.0, v: 'loja_black', from: 2.2, cap: 'Black Friday nas lojas' },
  { a: 48.0, b: 48.5, v: 'loja_black', from: .3, cut: 1, cap: 'Lojas cheias' }, { a: 48.5, b: 49.0, i: 'bastidores', cut: 1, cap: 'Bastidores' }, { a: 49.0, b: 49.5, i: 'logistica', cut: 1, cap: 'Expedição' }, { a: 49.5, b: 50.05, v: 'ia_comemoracao', from: .4, cut: 1, cap: 'Comemoração' },
  { a: 54.0, b: 57.4, v: 'ia_atendimento', from: .3, rate: .8, cap: 'Atendimento ao cliente' },
  { a: 57.4, b: 58.9, v: 'ia_atendimento', from: 3.0, rate: .7, cut: 1 }, { a: 58.9, b: 60.4, v: 'ia_entrega', from: 2.4, rate: .7, cut: 1 }, { a: 60.4, b: 62.1, v: 'loja_atendimento', from: 2.8, rate: .7, cut: 1 },
  { a: 77.9, b: 80.1, v: 'loja_time', from: 2.5, rate: .8, dim: .74 },
  { a: 80.0, b: 85.1, v: 'ia_descanso', from: 0, rate: .9, dim: .8 },
  { a: 85.0, b: 87.25, v: 'ia_comemoracao', from: 2.3, rate: .8, dim: .8 },
];
const NOTE = [18.0, 62.0]; // "Dados até 17/12/2026"
const TEAM = [64.6, 73.2];
const DOTS = [31.4, 36.1];
export const HITS = [[14.6, 9], [50.0, 8], [36.05, 5], [62.05, 5], [27.0, 4]];
// passagens do ícone: [início, vira janela, fim]
const PASSES = [[35.55, 36.05, 36.6, 1], [61.55, 62.05, 62.6, -1]];
const passAt = t => PASSES.find(([a, , c]) => t >= a && t < c);

// ---------- fundo: preto com luz azul suave em movimento (estilo Stripe/Apple) ----------
const Aurora = ({ t, k = 1 }) => <AbsoluteFill style={{ opacity: k }}>
  {[[.28, .35, 950, '#22386A', .95], [.74, .62, 1050, '#2B4A86', .8], [.5, .95, 850, C.blue, .55], [.85, .1, 600, '#7A4A5E', .35]].map(([x, y, r, col, a], i) => {
    const cx = 1920 * x + Math.sin(t * .13 + i * 2) * 140, cy = 1080 * y + Math.cos(t * .11 + i) * 90;
    return <div key={i} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, ${col}, rgba(0,0,0,0))`, opacity: a, filter: 'blur(40px)' }} />;
  })}</AbsoluteFill>;
const Grain = ({ frame }) => <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .05, overflow: 'hidden' }}>
  <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>;
const Vignette = () => <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.4) 100%)' }} />;

// ---------- imagens reais/de apoio, escurecidas e puxadas para o azul ----------
const Media = ({ t, m }) => {
  const x = m.cut ? (t >= m.a && t < m.b ? 1 : 0) : eio(pr(t, m.a - .25, .5)) * (1 - eio(pr(t, m.b - .25, .5))); if (t < m.a - .3 || t > m.b + .3 || x <= 0) return null;
  const whip = m.cut && !m.zin && !m.zout ? 1 - eo5(pr(t, m.a, .32)) : 0, dir = Math.round(m.a * 10) % 2 ? 1 : -1;
  const push = m.cut ? 1 : (1 + .1 * (1 - eo(pr(t, m.a - .25, .7)))) * (1 + .14 * ei(pr(t, m.b - .25, .5)));
  const p = pr(t, m.a, m.b - m.a), sc0 = m.zin ? 1.02 + .3 * ei(p) : m.zout ? 1.04 + .24 * (1 - eo5(pr(t, m.a, 1.2))) + .04 * p : 1.04 + .06 * p, sc = sc0 * push * (1 + .06 * whip), dim = m.dim ?? .82;
  const st = { position: 'absolute', width: 1920, height: 1080, objectFit: 'cover', transform: `translateX(${dir * whip * 160}px) scale(${sc})`, filter: `brightness(${dim}) saturate(.95) contrast(1.08) sepia(.06)${whip > .02 ? ` blur(${whip * 9}px)` : ''}` };
  return <AbsoluteFill style={{ opacity: x }}>
    {m.v ? <Sequence from={Math.round((m.a - .3) * 30)} layout="none"><OffthreadVideo src={staticFile(`v/${m.v}.mp4`)} muted playbackRate={m.rate || 1} startFrom={Math.round(Math.max(0, (m.from || 0) - .3 * (m.rate || 1)) * 30)} style={st} /></Sequence>
      : <Img src={staticFile(`img/${m.i}.jpg`)} style={st} />}
    <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(16,23,37,.3), rgba(16,23,37,.08) 40%, rgba(16,23,37,.55))`, mixBlendMode: 'multiply' }} />
    <AbsoluteFill style={{ background: 'rgba(40,70,140,.16)', mixBlendMode: 'soft-light' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 62% 42% at 50% 48%, rgba(12,18,32,.5), rgba(12,18,32,.22) 60%, rgba(12,18,32,0) 100%)' }} />
    {/* cor de cinema: luzes quentes, sombras azuis, brilho nas luzes */}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 40%, rgba(255,190,150,.16), rgba(255,170,140,.04) 70%)', mixBlendMode: 'overlay' }} />
    <AbsoluteFill style={{ backdropFilter: 'blur(24px) brightness(1.05) contrast(2.6)', WebkitBackdropFilter: 'blur(24px) brightness(1.05) contrast(2.6)', mixBlendMode: 'screen', opacity: .16 }} />
    {(m.name || m.cap) && <div style={{ position: 'absolute', left: 90, bottom: 80, display: 'flex', alignItems: 'center', gap: 18, padding: '14px 26px 14px 22px', borderRadius: 40, background: 'rgba(16,23,37,.62)', opacity: eo(pr(t, m.a + .05, .35)) * (1 - pr(t, m.b - .15, .15)), transform: `translateX(${(1 - eo5(pr(t, m.a + .05, .5))) * -30}px)` }}>
      <div style={{ width: 14, height: 14, borderRadius: 7, background: C.coral, boxShadow: `0 0 16px ${C.coral}` }} />
      <div style={{ fontFamily: 'Zona', fontWeight: 700, fontSize: 36, letterSpacing: '.12em', color: '#fff', textTransform: 'uppercase' }}>{m.name ? <><span style={{ color: C.cream, fontWeight: 600 }}>Nova loja · </span>{m.name}</> : m.cap}</div></div>}
  </AbsoluteFill>;
};

// ---------- tipografia ----------
const grad = `linear-gradient(180deg, #FFFFFF 35%, #DCE5F7 100%)`;
const gradTxt = { backgroundImage: grad, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
const fieldCol = t => (FIELDS.find(([a, b]) => t >= a && t < b) || [])[2];
const EXT = { coral: ['#F6C4BE', '#D8796F', '#A9493F'], blue: ['#C4CFE4', '#7E92B8', '#43577F'], none: ['#C9D3E8', '#8C9CC0', '#4F6089'] };
const extr = t => EXT[fieldCol(t) || 'none'];
const dropX = c => `drop-shadow(0 2px 0 ${c[0]}) drop-shadow(0 2px 0 ${c[1]}) drop-shadow(0 14px 26px rgba(0,0,0,.18))`;
const shadowX = c => `0 1px 0 ${c[0]}, 0 2px 0 ${c[1]}, 0 3px 0 ${c[1]}, 0 4px 0 ${c[2]}, 0 5px 0 ${c[2]}, 0 12px 34px rgba(0,0,0,.55)`;
function scrStyle(t, s) {
  const ki = s.hard ? 1 : eo5(pr(t, s.a, .8)), ko = ei(pr(t, s.b - .3, .3));
  return { ki, ko, wrap: { opacity: (s.hard ? 1 : clamp(ki * 1.6)) * (1 - ko), transform: `perspective(1500px) rotateX(${(1 - ki) * 16}deg) rotateY(${-2.5 + 5 * pr(t, s.a, s.b - s.a)}deg) scale(${(s.hard ? 1.06 - .06 * eo5(pr(t, s.a, .5)) : .86 + .14 * ki) + .5 * ko})`, filter: `blur(${(s.hard ? 0 : (1 - ki) * 12) + ko * 22}px)` } };
}
const Words = ({ t, s, size }) => { const w = s.t.split(' ');
  return <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 1640, columnGap: size * .28, rowGap: size * .02 }}>
    {w.map((x, i) => { const k = eo5(pr(t, s.a + i * .06, .7));
      return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * .12 }}><span style={{ display: 'inline-block', transform: `translateY(${(1 - k) * 100}%)`, opacity: k }}>{x}</span></span>; })}</div>; };
const Screen = ({ t, s }) => {
  if (t < s.a - .02 || t > s.b + .02) return null;
  const { ki, wrap } = scrStyle(t, s);
  if (s.t) {
    const size = s.up ? 84 : s.huge ? 280 : s.big ? 220 : s.t.length > 34 ? 96 : s.t.length > 22 ? 112 : 130;
    return <AbsoluteFill style={{ alignItems: 'center', justifyContent: s.up ? 'flex-start' : 'center', paddingTop: s.up ? 78 : 0, ...wrap }}>
      {s.top && <div style={{ filter: dropX(extr(t)), marginBottom: 10 }}><div style={{ fontFamily: 'Zona', fontWeight: 700, fontSize: 150, letterSpacing: '-.02em', ...gradTxt, padding: '0 .1em' }}>{s.top}</div></div>}
      <div style={{ filter: s.huge ? dropX(extr(t)) : 'none' }}><div style={{ fontFamily: 'Zona', fontWeight: 700, fontSize: size, letterSpacing: s.huge || s.big ? '-.03em' : '-.015em', lineHeight: 1.08, color: s.huge ? '#F4F7FD' : '#fff', textAlign: 'center', }}><Words t={t} s={s} size={size} /></div></div>
      {s.sub && <div style={{ marginTop: 34, fontFamily: 'Zona', fontWeight: 600, fontSize: 34, letterSpacing: '.16em', textTransform: 'uppercase', color: C.cream, opacity: eo(pr(t, s.a + .6, .6)) }}>{s.sub}</div>}
    </AbsoluteFill>;
  }
  const cnt = s.count ? eo5(pr(t, s.a, 1.25)) : 1, val = s.n * cnt, onF = fieldAt(t + .01);
  const acc = onF ? {} : { color: C.coral, WebkitTextFillColor: C.coral };
  const size = s.huge ? 560 : String(s.n).length > 3 ? 330 : 420;
  const odo = s.odo ? eo5(pr(t, s.a, .7)) : 1;
  return <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', ...wrap }}>
    {s.pre && <div style={{ fontFamily: 'Zona', fontWeight: 600, fontSize: 64, letterSpacing: '.02em', color: '#fff', marginBottom: -10, opacity: eo(pr(t, s.a, .5)) }}>{s.pre}</div>}
    <div style={{ position: 'relative', height: size * 1.02, display: 'flex', alignItems: 'center', filter: dropX(extr(t)) }}><div style={{ position: 'relative', height: size * 1.02, overflow: s.odo ? 'hidden' : 'visible', display: 'flex', alignItems: 'center' }}>
      {s.odo && <div style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: 'Zona', fontWeight: 700, fontSize: size, letterSpacing: '-.05em', lineHeight: 1, transform: `translateY(${-odo * 100}%)`, filter: `blur(${odo * (1 - odo) * 30}px)`, ...gradTxt, padding: '0 .1em' }}>7</div>}
      <div style={{ fontFamily: 'Zona', fontWeight: 700, fontSize: size, letterSpacing: '-.05em', lineHeight: 1, transform: s.odo ? `translateY(${(1 - odo) * 100}%)` : 'none', filter: s.odo ? `blur(${odo * (1 - odo) * 30}px)` : 'none', ...gradTxt, fontVariantNumeric: 'tabular-nums', padding: '0 .1em' }}>
        {s.plus && <span style={acc}>{s.plus}</span>}{fmt(val)}{s.pct && <span style={acc}>{s.pct}</span>}</div>
    </div></div>
    {s.label && <div style={{ marginTop: 6, fontFamily: 'Zona', fontWeight: 600, fontSize: 64, letterSpacing: '.02em', color: onF ? '#fff' : C.cream, opacity: eo(pr(t, s.a + .25, .5)) }}>{s.label}</div>}
    {s.sub && <div style={{ marginTop: 26, fontFamily: 'Zona', fontWeight: 600, fontSize: 36, letterSpacing: '.16em', textTransform: 'uppercase', color: '#fff', opacity: eo(pr(t, s.a + .5, .6)) }}>{s.sub}</div>}
  </AbsoluteFill>;
};

// ---------- 363 cidades: pontos de luz que acendem até formar um céu ----------
const DOTPTS = Array.from({ length: 363 }, (_, i) => { const a = (i * 2.39996) % (Math.PI * 2), r = Math.sqrt((i + .5) / 363);
  const j = Math.sin(i * 12.9898) * 43758.5453; const jr = j - Math.floor(j);
  return { x: 960 + Math.cos(a) * r * 820 * (1 + .12 * Math.sin(a * 3)) + (jr - .5) * 40, y: 540 + Math.sin(a) * r * 430 * (1 + .1 * Math.cos(a * 2)) + (jr - .5) * 30, d: jr }; });
const Dots = ({ t }) => { const [a, b] = DOTS; if (t < a - .1 || t > b + .1) return null; const out = 1 - eio(pr(t, b - .4, .4));
  return <AbsoluteFill style={{ opacity: out }}>{DOTPTS.map((p, i) => { const k = eo(pr(t, a + (i / 363) * 1.2 + p.d * .15, .35)); if (k <= 0) return null;
    const glow = t > 33.6 ? .6 + .4 * Math.sin(t * 3 + i) : 1;
    return <div key={i} style={{ position: 'absolute', left: p.x - 3, top: p.y - 3, width: 6, height: 6, borderRadius: 3, background: i % 9 ? C.blueL : '#fff', opacity: k * .75 * glow, boxShadow: `0 0 10px ${C.blueB}`, transform: `scale(${.4 + .6 * k})` }} />; })}</AbsoluteFill>; };

// ---------- 7 → 12 lojas: pontos que acendem ----------
const Stores = ({ t }) => { if (t < 36.4 || t > 41.1) return null; const o = 1 - eio(pr(t, 40.7, .35));
  return <div style={{ position: 'absolute', left: 0, width: 1920, top: 900, display: 'flex', justifyContent: 'center', gap: 26, opacity: o * eo(pr(t, 36.6, .6)) }}>
    {Array.from({ length: 12 }, (_, i) => { const on = i < 7 ? 1 : eo(pr(t, 38.8 + (i - 7) * .18, .3));
      return <div key={i} style={{ width: 24, height: 24, borderRadius: 12, border: '3px solid rgba(255,255,255,.75)', background: on > .05 ? `rgba(255,255,255,${on})` : 'transparent', boxShadow: on > .5 ? `0 0 18px ${C.blueB}` : 'none', transform: `scale(${1 + .4 * on * (1 - on) * 4})` }} />; })}</div>; };

// ---------- o time: parede com o nome de todos (primeiro nome + último sobrenome, ordem alfabética, todos iguais) ----------
let NOMES = []; // public/nomes.json (fora do git)
const NCOLS = 5, NROW = 50, NTOP = 250;
const Team = ({ t }) => { const [a, b] = TEAM; if (t < a - .1 || t > b + .1 || !NOMES.length) return null; const out = 1 - eio(pr(t, b - .4, .4));
  const rows = Math.ceil(NOMES.length / NCOLS), z = 1 + .035 * eio(pr(t, 67.2, 5));
  return <AbsoluteFill style={{ opacity: out }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${z})`, transformOrigin: '50% 60%' }}>
      {NOMES.map((n, i) => { const r = Math.floor(i / NCOLS), c = i % NCOLS, inLast = r === rows - 1 ? NOMES.length - r * NCOLS : NCOLS;
        const x = 960 + (c - (inLast - 1) / 2) * 352, y = NTOP + r * NROW;
        const k = eo5(pr(t, a + .2 + i * .04, .6)), g = eo(pr(t, 69.8 + (r / rows) * .9 + c * .05, .5)), pulse = .75 + .25 * Math.sin(t * 2.2 + i * .9);
        return <div key={i} style={{ position: 'absolute', left: x - 176, top: y, width: 352, textAlign: 'center', fontFamily: 'Zona', fontWeight: 600, fontSize: 31, letterSpacing: '.01em', whiteSpace: 'nowrap',
          color: g > .05 ? '#FFFFFF' : 'rgba(255,255,255,.88)', opacity: k, transform: `translateY(${(1 - k) * 18}px)`, filter: `blur(${(1 - k) * 6}px)`,
          textShadow: `0 2px 10px rgba(0,0,0,.5)${g > .01 ? `, 0 0 ${22 * g}px rgba(228,121,111,${.9 * g * pulse}), 0 0 ${6 * g}px rgba(255,220,210,${.8 * g})` : ''}` }}>{n}</div>; })}
    </div>
  </AbsoluteFill>;
};

// ---------- telas cheias de cor ----------
const Fields = ({ t, keep = () => true }) => <>{FIELDS.map(([a, b, col, hard], i) => { if (t < a || t > b + .15 || !keep(a)) return null;
  const k = hard ? 1 : eo5(pr(t, a, .55)), o = 1 - eio(pr(t, b, .14));
  return <AbsoluteFill key={i} style={{ background: FIELD_BG[col], opacity: o, clipPath: hard ? 'none' : `circle(${k * 120}% at 50% 50%)` }} />; })}</>;

// ---------- ícone 3D branco acetinado ----------
function Env() { const { gl, scene } = useThree(); useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .55; }, [gl, scene]); return null; }
function buildIcon(shape) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, sheen: .8, sheenRoughness: .5, sheenColor: '#cfdaf2', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 14, curveSegments: 32 }); g.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(g, mat)); icon.userData.w = 1.667 + .22; return icon;
}
// abertura (0–9), passagem 1 (35,6–36,6), passagem 2 (61,6–62,6), final (88,6–fim): movimento lento, sem girar o tempo todo
function iconState(t) {
  if (t < 9.1) { const k = eo5(pr(t, .3, 2.6)), up = eio(pr(t, 2.1, 1.1));
    return { x: 960, y: 540 - 300 * up, z: 0, w: 420 - 250 * up, ry: -.5 * (1 - k) + Math.sin(t * .5) * .12, rx: .1 + .04 * Math.sin(t * .4), op: clamp(pr(t, .2, .6)) * (1 - pr(t, 8.6, .45)), key: eo(pr(t, .2, 2.8)) }; }
  for (const [t0, tm, , dir] of PASSES) if (t >= t0 && t < tm) { const p = pr(t, t0, tm - t0);
    return { x: 960 + dir * (1 - eo(p)) * 260, y: 540, z: -30 * (1 - eo(p)), w: 300, ry: dir * .9 * (1 - eo(p)), rx: .15 * (1 - eo(p)), op: clamp(p * 4), key: 1, still: 1 }; }
  if (t >= 88.6) { const k = eo5(pr(t, 88.7, 1.6));
    return { x: 960, y: 400 + 40 * (1 - k), z: -8 * (1 - k), w: 190, ry: (1 - k) * -1.2 + Math.sin(t * .6) * .1, rx: .1, op: k, key: 1 }; }
  return null;
}
function Scene3D({ t, icon }) {
  const s = iconState(t);
  if (!s || s.op < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s.x), wy(s.y + (s.still ? 0 : Math.sin(t * 1.1) * 4)), s.z); icon.rotation.set(s.rx, s.ry, 0); icon.scale.setScalar(s.w * U / icon.userData.w); icon.children[0].material.opacity = s.op; }
  const k = s ? s.key : 1, kx = -6 + 9 * k; // a luz principal vem da esquerda e revela o ícone
  return (<><Env /><ambientLight intensity={.12 + .1 * k} /><directionalLight position={[kx, 4, 7]} intensity={2.6 * k} /><directionalLight position={[-7, 3, -6]} intensity={3.2 * k} color={C.blueB} /><directionalLight position={[7, -3, -5]} intensity={1.6 * k} color="#B9C8EA" /><primitive object={icon} /></>);
}

// ---------- reflexo de lente horizontal (anamórfico) ----------
const Flare = ({ y = 540, k }) => k < .01 ? null : <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
  <div style={{ position: 'absolute', left: 0, width: 1920, top: y - 3, height: 6, background: 'linear-gradient(90deg, rgba(120,160,255,0), rgba(150,185,255,.95) 50%, rgba(120,160,255,0))', filter: 'blur(1.5px)', opacity: k, transform: `scaleX(${.3 + .7 * k})` }} />
  <div style={{ position: 'absolute', left: 0, width: 1920, top: y - 40, height: 80, background: 'linear-gradient(90deg, rgba(90,130,240,0), rgba(110,150,255,.35) 50%, rgba(90,130,240,0))', filter: 'blur(18px)', opacity: k }} />
  <div style={{ position: 'absolute', left: 960 - 260, top: y - 260, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(230,238,255,.9), rgba(140,175,255,.25) 40%, rgba(0,0,0,0))', opacity: k * .8 }} />
</AbsoluteFill>;
const iconSvg = shape => { const xs = shape.pts.map(p => p[0]), ys = shape.pts.map(p => p[1]); const x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys);
  const d = 'M' + shape.pts.map(p => `${((p[0] - x0) * 1000).toFixed(1)} ${((y1 - p[1]) * 1000).toFixed(1)}`).join(' L') + ' Z';
  return { url: `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${(w * 1000).toFixed(0)} ${(h * 1000).toFixed(0)}'><path d='${d}' fill='white'/></svg>`)}")`, ar: h / w }; };

// ---------- filme ----------
const LEAKS = [18.0, 27.0, 41.0, 46.0, 54.0, 64.6, 77.9, 80.0, 85.0];
const Leaks = ({ t }) => <>{LEAKS.map((t0, i) => { const p = pr(t, t0 - .35, .9); if (p <= 0 || p >= 1) return null;
  const k = Math.sin(Math.PI * p), x = -700 + 3300 * eio(p), d = i % 2 ? -1 : 1;
  return <AbsoluteFill key={i} style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
    <div style={{ position: 'absolute', left: (d > 0 ? x : 1920 - x) - 700, top: -300, width: 1400, height: 1700, transform: 'rotate(18deg)', background: 'radial-gradient(closest-side, rgba(255,214,190,.75), rgba(228,121,111,.38) 45%, rgba(228,121,111,0))', filter: 'blur(30px)', opacity: .26 * k }} />
    <div style={{ position: 'absolute', left: (d > 0 ? x : 1920 - x) - 120, top: -300, width: 240, height: 1700, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,240,230,0), rgba(255,240,230,.5), rgba(255,240,230,0))', filter: 'blur(14px)', opacity: .24 * k }} />
  </AbsoluteFill>; })}</>;
const Stage = ({ t, keep, children }) => <>
  {M.filter(m => keep(m.a)).map((m, i) => <Media key={i} t={t} m={m} />)}
  {keep(DOTS[0]) && <Dots t={t} />}
  {keep(TEAM[0]) && <Team t={t} />}
  <Vignette />
  <Fields t={t} keep={keep} />
  <Leaks t={t} />
  {children}
  {SCREENS.filter(s => keep(s.a)).map((s, i) => <Screen key={i} t={t} s={s} />)}
  {keep(36.4) && <Stores t={t} />}
</>;
export const Filme = ({ mudo = false }) => {
  const frame = useCurrentFrame(), t = frame / 30;
  const [icon, setIcon] = useState(null); const [svg, setSvg] = useState(null); const [h] = useState(() => delayRender('fontes e 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    try { NOMES = await (await fetch(staticFile('nomes.json'))).json(); } catch (e) { NOMES = []; }
    const shp = await (await fetch(staticFile('icon_shape.json'))).json(); setSvg(iconSvg(shp)); setIcon(buildIcon(shp)); continueRender(h);
  })(); }, [h]);
  if (!icon) return null;
  const pass = passAt(t);
  const shake = (() => { for (const [t0, amp] of HITS) { const k = t - t0; if (k >= 0 && k < .5) { const a = amp * Math.exp(-k * 9); return `translate(${Math.sin(k * 90) * a}px, ${Math.cos(k * 73) * a * .7}px)`; } } return ''; })();
  const aur = t < 1 ? 0 : t < 73.2 || t > 75.4 ? .9 : .15 + .75 * pr(t, 74.6, .8);
  const flash = (t0, w = .1) => Math.exp(-Math.pow((t - t0) / w, 2));
  const logoK = eo5(pr(t, 89.3, 1.3)), sweep = -30 + 160 * eio(pr(t, 89.6, 1.5));
  return <AbsoluteFill style={{ background: t < 9.2 || (t > 73.2 && t < 75.6) ? C.black : C.night, overflow: 'hidden' }}>
    <AbsoluteFill style={{ transform: shake }}>
      <Aurora t={t} k={aur} />
      {/* abertura: um ponto de luz se abre antes do ícone */}
      <div style={{ position: 'absolute', left: 960 - 700, top: 540 - 700, width: 1400, height: 1400, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(180,200,240,.28), rgba(0,0,0,0))', opacity: eo(pr(t, 0, 1.6)) * (1 - pr(t, 8.5, .5)), transform: `scale(${.2 + .8 * eo(pr(t, 0, 2.5))})` }} />
      <Stage t={t} keep={pass ? (a => a < pass[1]) : () => true}>
        <AbsoluteFill><ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 200 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}><Scene3D t={t} icon={icon} /></ThreeCanvas></AbsoluteFill>
      </Stage>
      {/* o ícone vira janela: a cena seguinte aparece dentro dele e cresce até tomar a tela */}
      {pass && t >= pass[1] && (() => { const pm = pr(t, pass[1], pass[2] - pass[1]), W = 265 * Math.pow(36, pm * pm * (3 - 2 * pm) * .55 + pm * .45);
        const mk = (w, extra = {}) => ({ WebkitMaskImage: svg.url, WebkitMaskSize: `${w}px ${w * svg.ar}px`, WebkitMaskPosition: `${960 - w / 2}px ${540 - w * svg.ar / 2}px`, WebkitMaskRepeat: 'no-repeat', ...extra });
        return <>
          <AbsoluteFill style={mk(W * 1.06, { background: 'linear-gradient(180deg, #FFFFFF, #B9CCF5)', filter: 'blur(5px)', opacity: 1 - pm })} />
          <AbsoluteFill style={mk(W)}><AbsoluteFill style={{ background: C.night }}><Aurora t={t} k={.9} /><Stage t={t} keep={a => a >= pass[1]} /></AbsoluteFill></AbsoluteFill>
        </>; })()}
      {/* logo oficial com reflexo de luz */}
      {t > 89 && <div style={{ position: 'absolute', left: 960 - 300, top: 560 + 26 * (1 - logoK), width: 600, height: 183, opacity: logoK, filter: `blur(${(1 - logoK) * 8}px)` }}>
        <Img src={staticFile('logo.png')} style={{ width: 600, height: 183 }} />
        <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: `linear-gradient(105deg, rgba(255,255,255,0) ${sweep - 12}%, rgba(190,210,255,.95) ${sweep}%, rgba(255,255,255,0) ${sweep + 12}%)` }} /></div>}
      {t > NOTE[0] && t < NOTE[1] && <div style={{ position: 'absolute', right: 64, bottom: 44, fontFamily: 'Zona', fontWeight: 600, fontSize: 22, letterSpacing: '.12em', color: 'rgba(255,255,255,.55)', opacity: eo(pr(t, NOTE[0], .8)) * (1 - pr(t, NOTE[1] - .5, .5)) }}>DADOS ATÉ 17/12/2026</div>}
    </AbsoluteFill>
    {/* clarões: o 71, as passagens do ícone e o +38% */}
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 50%, rgba(220,232,255,1), rgba(127,160,224,.5) 45%, rgba(0,0,0,0) 80%)', mixBlendMode: 'screen', opacity: Math.max(flash(14.62) * .85, flash(36.06, .09) * .55, flash(62.06, .09) * .55, flash(50.02) * .6, flash(27.0, .06) * .4) }} />
    <Flare k={Math.max(flash(14.62, .18), flash(50.02, .18), flash(36.06, .16), flash(62.06, .16))} />
    <Flare y={651} k={flash(90.2, .35) * .55} />
    <Grain frame={frame} />
    {!mudo && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;
