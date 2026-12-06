"""Nosso Padrão: monta a linha do tempo dos diálogos, os planos (aberto/close), src/np.json e as trilhas para o HeyGen.
Uso: python3 scripts/np.py"""
import json, subprocess, os
import numpy as np
FPS, SR = 30, 44100
A = 'audio/np'
# (id, quem, plano, pausa antes)
SEQ = [('m1', 'M', 'C', .6), ('l1', 'L', 'W', 1.75, .15), ('m2', 'M', 'W', .35), ('l2', 'L', 'W', .3), ('m3', 'M', 'W', .25),
       ('l3', 'L', 'W', 1.0), ('m4', 'M', 'W', .45), ('l4', 'L', 'W', .3), ('m5', 'M', 'C', .2),
       ('l5', 'L', 'W', 1.5), ('m6', 'M', 'W', .25),
       ('l6', 'L', 'W', 1.5), ('m7', 'M', 'C', .4), ('l7', 'L', 'W', 1.0, .12), ('j', 'J', 'W', .12),
       ('m8', 'M', 'C', 1.5), ('l8', 'L', 'W', .45)]
TAIL = 6.5  # cartela final
INTRO = 2.0  # abertura com gancho: plano aberto, o Little Blue chega aos pulinhos antes do "Olá, time!"
INTRO_V1 = (107.0, 109.0)  # trecho do take aberto (v1) com o Marcio sorrindo para a cama, sem falar
# Ritmo (v2, mais dinâmico): voz do Marcio 10% mais rápida, Little Blue 6%, pausas encurtadas.
# Os takes do HeyGen não são refeitos: scripts/np_retake.py os reamostra pelo mapa 'retime' (lábios seguem a voz).
SPEED = {'M': 1.10, 'L': 1.06, 'J': 1.08}
GAP_K, GAP_MIN = .6, .1
GAP_KEEP = {'l7'}                 # pausa com coreografia fica como está
GAP_CARD = {'m1': INTRO + .35, 'l1': .45, 'l5': 1.15, 'l6': 1.15, 'm8': 1.2}  # pausas das cartelas: tempo de leitura
JL = 1.5 / SPEED['J']  # duração-alvo da fala em coro
def load(k):
    al = json.load(open(f'{A}/{k}.json')); return al
def wav(path, tempo=1.0):
    af = f'atempo={tempo}' if tempo != 1 else 'anull'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
lines, T = [], 0.0
for k, who, shot, gap, *cl in SEQ:
    if k in GAP_CARD: gap = GAP_CARD[k]
    elif k not in GAP_KEEP and k != 'm1': gap = max(GAP_MIN, round(gap * GAP_K, 3))
    T += gap
    if who == 'J':
        parts = []
        for kk, w2 in (('jm', 'M'), ('jl', 'L')):
            al = load(kk); dur = al['character_end_times_seconds'][-1]; tp = dur / JL
            parts.append(dict(id=kk, who=w2, shot=shot, a=round(T, 3), tempo=tp, al=al, dur=JL))
        lines += parts; T += JL
    else:
        al = load(k); sp = SPEED[who]; dur = al['character_end_times_seconds'][-1] / sp
        lines.append(dict(id=k, who=who, shot=shot, a=round(T, 3), tempo=sp, al=al, dur=dur, cl=cl[0] if cl else None)); T += dur
D = round(T + TAIL, 2)
# planos: corta para o novo plano um pouco antes de quem fala
shots, cur = [], None
for i, L in enumerate(lines):
    if L['shot'] != cur:
        gap = L['a'] - (lines[i - 1]['a'] + lines[i - 1]['dur']) if i else L['a']
        cut = 0.0 if not i else round(L['a'] - gap + L['cl'] if L.get('cl') is not None else L['a'] - min(.22, gap * .55), 3)
        if shots: shots[-1]['b'] = cut
        shots.append(dict(shot=L['shot'], a=cut)); cur = L['shot']
shots[-1]['b'] = D
shots[0]['a'] = INTRO; shots.insert(0, dict(shot='W', a=0.0, b=INTRO))
# frases + palavras no formato do Mascote.jsx
phrases, words = [], []
for L in lines:
    al, tp = L['al'], L['tempo']
    CH = al['characters']; ST = [x / tp for x in al['character_start_times_seconds']]; EN = [x / tp for x in al['character_end_times_seconds']]
    L['ph'] = dict(id=L['id'], who=L['who'], shot=L['shot'], t0=L['a'], a=L['a'], b=round(L['a'] + EN[-1], 3), chars=CH, start=[round(x, 4) for x in ST], end=[round(x, 4) for x in EN])
    phrases.append(L['ph'])
    w, ws = '', None
    for c, s, e in zip(CH, ST, EN):
        if c.strip() and ws is None: ws = s
        if c in ' \n' or c == CH[-1] and False:
            if w: words.append(dict(id=L['id'], raw=w, a=round(L['a'] + ws, 3), b=round(L['a'] + pe, 3))); w, ws = '', None
        else: w += c; pe = e
    if w: words.append(dict(id=L['id'], raw=w, a=round(L['a'] + ws, 3), b=round(L['a'] + pe, 3)))
