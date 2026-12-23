"""Linha do tempo da mensagem de Natal: início de cada fala (LS), cenas (SC) e duração total (D). Grava src/timing.json."""
import json
VO = {k: json.load(open(f'audio/vo/{k}.json')) for k in ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9']}
dur = lambda k: VO[k]['character_end_times_seconds'][-1]
GAP = {'n1': 4.2, 'n2': 1.6, 'n3': 2.4, 'n4': 1.8, 'n5': 1.5, 'n6': 1.8, 'n7': 2.2, 'n8': 1.8, 'n9': 1.4}
LS, t = {}, 0
for k in VO:
    t = GAP[k] if k == 'n1' else t + GAP[k]; LS[k] = round(t, 3); t += dur(k)
D = round(t + 6.5, 3)
json.dump({'LS': LS, 'D': D}, open('src/timing.json', 'w'), indent=1)
for k in LS: print(k, LS[k], round(LS[k] + dur(k), 2))
print('D', D)
