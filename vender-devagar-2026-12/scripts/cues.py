"""Linha do tempo do filme: posiciona as falas, as pausas e os cartões de capítulo; grava src/film.json. Uso: python3 scripts/cues.py"""
import json, unicodedata, re
R = json.load(open('roteiro.json'))['lines']
INTRO = 6.2   # ícone 3D, flare e título antes da primeira fala
CARD = 2.4    # cartão de capítulo
CHAP = {'s04': (1, 'Sem pressa'), 's06': (2, 'Pergunte'), 's11': (3, 'Escute'), 's14': (4, 'Confiança'), 's17': (5, 'Propósito')}
GAP = {'s02': .8, 's03': 1.1, 's05': .45, 's07': .5, 's08': .9, 's09': .9, 's10': .9, 's12': .6, 's13': .6, 's15': .45, 's16': .9,
       's18': .6, 's19': 1.0, 's20': .7, 's21': 1.3, 's22': .55, 's23': .55, 's24': 1.0, 's25': .5, 's26': .6}
POST = {'s02': .5, 's10': .6, 's20': .4, 's23': .9}
t = INTRO; vo = {}; words = []; chapters = []
for k in R:
    if k in CHAP: chapters.append({'n': CHAP[k][0], 'title': CHAP[k][1], 't': round(t + .3, 2)}); t += CARD + .75
    elif k != 's01': t += GAP.get(k, .55)
    a = json.load(open(f'audio/vo/{k}.json')); ch, st, en = a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']
    vo[k] = round(t, 2); cur = ''
    for c, s0, e in zip(ch + [' '], st + [0], en + [0]):
        if c.isspace():
            if cur: words.append({'line': k, 'w': re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', cur.lower()).encode('ascii', 'ignore').decode()), 't': round(t + t0, 3), 'e': round(t + pe, 3)}); cur = ''
            continue
        if not cur: t0 = s0
        cur += c; pe = e
    t += en[-1] + POST.get(k, 0)
END = round(t + 1.2, 2); DUR = round(END + 7.0, 2)  # cartão final com o logo
json.dump({'fps': 30, 'intro': INTRO, 'card': CARD, 'vo': vo, 'chapters': chapters, 'voEnd': round(t, 2), 'end': END, 'duration': DUR, 'words': words}, open('src/film.json', 'w'), ensure_ascii=False)
print('duração', DUR, 'fim da voz', round(t, 2), [(c['n'], c['t']) for c in chapters]); print({k: v for k, v in vo.items()})
