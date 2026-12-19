"""Linha do tempo a partir das falas (src/vo/*.json) -> src/timing.json, lido pelo filme, pela trilha e pelo mix. Uso: python3 scripts/timing.py"""
import json
K = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']
d = {k: json.load(open(f'src/vo/{k}.json'))['character_end_times_seconds'][-1] for k in K}
LS, CH = {}, []
CH.append({'a': 4.4, 'b': 7.3}); LS['s1'] = 7.6
LS['s2'] = LS['s1'] + d['s1'] + .9; LS['s3'] = LS['s2'] + d['s2'] + .9
a = LS['s3'] + d['s3'] + .7; CH.append({'a': a, 'b': a + 2.6}); LS['s4'] = a + 2.9
LS['s5'] = LS['s4'] + d['s4'] + .9; LS['s6'] = LS['s5'] + d['s5'] + 1.0
a = LS['s6'] + d['s6'] + .7; CH.append({'a': a, 'b': a + 2.6}); LS['s7'] = a + 2.9
LS['s8'] = LS['s7'] + d['s7'] + 1.0
wend = LS['s8'] + d['s8'] + .6; LS['s9'] = wend + 2.2      # volta ao escuro: título das três perguntas antes da fala
tend = LS['s9'] + d['s9'] + .5
r = lambda x: round(x, 3)
T = {'LS': {k: r(v) for k, v in LS.items()}, 'CH': [{k: r(v) for k, v in c.items()} for c in CH], 'WEND': r(wend), 'TEND': r(tend), 'D': r(tend + 4.6)}
json.dump(T, open('src/timing.json', 'w'), indent=1); print(T)
