"""Linha do tempo do filme: posiciona as falas e as pausas; grava src/film.json. Uso: python3 scripts/cues.py"""
import json, unicodedata, re
R = json.load(open('roteiro.json'))['lines']
INTRO = 1.0   # abre direto na cena da caixa; a voz entra logo depois
TEMPO = 1.07  # locução 7% mais rápida (atempo no mix, sem mudar o tom)
TIGHT = .62   # pausas mais curtas: ritmo de trailer
FIXED = {'s27': .9}  # respiro antes do mascote (o pulo dele cai no "Bora")
CHAP = {'s05': (1, 'Chá na varanda'), 's10': (2, 'Tarde no sofá'), 's14': (3, 'Banho sem pressa'), 's18': (4, 'Monte o seu'), 's24': (5, 'Acabamento')}
GAP = {'s02': .55, 's03': .8, 's04': .6, 's05': 1.2, 's07': .6, 's08': .5, 's09': .6, 's10': 1.3, 's12': .6, 's13': .55, 's14': 1.3, 's16': .6, 's17': .7,
       's18': 1.3, 's19': .55, 's20': .5, 's21': .55, 's22': .55, 's23': .6, 's24': 1.2, 's25': .5, 's26': .7, 's27': .7, 's28': .55}
POST = {'s09': .5, 's13': .4, 's17': .4, 's23': .5}
t = INTRO; vo = {}; words = []; chapters = []
for k in R:
    if k != 's01': g = GAP.get(k, .45); t += FIXED[k] if k in FIXED else max(.28, g * TIGHT) if g < 1 else .85
    if k in CHAP: chapters.append({'n': CHAP[k][0], 'title': CHAP[k][1], 't': round(t - .5, 2)})
    a = json.load(open(f'audio/vo/{k}.json')); ch = a['characters']; st = [x / TEMPO for x in a['character_start_times_seconds']]; en = [x / TEMPO for x in a['character_end_times_seconds']]
    vo[k] = round(t, 2); cur = ''
    for c, s0, e in zip(ch + [' '], st + [0], en + [0]):
        if c.isspace():
            if cur: words.append({'line': k, 'w': re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', cur.lower()).encode('ascii', 'ignore').decode()), 't': round(t + t0, 3), 'e': round(t + pe, 3)}); cur = ''
            continue
        if not cur: t0 = s0
        cur += c; pe = e
    t += en[-1] + POST.get(k, 0) * TIGHT
END = round(t + .7, 2); DUR = round(END + 6.0, 2)  # cartão final
voEnd = {k: round(vo[k] + json.load(open(f'audio/vo/{k}.json'))['character_end_times_seconds'][-1] / TEMPO, 2) for k in R}
json.dump({'fps': 30, 'intro': INTRO, 'tempo': TEMPO, 'vo': vo, 'voEnd': voEnd, 'chapters': chapters, 'end': END, 'duration': DUR, 'words': words}, open('src/film.json', 'w'), ensure_ascii=False)
print('duração', DUR, 'fim da voz', round(t, 2), [(c['n'], c['t']) for c in chapters]); print({k: v for k, v in vo.items()})
