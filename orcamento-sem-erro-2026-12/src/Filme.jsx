import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import TM from './timing.json';
import s1 from './vo/s1.json'; import s2 from './vo/s2.json'; import s3 from './vo/s3.json'; import s4 from './vo/s4.json'; import s5 from './vo/s5.json';
import s6 from './vo/s6.json'; import s7 from './vo/s7.json'; import s8 from './vo/s8.json'; import s9 from './vo/s9.json';
import s11 from './vo/s11.json'; import s12 from './vo/s12.json'; import s13 from './vo/s13.json';
import s14 from './vo/s14.json'; import s15 from './vo/s15.json'; import s16 from './vo/s16.json'; import s17 from './vo/s17.json'; import s18 from './vo/s18.json';
import s24 from './vo/s24.json'; import s25 from './vo/s25.json'; import s26 from './vo/s26.json';
import s19 from './vo/s19.json'; import s20 from './vo/s20.json'; import s21 from './vo/s21.json'; import s22 from './vo/s22.json'; import s23 from './vo/s23.json';

// "Um orçamento. Cada produto no lugar certo." (treinamento de vendas, roteiro v4, 16:9). Mundo escuro: abertura, capítulos e o checklist final,
// com o ícone 3D. Mundo claro: as telas do orçamento recriadas em código (dados de demonstração das capturas). O ícone é a porta entre os dois.
const VO = { s1, s2, s3, s4, s5, s6, s7, s8, s9, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26 };
export const LS = TM.LS;
const dur = k => VO[k].character_end_times_seconds[VO[k].character_end_times_seconds.length - 1];
const cue = (k, ph, n = 1, end = false) => { let i = -1; for (let j = 0; j < n; j++) { i = VO[k].text.indexOf(ph, i + 1); if (i < 0) throw new Error(`cue ${k} ${ph}`); }
  return LS[k] + (end ? VO[k].character_end_times_seconds[i + ph.length - 1] : VO[k].character_start_times_seconds[i]); };
export const K = {
  s1prim: cue('s1', 'Primeiro'), s1esc: cue('s1', 'escolha o cliente'), s1click: cue('s1', 'escolha o cliente', 1, true), s1topo: cue('s1', 'confira a loja no topo'), s1usa: cue('s1', 'A opção Loja usa'), s1err: cue('s1', 'Se ela estiver errada'),
  s2add: cue('s2', 'Adicione os produtos'), s2mod: cue('s2', 'modelo'), s2var: cue('s2', 'variação'), s2qtd: cue('s2', 'quantidade'), s2cd: cue('s2', 'Eles começam pelo CD'), s2perg: cue('s2', 'pergunte ao cliente'), s2marc: cue('s2', 'Você vai marcar'),
  s3cd: cue('s3', 'Marque CD'), s3loja: cue('s3', 'Marque Loja'), s3ret: cue('s3', 'seja para retirada'), s3ex: cue('s3', 'Neste exemplo'), s3click: cue('s3', 'sai da loja'), s3colch: cue('s3', 'o colchão vem do CD'), s3tudo: cue('s3', 'Tudo fica no mesmo'),
  s4bloq: cue('s4', 'A opção Loja fica bloqueada'), s4mas: cue('s4', 'Mas isso não impede'), s4nova: cue('s4', 'Nesta nova função'), s4dois: cue('s4', 'dois orçamentos'),
  s5col: cue('s5', 'Coloque quantidade dois'), s5plus: cue('s5', 'Coloque quantidade dois', 1, true), s5linha: cue('s5', 'Se a linha estiver em Loja'), s5sepc: cue('s5', 'clique em Separar 1 para o CD', 1, true), s5se: cue('s5', 'Se estiver em CD'),
  s5cria: cue('s5', 'O sistema cria duas linhas'), s5conf: cue('s5', 'Confira uma unidade'), s5nao: cue('s5', 'Não adicione'),
  s6res: cue('s6', 'No resumo à direita'), s6cd: cue('s6', 'o que sai pelo CD'), s6loja: cue('s6', 'o que sai da loja'), s6tcd: cue('s6', 'Tudo pelo CD coloca'), s6tloja: cue('s6', 'Tudo que pode pela loja'), s6mant: cue('s6', 'mantém colchões'), s6cuid: cue('s6', 'Use os atalhos'), s6rev: cue('s6', 'revise cada linha'),
  s7conf: cue('s7', 'confira a disponibilidade'), s7nao: cue('s7', 'O aviso não impede'), s7transf: cue('s7', 'Você pode organizar'), s7marc: cue('s7', 'Marcar Loja não significa'),
  s8linha: cue('s8', 'na própria linha'), s8sep: cue('s8', 'Se você separou'), s8geral: cue('s8', 'O desconto geral'), s8pix: cue('s8', 'Você continua podendo'), s8ok: cue('s8', 'com OK ou Enter'), s8igual: cue('s8', 'Para igualar'), s8final: cue('s8', 'Confira a condição final'),
  s9conf: cue('s9', 'confira tudo'), s9cli: cue('s9', 'cliente,'), s9loja: cue('s9', 'loja,'), s9prod: cue('s9', 'produto,'), s9qtd: cue('s9', 'quantidade,'), s9orig: cue('s9', 'origem e valor'), s9val: cue('s9', 'valor.'),
  s9exp: cue('s9', 'Explique que o cliente'), s9comb: cue('s9', 'Combine a retirada'), s9nao: cue('s9', 'Não prometa'),
  s11lala: cue('s11', 'solicitar Lalamuvi'), s11end: cue('s11', 'Confirme endereço'), s11disp: cue('s11', 'disponibilidade'), s11prazo: cue('s11', 'prazo'), s11comb: cue('s11', 'antes de combinar'),
  s12pag: cue('s12', 'depois que o cliente pagar'), s12sep: cue('s12', 'separe os produtos'), s12emb: cue('s12', 'Embale com cuidado'), s12cart: cue('s12', 'um cartão bonito'),
  s12lala: cue('s12', 'Na entrega por Lalamuvi'), s12nome: cue('s12', 'o nome do cliente'), s12end: cue('s12', 'o endereço completo'), s12port: cue('s12', 'na portaria'),
  s12ret: cue('s12', 'Se o cliente for retirar'), s12dei: cue('s12', 'deixe tudo separado'), s12out: cue('s12', 'outro vendedor'), s12falt: cue('s12', 'falte estoque'),
  s14abra: cue('s14', 'abra o menu Retiradas'), s14ag: cue('s14', 'Aguardando pagamento'), s14selo: cue('s14', 'O selo'), s14parte: cue('s14', 'só uma parte'),
  s15paga: cue('s15', 'Quando o cliente paga'), s15proc: cue('s15', 'Em processamento'), s15nao: cue('s15', 'Você não precisa'), s15aguarde: cue('s15', 'Aguarde a atualização'), s15avise: cue('s15', 'avise o líder'), s15ainda: cue('s15', 'Ainda não entregue'),
  s16nota: cue('s16', 'Com a nota autorizada'), s16reg: cue('s16', 'Registrar saída'), s16conf: cue('s16', 'Confira a nota'), s16prod: cue('s16', 'os produtos e as quantidades'), s16fis: cue('s16', 'fisicamente disponíveis'), s16col: cue('s16', 'Estar nessa coluna'),
  s17imp: cue('s17', 'toque em Imprimir'), s17impE: cue('s17', 'Imprimir ene efe cê é', 1, true), s17cup: cue('s17', 'O cupom abre'), s17esc: cue('s17', 'Escolha a impressora'), s17pap: cue('s17', 'o papel da loja'), s17val: cue('s17', 'Confira se valores'), s17chave: cue('s17', 'chave de acesso'), s17qr: cue('s17', 'QR Code'), s17nfe: cue('s17', 'Se a nota for'), s17cons: cue('s17', 'abra em Consultar NF'),
  s18ret: cue('s18', 'O cliente retirou'), s18entE: cue('s18', 'Toque em Entregue ao cliente', 1, true), s18lista: cue('s18', 'confira a lista'), s18conf: cue('s18', 'confirme a saída'), s18anote: cue('s18', 'anote quem retirou'), s18vale: cue('s18', 'esse registro vale'), s18cd: cue('s18', 'A parte do CD'),
  s19desp: cue('s19', 'Se a loja despachou'), s19useE: cue('s19', 'use Enviado pela loja', 1, true), s19anote: cue('s19', 'anote o transporte'), s19diz: cue('s19', 'Esse registro diz'), s19nao: cue('s19', 'não que já chegou'),
  s20hist: cue('s20', 'vai para o Histórico'), s20tipo: cue('s20', 'o tipo de saída'), s20quem: cue('s20', 'quem registrou'), s20err: cue('s20', 'Se marcou errado'), s20nao: cue('s20', 'Não registre outra'),
  s21ap: cue('s21', 'Apareceu'), s21leia: cue('s21', 'Leia o motivo'), s21canc: cue('s21', 'Pedido cancelado'), s21busca: cue('s21', 'use a busca'), s21per: cue('s21', 'o período'),
  s22minha: cue('s22', 'acompanhe Minha loja'), s22ini: cue('s22', 'no início'), s22pend: cue('s22', 'Confira as pendências'), s22reg: cue('s22', 'peça o registro'), s22prod: cue('s22', 'Produto ainda na loja'),
  s23corr: cue('s23', 'use Corrigir'), s23mot: cue('s23', 'salve o motivo'), s23bob: cue('s23', 'A bobina fica'), s23alt: cue('s23', 'Altere para'), s23prev: cue('s23', 'confira a prévia'),
  s24ref: cue('s24', 'A casa está em reforma'), s24ent: cue('s24', 'Então é entrega futura'), s24cond: cue('s24', 'em Condições comerciais'), s24marq: cue('s24', 'marque É entrega futura'), s24marqE: cue('s24', 'marque É entrega futura', 1, true), s24pre: cue('s24', 'preencha a data'), s24sis: cue('s24', 'O sistema escreve'),
  s25nao: cue('s25', 'essa data não é o dia'), s25liga: cue('s25', 'É o dia em que o pós-venda'), s25sete: cue('s25', 'registre de sete a dez'), s25des: cue('s25', 'quando o cliente deseja'),
  s26vinte: cue('s26', 'no dia vinte'), s26dez: cue('s26', 'entre os dias dez'), s26obs: cue('s26', 'Escrever o prazo'), s26caixa: cue('s26', 'a caixa precisa'), s26conf: cue('s26', 'Confira a data'),
  s13simp: cue('s13', 'É simples'), s13esc: cue('s13', 'escolha CD ou Loja'), s13link: cue('s13', 'envie o link'), s13ret: cue('s13', 'acompanhe em Retiradas'), s13imp: cue('s13', 'imprima a nota'), s13reg: cue('s13', 'registre a saída'),
};
K.s1open = K.s1prim - .58;
const TEND = TM.TEND, WEND = TM.WEND;
export const D = TM.D;

const C = { night: '#101725', navy: '#16233F', ink: '#141B26', blue: '#5A7196', blueD: '#3F5677', blueL: '#E3E9F3', blueB: '#8FB0F0', coral: '#E4796F', coralD: '#C9584E', coralL: '#FBE9E6', cream: '#F6EADF' };
const ui = { text: '#1D2129', sub: '#4A505A', muted: '#8A9099', line: '#E2E5EA', soft: '#F5F6F8', black: '#15171A', amber: '#DD8F1F', amberL: '#FFF8E1', green: '#2E9B6A', greenL: '#E7F5EE', red: '#D24E45', brick: '#A65A4A', brickL: '#FBEDEA' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backO = x => { x = clamp(x); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, p) => a + (b - a) * p;
const env = (t, a, b, fi = .4, fo = .4) => (t < a || t > b) ? 0 : eio(pr(t, a, fi)) * (1 - eio(pr(t, b - fo, fo)));
const up = (t, a, d = .35) => eo5(pr(t, a, d));
const F = (size, w = 600, extra = {}) => ({ fontFamily: 'Zona', fontWeight: w, fontSize: size, ...extra });
const U = 2 * 10 * Math.tan(15 * Math.PI / 180) / 1080;
const wx = px => (px - 960) * U, wy = py => (540 - py) * U;

// ---------- capítulos e passagens entre os mundos ----------
const CH = [
  { ...TM.CH[0], eye: 'Parte 1', title: 'Cliente e produtos' },
  { ...TM.CH[1], eye: 'Parte 2', title: 'Origem em cada item' },
  { ...TM.CH[2], eye: 'Parte 3', title: 'Resumo e valores' },
  { ...TM.CH[3], eye: 'Parte 4', title: 'Entrega pela loja' },
  { ...TM.CH[4], eye: 'Parte 6', title: 'Retiradas' },
  { ...TM.CH[5], eye: 'Parte 7', title: 'Liderança' },
  { ...TM.CH[6], eye: 'Parte 5', title: 'Entrega futura' },   // fica entre a Parte 4 e Retiradas na linha do tempo
];
// win: o ícone 3D voa até a câmera e vira janela para as telas · wipe: a tela some para dentro do ícone e revela o mundo escuro
const TR = [
  ...CH.map(c => ({ k: 'win', t0: c.b - 1.05, tm: c.b - .5, t1: c.b + .1, to: 'light' })),
  ...CH.slice(1).map(c => ({ k: 'wipe', tm: c.a - .1, t1: c.a + .55, to: 'dark' })),
  { k: 'wipe', tm: WEND, t1: WEND + .65, to: 'dark' },
].sort((a, b) => a.tm - b.tm);
function worldAt(t) { let base = 'dark';
  for (const tr of TR) { if (t >= tr.t1) base = tr.to; else if (t >= tr.tm) return { base, over: tr.to, pm: pr(t, tr.tm, tr.t1 - tr.tm), tr }; else break; }
  return { base }; }

// ---------- estado da tela do orçamento (origem escolhida em cada produto) ----------
const H = 940, FH = 176, PX = 252, PW = 748, LY0 = 236, LH = 138, LG = 10, CHH = 184, PNX = 1028, PNY = 136, PNW = 384;
const T_P1 = K.s2add + .25 + 24 / 22 + .25;          // travesseiro entra na lista
const T_C = T_P1 + .45, T_P2 = T_C + 4 / 8 + .25;     // digita a SKU C310: o colchão entra
const fmt = v => v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function S(t) {
  const p1 = up(t, T_P1, .5), p2 = up(t, T_P2, .5);
  const lj = up(t, K.s3click, .3);                                  // travesseiro marcado em Loja
  const q2 = t >= K.s5plus, sep = t >= K.s5sepc + .15;              // quantidade 2 · separou 1 para o CD
  const sp = up(t, K.s5sepc + .15, .7);
  const qty1 = q2 && !sep ? 2 : 1, units = q2 ? 2 : 1;
  const sepK = q2 ? 1 - up(t, K.s5sepc + .05, .25) : 0;             // botão "Separar 1 para o CD"
  const lojaN = lj > .5 ? qty1 : 0, cdN = (lj > .5 ? 0 : qty1) + (sep ? 1 : 0) + (p2 > .5 ? 1 : 0);
  const ak = up(t, K.s3click + .7, .6);                             // aviso de estoque da loja
  const total = 590 * units + 8990;
  return { p1, p2, lj, q2, sp, qty1, sepK, lojaN, cdN, ak, total, y2: LY0 + LH + LG, yc: LY0 + (LH + LG) * (1 + sp), PH: 340 + 226 * ak + 16, fk: up(t, T_P2 + .3, .6) };
}
const R = {
  newbtn: () => [1180, 52, 220, 46], lead: () => [484, 390, 472, 62],
  cname: () => [244, 22, 440, 72], cloja: () => [776, 22, 250, 66],
  search: () => [PX, 170, PW, 48],
  pname: () => [PX + 74, LY0 + 8, 300, 30], pvar: () => [PX + 74, LY0 + 40, 300, 26], pqty: () => [PX + 18, LY0 + 86, 250, 40],
  t1: () => [PX + 284, LY0 + 88, 128, 36], t1c: () => [PX + 284, LY0 + 88, 64, 36], t1l: () => [PX + 348, LY0 + 88, 64, 36],
  plus: () => [PX + 84, LY0 + 90, 34, 32], sep: () => [PX + 424, LY0 + 88, 158, 36],
  t2: s => [PX + 284, s.y2 + 88, 128, 36], line2: s => [PX, s.y2, PW, LH],
  tc: s => [PX + 284, s.yc + 134, 128, 36], cdis: s => [PX + 284, s.yc + 134, 236, 36], linec: s => [PX, s.yc, PW, CHH],
  d1: () => [PX + 590, LY0 + 88, 140, 36], d2: s => [PX + 590, s.y2 + 88, 140, 36],
  panel: s => [PNX, PNY, PNW, s.PH], prows: () => [PNX + 16, PNY + 104, PNW - 32, 100], pcd: () => [PNX + 16, PNY + 104, PNW - 32, 46], ploja: () => [PNX + 16, PNY + 158, PNW - 32, 46],
  btcd: () => [PNX + 16, PNY + 290, 118, 34], btloja: () => [PNX + 142, PNY + 290, 210, 34],
  alert: () => [PNX + 16, PNY + 340, PNW - 32, 226], alert3: () => [PNX + 24, PNY + 340 + 150, PNW - 48, 68],
  ftotal: () => [241, H - FH + 52, 200, 70], fpay: () => [457, H - FH + 10, 612, 156], fok: () => [469, H - FH + 118, 276, 32], fok2: () => [781, H - FH + 80, 276, 32], figual: () => [469, H - FH + 50, 276, 30],
  fsend: () => [1251, H - FH + 62, 170, 50],
  e1: () => [560, 452, 680, 58], e2: () => [560, 522, 680, 58], e3: () => [560, 592, 680, 58], eform: () => [560, 300, 680, 120],
  fchk: () => [496, 412, 300, 50], fdate: () => [496, 466, 402, 100], fped: () => [900, 466, 404, 100], fobs: () => [496, 576, 808, 114],
  calHead: () => [496, 790, 808, 74], calR: () => [550, 1075, 432, 52], cal20: () => [874, 1125, 108, 52],
};
const RINGS = [
  [K.s1open - .7, K.s1open + .35, 'newbtn'], [K.s1esc, K.s1click + .1, 'lead'], [K.s1click + .45, K.s1click + 1.5, 'cname'], [K.s1click + 1.4, LS.s2 - .3, 'cloja'],
  [K.s2add - .2, T_P1, 'search'], [T_C - .2, T_P2, 'search'], [K.s2mod, K.s2var, 'pname'], [K.s2var, K.s2qtd, 'pvar'], [K.s2qtd, K.s2cd, 'pqty'],
  [K.s2cd, K.s2perg, 't1'], [K.s2cd + .12, K.s2perg, 'tc'], [K.s2marc, CH[1].a - .2, 't1'], [K.s2marc + .12, CH[1].a - .2, 'tc'],
  [K.s3cd, K.s3loja, 't1c'], [K.s3loja, K.s3click + .2, 't1l'], [K.s3click + .2, K.s3colch, 't1'], [K.s3colch, K.s3tudo, 'tc'], [K.s3tudo + .5, LS.s4 - .3, 'prows'],
  [LS.s4 + .2, K.s4bloq, 'linec'], [K.s4bloq, K.s4mas, 'cdis'], [K.s4mas, K.s4nova, 't1'], [K.s4nova + .4, LS.s5 - .3, 'prows'],
  [K.s5col, K.s5plus + .15, 'plus'], [K.s5linha, K.s5sepc + .1, 'sep'], [K.s5cria, K.s5conf, 'line2'], [K.s5conf, K.s5nao, 't1'], [K.s5conf + .12, K.s5nao, 't2'], [K.s5nao + .3, CH[2].a - .2, 'prows'],
  [K.s6res, K.s6cd, 'panel'], [K.s6cd, K.s6loja, 'pcd'], [K.s6loja, K.s6tcd, 'ploja'], [K.s6tcd, K.s6tloja, 'btcd'], [K.s6tloja, K.s6cuid, 'btloja'],
  [K.s6rev, LS.s7 - .3, 't1'], [K.s6rev + .12, LS.s7 - .3, 't2'], [K.s6rev + .24, LS.s7 - .3, 'tc'],
  [LS.s7 + .2, K.s7transf, 'alert'], [K.s7transf, K.s7marc, 'alert3'], [K.s7marc, LS.s8 - .3, 't1l'],
  [K.s8linha - .3, K.s8sep, 'd1'], [K.s8sep, K.s8geral, 'd1'], [K.s8sep + .12, K.s8geral, 'd2'], [K.s8geral, K.s8pix, 'ftotal'], [K.s8pix, K.s8igual, 'fok'], [K.s8pix + .12, K.s8igual, 'fok2'], [K.s8igual, K.s8final, 'figual'], [K.s8final, LS.s9 - .3, 'fpay'],
  [LS.s9, K.s9cli - .1, 'fsend'], [K.s9cli, K.s9loja, 'cname'], [K.s9loja, K.s9prod, 'cloja'], [K.s9prod, K.s9qtd, 'pname'], [K.s9qtd, K.s9orig, 'pqty'],
  [K.s9orig, K.s9val, 't1'], [K.s9orig + .1, K.s9val, 't2'], [K.s9orig + .2, K.s9val, 'tc'], [K.s9val, K.s9exp + .5, 'ftotal'],
  [K.s11lala - .2, K.s11end, 'eform'], [K.s11end, K.s11disp, 'e1'], [K.s11disp, K.s11prazo, 'e2'], [K.s11prazo, CH[6].a - .2, 'e3'],
  [K.s24marq - .1, K.s24pre, 'fchk'], [K.s24pre, K.s24sis + .6, 'fdate'], [K.s24sis + .6, LS.s25 - .3, 'fped'],
  [K.s25nao - .1, K.s25liga + .6, 'fdate'], [K.s25liga + 1.1, K.s25sete, 'calHead'], [K.s25sete, K.s25des, 'calR'], [K.s25des, LS.s26 - .3, 'cal20'],
  [K.s26vinte, K.s26dez, 'cal20'], [K.s26dez, K.s26obs + .9, 'calR'], [K.s26obs + 1.1, K.s26caixa, 'fobs'], [K.s26caixa, K.s26conf, 'fchk'], [K.s26conf, CH[4].a - .2, 'fdate'],
];
// câmera: pontos de vista no espaço da tela (janela 1440 de largura)
const CAM = [
  { t: 0, d: 0, z: .56, cx: 720, cy: 500, ry: -20, rx: 9 },
  { t: K.s1open - .2, d: 2.6, z: .92, cx: 800, cy: 400, ry: -11, rx: 4 },
  { t: K.s1open + .9, d: 1.0, z: 1.12, cx: 720, cy: 380 },
  { t: K.s1click - .25, d: .9, z: 1.32, cx: 720, cy: 420 },
  { t: K.s1click + 1.0, d: 1.0, z: 1.3, cx: 660, cy: 80 },
  { t: K.s1usa + .3, d: .9, z: 1.35, cx: 780, cy: 70 },
  { t: K.s1err + .3, d: 1.2, z: 1.15, cx: 700, cy: 100 },
  { t: LS.s2 + .1, d: 1.0, z: 1.1, cx: 520, cy: 250 },
  { t: T_P2 + .1, d: 1.0, z: 1.2, cx: 540, cy: 330 },
  { t: K.s2cd + .1, d: 1.0, z: 1.12, cx: 560, cy: 430 },
  { t: K.s2perg + .2, d: 1.4, z: .84, cx: 600, cy: 440 },
  { t: CH[1].b - .2, d: 0, z: 1.05, cx: 560, cy: 400 },
  { t: K.s3cd, d: 1.0, z: 1.35, cx: 560, cy: 330 },
  { t: K.s3colch, d: 1.0, z: 1.25, cx: 560, cy: 520 },
  { t: K.s3tudo, d: 1.3, z: .82, cx: 600, cy: 440 },
  { t: LS.s4 + .3, d: 1.1, z: 1.3, cx: 620, cy: 540 },
  { t: K.s4mas + .1, d: 1.0, z: 1.15, cx: 560, cy: 420 },
  { t: K.s4nova + .2, d: 1.3, z: .84, cx: 600, cy: 440 },
  { t: LS.s5 + .4, d: 1.0, z: 1.3, cx: 600, cy: 340 },
  { t: K.s5cria + .2, d: 1.1, z: 1.0, cx: 580, cy: 460 },
  { t: K.s5nao, d: 1.2, z: .84, cx: 600, cy: 460 },
  { t: CH[2].b - .2, d: 0, z: 1.0, cx: 1000, cy: 380 },
  { t: LS.s6 + .3, d: 1.0, z: 1.15, cx: 1080, cy: 330 },
  { t: K.s6tcd, d: .9, z: 1.25, cx: 1080, cy: 420 },
  { t: K.s6rev, d: 1.2, z: .84, cx: 600, cy: 450 },
  { t: LS.s7 + .2, d: 1.1, z: 1.25, cx: 1110, cy: 560 },
  { t: K.s7marc, d: 1.1, z: 1.05, cx: 700, cy: 360 },
  { t: LS.s8 + .2, d: 1.0, z: 1.3, cx: 780, cy: 380 },
  { t: K.s8sep + .1, d: 1.0, z: 1.15, cx: 760, cy: 420 },
  { t: K.s8geral, d: 1.0, z: 1.2, cx: 470, cy: 850 },
  { t: K.s8pix, d: 1.0, z: 1.1, cx: 720, cy: 850 },
  { t: K.s8igual, d: .9, z: 1.3, cx: 620, cy: 830 },
  { t: K.s8final, d: 1.1, z: 1.05, cx: 760, cy: 840 },
  { t: LS.s9 + .1, d: 1.0, z: 1.25, cx: 1180, cy: 850 },
  { t: K.s9cli - .2, d: 1.1, z: .8, cx: 640, cy: 470 },
  { t: K.s9exp + .3, d: 2.4, z: .74, cx: 680, cy: 470 },
  { t: CH[3].b - .2, d: 0, z: 1.0, cx: 820, cy: 430 },
  { t: K.s11end, d: 1.0, z: 1.08, cx: 820, cy: 480 },
  { t: K.s11comb, d: 1.6, z: .98, cx: 820, cy: 440 },
  { t: CH[6].b - .2, d: 0, z: .95, cx: 770, cy: 420 },
  { t: K.s24marq, d: 1.0, z: 1.15, cx: 740, cy: 470 },
  { t: K.s24sis + .3, d: .9, z: 1.1, cx: 790, cy: 500 },
  { t: K.s25liga + 1.2, d: 1.3, z: 1.0, cx: 770, cy: 1030 },
  { t: K.s26vinte, d: 1.0, z: 1.12, cx: 760, cy: 1080 },
  { t: K.s26obs + 1.1, d: 1.2, z: 1.05, cx: 780, cy: 520 },
  { t: K.s26conf + .1, d: .8, z: 1.15, cx: 750, cy: 500 },
].map(k => ({ ry: -8, rx: 3, ...k }));
function camAt(t) { let v = { ...CAM[0] };
  for (const k of CAM.slice(1)) { const p = eio(pr(t, k.t - k.d, k.d)); if (p <= 0) break; for (const f of ['z', 'cx', 'cy', 'ry', 'rx']) v[f] = lerp(v[f], k[f], p); }
  v.ry += Math.sin(t * .23) * .8; v.rx += Math.cos(t * .19) * .5; return v; }
const BASES = [[-1, 'home'], [K.s1click + .25, 'quote'], [CH[3].a + .3, 'entrega'], [CH[6].a + .3, 'futura'], [CH[4].a + .3, 'ret']];
const WHIPS = [K.s1click + .25];
// cursor: trechos com pontos [tempo, x, y] e cliques
const CUR = [
  { a: K.s1open - 1.2, b: K.s1click + .7, pts: [[K.s1open - 1.2, 1000, 330], [K.s1open + .22, 1290, 75], [K.s1click - .9, 1290, 75], [K.s1click - .08, 720, 421]], clicks: [K.s1open + .28, K.s1click - .02] },
  { a: K.s2add - .9, b: K.s2add + .7, pts: [[K.s2add - .9, 800, 520], [K.s2add - .05, 470, 194]], clicks: [K.s2add] },
  { a: K.s3click - 1.0, b: K.s3click + .8, pts: [[K.s3click - 1.0, 800, 520], [K.s3click - .08, PX + 376, LY0 + 108]], clicks: [K.s3click - .02] },
  { a: K.s5plus - 1.0, b: K.s5sepc + .8, pts: [[K.s5plus - 1.0, 700, 520], [K.s5plus - .08, PX + 101, LY0 + 108], [K.s5sepc - .8, PX + 101, LY0 + 108], [K.s5sepc - .08, PX + 503, LY0 + 108]], clicks: [K.s5plus - .02, K.s5sepc - .02] },
  { a: LS.s9 - .6, b: K.s9cli - .3, pts: [[LS.s9 - .6, 1000, 700], [LS.s9 + .5, 1336, H - FH + 90]], clicks: [] },
  { a: K.s24marq - 1.0, b: K.s24pre + 1.9, pts: [[K.s24marq - 1.0, 900, 640], [K.s24marqE - .08, 524, 438], [K.s24pre - .3, 524, 438], [K.s24pre + .1, 720, 530]], clicks: [K.s24marqE - .02, K.s24pre + .14] },
];
const TYPE = { prod: [K.s2add + .25, 'Travesseiro Zissou Cloud', 22], sku: [T_C, 'C310', 8], fdate: [K.s24pre + .3, '12/01/2027', 12] };
const typed = (t, key) => { const [t0, s, cps] = TYPE[key]; return t < t0 ? '' : s.slice(0, Math.floor((t - t0) * cps) + 1); };
const typing = (t, key) => { const [t0, s, cps] = TYPE[key]; return t >= t0 - .3 && t < t0 + s.length / cps + .3; };

// ---------- peças de interface ----------
const Abs = ({ x, y, w, h, style, children }) => <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>;
const Caret = ({ t }) => <span style={{ display: 'inline-block', width: 2, height: 18, background: ui.text, marginLeft: 2, verticalAlign: 'middle', opacity: Math.floor(t * 2.4) % 2 ? .1 : 1 }} />;
const Btn = ({ x, y, w, h = 46, children, press = 0, dark = true, style }) =>
  <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 12, background: dark ? ui.black : '#fff', border: dark ? 'none' : `1.5px solid ${ui.line}`, color: dark ? '#fff' : ui.text, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(15, 700), transform: `scale(${1 - .04 * press})`, ...style }}>{children}</Abs>;
