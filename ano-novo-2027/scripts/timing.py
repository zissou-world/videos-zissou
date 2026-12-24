"""Linha do tempo do filme "De novo": planos (clipes e fotos) e o início de cada fala.
Falas sincronizadas: o tempo da fala vem do próprio clipe (audio/offsets.json, medido por scripts/lag.py).
Uso: python3 scripts/timing.py -> src/timing.json"""
import json, os
OFF = json.load(open('audio/offsets.json')) if os.path.exists('audio/offsets.json') else {}
DUR = {k[:-5]: round(json.load(open(f'audio/vo/{k}'))['character_end_times_seconds'][-1], 3) for k in os.listdir('audio/vo') if k.endswith('.json')}
# plano: (id, fonte, início, fim, trecho inicial do clipe, velocidade, zoom inicial, zoom final, segundos congelado no 1º quadro)
SH = [
 ('A1', 'A1', 0.0, 4.8, .2, .92, 1.03, 1.09, 0),
 ('A2', 'img:A2', 4.8, 7.0, 0, 1, 1.0, 1.08, 0),
 ('A3', 'A3', 7.0, 10.15, 0, 1, 1.02, 1.06, 0),
 ('A4', 'A4', 10.15, 14.6, .55, 1, 1.02, 1.07, 0),
 ('A5', 'A5', 14.6, 20.6, 0, .85, 1.0, 1.06, 0),
 ('A2b', 'img:A2', 20.6, 25.4, 0, 1, 1.08, 1.22, 0),
 ('B1', 'B1', 28.3, 33.8, 0, .72, 1.02, 1.08, 0),
 ('B2', 'B2', 33.8, 37.0, 0, 1, 1.02, 1.06, 0),
 ('B3', 'B3', 37.0, 48.0, 0, 1, 1.0, 1.12, 0),
 ('B4', 'B4', 48.0, 52.2, 0, .95, 1.02, 1.08, 0),
 ('C2', 'C2', 52.2, 56.2, 0, 1, 1.02, 1.07, 0),
 ('E3', 'E3', 56.2, 59.6, 0, 1, 1.02, 1.07, 0),
 ('C1', 'img:C1', 59.6, 63.6, 0, 1, 1.04, 1.12, 0),
 ('B1b', 'B1', 63.6, 68.0, .2, .85, 1.1, 1.04, 0),
 ('C3', 'C3', 68.0, 72.4, 0, 1, 1.02, 1.08, 0),
 ('C4', 'C4', 72.4, 76.4, 0, 1, 1.02, 1.06, 0),
 ('C5', 'C5', 76.4, 80.6, 0, .9, 1.02, 1.08, 0),
 ('D1a', 'D1a', 80.6, 85.4, 0, 1, 1.02, 1.07, 0),
 ('D2', 'D2', 85.4, 88.8, 0, 1, 1.02, 1.06, 0),
 ('D1b', 'D1b', 88.8, 93.6, .2, 1, 1.05, 1.1, 0),
 ('D3', 'D3', 93.6, 96.4, 0, 1, 1.02, 1.07, 0),
 ('D4', 'D4', 96.4, 100.4, 0, .92, 1.02, 1.1, 0),
 ('E1', 'E1', 100.4, 104.6, 0, .95, 1.02, 1.07, 0),
 ('C5b', 'C5', 104.6, 108.2, 1.3, .9, 1.1, 1.04, 0),
 ('B1c', 'B1', 108.2, 111.6, .4, 1, 1.12, 1.18, 0),
 ('D4b', 'D4', 111.6, 114.8, 1.6, .9, 1.12, 1.06, 0),
 ('D2b', 'D2', 114.8, 117.9, 1.0, .85, 1.06, 1.0, 0),
 ('E1b', 'E1', 117.9, 121.6, .8, .8, 1.06, 1.0, 0),
 ('G1', 'G1', 121.6, 125.2, 0, .9, 1.02, 1.1, 0),
 ('DR', 'img:drawing', 125.2, 130.6, 0, 1, 1.0, 1.3, 0),
 ('E2', 'E2', 130.6, 134.4, 0, .9, 1.1, 1.16, 0),
 ('F1', 'img:F1', 134.4, 137.6, 0, 1, 1.0, 1.06, 0),
 ('F2', 'F2', 137.6, 140.6, 0, 1, 1.02, 1.07, 0),
 ('F4', 'F4', 140.6, 143.4, 1.2, 1, 1.02, 1.06, 0),
 ('F3', 'F3', 143.4, 147.6, 0, .88, 1.0, 1.08, 0),
]
S = {s[0]: s for s in SH}
def sync(shot, vo, ref_off):            # fala no tempo exato em que o clipe a pronuncia
    _, _, a, b, fr, rate, *_ , hold = S[shot]; o = OFF.get(vo, ref_off); return round(a + hold + (o - fr) / rate, 3)