# cortes de reação do Little Blue ('L') no meio dos monólogos do close: voz do Marcio continua, câmera vai para ele
CUTAWAYS = [('m7', 'Se', 'venda'), ('m7', 'especialmente', 'líderes'), ('m8', 'vai', 'produtos'), ('m8', 'constrói', 'excelência')]
def wd(pid, raw): return next(w for w in words if w['id'] == pid and w['raw'].strip('.,!?:…') == raw)
for pid, w0, w1 in CUTAWAYS:
    a, b = round(wd(pid, w0)['a'] - .08, 3), round(wd(pid, w1)['b'] + .22, 3)
    i = next(j for j, s in enumerate(shots) if s['shot'] == 'C' and s['a'] < a and b < s['b'])
    s0 = shots[i]; shots[i:i + 1] = [dict(shot='C', a=s0['a'], b=a), dict(shot='L', a=a, b=b), dict(shot='C', a=b, b=s0['b'])]
# trilhas
N = int(D * SR) + SR
mar, lb = np.zeros(N, np.float32), np.zeros(N, np.float32)
for L in lines:
    x = wav(f"{A}/{L['id']}.mp3", L['tempo']); i = int(L['a'] * SR)
    (mar if L['who'] == 'M' else lb)[i:i + len(x)] += x[:N - i]
def env_of(x, a, n):
    out = []
    for f in range(n):
        s = x[int((a + f / FPS) * SR):int((a + (f + 1) / FPS) * SR)]
        out.append(float(np.sqrt(np.mean(s ** 2))) if len(s) else 0.0)
    return out
for L in lines:
    src = mar if L['who'] == 'M' else lb
    e = env_of(src, L['a'], int((L['dur'] + 1) * FPS)); m = max(e) or 1
    L['ph']['env'] = [round(v / m, 3) for v in e]
def save(x, path): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', path], input=x.astype(np.float32).tobytes(), check=True)
os.makedirs(f'{A}/out', exist_ok=True)
save(mar, f'{A}/out/marcio_full.wav'); save(lb, f'{A}/out/lb_full.wav'); save(mar + lb, f'{A}/out/voz.wav')
# trilhas HeyGen: concatena os trechos de cada plano (com folga), e guarda o mapa tempo-do-filme -> tempo-do-take
V1 = json.load(open(f'{A}/out/np_v1.json'))
maps = V1['takes']  # takes do HeyGen gerados na linha do tempo v1
OP = {p['id']: p for p in V1['phrases']}
# mapa tempo-novo -> tempo-v1, contínuo por trechos (falas e pausas)
seq = []
for L in lines:
    if L['id'] == 'jl': continue
    seq.append((L['a'], L['ph']['b'], OP[L['id']]['a'], OP[L['id']]['b']))
# abertura: o plano aberto usa um trecho em que o Marcio só observa; o close entra no tempo real antes do "Olá"
m1a = seq[0][0]
retime = [[0.0, INTRO, INTRO_V1[0], INTRO_V1[1]], [INTRO, round(m1a, 4), round(seq[0][2] - (m1a - INTRO), 4), seq[0][2]]]
cuts = [s['a'] for s in shots[2:]]
pn, po = None, None
for na, nb, oa, ob in seq:
    if pn is not None:
        c = [x for x in cuts if pn < x < na]
        if c:  # pausa com corte: cada lado em velocidade real, ancorado na fala vizinha (sem salto nem acelerado)
            x = c[0]; retime.append([round(pn, 4), round(x, 4), round(po, 4), round(po + x - pn, 4)]); retime.append([round(x, 4), round(na, 4), round(oa - (na - x), 4), round(oa, 4)])
        else: retime.append([round(pn, 4), round(na, 4), round(po, 4), round(oa, 4)])
    retime.append([round(na, 4), round(nb, 4), round(oa, 4), round(ob, 4)]); pn, po = nb, ob
retime.append([round(pn, 4), D, round(po, 4), V1['dur']])
PAD = .5
for kind in ():
    segs, chunks, off = [], [], 0.0
    for s in shots:
        if s['shot'] != kind: continue
        a0, b0 = max(0, s['a'] - PAD), min(D, s['b'] + PAD)
        chunks.append(mar[int(a0 * SR):int(b0 * SR)]); segs.append(dict(a=s['a'], b=s['b'], src=round(off + (s['a'] - a0), 3))); off += b0 - a0
    save(np.concatenate(chunks), f'{A}/out/heygen_{kind}.wav'); maps[kind] = segs
    print(kind, 'take', round(off, 2), 's', len(segs), 'trechos')
cues = {f"{L['id']}": L['a'] for L in lines}; cues.update({f"{L['id']}_e": L['ph']['b'] for L in lines})
json.dump(dict(dur=D, phrases=phrases, words=words, shots=shots, takes=maps, retime=retime, cues={k: round(v, 3) for k, v in cues.items()}), open('src/np.json', 'w'), ensure_ascii=False)
print('dur', D)
for s in shots: print(s)