const Dot = ({ c, s = 8 }) => <span style={{ display: 'inline-block', width: s, height: s, borderRadius: s, background: c, marginRight: 8, verticalAlign: 'middle' }} />;
const Check = ({ c = ui.green, s = 16 }) => <svg width={s} height={s} viewBox="0 0 16 16" style={{ verticalAlign: 'middle', marginRight: 6 }}><circle cx="8" cy="8" r="7" fill="none" stroke={c} strokeWidth="1.5" /><path d="M4.8 8.2l2.1 2.1 4.3-4.5" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Skel = ({ x, y, w, h, rows = 3 }) => <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}` }}>
  {Array.from({ length: rows }, (_, i) => <div key={i} style={{ position: 'absolute', left: 24, top: 26 + i * 26, width: i ? w * .55 - i * 30 : w * .35, height: i ? 10 : 14, borderRadius: 6, background: i ? '#EEF0F3' : '#E6E9EE' }} />)}</Abs>;
const Ico = ({ d, s = 20, c = ui.text, w = 1.6 }) => <svg width={s} height={s} viewBox="0 0 20 20" style={{ flex: 'none' }}><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const I = {
  truck: 'M2 5.5h10v8H2z M12 8.5h3.2l2.8 3v2H12z M5.5 16.2a1.6 1.6 0 1 0 0-.01 M14.5 16.2a1.6 1.6 0 1 0 0-.01',
  store: 'M3 8l1.4-4.5h11.2L17 8 M3 8h14 M3 8a2.3 2.3 0 0 0 4.7 0 a2.3 2.3 0 0 0 4.6 0 a2.3 2.3 0 0 0 4.7 0 M4.5 10.2V17h11v-6.8 M8.5 17v-4h3v4',
  doc: 'M5 2.5h7l3.5 3.5v11.5H5z M12 2.5V6h3.5 M7.5 10h5 M7.5 13h5',
  box: 'M10 2.5l7 3.5v8L10 17.5 3 14V6z M3 6l7 3.5L17 6 M10 9.5v8',
  search: 'M8.5 3.5a5 5 0 1 0 0 10a5 5 0 1 0 0-10 M12.3 12.3L16.5 16.5',
  user: 'M8 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M2.5 17c.6-3 3-4.6 5.5-4.6s4.9 1.6 5.5 4.6 M15.5 6v5 M13 8.5h5',
  warn: 'M10 2.8l7.6 13.4H2.4z M10 8v3.8 M10 14v.1',
  card: 'M2.5 5h15v10h-15z M2.5 8.5h15',
  pix: 'M10 2.5l3 3-3 3-3-3z M10 11.5l3 3-3 3-3-3z M2.5 10l3-3 3 3-3 3z M11.5 10l3-3 3 3-3 3z',
  lock: 'M5 9h10v8H5z M7 9V6.5a3 3 0 0 1 6 0V9',
  bed: 'M2.5 15V5 M2.5 11h15v4 M17.5 11V9a2 2 0 0 0-2-2H9v4 M5.5 9.2a1.2 1.2 0 1 0 0-.01',
  spark: 'M10 3l1.4 4.1L15.5 8.5l-4.1 1.4L10 14l-1.4-4.1L4.5 8.5l4.1-1.4z M15.5 13.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z',
  phone: 'M4.5 3h3l1.2 3.4-1.8 1.2a9 9 0 0 0 4.5 4.5l1.2-1.8L16 11.5v3a1.5 1.5 0 0 1-1.5 1.5A12.5 12.5 0 0 1 3 4.5 1.5 1.5 0 0 1 4.5 3z',
  mail: 'M2.5 5h15v10h-15z M2.5 5.5l7.5 5.5 7.5-5.5',
  pen: 'M12.5 4l3.5 3.5L7.5 16H4v-3.5z M11 5.5l3.5 3.5',
  trash: 'M4 5.5h12 M8 5.5V3.8h4v1.7 M5.5 5.5l.8 11h7.4l.8-11 M8.5 8.5v5.5 M11.5 8.5v5.5',
  info: 'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M10 9v4.5 M10 6.4v.1',
};
let ICON_PATH = null;
const IconMark = ({ s = 26, c = C.blue }) => ICON_PATH ? <svg width={s} height={s * ICON_PATH.ar} viewBox={ICON_PATH.vb}><path d={ICON_PATH.d} fill={c} /></svg> : null;
const AppWindow = ({ children, h = H, menu }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: h, borderRadius: 22, background: '#FBFBFC', overflow: 'hidden', boxShadow: '0 60px 140px rgba(20,27,38,.22), 0 16px 40px rgba(20,27,38,.12), 0 0 0 1px rgba(20,27,38,.06)' }}>
  <div style={{ position: 'absolute', left: 0, top: 0, width: 220, height: h, background: '#F3F5F8', borderRight: `1px solid ${ui.line}` }}>
    <div style={{ position: 'absolute', left: 28, top: 30 }}><IconMark s={34} /></div>
    {menu == null ? [0, 1, 2, 3, 4, 5].map(i => <div key={i} style={{ position: 'absolute', left: 28, top: 104 + i * 44, width: i === 2 ? 140 : 110 - (i % 3) * 14, height: 12, borderRadius: 6, background: i === 2 ? '#D9DFE8' : '#E4E8EE' }} />)
      : MENU.map(([l, ic], i) => <div key={l} style={{ position: 'absolute', left: 16, top: 100 + i * 48, width: 188, height: 40, borderRadius: 10, background: i === menu ? '#fff' : 'transparent', boxShadow: i === menu ? '0 1px 4px rgba(20,27,38,.1)' : 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', boxSizing: 'border-box', ...F(15, i === menu ? 700 : 500), color: i === menu ? ui.text : ui.sub }}><Ico d={ic} s={18} c={i === menu ? ui.text : ui.sub} />{l}</div>)}
  </div>{children}</div>;

const HomePage = ({ t }) => <>
  <Abs x={260} y={56} w={600} style={{ ...F(30, 700), color: ui.text }}>Orçamentos</Abs>
  <Btn x={1180} y={52} w={220} press={Math.exp(-Math.pow((t - K.s1open - .28) / .08, 2))}>+&nbsp;&nbsp;Novo orçamento</Btn>
  {[0, 1, 2, 3, 4, 5].map(i => <Skel key={i} x={260} y={140 + i * 118} w={1140} h={100} rows={3} />)}
</>;
const LEADS = [['MA', 'Marina Alcântara', '18/12/2026', '(11) 98812-4477', 'Em negociação', '#FFF1E4', '#C9773A', '#F6D2B2'], ['RT', 'Rafael Toledo', '17/12/2026', '(11) 99640-1182', 'Proposta enviada', '#F5EAFB', '#9B4FC4', '#E2C6F2'], ['BC', 'Beatriz Camargo', '16/12/2026', '(11) 97733-9021', 'Novo', '#E8F0FD', '#3E73D6', '#C5D8F8']];
const LeadModal = ({ t, k }) => <div style={{ position: 'absolute', left: 460, top: 110, width: 520, height: 520, borderRadius: 20, background: '#FCFCFD', overflow: 'hidden', boxShadow: '0 40px 90px rgba(20,27,38,.28), 0 0 0 1px rgba(20,27,38,.06)', opacity: k, transform: `translateY(${(1 - k) * 22}px) scale(${.965 + .035 * k})`, transformOrigin: '50% 40%' }}>
  <Abs x={24} y={22} w={44} h={44} style={{ borderRadius: 12, background: '#EEF0F3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.doc} /></Abs>
  <Abs x={80} y={22} w={380} style={{ ...F(20, 700), color: ui.text }}>Novo orçamento</Abs>
  <Abs x={80} y={48} w={400} style={{ ...F(13.5, 600), color: ui.sub }}>Selecione um lead ou cadastre um novo cliente</Abs>
  <Abs x={478} y={20} w={20} style={{ ...F(22, 600), color: ui.muted }}>×</Abs>
  <div style={{ position: 'absolute', left: 0, top: 92, width: 520, height: 1, background: ui.line }} />
  <Abs x={24} y={110} w={472} h={48} style={{ borderRadius: 12, border: `2px solid ${ui.black}`, display: 'flex', alignItems: 'center', padding: '0 14px', boxSizing: 'border-box', gap: 10, ...F(14.5, 600), color: '#9AA0A8' }}><Ico d={I.search} s={18} c={ui.sub} />Buscar por nome, telefone ou e-mail...</Abs>
  <Btn x={24} y={170} w={472} h={44}>+&nbsp;&nbsp;Cadastrar novo cliente</Btn>
  <div style={{ position: 'absolute', left: 0, top: 232, width: 520, height: 1, background: ui.line }} />
  <Abs x={24} y={250} w={200} style={{ ...F(11.5, 700), color: ui.sub, letterSpacing: '.06em' }}>LEADS RECENTES</Abs>
  <Abs x={296} y={250} w={200} style={{ ...F(12, 600), color: ui.sub, textAlign: 'right' }}>Últimos 90 dias</Abs>
  {LEADS.map(([ini, n, d, ph, st, bg, fg, bd], i) => { const press = i === 0 ? Math.exp(-Math.pow((t - K.s1click) / .09, 2)) : 0;
    return <Abs key={n} x={24} y={280 + i * 72} w={472} h={62} style={{ borderRadius: 14, border: `1px solid ${ui.line}`, background: i === 0 && t > K.s1esc ? '#F7F8FA' : '#fff', transform: `scale(${1 - .02 * press})` }}>
      <Abs x={12} y={11} w={40} h={40} style={{ borderRadius: 20, background: '#ECEEF1', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(12.5, 700), color: ui.sub }}>{ini}</Abs>
      <Abs x={64} y={10} w={260} style={{ ...F(15.5, 700), color: ui.text }}>{n}</Abs>
      <Abs x={64} y={35} w={260} style={{ ...F(12, 600), color: ui.muted }}>{d}&nbsp;&nbsp;&nbsp;&nbsp;{ph}</Abs>
      <Abs x={300} y={20} w={118} style={{ display: 'flex', justifyContent: 'flex-end' }}><span style={{ ...F(11.5, 600), color: fg, background: bg, border: `1px solid ${bd}`, borderRadius: 20, padding: '3px 9px' }}>{st}</span></Abs>
      <Abs x={426} y={15} w={32} h={32} style={{ borderRadius: 16, background: '#EEF0F3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.spark} s={16} /></Abs>
    </Abs>; })}
</div>;
// ---------- linhas de produto com CD | Loja ----------
const BR = { bg: '#F7EFEC', bd: '#E3C3B8', ck: '#9C543D', seg: '#9E4F38' };
const Seg = ({ on, dis, icon, label, w }) => <div style={{ width: w, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: `rgba(158,79,56,${on})`, color: dis ? '#B9BEC5' : on > .5 ? '#fff' : ui.text, ...F(14.5, 500) }}>
  <Ico d={icon} s={15} c={dis ? '#C3C7CD' : on > .5 ? '#fff' : ui.sub} />{label}</div>;
const Toggle = ({ x, y, loja, dis }) => <Abs x={x} y={y} w={128} h={36} style={{ display: 'flex', borderRadius: 9, border: `1px solid ${dis ? '#E3E5E9' : '#D3D6DB'}`, overflow: 'hidden', background: '#fff', boxSizing: 'border-box' }}>
  <Seg on={1 - loja} icon={I.truck} label="CD" w={64} /><div style={{ width: 1, background: '#D3D6DB' }} /><Seg on={loja} dis={dis} icon={I.store} label="Loja" w={63} /></Abs>;
const Stepper = ({ x, y, q, each, pop = 0 }) => <Abs x={x} y={y} w={250} h={40} style={{ borderRadius: 20, border: `1px solid ${ui.line}`, display: 'flex', alignItems: 'center', padding: '0 8px', gap: 12, boxSizing: 'border-box', ...F(14, 600), color: ui.text, background: '#fff' }}>
  <span style={{ width: 26, height: 26, borderRadius: 8, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: ui.sub }}>−</span>
  <span style={{ ...F(16, 700), width: 12, textAlign: 'center', display: 'inline-block', transform: `scale(${1 + .35 * pop})`, color: pop > .1 ? C.coralD : ui.text }}>{q}</span>
  <span style={{ width: 26, height: 26, borderRadius: 8, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: ui.sub }}>+</span>
  <span style={{ width: 1, height: 18, background: ui.line }} /><span style={{ ...F(13, 700), whiteSpace: 'nowrap' }}>{each}</span></Abs>;
const Disc = ({ x, y }) => <Abs x={x} y={y} w={140} h={32} style={{ display: 'flex', gap: 4 }}>
  <span style={{ width: 28, height: 30, borderRadius: 6, background: ui.black, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(11, 700) }}>%</span>
  <span style={{ width: 32, height: 30, borderRadius: 6, border: `1px solid ${ui.line}`, color: ui.sub, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(11, 600) }}>R$</span>
  <span style={{ flex: 1, height: 30, borderRadius: 7, border: `1px solid ${ui.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(14, 500), color: ui.text }}>0</span></Abs>;
const PLine = ({ y, name, chip, sku, price, q, each, loja, dis, colchao, trash, extra, op = 1, dy = 0, qpop = 0, sepK = 0 }) => { const by = colchao ? 130 : 84;
  return <Abs x={PX} y={y} w={PW} h={colchao ? CHH : LH} style={{ opacity: op, transform: `translateY(${dy}px)` }}>
    <Abs x={18} y={14} w={48} h={48} style={{ borderRadius: 12, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.box} /></Abs>
    <Abs x={80} y={12} w={420} style={{ ...F(19, 500), color: ui.text }}>{name}</Abs>
    <Abs x={80} y={44} w={460} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ ...F(12, 700), color: ui.text, border: `1.5px solid ${ui.text}`, borderRadius: 20, padding: '1px 9px' }}>{chip}</span>
      <span style={{ ...F(12, 500), color: ui.sub, border: '1px dashed #C3C7CE', borderRadius: 6, padding: '1px 9px' }}>+ Cômodo ⌄</span>
      <span style={{ ...F(12, 500), color: ui.muted }}>SKU: {sku}</span></Abs>
    <Abs x={PW - 230} y={18} w={170} style={{ ...F(19, 700), color: ui.text, textAlign: 'right' }}>{price}</Abs>
    {trash && <Abs x={PW - 46} y={20} w={20}><Ico d={I.trash} s={18} c="#A4A9B0" /></Abs>}
    <div style={{ position: 'absolute', left: 0, right: 0, top: 76, borderTop: '1.5px dashed #DADDE2' }} />
    {colchao && <><Abs x={0} y={88} w={560} style={{ display: 'flex', alignItems: 'center', gap: 8, ...F(15, 500), color: ui.text }}>
      <span style={{ width: 16, height: 16, borderRadius: 4, border: '1.5px solid #8A9099' }} /><span style={{ color: ui.sub }}>✣</span>Medida personalizada<span style={{ ...F(12.5, 500), color: ui.muted }}>(+R$ 850,00 sob padrão)</span></Abs>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 122, borderTop: '1.5px dashed #DADDE2' }} /></>}
    <Stepper x={18} y={by + 2} q={q} each={each} pop={qpop} />
    <Toggle x={284} y={by + 4} loja={loja} dis={dis} />
    {extra === 'cd' && <Abs x={426} y={by + 13} w={140} style={{ ...F(13, 500), color: ui.sub }}>Sai só pelo CD</Abs>}
    {sepK > 0 && <Abs x={424} y={by + 4} w={158} h={36} style={{ borderRadius: 9, border: '1.5px dashed #C3C7CE', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(13, 500), color: ui.sub, opacity: sepK, transform: `scale(${.92 + .08 * sepK})` }}>Separar 1 para o CD</Abs>}
    <Disc x={590} y={by + 6} />
  </Abs>; };
