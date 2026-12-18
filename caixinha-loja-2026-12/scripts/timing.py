"""Tempos do filme a partir das falas (src/vo/*.json) -> src/timing.json (lido pelo filme e pelo mix). Uso: python3 scripts/timing.py"""
import json
d = {k: json.load(open(f'src/vo/{k}.json'))['character_end_times_seconds'][-1] for k in ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 'sf', 's9']}
LS = {'s1': 7.6, 's2': 16.6, 's3': 26.7, 's4': 39.8, 's5': 50.7, 's6': 61.8, 's7': 74.8}
LS['s8'] = round(LS['s7'] + d['s7'] + .72, 3)
cha = round(LS['s8'] + d['s8'] + .47, 3)          # capítulo do Financeiro
LS['sf'] = round(cha + 2.4, 3)
wend = round(LS['sf'] + d['sf'] + .44, 3)          # a tela some no ícone e volta o mundo escuro
LS['s9'] = round(wend + .8, 3)
tend = LS['s9'] + d['s9'] + .35
T = {'LS': LS, 'CHF': cha, 'WEND': wend, 'SH1': round(LS['s8'] - 89.5, 3), 'SH2': round(wend - 122.4, 3), 'D': round(tend + 4.4, 3)}
json.dump(T, open('src/timing.json', 'w'), indent=1); print(T)