LS = {
 'd01': sync('A3', 'd01', .4), 'd02': sync('A4', 'd02', .5), 'd03': 14.9, 'n1': 17.7,
 'd04': sync('B2', 'd04', .4), 'd05': sync('B3', 'd05', .3), 'n2': 48.3, 'n3': 58.1,
 'd06': sync('C3', 'd06', .5), 'd07': sync('C4', 'd07', .3), 'd08': sync('C4', 'd08', 1.4),
 'd09': sync('D1a', 'd09', .4), 'd10k': sync('D2', 'd10k', .4), 'd11': sync('D1b', 'd11', .4), 'd12k': 93.75,
 'n4': 100.9, 'n5': 118.3, 'n6': 130.2, 'd13': 138.4, 'd14': sync('F4', 'd14', .6), 'n7': 147.2, 'n8': 156.2,
}
DUR['d10k'] = DUR['d10']; DUR['d12k'] = DUR['d12']
ks = sorted(LS, key=LS.get)
for a, b in zip(ks, ks[1:]):
    if LS[a] + DUR[a] > LS[b] - .1: print('SOBREPOSIÇÃO', a, b, round(LS[a] + DUR[a], 2), LS[b])
D = 163.0
# legendas: frases curtas, com o texto como deve aparecer na tela
import re
SUB = [('dois mil e vinte e sete', '2027'), ('dois mil e vinte e seis', '2026'), ('Dois mil e vinte e seis', '2026'), ('Pra 2027', 'Pra 2027'), ('Ziçu', 'Zissou')]
def words(k):
    d = json.load(open(f'audio/vo/{k[:3]}.json')); tx = d['text']; st, en = d['character_start_times_seconds'], d['character_end_times_seconds']
    out, i, tag = [], 0, False
    for w in tx.split():
        j = tx.index(w, i); i = j + len(w)
        if w.startswith('['): tag = True
        if tag:
            if w.endswith(']'): tag = False
            continue
        out.append((w, LS[k] + st[j], LS[k] + en[j + len(w) - 1]))
    return out
def disp(t):
    for a, b in SUB: t = t.replace(a, b)
    return t
CAPS = []
SP = json.load(open('audio/spans.json')) if os.path.exists('audio/spans.json') else {}
SYNC = {'d01': 'A3', 'd02': 'A4', 'd04': 'B2', 'd05': 'B3', 'd06': 'C3', 'd07': 'C4', 'd08': 'C4', 'd09': 'D1a', 'd10k': 'D2', 'd11': 'D1b', 'd14': 'F4'}
def cwords(k):
    sh = SYNC[k]; _, _, a, b, fr, rate, *_ = S[sh]; ws = SP[sh]['words']
    if k == 'd07': ws = ws[:1]
    if k == 'd08': ws = ws[1:]
    return [(w, a + (s0 - fr) / rate, a + (s1 - fr) / rate) for w, s0, s1 in ws]
for k in sorted(LS, key=LS.get):
    if k in ('n7', 'n8'): continue
    ch = []
    for w, a, b in (cwords(k) if k in SYNC and SP else words(k)):
        ch.append((w, a, b)); txt = disp(' '.join(x[0] for x in ch))
        if re.search(r'[.?!]["”]?$|\.\.\.$', w) or (w.endswith(',') and len(txt) > 30) or len(txt) > 66:
            CAPS.append([k, ch[0][1], ch[-1][2], txt]); ch = []
    if ch: CAPS.append([k, ch[0][1], ch[-1][2], ' '.join(x[0] for x in ch)])
for c in CAPS:
    t = c[3].replace('...', '…'); t = re.sub(r'"([^"]*)"', r'“\1”', t); t = re.sub(r'"(\S)', r'“\1', t).replace('"', '”')
    for a, b in SUB: t = t.replace(a, b)
    c[3] = t.strip()
for i, c in enumerate(CAPS):
    nxt = CAPS[i + 1][1] if i + 1 < len(CAPS) else 1e9
    c[1] = round(c[1] - .12, 2); c[2] = round(min(c[2] + .55, nxt - .14), 2)
W7 = {w.strip('.,').lower(): a for w, a, b in words('n7')}; W8 = words('n8')
VW = {'y2027': [['2027.', W7['dois']]],
      'rec': [['Vamos', W7['gente'] - .1], ['quebrar', W7['quebrar']], ['todos', W7['todos']], ['os', W7['os']], ['recordes.', W7['recordes']]],
      'hist': [['E', W7['e'] if False else W7['fazer'] - .2], ['fazer', W7['fazer']], ['história', W7['história']], ['juntos.', W7['juntos']]],
      'feliz': [[w, a] for w, a, b in W8[:3]], 'carinho': [[w, a] for w, a, b in W8[3:5]]}
TT = {'FELIZ': round(W8[0][1] - .25, 2), 'LOGO': round(W8[5][1] - .1, 2)}
json.dump({'VW': VW, 'T': TT, 'LS': LS, 'DUR': {k: DUR[k] for k in LS}, 'SH': SH, 'D': D, 'CAPS': CAPS, 'OFF': OFF}, open('src/timing.json', 'w'), indent=1)
print('ok', D, len(SH), 'planos')