const Products = ({ t, s }) => { const prodOn = typing(t, 'prod') && s.p1 < .5, skuOn = typing(t, 'sku') && s.p2 < .5;
  const q = s.p1 < .5 ? typed(t, 'prod') : (t >= TYPE.sku[0] && s.p2 < .5 ? typed(t, 'sku') : ''), on = prodOn || skuOn;
  const bottom = s.p2 > 0 ? s.yc + CHH : LY0 + LH, qpop = Math.exp(-Math.pow((t - K.s5plus - .15) / .18, 2));
  return <>
    <Abs x={PX} y={136} w={PW} h={24} style={{ display: 'flex', alignItems: 'center', gap: 10, ...F(16, 700), color: ui.text }}><Ico d={I.box} s={18} />Produtos<div style={{ flex: 1, height: 1, background: ui.line, marginLeft: 10 }} /></Abs>
    <Abs x={PX} y={170} w={PW} h={48} style={{ borderRadius: 12, border: `1.5px solid ${on ? ui.black : ui.line}`, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 14px', boxSizing: 'border-box', gap: 10, ...F(15, 500), color: q ? ui.text : '#9AA0A8' }}>
      <Ico d={I.search} s={18} c={ui.sub} />{q ? <>{q}{on && <Caret t={t} />}</> : 'Buscar produto ou digite a SKU...'}</Abs>
    {s.p1 > 0 && <Abs x={PX - 1} y={LY0 - 8} w={PW + 2} h={bottom - LY0 + 16} style={{ borderRadius: 18, background: '#fff', border: `1px solid ${ui.line}`, opacity: s.p1 }} />}
    {s.p1 > 0 && <PLine y={LY0} op={s.p1} dy={(1 - s.p1) * 16} name="Travesseiro Zissou Cloud" chip="Padrão" sku="T120" price={`R$ ${fmt(590 * s.qty1)}`} q={s.qty1} each="R$ 590,00 cada" loja={s.lj} trash qpop={qpop} sepK={s.sepK} />}
    {s.sp > 0 && <><div style={{ position: 'absolute', left: PX, width: PW, top: s.y2 - 7, height: 4, borderTop: '1.5px solid #E2E4EA', borderBottom: '1.5px solid #E2E4EA', opacity: s.sp }} />
      <PLine y={s.y2} op={s.sp} dy={(1 - s.sp) * -24} name="Travesseiro Zissou Cloud" chip="Padrão" sku="T120" price="R$ 590,00" q={1} each="R$ 590,00 cada" loja={0} /></>}
    {s.p2 > 0 && <><div style={{ position: 'absolute', left: PX, width: PW, top: s.yc - 7, height: 4, borderTop: '1.5px solid #E2E4EA', borderBottom: '1.5px solid #E2E4EA', opacity: s.p2 }} />
      <PLine y={s.yc} op={s.p2} dy={(1 - s.p2) * 16} name="Colchão Zissou Coral G3" chip="Queen 158x198" sku="C310" price="R$ 8.990,00" q={1} each="R$ 8.990,00 cada" loja={0} dis colchao extra="cd" /></>}
  </>; };
// resumo à direita
const PRow = ({ y, icon, label, n }) => <Abs x={16} y={y} w={PNW - 32} h={46} style={{ borderRadius: 10, background: n > 0 ? BR.bg : '#fff', border: `1.5px solid ${n > 0 ? '#C99787' : ui.line}`, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', boxSizing: 'border-box', ...F(15, 700), color: ui.text }}>
  <Ico d={icon} s={18} />{label}<span style={{ marginLeft: 'auto', ...F(14, 500), color: ui.sub }}>{n} produto{n === 1 ? '' : 's'}</span></Abs>;
const Panel = ({ s }) => <Abs x={PNX} y={PNY} w={PNW} h={s.PH} style={{ borderRadius: 16, background: '#fff', border: `1px solid ${ui.line}`, overflow: 'hidden' }}>
  <Abs x={16} y={18} w={PNW - 32} style={{ ...F(18, 700), color: ui.text }}>De onde sai o produto?</Abs>
  <Abs x={16} y={50} w={PNW - 32} style={{ ...F(14.5, 500), color: ui.sub, lineHeight: 1.45 }}>Escolha em cada produto: CD ou Loja. Colchões e bases saem sempre pelo CD.</Abs>
  <PRow y={104} icon={I.truck} label="Envio pelo CD" n={s.cdN} />
  <PRow y={158} icon={I.store} label="Loja Itaim Bibi" n={s.lojaN} />
  <Abs x={16} y={214} w={PNW - 32} style={{ ...F(14, 500), color: ui.sub, lineHeight: 1.5 }}>Um link e um pagamento só. A loja emite a nota e baixa o estoque dos produtos dela, e o CD entrega o restante.</Abs>
  <Abs x={16} y={290} w={PNW - 32} h={34} style={{ display: 'flex', gap: 8 }}>{['Tudo pelo CD', 'Tudo que pode pela loja'].map(b => <span key={b} style={{ padding: '0 13px', height: 34, borderRadius: 8, border: '1px solid #D3D6DB', display: 'flex', alignItems: 'center', ...F(13.5, 500), color: ui.text, whiteSpace: 'nowrap' }}>{b}</span>)}</Abs>
  {s.ak > 0 && <Abs x={16} y={340} w={PNW - 32} h={226} style={{ borderRadius: 12, background: '#FFFBEB', border: '1.5px solid #F0D98C', opacity: s.ak, transform: `translateY(${(1 - s.ak) * -10}px)`, padding: '14px 14px 0 44px', boxSizing: 'border-box' }}>
    <Abs x={14} y={15} w={20}><Ico d={I.warn} s={19} c="#7A4A12" /></Abs>
    <div style={{ ...F(14.5, 700), color: '#7A4A12', lineHeight: 1.38 }}>Você selecionou Retirada na Loja ou Envio pela Loja, mas há itens sem estoque confirmado na loja Itaim Bibi.</div>
    <div style={{ ...F(13.5, 500), color: '#8A5A22', lineHeight: 1.4, marginTop: 8 }}><b style={{ fontWeight: 700, color: '#7A4A12' }}>Travesseiro Zissou Cloud Padrão (T120):</b> Não foi possível confirmar o estoque nesta loja.</div>
    <div style={{ ...F(12.5, 500), color: '#9A7036', lineHeight: 1.4, marginTop: 7 }}>É só um aviso. O cliente pode pagar normalmente e você pode pedir a transferência de outra unidade.</div></Abs>}
</Abs>;
// rodapé com total, cartão e Pix (valores acompanham as linhas)
const Opt2 = ({ a, b, br, dimA }) => { const bd = br ? '#E6CABF' : ui.line, fg = br ? '#B0705C' : ui.sub;
  return <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{[a, b].map((v, i) => <span key={v} style={{ ...F(11.5, 500), color: i === 0 && dimA ? '#B4B9C0' : fg, border: `1px solid ${bd}`, background: '#fff', borderRadius: 6, padding: '4px 8px' }}>{v}</span>)}</div>; };
const OkRow = ({ br }) => <div style={{ marginTop: 8, height: 32, borderRadius: 7, border: `1px solid ${br ? '#E6CABF' : ui.line}`, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px', ...F(14, 500), color: ui.sub }}>Outro<b style={{ ...F(11.5, 700), color: br ? BR.ck : ui.text }}>OK</b></div>;
const Footer = ({ s }) => { if (s.fk <= 0) return null; const tot = s.total, pix = tot * .93, pr50 = Math.floor(pix / 50) * 50;
  return <div style={{ position: 'absolute', left: 221, top: H - FH, width: 1219, height: FH, background: '#FFFFFF', borderTop: `1px solid ${ui.line}`, transform: `translateY(${(1 - s.fk) * FH}px)` }}>
    <Abs x={20} y={62} w={200} style={{ ...F(11, 700), color: ui.sub, letterSpacing: '.05em' }}>TOTAL DO ORÇAMENTO ⓘ</Abs>
    <Abs x={20} y={82} w={210} style={{ ...F(27, 700), color: ui.text }}>R$ {fmt(tot)}</Abs>
    <div style={{ position: 'absolute', left: 222, top: 40, width: 1, height: 96, background: ui.line }} />
    <Abs x={236} y={10} w={300} h={156} style={{ borderRadius: 12, border: `1px solid ${ui.line}`, background: '#fff', padding: '10px 12px', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, ...F(13, 600), color: ui.text }}><Ico d={I.card} s={15} />No cartão<b style={{ marginLeft: 'auto', ...F(17, 700) }}>R$ {fmt(tot)}</b></div>
      <div style={{ marginTop: 8, height: 30, borderRadius: 7, border: `1px solid ${ui.line}`, background: '#FAFAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(12.5, 700), color: ui.text }}>Cartão igual ao valor do PIX</div>
      <Opt2 a={`R$ ${fmt(tot)}`} b={`R$ ${fmt(tot - 70)}`} dimA /><OkRow /></Abs>
    <Abs x={548} y={10} w={300} h={156} style={{ borderRadius: 12, border: '1px solid #E6CABF', background: BR.bg, padding: '10px 12px', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, ...F(13, 600), color: ui.text }}><span style={{ width: 20, height: 20, borderRadius: 5, background: '#EBD6CE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.pix} s={13} c={BR.ck} /></span>No PIX<span style={{ ...F(10.5, 700), color: '#fff', background: '#A0563F', borderRadius: 4, padding: '1px 5px' }}>-7%</span><b style={{ marginLeft: 'auto', ...F(17, 700) }}>R$ {fmt(pix)}</b></div>
      <Opt2 a={`R$ ${fmt(pr50)}`} b={`R$ ${fmt(pr50 - 50)}`} br /><OkRow br /></Abs>
    <div style={{ position: 'absolute', left: 864, top: 40, width: 1, height: 96, background: ui.line }} />
    <Abs x={874} y={76} w={150} style={{ ...F(14.5, 500), color: ui.text, textAlign: 'center', whiteSpace: 'nowrap' }}>Salvar rascunho</Abs>
    <Btn x={1030} y={62} w={170} h={50} style={{ gap: 8 }}><Ico d={I.doc} s={16} c="#fff" />Salvar e enviar</Btn>
  </div>; };
const QuotePage = ({ t }) => { const s = S(t);
  return <>
    <div style={{ position: 'absolute', left: 221, top: 0, width: 1219, height: 112, background: '#fff', borderBottom: '1.5px solid #D9DCEB' }}>
      <Abs x={30} y={30} w={52} h={52} style={{ borderRadius: 12, background: '#F1F2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(16, 700), color: ui.text }}>MA</Abs>
      <Abs x={100} y={26} w={300} style={{ ...F(15, 500), color: ui.sub }}>Novo Orçamento</Abs>
      <Abs x={100} y={50} w={360} style={{ ...F(24, 700), color: ui.text, display: 'flex', alignItems: 'center', gap: 12 }}>Marina Alcântara<Ico d={I.pen} s={18} /></Abs>
      <div style={{ position: 'absolute', left: 520, top: 28, width: 1, height: 58, background: ui.line }} />
      <Abs x={556} y={30} w={120} style={{ ...F(14, 500), color: ui.sub }}>Loja</Abs>
      <Abs x={556} y={54} w={120} style={{ ...F(17, 700), color: ui.text }}>Itaim Bibi</Abs>
      <Abs x={676} y={30} w={160} style={{ ...F(14, 500), color: ui.sub }}>Vendedor</Abs>
      <Abs x={676} y={54} w={160} style={{ ...F(17, 700), color: ui.text }}>Kevin Almeida</Abs>
      <Abs x={830} y={20} w={330} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 7, ...F(14, 500), color: ui.text }}><Ico d={I.phone} s={15} />(11) 98812-4477<span style={{ width: 10 }} /><Ico d={I.mail} s={15} />marina@email.com</Abs>
      <Abs x={1176} y={16} w={20} style={{ ...F(22, 500), color: ui.sub }}>×</Abs>
      <Abs x={950} y={52} w={208} h={42} style={{ borderRadius: 10, background: BR.bg, border: `1px solid ${BR.bd}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(15, 500), color: '#A0563F' }}><Ico d={I.user} s={18} c="#A0563F" />Adicionar arquiteto(a)</Abs>
    </div>
    <Products t={t} s={s} />
    <Panel s={s} />
    <Footer s={s} />
  </>; };
// quadro explicativo: depois do pagamento (não é tela do sistema)
const Entrega = ({ t }) => { const k0 = up(t, CH[3].a + .3, .1), kf = up(t, LS.s11 + .4, .6), kf2 = up(t, K.s11lala - .2, .6), c = [K.s11end, K.s11disp, K.s11prazo].map(x => up(t, x + .15, .45));
  return <Abs x={520} y={150} w={760} h={600} style={{ borderRadius: 28, background: '#fff', boxShadow: '0 40px 90px rgba(20,27,38,.18), 0 0 0 1px rgba(20,27,38,.05)', opacity: k0, transform: `scale(${.96 + .04 * k0})` }}>
    <Abs x={40} y={36} w={56} h={56} style={{ borderRadius: 16, background: C.coralL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.truck} s={28} c={C.coralD} /></Abs>
    <Abs x={112} y={36} w={600} style={{ ...F(30, 700), color: C.navy }}>Entrega pela loja</Abs>
    <Abs x={112} y={76} w={600} style={{ ...F(18, 600), color: '#6B7688' }}>Com o produto disponível na loja</Abs>
    <Abs x={40} y={150} w={680} h={120} style={{ borderRadius: 18, background: '#F6F7F9', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: kf, transform: `translateY(${(1 - kf) * 14}px)` }}>
      <span style={{ ...F(20, 700), color: '#fff', background: C.navy, borderRadius: 30, padding: '12px 20px' }}>Produto disponível</span>
      <span style={{ ...F(28, 700), color: C.coral, opacity: kf2 }}>+</span>
      <span style={{ ...F(20, 700), color: '#fff', background: C.navy, borderRadius: 30, padding: '12px 20px', textAlign: 'center', lineHeight: 1.2, opacity: kf2, transform: `scale(${.9 + .1 * backO(kf2)})` }}>Lalamove ou transporte<br />habilitado pela Zissou</span></Abs>
    {['Endereço confirmado', 'Disponibilidade conferida', 'Prazo combinado com o cliente'].map((x, i) => <Abs key={x} x={40} y={302 + i * 70} w={680} h={58} style={{ borderRadius: 14, background: c[i] > .5 ? '#F3FBF7' : '#F6F7F9', display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', boxSizing: 'border-box', ...F(20, 600), color: c[i] > .5 ? C.navy : '#6B7688' }}>
      <span style={{ position: 'relative', width: 28, height: 28, flex: 'none', borderRadius: 14, border: `2px solid ${c[i] > .5 ? 'transparent' : '#B9BEC6'}`, boxSizing: 'border-box' }}>
        {c[i] > 0 && <span style={{ position: 'absolute', inset: -2, borderRadius: 14, background: ui.green, transform: `scale(${backO(c[i])})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="15" height="15" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}</span>{x}</Abs>)}
    <Abs x={40} y={530} w={680} style={{ ...F(17, 600), color: C.coralD, textAlign: 'center', opacity: up(t, K.s11comb, .5) }}>Só combine com o cliente depois de conferir.</Abs>
  </Abs>; };

// Parte 5: entrega futura no orçamento (Condições comerciais) e a regra da data: contato do pós-venda, 7 a 10 dias antes. Dados de exemplo
I.cal = 'M3 5h14v12H3z M3 8.5h14 M7 3v3.5 M13 3v3.5';
const FX0 = 470, FY0 = 110, FY1 = 770, CALX = 550, CALY = 976;
const calCell = d => { const i = 4 + d; return [CALX + (i % 7) * 108 + 4, CALY + Math.floor(i / 7) * 50 + 3, 100, 44]; };
const XTag = ({ x, y, k, sm, children }) => k <= 0 ? null : <Abs x={x} y={y} style={{ display: 'flex', alignItems: 'center', gap: 6, ...F(sm ? 14 : 15, 700), color: '#fff', background: ui.red, borderRadius: 20, padding: sm ? '6px 11px' : '6px 14px', whiteSpace: 'nowrap', opacity: clamp(k * 2), transform: `scale(${.85 + .15 * backO(k)})`, transformOrigin: '0 50%' }}>✕ {children}</Abs>;
const Field = ({ x, y, w, label, value }) => <Abs x={x} y={y} w={w} h={74} style={{ borderRadius: 14, background: '#F6F7F9', padding: '12px 18px', boxSizing: 'border-box' }}>
  <div style={{ ...F(14, 600), color: ui.muted }}>{label}</div><div style={{ ...F(20, 700), color: ui.text, marginTop: 6 }}>{value}</div></Abs>;
const Futura = ({ t }) => { const k0 = up(t, CH[6].a + .3, .1), chk = up(t, K.s24marqE - .02, .25), kd = up(t, K.s24marqE + .05, .5), kp = up(t, K.s24sis + .5, .5);
  const tx = typed(t, 'fdate'), kn = up(t, K.s25nao + .4, .4) * (1 - up(t, K.s25liga + 1.0, .3)), ko = up(t, K.s26obs + 1.3, .4);
  const c20 = up(t, K.s25des + .1, .45), cR = [10, 11, 12, 13].map((d, i) => up(t, K.s25sete + .25 + i * .12, .4));
  return <div style={{ opacity: k0 }}>
    <Abs x={FX0} y={FY0} w={860} h={600} style={{ borderRadius: 28, background: '#fff', boxShadow: '0 40px 90px rgba(20,27,38,.16), 0 0 0 1px rgba(20,27,38,.05)' }} />
    <Abs x={506} y={140} w={56} h={56} style={{ borderRadius: 16, background: C.blueL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.doc} s={28} c={C.blueD} /></Abs>
    <Abs x={578} y={140} w={600} style={{ ...F(30, 700), color: C.navy }}>Condições comerciais</Abs>
    <Abs x={578} y={180} w={600} style={{ ...F(17, 600), color: '#6B7688' }}>Orçamento 6252 · dados de exemplo</Abs>
    <Field x={506} y={226} w={382} label="Canal" value="Loja física" /><Field x={908} y={226} w={386} label="Frete" value="Incluso" />
    <Field x={506} y={316} w={382} label="Prazo de entrega" value="Conforme o CEP" /><Field x={908} y={316} w={386} label="Validade" value="27/12/2026" />
    <Abs x={506} y={420} w={34} h={34} style={{ borderRadius: 9, border: `2px solid ${chk > .5 ? C.navy : '#B9BEC6'}`, boxSizing: 'border-box', background: '#fff' }}>
      {chk > 0 && <div style={{ position: 'absolute', inset: -2, borderRadius: 9, background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(chk)})` }}><svg width="20" height="20" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></div>}</Abs>
    <Abs x={554} y={421} w={300} style={{ ...F(24, 700), color: ui.text }}>É entrega futura?</Abs>
    <div style={{ opacity: kd, transform: `translateY(${(1 - kd) * -10}px)` }}>
      <Abs x={506} y={474} w={300} style={{ ...F(14, 600), color: ui.muted }}>Data combinada</Abs>
      <Abs x={506} y={500} w={382} h={56} style={{ borderRadius: 12, border: `1.5px solid ${typing(t, 'fdate') ? C.blue : ui.line}`, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 16px', gap: 12, boxSizing: 'border-box' }}>
        <Ico d={I.cal} s={22} c={C.blueD} /><span style={{ ...F(21, 700), color: tx ? ui.text : '#A9AEB6' }}>{tx || 'dd/mm/aaaa'}</span>{typing(t, 'fdate') && <Caret t={t} />}</Abs></div>
    <div style={{ opacity: kp, transform: `translateY(${(1 - kp) * 12}px)` }}>
      <Abs x={910} y={474} w={380} style={{ ...F(14, 600), color: ui.muted }}>Escrito no pedido pelo sistema</Abs>
      <Abs x={910} y={500} w={384} h={56} style={{ borderRadius: 12, background: ui.greenL, border: `1.5px solid ${ui.green}`, display: 'flex', alignItems: 'center', padding: '0 14px', gap: 10, boxSizing: 'border-box' }}>
        <span style={{ width: 26, height: 26, borderRadius: 13, background: ui.green, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <span style={{ ...F(18, 700), color: C.navy, whiteSpace: 'nowrap' }}>ENTREGA FUTURA: 12/01/2027</span></Abs></div>
    <XTag x={684} y={514} k={kn} sm>Não é o dia da entrega</XTag>
    <Abs x={506} y={584} w={300} style={{ ...F(14, 600), color: ui.muted }}>Observações</Abs>
    <Abs x={506} y={610} w={788} h={70} style={{ borderRadius: 12, border: `1.5px solid ${ui.line}`, background: '#FBFBFC', padding: '12px 16px', boxSizing: 'border-box', ...F(19, 600), color: ui.sub }}>Cliente quer receber no dia 20/01.</Abs>
    <XTag x={1060} y={578} k={ko}>Só aqui não basta</XTag>
    <Abs x={FX0} y={FY1} w={860} h={520} style={{ borderRadius: 28, background: '#fff', boxShadow: '0 40px 90px rgba(20,27,38,.16), 0 0 0 1px rgba(20,27,38,.05)' }} />
    <Abs x={506} y={798} w={56} h={56} style={{ borderRadius: 16, background: C.coralL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ico d={I.phone} s={28} c={C.coralD} /></Abs>
    <Abs x={578} y={796} w={600} style={{ ...F(26, 700), color: C.navy }}>Data registrada = contato do pós-venda</Abs>
    <Abs x={578} y={834} w={600} style={{ ...F(17, 600), color: C.coralD }}>Não é o dia em que o pedido chega</Abs>
    <Abs x={1180} y={800} w={114} style={{ ...F(17, 700), color: ui.muted, textAlign: 'right' }}>Jan 2027</Abs>
    <Abs x={506} y={884} w={800} style={{ display: 'flex', gap: 12 }}>
      <span style={{ ...F(16, 700), color: '#fff', background: C.blue, borderRadius: 20, padding: '7px 14px', opacity: .25 + .75 * c20 }}>20/01 · cliente deseja receber</span>
      <span style={{ ...F(16, 700), color: '#fff', background: C.coral, borderRadius: 20, padding: '7px 14px', opacity: .25 + .75 * cR[3] }}>10 a 13/01 · registrar (7 a 10 dias antes)</span></Abs>
    {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <Abs key={'w' + i} x={CALX + i * 108 + 4} y={944} w={100} style={{ ...F(15, 700), color: ui.muted, textAlign: 'center' }}>{d}</Abs>)}
    {Array.from({ length: 31 }, (_, j) => { const d = j + 1, [x, y, w, h] = calCell(d), r = d >= 10 && d <= 13 ? cR[d - 10] : 0, b = d === 20 ? c20 : 0, on = Math.max(r, b);
      return <Abs key={d} x={x} y={y} w={w} h={h} style={{ borderRadius: 10, background: b > 0 ? `rgba(90,113,150,${b})` : r > 0 ? `rgba(228,121,111,${r})` : '#F6F7F9', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(18, 700), color: on > .5 ? '#fff' : ui.sub, transform: `scale(${on > 0 ? .9 + .1 * backO(on) : 1})` }}>{d === 20 && b > .5 ? <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Ico d={I.truck} s={18} c="#fff" w={1.8} />20</span> : d}</Abs>; })}
  </div>; };

// ---------- Partes 6 e 7: menu Retiradas do portal (vendedor e líder). Dados de demonstração, cupom ilustrativo ----------
const RH = 1240, CW = 370, COLX = [252, 646, 1040], CY = 486;
const EV = {
  menu: K.s14abra + .9,
  toProc: K.s15paga + .6,
  toReg: K.s16nota + .3,
  prn: K.s17impE,
  prnX: K.s17nfe - .45,
  ent: K.s18entE,
  typ1: K.s18anote + .45,
  entOk: K.s18cd + .5,
  env: K.s19useE,
  typ2: K.s19anote + .9,
  envOk: K.s19nao + 1.1,
  hist: LS.s20 + .15,
  att: LS.s21 - .3,
  canc: K.s21canc + .25,
  and2: CH[5].a + .3,
  mine: K.s22minha + .75,
  hist2: LS.s23 - .45,
  bob: K.s23bob + .1,
};
I.printer = 'M5.5 7.5V3h9v4.5 M5.5 14H3.5V8.5h13V14h-2 M5.5 11.5h9V17h-9z';
I.clock = 'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M10 6v4.2l2.8 1.8';
I.spin = 'M10 2.8a7.2 7.2 0 1 0 7.2 7.2';
I.home = 'M3 9.5L10 3.5l7 6 M5 8v8.5h10V8';
I.users = 'M7.5 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M2 17c.5-3 2.8-4.5 5.5-4.5s5 1.5 5.5 4.5 M13 4.3a3 3 0 0 1 0 5.6 M15 12.8c1.6.6 2.7 2 3 4.2';
I.chart = 'M3 17h14 M5.5 14V9 M10 14V5 M14.5 14v-3';
I.chev = 'M6 8l4 4 4-4';
I.xc = 'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M7.5 7.5l5 5 M12.5 7.5l-5 5';
const MENU = [['Início', I.home], ['Orçamentos', I.doc], ['Retiradas', I.box], ['Clientes', I.users], ['Produtos', I.bed], ['Relatórios', I.chart]];
const MAR = { num: '#40111', date: '20/12 às 08:12', name: 'Marina Alcântara', val: 'R$ 548,70', pay: 'parte da loja · Pix', items: [['1×', 'Travesseiro Zissou Cloud', 'T120']] };
const RAF = { num: '#40114', date: '20/12 às 07:20', name: 'Rafael Toledo', val: 'R$ 590,00', pay: 'parte da loja · Cartão', items: [['1×', 'Travesseiro Zissou Cloud', 'T120']] };
const ST_REG = [['Pago', 'ok'], ['Nota', 'ok'], ['Estoque', 'ok'], ['Saída', 'wait']], ST_PROC = [['Orçam.', 'ok'], ['Pago', 'ok'], ['Nota', 'wait'], ['Estoque', 'wait']];
const CARDS = {
  orc: { num: 'Orçamento 6231', date: '20/12 às 08:02', name: 'Marina Alcântara', val: 'R$ 10.170,00', chips: [[['Parte sai pelo CD', 'line']]], items: [['1×', 'Colchão Zissou Coral G3, Queen', 'C310'], ['2×', 'Travesseiro Zissou Cloud', 'T120']], abrir: true },
  proc: { ...MAR, chips: [[['Em processamento', 'fill'], ['Parte sai pelo CD', 'line']]], steps: ST_PROC, status: ['Nota enviada, aguardando a SEFAZ.'], ver: true },
  reg: { ...MAR, chips: [[['Processamento concluído', 'fill'], ['Saída a registrar', 'line']], [['Parte sai pelo CD', 'line']]], steps: ST_REG, status: ['Nota autorizada e estoque baixado.', 'Pode entregar ao cliente.'], nf: 'NFC-e 000021', reg: true, ver: true },
  hist: { ...MAR, chips: [[['Processamento concluído', 'fill'], ['Parte sai pelo CD', 'line']]], status: ['Nota autorizada e estoque confirmado.'], nf: 'NFC-e 000021', short: true, done: ['Entregue ao cliente', '20/12 às 08:40 · Kevin Almeida', 'Quem retirou: Marina, a própria cliente'], ver: true },
  rreg: { ...RAF, chips: [[['Processamento concluído', 'fill'], ['Saída a registrar', 'line']]], steps: ST_REG, status: ['Nota autorizada e estoque baixado.', 'Pode entregar ao cliente.'], nf: 'NFC-e 000019', reg: true, ver: true },
  rhist: { ...RAF, chips: [[['Processamento concluído', 'fill']]], status: ['Nota autorizada e estoque confirmado.'], nf: 'NFC-e 000019', short: true, done: ['Enviado pela loja', '20/12 às 08:52 · Kevin Almeida', 'Transporte: Lalamove'], ver: true },
  att: { num: '#40116', date: '20/12 às 06:30', name: 'Beatriz Camargo', val: 'R$ 590,00', pay: 'parte da loja · Pix', items: [['1×', 'Travesseiro Zissou Cloud', 'T120']], chips: [[['Precisa de conferência', 'red'], ['Saída a registrar', 'line']]], steps: [['Pago', 'ok'], ['Nota', 'ok'], ['Estoque', 'warn'], ['Saída', 'wait']], status: ['Baixa do estoque precisa de conferência.', 'Saída lançada em outro depósito.'], red: true, nf: 'NFC-e 000026', short: true, reg: true, ver: true },
  canc: { num: '#40109', date: '19/12 às 17:45', name: 'Otávio Reis', val: 'R$ 1.180,00', pay: 'parte da loja · Pix', items: [['2×', 'Travesseiro Zissou Cloud', 'T120']], chips: [[['Cancelado ou estornado', 'red']]], steps: [['Orçam.', 'ok'], ['Estorno', 'warn'], ['Nota', 'ok'], ['Estoque', 'ok']], status: ['Pedido cancelado ou estornado.', 'Não entregue e fale com o líder.'], red: true, ver: true },
  m1: { num: 'Orçamento 6240', date: '20/12 às 09:10', name: 'Helena Prado', val: 'R$ 4.380,00', chips: [[['Parte sai pelo CD', 'line']]], mini: true },
  m2: { num: '#40118', date: '20/12 às 08:31', name: 'Carlos Mendes', val: 'R$ 1.180,00', pay: 'parte da loja · Cartão', chips: [[['Em processamento', 'fill']]], steps: ST_PROC, mini: true },
  m3: { num: '#40116', date: '20/12 às 06:30', name: 'Beatriz Camargo', val: 'R$ 590,00', pay: 'parte da loja · Pix', chips: [[['Precisa de conferência', 'red']]], steps: [['Pago', 'ok'], ['Nota', 'ok'], ['Estoque', 'warn'], ['Saída', 'wait']], mini: true },
};
// posições (dentro do cartão) de cada bloco, para os destaques e o cursor
function cardL(d) { const p = { chips: [108, d.chips.length * 34 - 6] }; let y = 108 + d.chips.length * 34 + 6;
  if (d.steps) { p.steps = y; y += 50; }
  if (d.status) { p.status = [y, d.status.length * 21]; y += d.status.length * 21 + 12; }
  if (d.mini) { p.h = y + 4; return p; }
  p.div1 = y; y += 14; p.items = [y, d.items.length * 42]; y += d.items.length * 42;
  if (d.nf) { y += 6; p.nfb = y; y += 50; if (!d.short) { p.note = y; y += 38; p.nfce = y; y += 24; } }
  if (d.reg) { p.div2 = y + 4; y += 18; p.regt = y; y += 46; p.ent = y; y += 54; p.env = y; y += 54; }
  if (d.done) { p.div3 = y + 2; y += 16; p.done = y; y += 66; }
  if (d.abrir) { y += 4; p.abrir = y; y += 46; }
  if (d.ver) { p.div4 = y + 4; y += 16; p.ver = y; y += 32; }
  p.h = y; return p; }
const Chip = ({ text, v }) => <span style={{ ...F(11.5, 700), whiteSpace: 'nowrap', padding: '0 10px', height: 26, display: 'inline-flex', alignItems: 'center', borderRadius: 14, boxSizing: 'border-box', ...(v === 'fill' ? { background: '#ECEEF2', color: ui.text } : v === 'red' ? { background: ui.red, color: '#fff' } : { border: `1.5px solid ${ui.text}`, color: ui.text }) }}>{text}</span>;
const StepI = ({ s }) => s === 'warn' ? <Ico d={I.warn} s={18} c={ui.red} /> : <Ico d={s === 'ok' ? 'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M6.8 10.2l2.2 2.2 4.2-4.4' : I.clock} s={18} c={s === 'ok' ? '#4C5A73' : '#6B7280'} />;
const Hr = ({ y }) => <div style={{ position: 'absolute', left: 20, width: 330, top: y, height: 1, background: ui.line }} />;
const OBtn = ({ x, y, w, h = 38, icon, children, dark, press = 0, dim }) => <Abs x={x} y={y} w={w} h={h} style={{ borderRadius: 9, border: dark ? 'none' : '1.5px solid #CDD2D9', background: dark ? '#36435F' : '#fff', color: dark ? '#fff' : ui.text, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(14, 600), transform: `scale(${1 - .05 * press})`, opacity: dim ? .45 : 1, boxSizing: 'border-box' }}><Ico d={icon} s={16} c={dark ? '#fff' : ui.text} />{children}</Abs>;
const CardBody = ({ d, press = {} }) => { const L = cardL(d);
  return <>
    <Abs x={20} y={18} w={330} style={{ display: 'flex', justifyContent: 'space-between', ...F(12.5, 500), color: ui.muted }}><span>{d.num}</span><span>{d.date}</span></Abs>
    <Abs x={20} y={40} w={330} style={{ ...F(19, 700), color: ui.text }}>{d.name}</Abs>
    <Abs x={20} y={70} w={330} style={{ display: 'flex', alignItems: 'baseline', gap: 8, whiteSpace: 'nowrap' }}><span style={{ ...F(21, 700), color: ui.text }}>{d.val}</span>{d.pay && <span style={{ ...F(13, 500), color: ui.sub }}>{d.pay}</span>}</Abs>
    {d.chips.map((row, r) => <Abs key={r} x={20} y={108 + r * 34} w={340} style={{ display: 'flex', gap: 6 }}>{row.map(([tx, v]) => <Chip key={tx} text={tx} v={v} />)}</Abs>)}
    {d.steps && <Abs x={20} y={L.steps} w={330} h={44}><div style={{ position: 'absolute', left: 330 / d.steps.length / 2, right: 330 / d.steps.length / 2, top: 9, height: 1.5, background: '#D5D9DF' }} />
      {d.steps.map(([l, st], i) => <Abs key={i} x={i * 330 / d.steps.length} y={0} w={330 / d.steps.length} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><span style={{ background: '#fff', padding: '0 5px', display: 'flex' }}><StepI s={st} /></span><span style={{ ...F(12, 500), color: st === 'warn' ? ui.red : ui.sub, marginTop: 5 }}>{l}</span></Abs>)}</Abs>}
    {d.status && d.status.map((ln, i) => <Abs key={i} x={20} y={L.status[0] + i * 21} w={340} style={{ ...F(14.5, d.red ? 600 : 500), color: d.red ? ui.red : ui.sub, whiteSpace: 'nowrap' }}>{ln}</Abs>)}
    {!d.mini && <><Hr y={L.div1} />{d.items.map(([q, n, sku], i) => <Abs key={i} x={20} y={L.items[0] + i * 42} w={330}><div style={{ ...F(15, 500), color: ui.text, whiteSpace: 'nowrap' }}><span style={{ color: ui.sub, marginRight: 8 }}>{q}</span>{n}</div><div style={{ ...F(12, 500), color: ui.muted, marginLeft: 26, marginTop: 2 }}>{sku}</div></Abs>)}</>}
    {d.nf && <><OBtn x={20} y={L.nfb} w={146} icon={I.doc} press={press.cons || 0}>Consultar NF</OBtn><OBtn x={176} y={L.nfb} w={164} icon={I.printer} press={press.imp || 0}>Imprimir NFC-e</OBtn></>}
    {d.nf && !d.short && <><Abs x={20} y={L.note} w={330} style={{ ...F(12.5, 500), color: ui.sub, lineHeight: '17px' }}>Bobina da loja: 80 mm. Na impressão,<br />selecione a térmica com esse papel.</Abs>
      <Abs x={20} y={L.nfce} w={330} style={{ ...F(12.5, 600), color: ui.sub }}>{d.nf}</Abs></>}
    {d.reg && <><Hr y={L.div2} /><Abs x={20} y={L.regt} w={330} style={{ ...F(15.5, 600), color: ui.text }}>Registrar a saída da loja</Abs>
      <Abs x={20} y={L.regt + 23} w={330} style={{ ...F(12.5, 500), color: ui.sub }}>Marque quando os produtos deixarem a loja.</Abs>
      <OBtn x={20} y={L.ent} w={330} h={46} icon={I.box} dark press={press.ent || 0}>Entregue ao cliente</OBtn>
      <OBtn x={20} y={L.env} w={330} h={46} icon={I.truck} press={press.env || 0}>Enviado pela loja</OBtn></>}
    {d.done && <><Hr y={L.div3} /><Abs x={20} y={L.done} w={330} style={{ display: 'flex', alignItems: 'center', gap: 8, ...F(15, 700), color: ui.text }}><Ico d={'M10 2.8a7.2 7.2 0 1 0 0 14.4a7.2 7.2 0 1 0 0-14.4 M6.8 10.2l2.2 2.2 4.2-4.4'} s={18} c={ui.green} />{d.done[0]}</Abs>
      <Abs x={46} y={L.done + 24} w={300} style={{ ...F(12.5, 500), color: ui.sub, lineHeight: '17px', whiteSpace: 'nowrap' }}>{d.done[1]}<br />{d.done[2]}</Abs>
      <Abs x={270} y={L.done} w={76} style={{ ...F(14, 600), color: C.blueD, textAlign: 'right', textDecoration: 'underline' }}>Corrigir</Abs></>}
    {d.abrir && <OBtn x={20} y={L.abrir} w={160} h={34} icon={I.doc}>Abrir orçamento</OBtn>}
    {d.ver && <><Hr y={L.div4} /><Abs x={20} y={L.ver} w={330} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', ...F(13.5, 500), color: ui.sub }}>Ver andamento completo<Ico d={I.chev} s={16} c={ui.sub} /></Abs></>}
  </>; };
const RCard = ({ x, y, h, layers, lift = 0, op = 1, sc = 1, press }) => op <= .01 ? null : <Abs x={x} y={y} w={CW} h={h} style={{ borderRadius: 18, background: '#fff', border: '1.5px solid #D6DAE0', overflow: 'hidden', opacity: op, transform: `scale(${sc})`, boxShadow: `0 ${6 + 30 * lift}px ${18 + 50 * lift}px rgba(20,27,38,${.06 + .16 * lift})` }}>
  {layers.map(([d, o], i) => o > .01 && <div key={i} style={{ position: 'absolute', left: 0, top: 0, width: CW, height: 1200, opacity: o }}><CardBody d={d} press={press} /></div>)}</Abs>;
const Empty = ({ x, op }) => op <= .01 ? null : <Abs x={x} y={CY} w={CW} h={120} style={{ borderRadius: 16, border: '1.5px dashed #CDD2D9', display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(14, 500), color: ui.sub, opacity: op }}>Nenhum pedido nesta etapa.</Abs>;
// estado do pedido da Marina: orçamento -> em processamento -> registrar saída -> saída registrada
function marState(t) { const m1 = eio(pr(t, EV.toProc, 1.0)), m2 = eio(pr(t, EV.toReg, 1.0));
  const [k, from, to, x] = t < EV.toReg ? [m1, 'orc', 'proc', lerp(COLX[0], COLX[1], m1)] : [m2, 'proc', 'reg', lerp(COLX[1], COLX[2], m2)];
  const lift = Math.sin(Math.PI * k), ex = eio(pr(t, EV.entOk + .25, .7));
  return { x, y: CY - 16 * lift - 30 * ex, h: lerp(cardL(CARDS[from]).h, cardL(CARDS[to]).h, k), layers: [[CARDS[from], 1 - clamp(k * 2)], [CARDS[to], clamp(k * 2 - 1)]], lift, op: 1 - ex, sc: 1 + .02 * lift - .06 * ex, d: k < .5 ? CARDS[from] : CARDS[to], m1, m2, ex }; }
function rafState(t) { const dn = eio(pr(t, EV.toReg + .15, .8)) * (1 - eio(pr(t, EV.entOk + .75, .8))), ex = eio(pr(t, EV.envOk + .25, .7));
  return { x: COLX[2], y: CY + dn * (cardL(CARDS.reg).h + 16) - 30 * ex, h: cardL(CARDS.rreg).h, op: 1 - ex, sc: 1 - .06 * ex, ex }; }
const MX = 900, MY = 290, PRX = 660, PRY = 70, PDX = 1050, PDY = 70, BX = 900, BY = 250, AX = 252, AY = 372;
const VIEWS = [[-1, 'home'], [EV.menu + .05, 'and'], [EV.hist, 'hist'], [EV.att, 'att'], [EV.canc, 'canc'], [EV.and2, 'and'], [EV.hist2, 'hist']];
const viewAt = t => { let i = 0; VIEWS.forEach(([a], j) => { if (t >= a) i = j; }); return i; };
const TYP = { quem: [EV.typ1, 'Marina, a própria cliente', 18], transp: [EV.typ2, 'Lalamove', 10] };
const typedR = (t, k) => { const [t0, s, cps] = TYP[k]; return t < t0 ? '' : s.slice(0, Math.floor((t - t0) * cps) + 1); };
const tap = (t, tc) => Math.exp(-Math.pow((t - tc) / .09, 2));
const ColHead = ({ x, icon, title, n, sub }) => <><Abs x={x} y={418} w={CW} style={{ display: 'flex', alignItems: 'center', gap: 9, ...F(16.5, 700), color: ui.text }}><Ico d={icon} s={18} />{title}<span style={{ marginLeft: 'auto', ...F(14, 500), color: ui.sub }}>{n}</span></Abs>
  <Abs x={x} y={446} w={CW} style={{ ...F(13, 500), color: ui.sub, whiteSpace: 'nowrap' }}>{sub}</Abs></>;
const Seg3 = ({ x, y, items, sel, w }) => { const n = items.length, iw = (w - 8) / n;
  return <Abs x={x} y={y} w={w} h={40} style={{ borderRadius: 11, background: '#EEF0F3' }}>
    <Abs x={4 + sel * iw} y={4} w={iw} h={32} style={{ borderRadius: 8, background: '#fff', boxShadow: '0 1px 4px rgba(20,27,38,.12)' }} />
    {items.map((it, i) => <Abs key={it} x={4 + i * iw} y={4} w={iw} h={32} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(14, 500), color: Math.abs(sel - i) < .5 ? ui.text : ui.sub }}>{it}</Abs>)}</Abs>; };
const RetPage = ({ t }) => { const vi = viewAt(t), vt = VIEWS[vi][0], vk = eo5(pr(t, vt, .4)), prevV = vi > 0 && vk < 1 ? VIEWS[vi - 1][1] : null, view = VIEWS[vi][1];
  const homeK = view === 'home' ? 1 : prevV === 'home' ? 1 - vk : 0;
  const tab = v => v === 'hist' ? 1 : v === 'canc' ? 2 : 0;
  const tabX = [262, 474, 636], tabW = [200, 150, 168], tp = prevV && prevV !== 'home' ? lerp(tab(prevV), tab(view), vk) : tab(view);
  const tpx = lerp(tabX[Math.floor(tp)], tabX[Math.min(2, Math.ceil(tp))], tp - Math.floor(tp)), tpw = lerp(tabW[Math.floor(tp)], tabW[Math.min(2, Math.ceil(tp))], tp - Math.floor(tp));
  const mine = eio(pr(t, EV.mine, .35)), nAnd = t < EV.entOk + .3 ? 2 : t < EV.envOk + .3 ? 1 : t < EV.att ? 0 : t < EV.and2 ? 1 : mine > .5 ? 3 : 0, nHist = t < EV.entOk + .3 ? 0 : t < EV.envOk + .3 ? 1 : 2;
  const m = marState(t), r = rafState(t);
  const pK = up(t, EV.prn + .2, .45) * (1 - up(t, EV.prnX, .4)), eK = up(t, EV.ent + .2, .4) * (1 - up(t, EV.entOk + .05, .3)), nK = up(t, EV.env + .2, .4) * (1 - up(t, EV.envOk + .05, .3)), bK = up(t, EV.bob + .2, .4);
  const dim = Math.max(eK, nK, bK);
  const vOp = v => (view === v ? vk : 0) + (prevV === v ? 1 - vk : 0);
  const andOp = vOp('and'), histOp = vOp('hist'), attOp = vOp('att'), cancOp = vOp('canc'), leader = t >= EV.and2 - .5;
  return <>
    {homeK > .01 && <div style={{ position: 'absolute', inset: 0, opacity: homeK }}><Abs x={260} y={56} w={600} style={{ ...F(30, 700), color: ui.text }}>Orçamentos</Abs>
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <Skel key={i} x={260} y={140 + i * 118} w={1140} h={100} rows={3} />)}</div>}
    {homeK < .99 && <div style={{ position: 'absolute', inset: 0, opacity: 1 - homeK }}>
      <Abs x={252} y={30} w={600} style={{ ...F(30, 700), color: ui.text }}>Retiradas</Abs>
      <Abs x={252} y={76} w={1100} style={{ ...F(15, 500), color: ui.sub }}>Acompanhe pagamentos, notas e estoque, e registre a saída quando os produtos deixarem a loja.</Abs>
      <Abs x={252} y={118} w={1158} h={236} style={{ borderRadius: 18, background: '#fff', border: `1.5px solid ${ui.line}` }} />
      <Abs x={268} y={134} w={1126} h={46} style={{ borderRadius: 12, border: '1.5px solid #D6DAE0', display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', boxSizing: 'border-box', ...F(15, 500), color: '#9AA0A8' }}><Ico d={I.search} s={18} c={ui.sub} />Cliente, nº do pedido, produto ou SKU</Abs>
      <div style={{ position: 'absolute', left: 253, width: 1156, top: 196, height: 1, background: ui.line }} />
      <Seg3 x={268} y={208} w={260} items={['Meus pedidos', 'Minha loja']} sel={mine} />
      <Seg3 x={560} y={208} w={270} items={['Hoje', '7 dias', '30 dias']} sel={1} />
      <Abs x={1060} y={219} w={334} style={{ ...F(13.5, 500), color: ui.sub, textAlign: 'right' }}>Atualizado às 08:45 · a cada minuto</Abs>
      <div style={{ position: 'absolute', left: 253, width: 1156, top: 260, height: 1, background: ui.line }} />
      <Abs x={268} y={272} w={700} style={{ display: 'flex', alignItems: 'center', gap: 10, ...F(14, 500), color: ui.sub }}><Ico d={I.printer} s={17} c={ui.sub} />Bobina da NFC-e: Zissou Itaim Bibi, 80 mm</Abs>
      <Abs x={1270} y={272} w={124} style={{ ...F(14, 600), color: ui.text, textAlign: 'right', transform: `scale(${1 - .06 * tap(t, EV.bob)})` }}>Alterar bobina</Abs>
      <div style={{ position: 'absolute', left: 253, width: 1156, top: 308, height: 1, background: ui.line }} />
      <Abs x={tpx} y={315} w={tpw} h={34} style={{ borderRadius: 10, background: '#EEF0F3' }} />
      {[['Em andamento', nAnd], ['Histórico', nHist], ['Cancelados', 1]].map(([l, n], i) => <Abs key={l} x={tabX[i]} y={315} w={tabW[i]} h={34} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...F(14.5, Math.abs(tp - i) < .5 ? 700 : 500), color: Math.abs(tp - i) < .5 ? ui.text : ui.sub }}>{l}<span style={{ ...F(12, 600), color: ui.sub, background: '#fff', border: `1px solid ${ui.line}`, borderRadius: 6, padding: '1px 7px' }}>{n}</span></Abs>)}
      {andOp > .01 && <div style={{ position: 'absolute', inset: 0, opacity: andOp }}>
        <Abs x={252} y={372} w={1100} style={{ display: 'flex', alignItems: 'center', gap: 9, ...F(13.5, 500), color: ui.sub }}><Ico d={I.info} s={17} c={ui.sub} />O pedido sai desta fila quando o processamento termina e a saída da loja é registrada. Saídas pendentes aparecem aqui em qualquer período.</Abs>
        <ColHead x={COLX[0]} icon={I.clock} title="Aguardando pagamento" n={leader ? (mine > .5 ? 1 : 0) : m.m1 < .5 ? 1 : 0} sub="Orçamentos enviados nos últimos 30 dias." />
        <ColHead x={COLX[1]} icon={I.spin} title="Em processamento" n={leader ? (mine > .5 ? 1 : 0) : m.m1 > .5 && m.m2 < .5 ? 1 : 0} sub="Pagamento confirmado. Acompanhe as etapas." />
        <ColHead x={COLX[2]} icon={I.box} title="Registrar saída" n={leader ? (mine > .5 ? 1 : 0) : (m.m2 > .5 && m.ex < .5 ? 1 : 0) + (r.ex < .5 ? 1 : 0)} sub="Nota autorizada. Entregue e registre a saída." />
        {!leader ? <>
          <Empty x={COLX[0]} op={m.m1} /><Empty x={COLX[1]} op={clamp(1 - m.m1 + m.m2)} /><Empty x={COLX[2]} op={r.ex} />
          <RCard x={r.x} y={r.y} h={r.h} layers={[[CARDS.rreg, 1]]} op={r.op} sc={r.sc} press={{ env: tap(t, EV.env) }} />
          <RCard x={m.x} y={m.y} h={m.h} layers={m.layers} lift={m.lift} op={m.op} sc={m.sc} press={{ imp: tap(t, EV.prn), ent: tap(t, EV.ent) }} />
          {m.ex > 0 && m.ex < 1 && <Abs x={COLX[2] + 85} y={CY + 280} w={200} h={200} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.sin(Math.PI * m.ex) }}><span style={{ width: 120, height: 120, borderRadius: 60, background: ui.green, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(m.ex * 1.6)})` }}><svg width="60" height="60" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span></Abs>}
          {r.ex > 0 && r.ex < 1 && <Abs x={COLX[2] + 85} y={CY + 240} w={200} h={200} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.sin(Math.PI * r.ex) }}><span style={{ width: 120, height: 120, borderRadius: 60, background: ui.green, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(r.ex * 1.6)})` }}><Ico d={I.truck} s={60} c="#fff" w={1.8} /></span></Abs>}
        </> : <>
          {[0, 1, 2].map(i => { const k = eo5(pr(t, EV.mine + .15 + i * .18, .6)), d = CARDS['m' + (i + 1)];
            return <div key={i}><Empty x={COLX[i]} op={1 - k} /><RCard x={COLX[i]} y={CY + 20 * (1 - k)} h={cardL(d).h} layers={[[d, 1]]} op={k} /></div>; })}</>}
      </div>}
      {histOp > .01 && <div style={{ position: 'absolute', inset: 0, opacity: histOp }}>
        <Abs x={252} y={372} w={1100} style={{ display: 'flex', alignItems: 'center', gap: 9, ...F(13.5, 500), color: ui.sub }}><Ico d={I.info} s={17} c={ui.sub} />Pedidos com o processamento concluído e a saída da loja registrada.</Abs>
        <ColHead x={COLX[0]} icon={I.doc} title="Histórico" n={2} sub="Saídas registradas nos últimos 7 dias." />
        <RCard x={COLX[0]} y={CY} h={cardL(CARDS.hist).h} layers={[[CARDS.hist, 1]]} />
        <RCard x={COLX[1]} y={CY} h={cardL(CARDS.rhist).h} layers={[[CARDS.rhist, 1]]} /></div>}
      {attOp > .01 && <div style={{ position: 'absolute', inset: 0, opacity: attOp }}>
        <Abs x={AX} y={AY} w={410} h={96 + cardL(CARDS.att).h + 20} style={{ borderRadius: 20, background: '#FDF0EE', border: '1.5px solid #F2C4BC' }} />
        <Abs x={AX + 20} y={AY + 20} w={370} style={{ display: 'flex', alignItems: 'center', gap: 9, ...F(17, 700), color: '#8E2F27' }}><Ico d={I.warn} s={19} c={ui.red} />Precisa de atenção<span style={{ color: ui.red }}>1</span><span style={{ marginLeft: 'auto', ...F(13, 500), color: ui.sub }}>Ocultar avisos</span></Abs>
        <Abs x={AX + 48} y={AY + 48} w={340} style={{ ...F(13, 500), color: '#8A5A55', lineHeight: '17px' }}>Somente falhas atuais. Cancelados e<br />estornados ficam na seção própria.</Abs>
        <RCard x={AX + 20} y={AY + 96} h={cardL(CARDS.att).h} layers={[[CARDS.att, 1]]} /></div>}
      {cancOp > .01 && <div style={{ position: 'absolute', inset: 0, opacity: cancOp }}>
        <ColHead x={COLX[0]} icon={I.xc} title="Cancelados" n={1} sub="Pedidos cancelados ou estornados." />
        <RCard x={COLX[0]} y={CY} h={cardL(CARDS.canc).h} layers={[[CARDS.canc, 1]]} /></div>}
    </div>}
    {dim > .01 && <div style={{ position: 'absolute', inset: 0, background: `rgba(20,27,38,${.3 * clamp(dim)})` }} />}
    {pK > .01 && <><div style={{ position: 'absolute', inset: 0, background: '#525A68', opacity: .94 * clamp(pK * 1.3) }} /><PrintView t={t} k={pK} /></>}
    {eK > .01 && <ConfirmModal t={t} k={eK} title="Confirmar entrega ao cliente" sub={['Pedido #40111, Marina Alcântara.', 'O cliente levou os produtos da loja.']} note={['Este registro vale somente para os produtos da loja.', 'A parte do CD segue separada.']} label="Quem retirou (opcional)" field="quem" ok={EV.entOk} />}
    {nK > .01 && <ConfirmModal t={t} k={nK} title="Confirmar envio pela loja" sub={['Pedido #40114, Rafael Toledo. Os produtos foram', 'entregues ao transportador. Isso não confirma', 'a chegada ao cliente.']} label="Transportador ou rastreio (opcional)" field="transp" ok={EV.envOk} />}
    {bK > .01 && <BobModal t={t} k={bK} />}
  </>; };
// janela de confirmação da saída (entrega ou envio)
function modalL(sub, note) { const y0 = 56 + sub.length * 20 + 14, box = y0, nt = note ? box + 92 : null, lab = (note ? nt + 46 : box + 92), inp = lab + 24, ok = inp + 58; return { box, nt, lab, inp, ok, can: ok + 58, h: ok + 98 }; }
const ML = { ent: modalL([1, 2], [1, 2]), env: modalL([1, 2, 3], null) };
const ConfirmModal = ({ t, k, title, sub, note, label, field, ok }) => { const L = modalL(sub, note), v = typedR(t, field), on = t >= TYP[field][0] - .5 && t < ok;
  return <Abs x={MX} y={MY} w={480} h={L.h} style={{ borderRadius: 20, background: '#fff', boxShadow: '0 40px 90px rgba(20,27,38,.3), 0 0 0 1px rgba(20,27,38,.06)', opacity: k, transform: `translateY(${(1 - k) * 22}px) scale(${.965 + .035 * k})` }}>
    <Abs x={20} y={22} w={440} style={{ ...F(19, 700), color: ui.text, textAlign: 'center' }}>{title}</Abs><Abs x={446} y={16} w={20} style={{ ...F(20, 500), color: ui.muted }}>×</Abs>
    <Abs x={20} y={56} w={440} style={{ ...F(14, 500), color: ui.sub, textAlign: 'center', lineHeight: '20px' }}>{sub.map((x, i) => <div key={i}>{x}</div>)}</Abs>
    <Abs x={20} y={L.box} w={440} h={78} style={{ borderRadius: 12, border: `1.5px solid ${ui.line}`, background: '#FAFAFB', padding: '12px 16px', boxSizing: 'border-box' }}>
      <div style={{ ...F(12.5, 600), color: ui.sub }}>Produtos que saem da loja</div><div style={{ ...F(15.5, 600), color: ui.text, marginTop: 8 }}><span style={{ color: ui.sub, marginRight: 8 }}>1×</span>Travesseiro Zissou Cloud</div></Abs>
    {note && <Abs x={20} y={L.nt} w={440} style={{ ...F(13, 500), color: ui.sub, lineHeight: '18px' }}>{note.map((x, i) => <div key={i}>{x}</div>)}</Abs>}
    <Abs x={20} y={L.lab} w={440} style={{ ...F(13.5, 600), color: ui.text }}>{label}</Abs>
    <Abs x={20} y={L.inp} w={440} h={46} style={{ borderRadius: 11, border: `${on ? 2 : 1.5}px solid ${on ? ui.black : '#D3D6DB'}`, display: 'flex', alignItems: 'center', padding: '0 14px', boxSizing: 'border-box', ...F(15, 500), color: ui.text }}>{v}{on && <Caret t={t} />}</Abs>
    <Btn x={20} y={L.ok} w={440} h={46} press={tap(t, ok)}>Confirmar saída</Btn>
    <Abs x={20} y={L.can + 4} w={440} style={{ ...F(14, 500), color: ui.sub, textAlign: 'center' }}>Cancelar</Abs></Abs>; };
// cupom (ilustrativo) e janela de impressão
const QR = () => { const n = 25, c = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const fin = (a, b) => a < 7 && b < 7; const inF = fin(i, j) || fin(i, n - 1 - j) || fin(n - 1 - i, j);
  const on = inF ? ((i % (n - 7) < 7 && j % (n - 7) < 7) && (Math.max(Math.abs((i < 7 ? i : i - (n - 7)) - 3), Math.abs((j < 7 ? j : j - (n - 7)) - 3)) !== 2)) : (Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1 + 1) % 1 > .5;
  if (on) c.push(<rect key={i + '-' + j} x={j * 6} y={i * 6} width={6} height={6} />); } return <svg width={150} height={150} viewBox="0 0 150 150" fill="#111">{c}</svg>; };
const mono = (s, w = 500) => ({ fontFamily: '"DejaVu Sans Mono", "Liberation Mono", monospace', fontSize: s, fontWeight: w, color: '#111' });
const RLine = ({ y, l, r, b }) => <Abs x={22} y={y} w={316} style={{ display: 'flex', justifyContent: 'space-between', ...mono(13, b ? 700 : 400), whiteSpace: 'nowrap' }}><span>{l}</span><span>{r}</span></Abs>;
const RCen = ({ y, children, b, s = 13 }) => <Abs x={14} y={y} w={332} style={{ ...mono(s, b ? 700 : 400), textAlign: 'center', whiteSpace: 'nowrap' }}>{children}</Abs>;
const Dash = ({ y }) => <div style={{ position: 'absolute', left: 18, width: 324, top: y, borderTop: '1.5px dashed #888' }} />;
const PrintView = ({ t, k }) => { const rv = eio(pr(t, EV.prn + .45, 1.4));
  return <div style={{ position: 'absolute', inset: 0, opacity: clamp(k) }}>
    <Abs x={PRX} y={PRY} w={360} h={660} style={{ background: '#fff', boxShadow: '0 30px 70px rgba(0,0,0,.35)', clipPath: `inset(0 0 ${(1 - rv) * 100}% 0)`, transform: `translateY(${(1 - k) * 30}px)` }}>
      <RCen y={20} b s={14}>ZISSOU (EXEMPLO)</RCen><RCen y={40}>CNPJ 00.000.000/0000-00</RCen><RCen y={58}>Loja Itaim Bibi, São Paulo, SP</RCen>
      <RCen y={80} s={12}>Documento Auxiliar da Nota Fiscal</RCen><RCen y={97} s={12}>de Consumidor Eletrônica</RCen>
      <Dash y={124} /><RLine y={136} l="T120 Travesseiro Cloud 1 UN" r="590,00" /><RLine y={156} l="Desconto Pix" r="-41,30" />
      <Dash y={182} /><RLine y={194} l="Qtde. total de itens" r="1" /><RLine y={214} l="Valor a pagar R$" r="548,70" b /><RLine y={234} l="Pix" r="548,70" />
      <Dash y={258} /><RCen y={270}>Consulte pela Chave de Acesso</RCen><RCen y={290} b s={12.5}>0000 0000 0000 0000 0000 0000</RCen><RCen y={308} b s={12.5}>0000 0000 0000 0000 0000</RCen>
      <Dash y={332} /><RCen y={342} s={12}>Consumidor não identificado</RCen><RCen y={360} s={12}>NFC-e nº 000021 Série 1 20/12/2026 08:15</RCen><RCen y={378} s={12}>Protocolo: 000000000000000</RCen>
      <Abs x={105} y={404} w={150} h={150}><QR /></Abs>
      <RCen y={566} s={12}>Pedido #40111. Retirada ou envio</RCen><RCen y={583} s={12}>pela loja Itaim Bibi.</RCen>
      <RCen y={620} s={11}>CUPOM ILUSTRATIVO · DADOS FICTÍCIOS</RCen></Abs>
    <Abs x={PDX} y={PDY} w={370} h={470} style={{ borderRadius: 16, background: '#fff', boxShadow: '0 30px 70px rgba(0,0,0,.3)', transform: `translateX(${(1 - k) * 30}px)` }}>
      <Abs x={22} y={22} w={300} style={{ ...F(21, 700), color: ui.text }}>Imprimir</Abs><Abs x={22} y={54} w={300} style={{ ...F(13.5, 500), color: ui.sub }}>1 folha de papel</Abs>
      {[['Destino', 'Térmica · Loja Itaim Bibi', I.printer], ['Papel', '80 mm · Bobina da loja', I.doc], ['Margens', 'Nenhuma', null]].map(([l, v, ic], i) => <div key={l}>
        <Abs x={22} y={98 + i * 84} w={326} style={{ ...F(13.5, 600), color: ui.sub }}>{l}</Abs>
        <Abs x={22} y={122 + i * 84} w={326} h={42} style={{ borderRadius: 10, border: '1.5px solid #D3D6DB', display: 'flex', alignItems: 'center', gap: 9, padding: '0 12px', boxSizing: 'border-box', ...F(14.5, 600), color: ui.text }}>{ic && <Ico d={ic} s={16} />}{v}<span style={{ marginLeft: 'auto', display: 'flex' }}><Ico d={I.chev} s={16} c={ui.sub} /></span></Abs></div>)}
      <Btn x={22} y={400} w={150} h={44} dark={false}>Cancelar</Btn><Btn x={186} y={400} w={162} h={44} style={{ background: '#2F5FD0' }}>Imprimir</Btn></Abs>
  </div>; };
// bobina da impressora térmica (líder)
const BobModal = ({ t, k }) => <Abs x={BX} y={BY} w={480} h={384} style={{ borderRadius: 20, background: '#fff', boxShadow: '0 40px 90px rgba(20,27,38,.3), 0 0 0 1px rgba(20,27,38,.06)', opacity: k, transform: `translateY(${(1 - k) * 22}px) scale(${.965 + .035 * k})` }}>
  <Abs x={20} y={22} w={440} style={{ ...F(19, 700), color: ui.text, textAlign: 'center' }}>Bobina da impressora térmica</Abs><Abs x={446} y={16} w={20} style={{ ...F(20, 500), color: ui.muted }}>×</Abs>
  <Abs x={20} y={56} w={440} style={{ ...F(14, 500), color: ui.sub, textAlign: 'center', lineHeight: '20px' }}>Largura do papel usado em cada loja para<br />imprimir a NFC-e. O padrão é 80 mm.</Abs>
  <Abs x={20} y={124} w={240} style={{ ...F(15.5, 700), color: ui.text }}>Zissou Itaim Bibi</Abs><Abs x={20} y={148} w={240} style={{ ...F(12.5, 500), color: ui.sub }}>Padrão</Abs>
  <Seg3 x={280} y={122} w={180} items={['80 mm', '58 mm']} sel={0} />
  <Abs x={20} y={196} w={440} h={104} style={{ borderRadius: 12, background: '#F5F6F8', padding: '12px 14px', boxSizing: 'border-box', ...F(12.5, 500), color: ui.sub, lineHeight: '19px' }}>O cupom sai no formato original e o link não permite<br />escolher a largura. Em 80 mm ele se ajusta ao papel.<br />Em 58 mm, a impressora da loja precisa estar no<br />formato de 58 mm, senão o cupom sai cortado.</Abs>
  <Btn x={20} y={316} w={440} h={44} dark={false} style={{ gap: 8 }}><Ico d={I.printer} s={16} />Ver prévia de impressão</Btn></Abs>;

// destaques, câmera e cursor das Partes 5 e 6
const LREG = cardL(CARDS.reg), LRR = cardL(CARDS.rreg), LH_ = cardL(CARDS.hist), LRH = cardL(CARDS.rhist), LATT = cardL(CARDS.att), LCAN = cardL(CARDS.canc);
const mR = (t, f) => { const m = marState(t); return f(m, cardL(m.d)); };
Object.assign(R, {
  rmenu: () => [16, 196, 188, 40], rhead0: () => [COLX[0], 410, CW, 56], rhead2: () => [COLX[2], 410, CW, 56],
  mchips: (s, t) => mR(t, (m, L) => [m.x + 14, m.y + 104, 344, L.chips[1] + 8]), msteps: (s, t) => mR(t, (m, L) => [m.x + 12, m.y + L.steps - 6, 346, 54]),
  mstat: (s, t) => mR(t, (m, L) => [m.x + 14, m.y + L.status[0] - 6, 344, L.status[1] + 10]), mitems: (s, t) => mR(t, (m, L) => [m.x + 14, m.y + L.items[0] - 6, 344, L.items[1] + 6]),
  mcons: (s, t) => mR(t, (m, L) => [m.x + 20, m.y + L.nfb, 146, 38]), mimp: (s, t) => mR(t, (m, L) => [m.x + 176, m.y + L.nfb, 164, 38]),
  ment: (s, t) => mR(t, (m, L) => [m.x + 20, m.y + L.ent, 330, 46]), mregb: (s, t) => mR(t, (m, L) => [m.x + 20, m.y + L.regt - 4, 330, L.env + 46 - L.regt + 4]),
  renv: (s, t) => { const r = rafState(t); return [r.x + 20, r.y + LRR.env, 330, 46]; },
  pdest: () => [PDX + 22, PDY + 122, 326, 42], ppap: () => [PDX + 22, PDY + 206, 326, 42],
  rval: () => [PRX + 12, PRY + 188, 336, 66], rchave: () => [PRX + 12, PRY + 264, 336, 64], rqr: () => [PRX + 97, PRY + 396, 166, 166],
  ebox: () => [MX + 20, MY + ML.ent.box, 440, 78], enote: () => [MX + 14, MY + ML.ent.nt - 6, 452, 48], ein: () => [MX + 20, MY + ML.ent.inp, 440, 46], eok: () => [MX + 20, MY + ML.ent.ok, 440, 46],
  nsub: () => [MX + 20, MY + 50, 440, 66], nin: () => [MX + 20, MY + ML.env.inp, 440, 46],
  hdone: () => [COLX[0] + 14, CY + LH_.done - 8, 344, 74], hcorr: () => [COLX[0] + 262, CY + LH_.done - 6, 90, 30], hdone2: () => [COLX[1] + 14, CY + LRH.done - 8, 344, 74],
  ahead: () => [AX + 10, AY + 12, 390, 74], astat: () => [AX + 34, AY + 96 + LATT.status[0] - 6, 344, LATT.status[1] + 10], cstat: () => [COLX[0] + 14, CY + LCAN.status[0] - 6, 344, LCAN.status[1] + 10],
  fsearch: () => [268, 134, 1126, 46], fper: () => [560, 208, 270, 40], ftabs: () => [258, 313, 550, 38], fseg: () => [268, 208, 260, 40], fbob: () => [1262, 264, 140, 34], fcols: () => [252, 410, 1158, 330],
  mm3: () => [COLX[2], CY, CW, cardL(CARDS.m3).h], b80: () => [BX + 284, BY + 126, 86, 32], b58: () => [BX + 370, BY + 126, 86, 32], bprev: () => [BX + 20, BY + 316, 440, 44],
});
const RINGS2 = [
  [K.s14abra - .1, EV.menu + .1, 'rmenu'], [K.s14ag, K.s14selo - .1, 'rhead0'], [K.s14selo, LS.s15 - .3, 'mchips'],
  [K.s15proc + .2, K.s15nao, 'mchips'], [K.s15nao, K.s15aguarde, 'msteps'], [K.s15aguarde, K.s15avise, 'mstat'], [K.s15ainda, LS.s16 - .3, 'mitems'],
  [K.s16reg, K.s16conf, 'rhead2'], [K.s16conf, K.s16prod, 'mstat'], [K.s16prod, K.s16col, 'mitems'], [K.s16col, LS.s17 - .3, 'mregb'],
  [K.s17imp - .2, EV.prn + .1, 'mimp'], [K.s17esc, K.s17pap, 'pdest'], [K.s17pap, K.s17val - .1, 'ppap'], [K.s17val, K.s17chave, 'rval'], [K.s17chave, K.s17qr, 'rchave'], [K.s17qr, EV.prnX - .1, 'rqr'], [K.s17nfe + .2, LS.s18 - .4, 'mcons'],
  [LS.s18 + .2, EV.ent + .1, 'ment'], [K.s18lista + .4, K.s18conf, 'ebox'], [K.s18conf, K.s18anote, 'eok'], [K.s18anote, K.s18vale, 'ein'], [K.s18vale, EV.entOk - .2, 'enote'],
  [K.s19desp + .4, EV.env + .1, 'renv'], [K.s19anote + .3, K.s19diz, 'nin'], [K.s19diz, EV.envOk - .2, 'nsub'],
  [K.s20tipo, K.s20err, 'hdone'], [K.s20err, K.s20nao, 'hcorr'], [K.s20nao, LS.s21 - .5, 'hdone2'],
  [K.s21ap, K.s21leia, 'ahead'], [K.s21leia, EV.canc - .3, 'astat'], [EV.canc + .3, K.s21busca, 'cstat'], [K.s21busca, K.s21per, 'fsearch'], [K.s21per, CH[5].a - .2, 'fper'], [K.s21per + .12, CH[5].a - .2, 'ftabs'],
  [K.s22minha - .1, EV.mine + .2, 'fseg'], [K.s22ini, K.s22pend, 'fper'], [K.s22pend, K.s22reg, 'fcols'], [K.s22reg, LS.s23 - .4, 'mm3'],
  [K.s23corr, K.s23mot, 'hcorr'], [K.s23mot, EV.bob + .1, 'fbob'], [EV.bob + .6, K.s23alt, 'b80'], [K.s23alt, K.s23prev, 'b58'], [K.s23prev, WEND - .3, 'bprev'],
];
RINGS.push(...RINGS2);
CAM.push(...[
  { t: CH[4].b - .2, d: 0, z: 1.0, cx: 330, cy: 330 },
  { t: K.s14abra + .1, d: 1.0, z: 1.3, cx: 200, cy: 260 },
  { t: EV.menu + 1.5, d: 1.1, z: .8, cx: 608, cy: 560 },
  { t: K.s14ag + .2, d: 1.0, z: 1.25, cx: 440, cy: 620 },
  { t: K.s14selo + .1, d: .9, z: 1.5, cx: 450, cy: 600 },
  { t: EV.toProc - .2, d: 1.0, z: .8, cx: 608, cy: 640 },
  { t: K.s15proc + .3, d: 1.0, z: 1.3, cx: 831, cy: 660 },
  { t: K.s15ainda, d: 1.0, z: 1.2, cx: 831, cy: 640 },
  { t: EV.toReg - .2, d: 1.0, z: .8, cx: 608, cy: 700 },
  { t: K.s16reg - .3, d: 1.0, z: 1.12, cx: 1225, cy: 800 },
  { t: K.s16prod, d: .9, z: 1.3, cx: 1225, cy: 760 },
  { t: K.s16col, d: 1.0, z: 1.1, cx: 1225, cy: 880 },
  { t: K.s17imp - .5, d: .9, z: 1.5, cx: 1225, cy: CY + LREG.nfb + 12 },
  { t: EV.prn + .35, d: 1.1, z: .95, cx: 970, cy: 420 },
  { t: K.s17esc - .1, d: .9, z: 1.25, cx: 1235, cy: 300 },
  { t: K.s17val - .2, d: 1.0, z: 1.35, cx: 840, cy: 300 },
  { t: K.s17qr - .2, d: .9, z: 1.35, cx: 840, cy: 470 },
  { t: EV.prnX + 1.0, d: .9, z: 1.5, cx: 1225, cy: CY + LREG.nfb + 12 },
  { t: LS.s18 - .2, d: 1.0, z: 1.3, cx: 1225, cy: CY + LREG.ent },
  { t: EV.ent + .3, d: 1.0, z: 1.2, cx: 1140, cy: MY + ML.ent.h / 2 },
  { t: EV.entOk + 1.0, d: 1.0, z: 1.05, cx: 1225, cy: 820 },
  { t: K.s19desp + .3, d: 1.0, z: 1.3, cx: 1225, cy: CY + LRR.ent },
  { t: EV.env + .3, d: 1.0, z: 1.2, cx: 1140, cy: MY + ML.env.h / 2 },
  { t: EV.envOk + .8, d: .8, z: 1.0, cx: 1225, cy: 760 },
  { t: EV.hist - .3, d: .8, z: 1.0, cx: 540, cy: 520 },
  { t: K.s20tipo, d: 1.0, z: 1.3, cx: 445, cy: CY + LH_.done },
  { t: K.s20nao, d: 1.0, z: 1.2, cx: 760, cy: CY + LRH.done },
  { t: EV.att - .1, d: 1.1, z: 1.1, cx: 470, cy: 760 },
  { t: K.s21leia, d: 1.0, z: 1.35, cx: 457, cy: AY + 96 + LATT.status[0] },
  { t: EV.canc - .1, d: 1.0, z: 1.3, cx: 445, cy: CY + LCAN.status[0] },
  { t: K.s21busca - .2, d: 1.0, z: .8, cx: 620, cy: 300 },
  { t: K.s21per, d: .9, z: 1.15, cx: 500, cy: 280 },
  { t: CH[5].b - .2, d: 0, z: .8, cx: 608, cy: 560 },
  { t: K.s22minha, d: 1.0, z: 1.2, cx: 500, cy: 300 },
  { t: EV.mine + 1.3, d: 1.0, z: .8, cx: 608, cy: 600 },
  { t: K.s22reg, d: 1.0, z: 1.25, cx: 1225, cy: 600 },
  { t: LS.s23 - .6, d: 1.0, z: 1.3, cx: 445, cy: CY + LH_.done },
  { t: K.s23mot - .1, d: 1.0, z: 1.2, cx: 1180, cy: 300 },
  { t: EV.bob + .35, d: 1.0, z: 1.2, cx: 1140, cy: BY + 192 },
  { t: K.s23alt - .2, d: .9, z: 1.4, cx: 1170, cy: BY + 160 },
  { t: K.s23prev - .2, d: .9, z: 1.25, cx: 1140, cy: BY + 280 },
].map(k => ({ ry: -8, rx: 3, ...k })));
const tab1 = [549, 332], tab2 = [720, 332];
CUR.push(
  { a: EV.menu - 1.4, b: EV.menu + .7, pts: [[EV.menu - 1.4, 520, 420], [EV.menu - .08, 110, 216]], clicks: [EV.menu - .02] },
  { a: EV.prn - 1.3, b: EV.prn + .6, pts: [[EV.prn - 1.3, 1180, 1000], [EV.prn - .08, COLX[2] + 258, CY + LREG.nfb + 19]], clicks: [EV.prn - .02] },
  { a: EV.ent - 1.2, b: EV.entOk + .6, pts: [[EV.ent - 1.2, 1300, 880], [EV.ent - .08, COLX[2] + 185, CY + LREG.ent + 23], [EV.typ1 - .5, MX + 220, MY + ML.ent.inp + 23], [EV.entOk - .08, MX + 240, MY + ML.ent.ok + 23]], clicks: [EV.ent - .02, EV.typ1 - .45, EV.entOk - .02] },
  { a: EV.env - 1.2, b: EV.envOk + .6, pts: [[EV.env - 1.2, 1300, 900], [EV.env - .08, COLX[2] + 185, CY + LRR.env + 23], [EV.typ2 - .5, MX + 220, MY + ML.env.inp + 23], [EV.envOk - .08, MX + 240, MY + ML.env.ok + 23]], clicks: [EV.env - .02, EV.typ2 - .45, EV.envOk - .02] },
  { a: EV.hist - 1.0, b: EV.hist + .6, pts: [[EV.hist - 1.0, 1000, 640], [EV.hist - .08, ...tab1]], clicks: [EV.hist - .02] },
  { a: EV.canc - 1.0, b: EV.canc + .6, pts: [[EV.canc - 1.0, 600, 700], [EV.canc - .08, ...tab2]], clicks: [EV.canc - .02] },
  { a: EV.mine - 1.0, b: EV.mine + .6, pts: [[EV.mine - 1.0, 700, 420], [EV.mine - .08, 461, 228]], clicks: [EV.mine - .02] },
  { a: EV.hist2 - .9, b: EV.hist2 + .6, pts: [[EV.hist2 - .9, 800, 600], [EV.hist2 - .08, ...tab1]], clicks: [EV.hist2 - .02] },
  { a: EV.bob - 1.0, b: EV.bob + .7, pts: [[EV.bob - 1.0, 1150, 420], [EV.bob - .08, 1340, 283]], clicks: [EV.bob - .02] },
);

// destaque coral no elemento explicado
const Ring = ({ t, a, b, r }) => { const k = env(t, a, b, .35, .3); if (k <= 0) return null; const [x, y, w, h] = R[r](S(t), t), p = .5 + .5 * Math.sin((t - a) * 5), g = 8;
  return <div style={{ position: 'absolute', left: x - g, top: y - g, width: w + 2 * g, height: h + 2 * g, borderRadius: 16, border: `3px solid ${C.coral}`, boxShadow: `0 0 ${18 + 10 * p}px rgba(228,121,111,${.45 * k}), inset 0 0 0 1px rgba(255,255,255,.6)`, opacity: k, transform: `scale(${1.08 - .08 * eo5(pr(t, a, .45))})`, pointerEvents: 'none' }} />; };
const Cursor = ({ t, z }) => <>{CUR.map((c, i) => { if (t < c.a || t > c.b) return null; const o = env(t, c.a, c.b, .3, .3);
  let [, x, y] = c.pts[0]; for (let j = 1; j < c.pts.length; j++) { const [t0] = c.pts[j - 1], [t1, px, py] = c.pts[j]; const p = eio(pr(t, t0 + .12, t1 - t0 - .12)); x = lerp(x, px, p); y = lerp(y, py, p); }
  const clk = c.clicks.find(tc => t >= tc && t < tc + .5), cp = clk ? pr(t, clk, .5) : 0, s = 1 / z, press = c.clicks.some(tc => Math.abs(t - tc) < .09) ? .86 : 1;
  return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `scale(${s})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
    {clk && <div style={{ position: 'absolute', left: -30, top: -30, width: 60, height: 60, borderRadius: 30, border: `3px solid ${C.coral}`, opacity: 1 - cp, transform: `scale(${.3 + 1.2 * eo(cp)})` }} />}
    <svg width="34" height="40" viewBox="0 0 34 40" style={{ position: 'absolute', left: -4, top: -3, transform: `scale(${press})`, transformOrigin: '4px 3px', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.28))' }}>
      <path d="M5 3 L5 31 L12 24.5 L17 36 L22 33.8 L17 22.5 L26.5 22.5 Z" fill="#fff" stroke="#15171A" strokeWidth="2" strokeLinejoin="round" /></svg></div>; })}</>;

// ---------- palco das telas ----------
const Screen = ({ name, t }) => {
  if (name === 'quote') return <AppWindow><QuotePage t={t} /></AppWindow>;
  if (name === 'entrega') return <Entrega t={t} />;
  if (name === 'futura') return <Futura t={t} />;
  if (name === 'ret') return <AppWindow h={RH} menu={t < EV.menu ? 1 : 2}><RetPage t={t} /></AppWindow>;
  const mk = t >= K.s1open + .35 ? eo5(pr(t, K.s1open + .35, .5)) * (1 - eo5(pr(t, K.s1click + .2, .3))) : 0;
  return <AppWindow><HomePage t={t} />{mk > 0 && <><div style={{ position: 'absolute', inset: 0, background: `rgba(20,27,38,${.26 * mk})` }} /><LeadModal t={t} k={mk} /></>}</AppWindow>;
};
const SX = 1235, SY = 540;
const UIStage = ({ t }) => { const cam = camAt(t); let cur = 0; for (let i = 0; i < BASES.length; i++) if (t >= BASES[i][0]) cur = i;
  const prev = cur > 0 && t < BASES[cur][0] + .3 ? cur - 1 : -1, xf = prev >= 0 ? eio(pr(t, BASES[cur][0], .3)) : 1;
  const wb = Math.max(0, ...WHIPS.map(w => 1 - Math.abs(t - w) / .3));
  const foc = RINGS.map(([a, b, r]) => [env(t, a, b, .35, .3), r]).filter(([k]) => k > .002), fk = Math.max(0, ...foc.map(f => f[0]));
  const screens = <>{prev >= 0 && <div style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - xf }}><Screen name={BASES[prev][1]} t={t} /></div>}
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: xf }}><Screen name={BASES[cur][1]} t={t} /></div></>;
  return <AbsoluteFill style={{ perspective: '2600px', perspectiveOrigin: `${SX}px ${SY}px` }}>
    <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${SX}px, ${SY + Math.sin(t * .5) * 4}px) rotateY(${cam.ry}deg) rotateX(${cam.rx}deg) scale(${cam.z}) translate(${-cam.cx}px, ${-cam.cy}px)`, filter: wb > .02 ? `blur(${wb * 10}px)` : 'none' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 1300, filter: fk > .01 ? `blur(${2.6 * fk}px) brightness(${1 - .14 * fk}) saturate(${1 - .3 * fk})` : 'none' }}>{screens}</div>
      {foc.map(([k, r], i) => { const [x, y, w, h] = R[r](S(t), t), g = 10;
        return <div key={'f' + i} style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 1300, opacity: clamp(k * 1.6), clipPath: `inset(${y - g}px ${1440 - x - w - g}px ${1300 - y - h - g}px ${x - g}px round 16px)` }}>{screens}</div>; })}
      {RINGS.map(([a, b, r], i) => <Ring key={i} t={t} a={a} b={b} r={r} />)}
      <Cursor t={t} z={cam.z} />
    </div></AbsoluteFill>; };

// ---------- coluna de texto ----------
const Words = ({ t, t0, text, size, color = C.navy, w = 700 }) => { const ws = text.split(' ');
  return <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: size * .26 }}>{ws.map((x, i) => { const k = eo5(pr(t, t0 + i * .05, .65));
    return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * .14, marginBottom: -size * .14 }}><span style={{ display: 'inline-block', ...F(size, w), color, letterSpacing: '-.02em', lineHeight: 1.08, transform: `translateY(${(1 - k) * 135}%)` }}>{x}</span></span>; })}</div>; };
const Icon = ({ k }) => { const m = { check: [ui.green, 'M5 10.5l3.4 3.4L15 7'], x: [C.coral, 'M6 6l8 8M14 6l-8 8'], dot: [C.blue, null], info: [C.blue, 'M10 9v5M10 6.3v.1'], lock: [C.coral, 'M6.5 9.5h7v5.5h-7z M8 9.5V8a2 2 0 0 1 4 0v1.5'] }[k] || [C.blue, null];
  return <svg width="30" height="30" viewBox="0 0 20 20" style={{ flex: 'none', marginRight: 14 }}><circle cx="10" cy="10" r="9.2" fill={m[0]} opacity=".13" />{m[1] ? <path d={m[1]} fill="none" stroke={m[0]} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /> : <circle cx="10" cy="10" r="3.4" fill={m[0]} />}</svg>; };
const Callout = ({ t, t0, text, icon = 'dot', strong }) => { const k = eo5(pr(t, t0, .6));
  return <div style={{ display: 'flex', alignItems: 'center', marginTop: 16, opacity: k, transform: `translateX(${(1 - k) * -24}px)` }}><Icon k={icon} /><span style={{ ...F(26, strong ? 700 : 600), color: strong ? C.coralD : C.blueD, lineHeight: 1.25 }}>{text}</span></div>; };
const Pill = ({ t, t0, children, bg = '#fff', fg = C.navy, bd = ui.line }) => { const k = backO(pr(t, t0, .5));
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, ...F(22, 700), color: fg, background: bg, border: `1.5px solid ${bd}`, borderRadius: 40, padding: '10px 20px', marginRight: 10, marginTop: 12, transform: `scale(${clamp(k, 0, 1.2)})`, opacity: clamp(pr(t, t0, .25)), boxShadow: '0 8px 20px rgba(20,27,38,.08)', whiteSpace: 'nowrap' }}>{children}</span>; };
const Col = ({ t, a, b, eye, lines, size = 64, children }) => { if (t < a - .05 || t > b + .05) return null; const ko = ei(pr(t, b - .35, .35));
  return <div style={{ position: 'absolute', left: 120, top: 0, width: 680, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: 1 - ko, transform: `translateX(${-ko * 40}px) scale(${1 + .04 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
    <div style={{ ...F(21, 700), color: C.coral, letterSpacing: '.2em', textTransform: 'uppercase', marginBottom: 22, opacity: eo(pr(t, a, .5)) }}>{eye}</div>
    {lines.map(([tt, s], i) => <Words key={i} t={t} t0={tt ?? a + .1 + i * .12} text={s} size={size} />)}
    <div style={{ marginTop: 16 }}>{children}</div></div>; };
const LeftCols = ({ t }) => <>
  <Col t={t} a={7.2} b={LS.s2 - .35} eye="Passo 1 · Cliente" lines={[[null, 'Cliente certo.'], [null, 'Loja certa.']]}>
    <Callout t={t} t0={K.s1esc} text="Escolha o cliente" icon="check" /><Callout t={t} t0={K.s1topo} text="Confira a loja no topo" icon="check" />
    <Callout t={t} t0={K.s1usa} text="A opção Loja usa essa unidade" icon="info" /><Callout t={t} t0={K.s1err} text="Errada? Corrija antes de continuar" icon="x" strong /></Col>
  <Col t={t} a={LS.s2 - .3} b={CH[1].a + .05} eye="Passo 2 · Produtos" size={60} lines={[[null, 'Confira produto,'], [null, 'variação e quantidade.']]}>
    <div style={{ display: 'flex', flexWrap: 'wrap' }}><Pill t={t} t0={K.s2mod}>Modelo</Pill><Pill t={t} t0={K.s2var}>Variação</Pill><Pill t={t} t0={K.s2qtd}>Quantidade</Pill></div>
    <Callout t={t} t0={K.s2cd} text="Todo item começa em CD" icon="info" /><Callout t={t} t0={K.s2perg} text="Pergunte: retirar ou receber em casa?" icon="dot" />
    <Callout t={t} t0={K.s2marc} text="Marque a origem de cada item" icon="check" strong /></Col>
  <Col t={t} a={CH[1].b - .1} b={LS.s4 - .35} eye="Passo 3 · Origem" size={56} lines={[[null, 'Loja: estoque'], [null, 'da unidade.'], [K.s3cd - .3, 'CD: centro de'], [K.s3cd - .18, 'distribuição.']]}>
    <Callout t={t} t0={K.s3ret} text="Loja vale para retirada ou entrega pela loja" icon="check" /><Callout t={t} t0={K.s3tudo} text="Tudo no mesmo orçamento" icon="check" strong /></Col>
  <Col t={t} a={LS.s4 - .3} b={LS.s5 - .35} eye="Regra do sistema" size={60} lines={[[null, 'Colchão e base:'], [null, 'sempre CD.']]}>
    <Callout t={t} t0={K.s4bloq} text="Loja bloqueada nesses itens" icon="lock" /><Callout t={t} t0={K.s4mas} text="O travesseiro ainda pode sair da loja" icon="check" />
    <Callout t={t} t0={K.s4nova} text="Sem dois orçamentos por causa da origem" icon="check" strong /></Col>
  <Col t={t} a={LS.s5 - .3} b={CH[2].a + .05} eye="Passo 4 · Mesmo produto" size={58} lines={[[null, 'Duas unidades:'], [null, 'uma Loja, outra CD.']]}>
    <div style={{ display: 'flex', flexWrap: 'wrap' }}><Pill t={t} t0={K.s5plus - .1} bg={C.navy} fg="#fff" bd={C.navy}>1 · Quantidade 2</Pill><Pill t={t} t0={K.s5sepc - .2} bg={C.navy} fg="#fff" bd={C.navy}>2 · Separar 1 para o CD</Pill></div>
    <Callout t={t} t0={K.s5se} text="Em CD, o botão é Separar 1 para a loja" icon="info" /><Callout t={t} t0={K.s5cria} text="Duas linhas, uma em cada origem" icon="check" />
    <Callout t={t} t0={K.s5nao} text="Não adicione uma terceira" icon="x" strong /></Col>
  <Col t={t} a={CH[2].b - .1} b={LS.s7 - .35} eye="Passo 5 · Resumo" size={58} lines={[[null, 'Confira cada linha,'], [null, 'não apenas o resumo.']]}>
    <Callout t={t} t0={K.s6tcd} text="Tudo pelo CD: todos os itens no CD" icon="dot" /><Callout t={t} t0={K.s6tloja} text="Tudo que pode pela loja: colchão e base seguem no CD" icon="dot" />
    <Callout t={t} t0={K.s6cuid} text="Atalho com cuidado. Revise cada linha." icon="check" strong /></Col>
  <Col t={t} a={LS.s7 - .3} b={LS.s8 - .35} eye="Passo 6 · Estoque" size={58} lines={[[null, 'Aviso de estoque'], [null, 'não bloqueia'], [null, 'pagamento.']]}>
    <Callout t={t} t0={K.s7conf} text="Confira antes de prometer" icon="check" /><Callout t={t} t0={K.s7transf} text="Dá para pedir transferência de outra unidade" icon="info" />
    <Callout t={t} t0={K.s7marc} text="Loja marcada não é produto separado" icon="x" strong /></Col>
  <Col t={t} a={LS.s8 - .3} b={LS.s9 - .35} eye="Passo 7 · Valores" size={58} lines={[[null, 'Desconto por linha.'], [null, 'Confira o total'], [null, 'e o pagamento.']]}>
    <Callout t={t} t0={K.s8sep} text="Separou? Revise o desconto das duas linhas" icon="check" /><Callout t={t} t0={K.s8geral} text="Desconto geral fica no total" icon="dot" />
    <Callout t={t} t0={K.s8ok} text="Pix e cartão: ajuste com OK ou Enter" icon="dot" /><Callout t={t} t0={K.s8igual} text="Cartão igual ao Pix: leia a confirmação" icon="info" strong /></Col>
  <Col t={t} a={LS.s9 - .3} b={CH[3].a + .05} eye="Passo 8 · Envio" size={58} lines={[[null, 'Um link.'], [null, 'Um pagamento.'], [null, 'Saídas combinadas.']]}>
    <div style={{ display: 'flex', flexWrap: 'wrap', maxWidth: 640 }}>{[['Cliente', K.s9cli], ['Loja', K.s9loja], ['Produto', K.s9prod], ['Quantidade', K.s9qtd], ['Origem', K.s9orig + .25], ['Valor', K.s9val]].map(([x, t0]) => <Pill key={x} t={t} t0={t0}>{x}</Pill>)}</div>
    <Callout t={t} t0={K.s9comb} text="Combine a retirada ou entrega de cada parte" icon="check" /><Callout t={t} t0={K.s9nao} text="Não prometa que tudo chega junto" icon="x" strong /></Col>
  <Col t={t} a={CH[3].b - .1} b={CH[6].a + .05} eye="Passo 9 · Entrega pela loja" size={60} lines={[[null, 'A loja pode'], [null, 'entregar.']]}>
    <Callout t={t} t0={K.s11lala} text="Lalamove ou outro transporte habilitado" icon="check" /><Callout t={t} t0={K.s11end} text="Endereço, disponibilidade e prazo" icon="check" />
    <Callout t={t} t0={K.s11comb} text="Combine só depois de conferir" icon="x" strong /></Col>
  <Col t={t} a={CH[6].b - .1} b={LS.s25 - .35} eye="Passo 10 · Entrega futura" size={60} lines={[[null, 'Cliente não pode'], [null, 'receber agora?']]}>
    <Callout t={t} t0={K.s24ref} text="Reforma, viagem ou a partir de uma data" icon="dot" /><Callout t={t} t0={K.s24marq} text="Marque É entrega futura" icon="check" />
    <Callout t={t} t0={K.s24pre} text="Preencha a data" icon="check" /><Callout t={t} t0={K.s24sis} text="O sistema escreve no pedido" icon="info" strong /></Col>
  <Col t={t} a={LS.s25 - .3} b={LS.s26 - .35} eye="Passo 11 · Qual data registrar" size={60} lines={[[null, 'Data = contato'], [null, 'do pós-venda.']]}>
    <Callout t={t} t0={K.s25nao} text="Não é o dia em que o pedido chega" icon="x" /><Callout t={t} t0={K.s25liga} text="O pós-venda liga e combina a entrega" icon="check" />
    <Callout t={t} t0={K.s25sete} text="7 a 10 dias antes do dia desejado" icon="check" strong /></Col>
  <Col t={t} a={LS.s26 - .3} b={CH[4].a + .05} eye="Passo 12 · Exemplo" size={58} lines={[[null, 'Quer receber dia 20?'], [null, 'Registre de 10 a 13.']]}>
    <Callout t={t} t0={K.s26obs} text="Só nas observações não basta" icon="x" /><Callout t={t} t0={K.s26caixa} text="A caixa precisa estar marcada" icon="check" />
    <Callout t={t} t0={K.s26conf} text="Confira a data antes de enviar o link" icon="check" strong /></Col>
  <Col t={t} a={CH[4].b - .1} b={LS.s15 - .35} eye="Passo 13 · Retiradas" size={60} lines={[[null, 'Link enviado:'], [null, 'acompanhe em'], [null, 'Retiradas.']]}>
    <Callout t={t} t0={K.s14abra} text="Menu Retiradas, no portal" icon="check" /><Callout t={t} t0={K.s14ag} text="Aparece em Aguardando pagamento" icon="dot" />
    <Callout t={t} t0={K.s14selo} text="Parte sai pelo CD: só uma parte é da loja" icon="info" strong /></Col>
  <Col t={t} a={LS.s15 - .3} b={LS.s16 - .35} eye="Passo 14 · Pagou" size={60} lines={[[null, 'Pago: acompanhe'], [null, 'e aguarde'], [null, 'o painel.']]}>
    <Callout t={t} t0={K.s15proc} text="O pedido vai para Em processamento" icon="check" /><Callout t={t} t0={K.s15nao} text="Não emita nota nem repita a venda" icon="x" />
    <Callout t={t} t0={K.s15avise} text="Fora do normal? Avise o líder" icon="info" /><Callout t={t} t0={K.s15ainda} text="Ainda não entregue" icon="x" strong /></Col>
  <Col t={t} a={LS.s16 - .3} b={LS.s17 - .35} eye="Passo 15 · Registrar saída" size={60} lines={[[null, 'Confira a nota'], [null, 'e os produtos'], [null, 'antes da saída.']]}>
    <Callout t={t} t0={K.s16prod} text="Produtos e quantidades da loja" icon="check" /><Callout t={t} t0={K.s16fis} text="Estão fisicamente disponíveis?" icon="check" />
    <Callout t={t} t0={K.s16col} text="Estar na coluna não é entregue" icon="x" strong /></Col>
  <Col t={t} a={LS.s17 - .3} b={LS.s18 - .35} eye="Passo 16 · Nota fiscal" size={60} lines={[[null, 'Imprima no papel'], [null, 'da bobina'], [null, 'da loja.']]}>
    <Callout t={t} t0={K.s17imp} text="Toque em Imprimir NFC-e" icon="check" /><Callout t={t} t0={K.s17esc} text="Impressora térmica e papel da loja" icon="check" />
    <Callout t={t} t0={K.s17val} text="Valores, chave e QR Code inteiros" icon="check" /><Callout t={t} t0={K.s17nfe} text="NF-e: abra em Consultar NF e imprima" icon="info" strong /></Col>
  <Col t={t} a={LS.s18 - .3} b={LS.s19 - .35} eye="Passo 17 · Retirada na loja" size={60} lines={[[null, 'Cliente levou:'], [null, 'Entregue'], [null, 'ao cliente.']]}>
    <Callout t={t} t0={K.s18lista} text="Confira a lista e confirme a saída" icon="check" /><Callout t={t} t0={K.s18anote} text="Quem retirou (opcional)" icon="dot" />
    <Callout t={t} t0={K.s18vale} text="Vale só para os produtos da loja" icon="info" /><Callout t={t} t0={K.s18cd} text="A parte do CD segue a entrega normal" icon="check" strong /></Col>
  <Col t={t} a={LS.s19 - .3} b={LS.s20 - .35} eye="Passo 18 · Envio pela loja" size={60} lines={[[null, 'Loja despachou:'], [null, 'Enviado'], [null, 'pela loja.']]}>
    <Callout t={t} t0={K.s19desp + .6} text="Lalamove ou transporte autorizado" icon="check" /><Callout t={t} t0={K.s19anote} text="Anote o transporte" icon="dot" />
    <Callout t={t} t0={K.s19diz} text="Saiu da loja, ainda não chegou" icon="info" strong /></Col>
  <Col t={t} a={LS.s20 - .3} b={LS.s21 - .35} eye="Passo 19 · Histórico" size={60} lines={[[null, 'Saída registrada:'], [null, 'vai para'], [null, 'o Histórico.']]}>
    <div style={{ display: 'flex', flexWrap: 'wrap', maxWidth: 640 }}>{[['Tipo de saída', K.s20tipo], ['Data', K.s20tipo + .8], ['Quem registrou', K.s20quem]].map(([x, t0]) => <Pill key={x} t={t} t0={t0}>{x}</Pill>)}</div>
    <Callout t={t} t0={K.s20err} text="Marcou errado? Procure o líder" icon="info" /><Callout t={t} t0={K.s20nao} text="Não registre outra entrega" icon="x" strong /></Col>
  <Col t={t} a={LS.s21 - .3} b={CH[5].a + .05} eye="Passo 20 · Fora do normal" size={60} lines={[[null, 'Atenção ou'], [null, 'cancelado:'], [null, 'não entregue.']]}>
    <Callout t={t} t0={K.s21leia} text="Leia o motivo e avise o líder" icon="check" /><Callout t={t} t0={K.s21canc} text="Cancelado ou estornado não sai da loja" icon="x" strong />
    <Callout t={t} t0={K.s21busca} text="Busca, período e abas para encontrar" icon="dot" /></Col>
  <Col t={t} a={CH[5].b - .1} b={LS.s23 - .35} eye="Líder · Acompanhar a loja" size={60} lines={[[null, 'Pendências'], [null, 'e saídas reais.']]}>
    <Callout t={t} t0={K.s22minha} text="Minha loja, no início e no fim do dia" icon="check" /><Callout t={t} t0={K.s22pend} text="Pendências com a equipe" icon="check" />
    <Callout t={t} t0={K.s22reg} text="Peça o registro das saídas que aconteceram" icon="check" /><Callout t={t} t0={K.s22prod} text="Não marque entregue para limpar o painel" icon="x" strong /></Col>
  <Col t={t} a={LS.s23 - .3} b={WEND + .05} eye="Líder · Correção e bobina" size={60} lines={[[null, 'Corrija com motivo.'], [null, 'Bobina certa.']]}>
    <Callout t={t} t0={K.s23corr} text="Corrigir: o que aconteceu e o motivo" icon="check" /><Callout t={t} t0={K.s23bob} text="Bobina padrão: 80 mm" icon="dot" />
    <Callout t={t} t0={K.s23alt} text="58 mm só se for o papel da loja" icon="info" /><Callout t={t} t0={K.s23prev} text="Confira a prévia de impressão" icon="check" strong /></Col>
</>;

// ---------- mundo claro ----------
const LightWorld = ({ t }) => <AbsoluteFill style={{ background: '#EDF1F6', overflow: 'hidden' }}>
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 80% at ${22 + Math.sin(t * .1) * 4}% 30%, #FFFFFF 0%, rgba(255,255,255,0) 60%), radial-gradient(ellipse 60% 70% at 85% 85%, rgba(90,113,150,.22), rgba(90,113,150,0) 70%), radial-gradient(ellipse 40% 40% at 95% 10%, rgba(228,121,111,.12), rgba(228,121,111,0) 70%)` }} />
  <UIStage t={t} />
  <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(237,241,246,.99) 0%, rgba(237,241,246,.985) 39%, rgba(237,241,246,0) 48%)' }} />
  <LeftCols t={t} />
</AbsoluteFill>;

// ---------- mundo escuro ----------
const Aurora = ({ t }) => <AbsoluteFill>{[[.26, .32, 950, '#22386A', .95], [.76, .66, 1050, '#2B4A86', .8], [.5, .98, 850, C.blue, .5], [.88, .08, 600, '#7A4A5E', .32]].map(([x, y, r, col, a], i) => {
  const cx = 1920 * x + Math.sin(t * .13 + i * 2) * 140, cy = 1080 * y + Math.cos(t * .11 + i) * 90;
  return <div key={i} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, ${col}, rgba(0,0,0,0))`, opacity: a, filter: 'blur(40px)' }} />; })}</AbsoluteFill>;
const DWords = ({ t, t0, t1, text, size, color = '#fff', w = 700, ls = '-.02em' }) => { if (t < t0 - .05 || t > t1 + .05) return null; const ko = ei(pr(t, t1 - .35, .35));
  return <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', columnGap: size * .26, opacity: 1 - ko, transform: `scale(${1 + .4 * ko})`, filter: ko > .01 ? `blur(${ko * 16}px)` : 'none' }}>
    {text.split(' ').map((x, i) => { const k = eo5(pr(t, t0 + i * .07, .8)); return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * .14, marginBottom: -size * .14 }}><span style={{ display: 'inline-block', ...F(size, w), color, letterSpacing: ls, transform: `translateY(${(1 - k) * 135}%)` }}>{x}</span></span>; })}</div>; };
const At = ({ y, children }) => <div style={{ position: 'absolute', left: 0, width: 1920, top: y }}>{children}</div>;
const CK = [['Cliente e loja', 'Os dados estão corretos?'], ['Cada linha', 'CD ou Loja como o combinado?'], ['Mesmo produto', 'Quantidade total e origem de cada unidade?'],
  ['Colchões e bases', 'Ficaram no CD?'], ['Valores', 'Desconto por item, total, Pix e cartão?'], ['Recebimento', 'Retirada, entrega ou entrega futura combinada?']];
const FIN = [[1, 'Orçamento', 'CD ou Loja em cada produto', K.s13esc], [2, 'Link', 'Um pagamento só', K.s13link], [3, 'Retiradas', 'Acompanhe o pedido', K.s13ret], [4, 'Nota', 'Imprima no papel da loja', K.s13imp], [5, 'Saída registrada', 'Entregue ou enviado', K.s13reg]];
const DarkTexts = ({ t }) => <>
  <At y={478}><DWords t={t} t0={1.5} t1={4.35} text="TREINAMENTO DE VENDAS" size={24} color={C.coral} ls=".24em" /></At>
  <At y={522}><DWords t={t} t0={1.7} t1={4.35} text="Um orçamento." size={120} /></At>
  <At y={690}><DWords t={t} t0={2.4} t1={4.35} text="Cada produto no lugar certo." size={50} color={C.coral} w={600} ls="0" /></At>
  {CH.map((c, i) => <div key={i}>
    <At y={548}><DWords t={t} t0={c.a + .45} t1={c.b - .75} text={c.eye.toUpperCase()} size={24} color={C.coral} ls=".24em" /></At>
    <At y={592}><DWords t={t} t0={c.a + .6} t1={c.b - .75} text={c.title} size={104} /></At></div>)}
  <At y={286}><DWords t={t} t0={WEND + .7} t1={LS.s12 - .7} text="ENCERRAMENTO" size={22} color={C.coral} ls=".24em" /></At>
  <At y={322}><DWords t={t} t0={WEND + .85} t1={LS.s12 - .7} text="Checklist antes de enviar" size={64} /></At>
  <div style={{ position: 'absolute', left: 170, top: 440, width: 1580, display: 'flex', flexWrap: 'wrap', columnGap: 40, rowGap: 30 }}>{CK.map(([q, a], i) => {
    const k = eo5(pr(t, WEND + 1.3 + i * .45, .7)), ko = ei(pr(t, LS.s12 - 1.1, .4)); if (k <= 0 || ko >= 1) return <div key={i} style={{ width: 500, height: 180 }} />;
    return <div key={i} style={{ width: 500, height: 180, boxSizing: 'border-box', padding: '26px 28px', borderRadius: 26, background: 'rgba(255,255,255,.075)', border: '1.5px solid rgba(255,255,255,.16)', boxShadow: '0 30px 60px rgba(0,0,0,.25)', opacity: k * (1 - ko), transform: `translateY(${(1 - k) * 40 - ko * 20}px) scale(${1 + .05 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><span style={{ width: 46, height: 46, borderRadius: 23, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', transform: `scale(${backO(pr(t, WEND + 1.5 + i * .45, .5))})` }}><svg width="22" height="22" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <span style={{ ...F(30, 700), color: '#fff', lineHeight: 1.1 }}>{q}</span></div>
      <div style={{ ...F(22, 600), color: '#C9D3E6', marginTop: 18, lineHeight: 1.35 }}>{a}</div></div>; })}</div>
  <PosPag t={t} />
  <At y={300}><DWords t={t} t0={K.s13simp - .1} t1={TEND} text="Um orçamento." size={76} /></At>
  <At y={392}><DWords t={t} t0={K.s13simp + .3} t1={TEND} text="Do link à saída registrada." size={46} color={C.coral} w={600} ls="0" /></At>
  <div style={{ position: 'absolute', left: 166, top: 520, width: 1588, display: 'flex', gap: 22 }}>{FIN.map(([n, title, sub, t0]) => { const k = eo5(pr(t, t0 - .15, .7)), ko = ei(pr(t, TEND - .35, .35));
    return <div key={n} style={{ width: 300, height: 220, boxSizing: 'border-box', padding: '26px 24px', borderRadius: 26, background: 'rgba(255,255,255,.075)', border: '1.5px solid rgba(255,255,255,.16)', boxShadow: '0 30px 60px rgba(0,0,0,.25)', opacity: k * (1 - ko), transform: `translateY(${(1 - k) * 40}px) scale(${1 + .05 * ko})`, filter: ko > .01 ? `blur(${ko * 10}px)` : 'none' }}>
      <span style={{ width: 50, height: 50, borderRadius: 25, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(24, 700), color: '#fff', transform: `scale(${backO(pr(t, t0, .5))})` }}>{n}</span>
      <div style={{ ...F(30, 700), color: '#fff', marginTop: 20, lineHeight: 1.1 }}>{title}</div><div style={{ ...F(19, 600), color: '#C9D3E6', marginTop: 10, lineHeight: 1.3 }}>{sub}</div></div>; })}</div>
</>;
// depois do pagamento: separar, embalar, cartão; Lalamove com nome e endereço; retirada já separada (sacolas 3D à esquerda)
const Phase = ({ t, a, b, children }) => { if (t < a - .05 || t > b + .05) return null; const k = eo5(pr(t, a, .7)), ko = ei(pr(t, b - .4, .4));
  return <div style={{ position: 'absolute', inset: 0, opacity: k * (1 - ko), transform: `translateX(${(1 - k) * 40 - ko * 30}px)`, filter: ko > .01 || k < .99 ? `blur(${Math.max(ko, 1 - k) * 10}px)` : 'none' }}>{children}</div>; };
const DLine = ({ t, t0, text, icon = 'check', strong }) => { const k = eo5(pr(t, t0, .6));
  return <div style={{ display: 'flex', alignItems: 'center', marginTop: 16, opacity: k, transform: `translateX(${(1 - k) * -24}px)` }}><Icon k={icon} /><span style={{ ...F(28, strong ? 700 : 600), color: strong ? '#F3A59C' : '#DCE4F2', lineHeight: 1.25 }}>{text}</span></div>; };
const PTitle = ({ t, a, b, text }) => <div style={{ position: 'absolute', left: 1000, top: 214, width: 860 }}><DWordsL t={t} t0={a} t1={b} text={text} size={58} /></div>;
const DWordsL = ({ t, t0, t1, text, size, color = '#fff' }) => <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: size * .26 }}>
  {text.split(' ').map((x, i) => { const k = eo5(pr(t, t0 + i * .06, .75)); return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * .14, marginBottom: -size * .14 }}><span style={{ display: 'inline-block', ...F(size, 700), color, letterSpacing: '-.02em', transform: `translateY(${(1 - k) * 135}%)` }}>{x}</span></span>; })}</div>;
