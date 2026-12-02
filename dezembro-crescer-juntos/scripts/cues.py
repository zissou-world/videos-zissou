"""Linha do tempo do episódio: posiciona as falas e grava src/ep.json (tempos, palavras). Uso: python3 scripts/cues.py ep01"""
import json, sys, unicodedata, re
ep = sys.argv[1]; E = json.load(open(f'episodios/{ep}.json'))
INTRO, GAP, TAIL = 4.8, .5, 6.4
GAPS = {'s3': .5, 's4': .55, 's5': .45, 's9': .65, 's13': .6}
t = INTRO; vo = {}; words = []
for k in E['lines']:
    if k != 's1': t += GAPS.get(k, GAP)
    a = json.load(open(f'audio/vo/{ep}/{k}.json')); ch, st, en = a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']
    vo[k] = round(t, 2); cur = ''
    for c, s0, e in zip(ch + [' '], st + [0], en + [0]):
        if c.isspace():
            if cur: words.append({'line': k, 'w': re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', cur.lower()).encode('ascii', 'ignore').decode()), 't': round(t + t0, 3), 'e': round(t + pe, 3)}); cur = ''
            continue
        if not cur: t0 = s0
        cur += c; pe = e
    t += en[-1]
out = {'ep': E['ep'], 'titulo': E['titulo'], 'fps': 30, 'intro': INTRO, 'vo': vo, 'voEnd': round(t, 2), 'duration': round(t + TAIL, 2), 'words': words}
json.dump(out, open('src/ep.json', 'w'), ensure_ascii=False)
print('duração', out['duration'], vo)