const PosPag = ({ t }) => { const A = LS.s12 - .5, B = LS.s13 - .35; if (t < A - .1 || t > B + .1) return null;
  const ke = eo(pr(t, A, .6)) * (1 - ei(pr(t, B - .4, .4))), pA = [LS.s12 - .2, K.s12lala - .15], pB = [K.s12lala - .25, K.s12ret - .15], pC = [K.s12ret - .25, B];
  const Step = ({ n, t0, title, sub }) => { const k = eo5(pr(t, t0 - .15, .7));
    return <div style={{ display: 'flex', alignItems: 'center', gap: 24, width: 760, height: 138, boxSizing: 'border-box', padding: '0 30px', marginBottom: 22, borderRadius: 26, background: 'rgba(255,255,255,.075)', border: '1.5px solid rgba(255,255,255,.16)', boxShadow: '0 30px 60px rgba(0,0,0,.25)', opacity: k, transform: `translateY(${(1 - k) * 36}px)` }}>
      <span style={{ width: 60, height: 60, borderRadius: 30, background: C.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', ...F(28, 700), color: '#fff', flex: 'none', transform: `scale(${backO(pr(t, t0, .5))})` }}>{n}</span>
      <div><div style={{ ...F(34, 700), color: '#fff' }}>{title}</div><div style={{ ...F(23, 600), color: '#C9D3E6', marginTop: 6 }}>{sub}</div></div></div>; };
  const kn = eo5(pr(t, K.s12nome - .1, .6)), ka = eo5(pr(t, K.s12end - .1, .6)), ks = pr(t, K.s12port - .05, .35), kd = eo5(pr(t, K.s12dei - .2, .6));
  return <>
    <div style={{ position: 'absolute', left: 1000, top: 172, ...F(22, 700), color: C.coral, letterSpacing: '.24em', opacity: ke }}>DEPOIS DO PAGAMENTO</div>
    <Phase t={t} a={pA[0]} b={pA[1]}><PTitle t={t} a={pA[0]} b={pA[1]} text="Separe, embale e agradeça." />
      <div style={{ position: 'absolute', left: 1000, top: 330 }}>
        <Step n={1} t0={K.s12sep} title="Separe na hora" sub="Assim que o cliente pagar" />
        <Step n={2} t0={K.s12emb} title="Embale com cuidado" sub="Papel de seda e sacola Zissou" />
        <Step n={3} t0={K.s12cart} title="Cartão de agradecimento" sub="Um bilhete bonito, agradecendo a compra" /></div></Phase>
    <Phase t={t} a={pB[0]} b={pB[1]}><PTitle t={t} a={pB[0]} b={pB[1]} text="Entrega via Lalamove" />
      <div style={{ position: 'absolute', left: 1010, top: 338, width: 700, height: 430, boxSizing: 'border-box', padding: '34px 40px', borderRadius: 14, background: '#F7EEE6', boxShadow: '0 40px 80px rgba(0,0,0,.4)', transform: `rotate(-2deg) translateY(${(1 - eo5(pr(t, pB[0], .8))) * 60}px)` }}>
        <div style={{ ...F(34, 700), color: C.coralD }}>Obrigado pela sua compra!</div>
        <div style={{ ...F(19, 600), color: '#8A7A70', marginTop: 4 }}>Com carinho, equipe Zissou</div>
        <div style={{ borderTop: '2px dashed #D9C6B8', margin: '22px 0 18px' }} />
        <div style={{ ...F(15, 700), color: '#A08C7E', letterSpacing: '.18em', opacity: kn }}>PARA</div>
        <div style={{ ...F(34, 700), color: C.navy, marginTop: 4, opacity: kn, transform: `translateY(${(1 - kn) * 12}px)` }}>Marina Alcântara</div>
        <div style={{ ...F(23, 600), color: '#4A5568', marginTop: 10, lineHeight: 1.4, opacity: ka, transform: `translateY(${(1 - ka) * 12}px)` }}>Rua Exemplo, 123 · Apto 45<br />Itaim Bibi · São Paulo · SP · CEP 04500-000</div>
        {ks > 0 && <div style={{ position: 'absolute', right: 30, bottom: 28, padding: '10px 18px', border: `4px solid ${C.coralD}`, borderRadius: 10, ...F(22, 700), color: C.coralD, letterSpacing: '.08em', opacity: clamp(ks * 3), transform: `rotate(8deg) scale(${lerp(1.8, 1, eo5(ks))})` }}>DEIXAR NA PORTARIA</div>}</div>
      <div style={{ position: 'absolute', left: 1000, top: 800, width: 820 }}><DLine t={t} t0={K.s12nome} text="Nome e endereço completo no cartão" /><DLine t={t} t0={K.s12port} text="Muitas vezes o pedido fica na portaria" icon="info" /></div></Phase>
    <Phase t={t} a={pC[0]} b={pC[1]}><PTitle t={t} a={pC[0]} b={pC[1]} text="Retirada na loja" />
      <div style={{ position: 'absolute', left: 1010, top: 338, width: 640, height: 300, borderRadius: 20, background: '#fff', overflow: 'hidden', boxShadow: '0 40px 80px rgba(0,0,0,.4)', transform: `rotate(1.5deg) translateY(${(1 - eo5(pr(t, pC[0], .8))) * 60}px)` }}>
        <div style={{ height: 70, background: C.coral, display: 'flex', alignItems: 'center', padding: '0 30px', ...F(22, 700), color: '#fff', letterSpacing: '.14em' }}>SEPARADO PARA RETIRADA<span style={{ marginLeft: 'auto', width: 26, height: 26, borderRadius: 13, background: C.night, opacity: .85 }} /></div>
        <div style={{ padding: '24px 30px' }}><div style={{ ...F(34, 700), color: C.navy }}>Marina Alcântara</div>
          <div style={{ ...F(23, 600), color: '#4A5568', marginTop: 12 }}>Travesseiro Zissou Cloud · 1 un.</div>
          <div style={{ ...F(23, 600), color: '#4A5568', marginTop: 8 }}>Retirada: Loja Itaim Bibi</div></div>
        <div style={{ position: 'absolute', right: 28, bottom: 26, width: 64, height: 64, borderRadius: 32, background: ui.green, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backO(pr(t, K.s12dei, .5))})` }}><svg width="34" height="34" viewBox="0 0 14 14"><path d="M3.2 7.3l2.4 2.4 5.2-5.3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></div></div>
      <div style={{ position: 'absolute', left: 1000, top: 676, width: 860, opacity: kd }}><DLine t={t} t0={K.s12dei} text="Deixe separado assim que o cliente pagar" />
        <DLine t={t} t0={K.s12out} text="Ninguém vende o mesmo item por engano" icon="x" strong /><DLine t={t} t0={K.s12falt} text="Sem falta de estoque na retirada" /></div></Phase>
  </>; };
// ícone 3D branco acetinado e caixas de entrega da abertura
function Env() { const { gl, scene } = useThree(); useMemo(() => { gl.localClippingEnabled = true; const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .55; }, [gl, scene]); return null; }
function buildModels(shape, logoTex) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, sheen: .8, sheenRoughness: .5, sheenColor: '#cfdaf2', transparent: true });
  const s = new THREE.Shape(shape.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .13, bevelSize: .11, bevelSegments: 14, curveSegments: 32 }); g.center();
  const icon = new THREE.Group(); icon.add(new THREE.Mesh(g, mat)); icon.userData.w = 1.667 + .22;
  const boxes = [['#EADBC8', '#E4796F'], ['#E4796F', '#FFFFFF'], ['#5A7196', '#EADBC8']].map(([body, tape]) => {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new RoundedBoxGeometry(1.1, .76, .86, 5, .07), new THREE.MeshPhysicalMaterial({ color: body, roughness: .55, clearcoat: .25, clearcoatRoughness: .5, sheen: .4 })));
    const tm = new THREE.MeshPhysicalMaterial({ color: tape, roughness: .3, clearcoat: .8, clearcoatRoughness: .2 });
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(1.118, .02, .2), tm); t1.position.y = .385; grp.add(t1);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(.02, .4, .2), tm); t2.position.set(.556, .2, 0); grp.add(t2);
    const t3 = t2.clone(); t3.position.x = -.556; grp.add(t3);
    return grp; });
  const rnd = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
  const paper = c => new THREE.MeshStandardMaterial({ color: c, roughness: .9, metalness: 0, envMapIntensity: .3 });
  const puff = (r, sd) => { const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + .32 * Math.sin(v.x * 9 / r * .3 + sd) * Math.sin(v.y * 11 / r * .3 + sd * 2) * Math.sin(v.z * 7 / r * .3 + sd * 3) + .07 * Math.sin((v.x * 23 + v.y * 19) / r * .3 + sd); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g; };
  const makeBag = (w, h, d, body, logo, n0) => { const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, .02), paper(body)));
    if (logo) { const lw = w * .62; const pl = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw * 454 / 1486), new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, color: '#F4ECE9', roughness: .8 })); pl.position.set(0, -h * .06, d / 2 + .004); g.add(pl);
      const hm = new THREE.MeshPhysicalMaterial({ color: '#EC8C7E', roughness: .55, sheen: .6 });
      [d / 2 - .02, -d / 2 + .02].forEach(z => { const hd = new THREE.Mesh(new THREE.TorusGeometry(w * .19, .028, 12, 48, Math.PI), hm); hd.position.set(0, h / 2 - .03, z); hd.scale.y = 1.35; g.add(hd); }); }
    const tm = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .95, emissive: '#262626', envMapIntensity: .6 });
    [-.3, .02, .32].forEach((fx, i) => { const r = w * (.2 + .05 * rnd(n0 + i)); const sh = new THREE.Mesh(puff(r, n0 + i * 1.7), tm);
      sh.position.set(fx * w, h / 2 + r * (.15 + .25 * rnd(n0 + i + 9)), (rnd(n0 + i + 40) - .5) * d * .3); sh.scale.set(.95, 1.15, d / (2 * r) * .9); sh.rotation.set(rnd(n0 + i + 60), rnd(n0 + i + 80) * 3, rnd(n0 + i + 100)); g.add(sh); });
    return g; };
  const bag = makeBag(1.7, 1.5, .6, '#1D2846', true, 1); bag.userData.w = 1.9;
  const pair = new THREE.Group(); const b1 = makeBag(1.7, 1.5, .6, '#1D2846', true, 11), b2 = makeBag(1.2, 1.78, .52, '#E26E3F', false, 31), b3 = makeBag(1.5, 1.4, .55, '#1D2846', false, 51);
  b1.position.set(.42, -.08, .45); b1.rotation.y = -.22; b2.position.set(-.62, .06, -.25); b2.rotation.y = .3; b3.position.set(-1.25, -.1, -.9); b3.rotation.y = .5;
  pair.add(b3, b2, b1); pair.userData.w = 3.4;
  const sw = new THREE.Group(); sw.add(new THREE.Mesh(new RoundedBoxGeometry(2.3, .95, .5, 8, .46), mat.clone()));
  const knob = new THREE.Mesh(new RoundedBoxGeometry(1.0, .74, .56, 8, .36), new THREE.MeshPhysicalMaterial({ color: '#B4573F', roughness: .35, clearcoat: .7, clearcoatRoughness: .25 })); knob.position.z = .06; sw.add(knob);
  sw.children[0].material.transparent = false; sw.userData = { w: 2.4, anim: p => { knob.position.x = lerp(-.56, .56, p); } };
  const cardG = new THREE.Group(); cardG.add(new THREE.Mesh(new RoundedBoxGeometry(2.0, 1.26, .07, 4, .03), new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .4, clearcoat: .5, clearcoatRoughness: .3, sheen: .6, sheenColor: '#cfdaf2' })));
  const chip = new THREE.Mesh(new RoundedBoxGeometry(.34, .26, .09, 2, .02), new THREE.MeshPhysicalMaterial({ color: '#E8C7A0', metalness: .7, roughness: .3 })); chip.position.set(-.6, .12, 0); cardG.add(chip);
  const band = new THREE.Mesh(new THREE.BoxGeometry(.8, .09, .08), new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .4 })); band.position.set(-.5, -.36, 0); cardG.add(band);
  const coinM = new THREE.MeshPhysicalMaterial({ color: '#EBCB9F', metalness: .75, roughness: .28, clearcoat: .4 });
  const coins = [0, 1].map(i => { const cn = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .1, 48), coinM); cn.rotation.x = Math.PI / 2 - .35; cn.position.set(.95 - i * .18, -.55 + i * .2, .4 + i * .14); cardG.add(cn); return cn; });
  cardG.userData = { w: 2.6, anim: p => { coins.forEach((cn, i) => { cn.rotation.z = p * Math.PI * 2 * (i ? -1 : 1); }); } };
  // Parte 5: impressora térmica com o cupom saindo · Parte 6: selo de liderança com check
  const prn = new THREE.Group(), body = new THREE.Group(); prn.add(body);
  body.add(new THREE.Mesh(new RoundedBoxGeometry(1.9, .78, 1.15, 6, .16), new THREE.MeshPhysicalMaterial({ color: '#1D2846', roughness: .45, clearcoat: .5, clearcoatRoughness: .3 })));
  const slot = new THREE.Mesh(new THREE.BoxGeometry(1.3, .05, .1), new THREE.MeshStandardMaterial({ color: '#0B0F18', roughness: .8 })); slot.position.set(0, .39, .12); body.add(slot);
  const led = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .04, 24), new THREE.MeshStandardMaterial({ color: C.coral, emissive: C.coral, emissiveIntensity: .8 })); led.rotation.x = Math.PI / 2; led.position.set(.7, .05, .58); body.add(led);
  const paperG = new THREE.Group(); const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.7, .012), new THREE.MeshStandardMaterial({ color: '#FBFBF8', roughness: .85, emissive: '#2a2a2a' })); paperG.add(sheet);
  const inkM = new THREE.MeshStandardMaterial({ color: '#2A2F3A', roughness: .9 });
  [[.62, .5], [.38, .7], [.2, .55], [.02, .8], [-.14, .8], [-.32, .45]].forEach(([y, w]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(w, .045, .004), inkM); l.position.set(0, y, .009); paperG.add(l); });
  const qr = new THREE.Mesh(new THREE.BoxGeometry(.34, .34, .004), inkM); qr.position.set(0, -.6, .009); paperG.add(qr);
  paperG.position.set(0, -.4, .12); body.add(paperG); body.position.y = -.55;
  const clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); sheet.material.clippingPlanes = [clip]; inkM.clippingPlanes = [clip];
  prn.userData = { w: 2.3, anim: p => { paperG.position.y = lerp(-.45, .95, p); const wp = new THREE.Vector3(); body.getWorldPosition(wp); clip.constant = -(wp.y + .39 * prn.scale.y); } };
  const badge = new THREE.Group(); badge.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .26, 64), new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .35, clearcoat: .8, clearcoatRoughness: .2 })));
  badge.children[0].rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.06, .07, 16, 96), new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .4, clearcoat: .5 })); badge.add(ring);
  const ck = new THREE.Shape([[-.46, .02], [-.3, .18], [-.12, 0], [.34, .46], [.5, .3], [-.12, -.32]].map(([x, y]) => new THREE.Vector2(x, y)));
  const ckm = new THREE.Mesh(new THREE.ExtrudeGeometry(ck, { depth: .12, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 4 }), mat.clone()); ckm.material.transparent = false; ckm.position.z = .12; badge.add(ckm);
  badge.userData = { w: 2.3, anim: p => { ckm.scale.setScalar(.2 + .8 * backO(p)); } };
  // Parte 5 (entrega futura): calendário com a faixa coral de contato e o dia da entrega em azul
  const calG = new THREE.Group();
  calG.add(new THREE.Mesh(new RoundedBoxGeometry(2.0, 2.0, .2, 6, .08), new THREE.MeshPhysicalMaterial({ color: '#F1F3F7', roughness: .4, clearcoat: .5, clearcoatRoughness: .3, sheen: .6, sheenColor: '#cfdaf2' })));
  const top = new THREE.Mesh(new RoundedBoxGeometry(2.02, .52, .26, 6, .1), new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .35, clearcoat: .8, clearcoatRoughness: .2 })); top.position.y = .76; calG.add(top);
  const rgM = new THREE.MeshPhysicalMaterial({ color: '#1D2846', roughness: .35, metalness: .3, clearcoat: .6 });
  [-.5, .5].forEach(x => { const rg = new THREE.Mesh(new THREE.TorusGeometry(.13, .04, 12, 32), rgM); rg.rotation.y = Math.PI / 2; rg.position.set(x, 1.04, 0); calG.add(rg); });
  const tileM = new THREE.MeshStandardMaterial({ color: '#D9E0EC', roughness: .6 }), hiC = new THREE.MeshPhysicalMaterial({ color: C.coral, roughness: .35, clearcoat: .7 }), hiB = new THREE.MeshPhysicalMaterial({ color: '#4E6FB0', roughness: .35, clearcoat: .7 });
  const tg = new RoundedBoxGeometry(.28, .21, .05, 2, .02), hiT = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const x = -.78 + c * .39, y = .24 - r * .31; const tl = new THREE.Mesh(tg, tileM); tl.position.set(x, y, .12); calG.add(tl);
    const hi = r === 2 && c < 4 ? hiC : r === 3 && c === 3 ? hiB : null; if (hi) { const h = new THREE.Mesh(new RoundedBoxGeometry(.31, .24, .08, 2, .03), hi); h.position.set(x, y, .15); calG.add(h); hiT.push(h); } }
  calG.userData = { w: 2.3, anim: p => { hiT.forEach((h, i) => { h.scale.setScalar(Math.max(.001, backO(clamp(p * 1.6 - i * .15)))); }); } };
  return { icon, boxes, objs: [null, sw, cardG, bag, prn, badge, calG], pair };
}
function iconState(t) {
  if (t < CH[0].b - 1.05) { const k = eo5(pr(t, .3, 2.6)), upk = eio(pr(t, 1.2, 1.4)), ch = eio(pr(t, 4.0, 1.0));
    return { x: 960, y: lerp(540 - 220 * upk, 330, ch), z: 0, w: lerp(lerp(360, 210, upk), 200, ch), ry: -.6 * (1 - k) + Math.sin(t * .5) * .1, rx: .1, op: clamp(pr(t, .2, .6)), key: eo(pr(t, .2, 2.8)) }; }
  for (const c of CH) {
    if (c !== CH[0] && t >= c.a + .2 && t < c.b - 1.05) { if (t < c.b - 1.32) return { x: 960, y: 330, z: 0, w: 0, ry: 0, rx: .1, op: 0, key: eo5(pr(t, c.a + .2, .8)) }; const k = backO(pr(t, c.b - 1.32, .27)); return { x: 960, y: 330, z: 0, w: 200 * clamp(k, 0, 1.2), ry: (1 - clamp(k)) * 2.5, rx: .1, op: clamp(pr(t, c.b - 1.32, .08)), key: 1 }; }
    if (t >= c.b - 1.05 && t < c.b - .5) { const p = pr(t, c.b - 1.05, .55), e = eio(p); return { x: 960, y: lerp(330, 540, e), z: 0, w: lerp(200, 300, e), ry: Math.PI * 2 * e, rx: .1 * (1 - e), op: 1, key: 1, still: 1 }; }
  }
  if (t >= WEND + .2) { const k = eo5(pr(t, WEND + .2, .9)), e = eio(pr(t, TEND, 1.2));
    const hide = env(t, LS.s12 - 1.0, LS.s13 - .2, .5, .6); return { x: 960, y: lerp(178, 400, e), z: -4 * (1 - k), w: lerp(140, 190, e) * (1 - .6 * hide), ry: (1 - k) * -1.2 + Math.sin(t * .6) * .1 + hide * 2, rx: .1, op: k * (1 - hide), key: 1 }; }
  return null;
}
function objState(t) { for (let i = 1; i < CH.length; i++) { const c = CH[i]; if (t >= c.a + .15 && t < c.b - 1.05) { const ki = eo5(pr(t, c.a + .15, .9)), ko = eio(pr(t, c.b - 1.42, .3));
    return { i, x: 960, y: 330 + 40 * (1 - ki), z: -3 * (1 - ki), w: 300 * (.4 + .6 * ki) * (1 - ko), ry: (1 - ki) * -1.4 + ko * 3 + Math.sin(t * .7) * .22, rx: .22 + Math.sin(t * .5) * .05, p: eio(pr(t, c.a + 1.0, .7)), op: ki * (1 - ko) }; } } return null; }
function pairState(t) { const A = LS.s12 - .6, B = LS.s13 - .3; if (t < A || t > B) return null; const k = eo5(pr(t, A, 1.2)), ko = eio(pr(t, B - .6, .6));
  return { x: 560 - 60 * ko, y: 600 + 60 * (1 - k), z: -2 * (1 - k), w: 640 * (.75 + .25 * k) * (1 - .5 * ko), ry: -.5 * (1 - k) + Math.sin(t * .35) * .2 + .05, rx: .12, op: k * (1 - ko) }; }
function Scene3D({ t, m }) {
  const s = iconState(t), icon = m.icon;
  if (!s || s.op < .02) icon.visible = false;
  else { icon.visible = true; icon.position.set(wx(s.x), wy(s.y + (s.still ? 0 : Math.sin(t * 1.1) * 4)), s.z); icon.rotation.set(s.rx, s.ry, 0); icon.scale.setScalar(s.w * U / icon.userData.w); icon.children[0].material.opacity = s.op; }
  [[-700, .9, -2, .85], [700, 1.4, 1.0, 1.05], [-930, 2.0, -5.5, .8]].forEach(([x0, t0, z, sp], i) => { const c = m.boxes[i], p = (t - t0) / 3.6;
    if (t > 4.6 || p < 0 || p > 1) { c.visible = false; return; } c.visible = true;
    c.position.set(wx(960 + x0 + Math.sin(p * 3 + i) * 40), wy(1260 - p * 1500 * sp), z); c.rotation.set(.5 + p * 1.6 * (i % 2 ? 1 : -1), .6 + p * 1.2, .2 + p * 1.1 * (i ? -1 : 1)); c.scale.setScalar(1.05); });
  const os = objState(t);
  m.objs.forEach((o, i) => { if (!o) return; if (!os || os.i !== i || os.w < 2) { o.visible = false; return; } o.visible = true;
    o.position.set(wx(os.x), wy(os.y + Math.sin(t * 1.1) * 5), os.z); o.rotation.set(os.rx, os.ry, 0); o.scale.setScalar(os.w * U / o.userData.w); o.userData.anim && o.userData.anim(os.p); });
  const ps = pairState(t), pa = m.pair; if (!ps || ps.op < .01) pa.visible = false;
  else { pa.visible = true; pa.position.set(wx(ps.x), wy(ps.y + Math.sin(t * .9) * 6), ps.z); pa.rotation.set(ps.rx, ps.ry, 0); pa.scale.setScalar(ps.w * U / pa.userData.w); }
  const k = s ? s.key : (os || ps ? 1 : 1), kx = -6 + 9 * k;
  return (<><Env /><ambientLight intensity={.12 + .1 * k} /><directionalLight position={[kx, 4, 7]} intensity={2.6 * k} /><directionalLight position={[-7, 3, -6]} intensity={3.2 * k} color={C.blueB} /><directionalLight position={[7, -3, -5]} intensity={1.6 * k} color="#B9C8EA" />
    <primitive object={icon} />{m.boxes.map((c, i) => <primitive key={i} object={c} />)}
    {m.objs.map((o, i) => o && <primitive key={'o' + i} object={o} />)}<primitive object={m.pair} /></>);
}
const Flare = ({ y = 540, k }) => k < .01 ? null : <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
  <div style={{ position: 'absolute', left: 0, width: 1920, top: y - 3, height: 6, background: 'linear-gradient(90deg, rgba(120,160,255,0), rgba(150,185,255,.95) 50%, rgba(120,160,255,0))', filter: 'blur(1.5px)', opacity: k, transform: `scaleX(${.3 + .7 * k})` }} />
  <div style={{ position: 'absolute', left: 960 - 260, top: y - 260, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(230,238,255,.85), rgba(140,175,255,.22) 40%, rgba(0,0,0,0))', opacity: k * .7 }} /></AbsoluteFill>;
const DarkWorld = ({ t, m, style }) => { const logoK = eo5(pr(t, TEND + .5, 1.3)), sweep = -30 + 160 * eio(pr(t, TEND + .8, 1.5));
  return <AbsoluteFill style={{ background: C.night, overflow: 'hidden', ...style }}>
    <Aurora t={t} />
    <div style={{ position: 'absolute', left: 260, top: -160, width: 1400, height: 1400, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(180,200,240,.26), rgba(0,0,0,0))', opacity: eo(pr(t, 0, 1.6)) * (1 - pr(t, 4.0, .6)), transform: `scale(${.2 + .8 * eo(pr(t, 0, 2.5))})` }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.42) 100%)' }} />
    <AbsoluteFill><ThreeCanvas width={1920} height={1080} flat camera={{ fov: 30, position: [0, 0, 10], near: .1, far: 200 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}><Scene3D t={t} m={m} /></ThreeCanvas></AbsoluteFill>
    <DarkTexts t={t} />
    {t > TEND + .4 && <div style={{ position: 'absolute', left: 960 - 300, top: 560 + 26 * (1 - logoK), width: 600, height: 183, opacity: logoK, filter: `blur(${(1 - logoK) * 8}px)` }}>
      <Img src={staticFile('logo.png')} style={{ width: 600, height: 183 }} />
      <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo.png')})`, WebkitMaskSize: '100% 100%', background: `linear-gradient(105deg, rgba(255,255,255,0) ${sweep - 12}%, rgba(190,210,255,.95) ${sweep}%, rgba(255,255,255,0) ${sweep + 12}%)` }} /></div>}
  </AbsoluteFill>; };

// ---------- máscara no formato do ícone ----------
function iconSvg(shape) { const xs = shape.pts.map(p => p[0]), ys = shape.pts.map(p => p[1]); const x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys);
  const d = 'M' + shape.pts.map(p => `${((p[0] - x0) * 1000).toFixed(1)} ${((y1 - p[1]) * 1000).toFixed(1)}`).join(' L') + ' Z', vb = `0 0 ${(w * 1000).toFixed(0)} ${(h * 1000).toFixed(0)}`;
  return { d, vb, ar: h / w, url: `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}'><path d='${d}' fill='white'/></svg>`)}")` }; }
const maskStyle = (w) => ({ WebkitMaskImage: ICON_PATH.url, WebkitMaskSize: `${w}px ${w * ICON_PATH.ar}px`, WebkitMaskPosition: `${960 - w / 2}px ${540 - w * ICON_PATH.ar / 2}px`, WebkitMaskRepeat: 'no-repeat' });

export const Filme = ({ mudo = false }) => {
  const frame = useCurrentFrame(), t = frame / 30;
  const [m, setM] = useState(null); const [h] = useState(() => delayRender('fontes e 3D'));
  useEffect(() => { (async () => {
    const f1 = new FontFace('Zona', `url(${staticFile('ZonaPro-Bold.woff2')})`, { weight: '700' }), f2 = new FontFace('Zona', `url(${staticFile('ZonaPro-SemiBold.woff2')})`, { weight: '600' });
    document.fonts.add(await f1.load()); document.fonts.add(await f2.load());
    const shp = await (await fetch(staticFile('icon_shape.json'))).json(); ICON_PATH = iconSvg(shp); const tex = await new THREE.TextureLoader().loadAsync(staticFile('logo.png')); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; setM(buildModels(shp, tex)); continueRender(h);
  })(); }, [h]);
  if (!m) return null;
  const wd = worldAt(t);
  const World = ({ name, style }) => name === 'dark' ? <DarkWorld t={t} m={m} style={style} /> : <LightWorld t={t} />;
  let over = null;
  if (wd.over) { const pm = wd.pm, W = wd.tr.k === 'win' ? 265 * Math.pow(36, pm * pm * (3 - 2 * pm) * .55 + pm * .45) : 26 * Math.pow(400, pm * pm * (3 - 2 * pm) * .6 + pm * .4);
    over = <>
      <AbsoluteFill style={{ ...maskStyle(W * 1.07), background: wd.tr.k === 'win' ? 'linear-gradient(180deg, #FFFFFF, #B9CCF5)' : `linear-gradient(180deg, ${C.coral}, #F3B2A9)`, filter: 'blur(5px)', opacity: 1 - pm }} />
      <AbsoluteFill style={maskStyle(W)}><World name={wd.over} /></AbsoluteFill></>; }
  const flash = (t0, w = .1) => Math.exp(-Math.pow((t - t0) / w, 2));
  const fl = Math.max(0, ...TR.filter(x => x.k === 'win').map(x => flash(x.tm + .02, .12)));
  return <AbsoluteFill style={{ background: C.night }}>
    <World name={wd.base} />
    {over}
    <Flare k={fl * .8} />
    <Flare y={651} k={flash(TEND + 1.3, .35) * .5} />
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: .04, overflow: 'hidden' }}>
      <Img src={staticFile(`fx/grain_${frame % 4}.png`)} style={{ position: 'absolute', left: -((frame * 37) % 60), top: -((frame * 53) % 60), width: 1980, height: 1140 }} /></AbsoluteFill>
    {!mudo && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const FilmeMudo = () => <Filme mudo />;
