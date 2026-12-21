"""Linha do tempo a partir das falas (src/vo/*.json) -> src/timing.json, lido pelo filme, pela trilha e pelo mix. Uso: python3 scripts/timing.py
Roteiro v3: abertura, 5 partes (pedir · acompanhar · receber · sugestões · redistribuir) nas telas e o fechamento no escuro com os 5 passos."""
import json
K = [f'r{i}' for i in range(1, 15)]
d = {k: json.load(open(f'src/vo/{k}.json'))['character_end_times_seconds'][-1] for k in K}
LS, CH = {}, []
end = lambda k: LS[k] + d[k]
CH.append({'a': 4.4, 'b': 7.3}); LS['r1'] = 7.6
def chapter(prev, nxt):
    a = end(prev) + .7; CH.append({'a': a, 'b': a + 3.4}); LS[nxt] = a + 3.7
for p, n in [('r1', 'r2'), ('r2', 'r3'), ('r3', 'r4'), ('r4', 'r5')]: LS[n] = end(p) + 1.0
chapter('r5', 'r6')                      # Parte 2 · Acompanhar
chapter('r6', 'r7')                      # Parte 3 · Receber
LS['r8'] = end('r7') + 1.0; LS['r9'] = end('r8') + 1.0
chapter('r9', 'r10')                     # Parte 4 · Sugestões
chapter('r10', 'r12')                    # Parte 5 · Redistribuir
LS['r13'] = end('r12') + 1.0; LS['r14'] = end('r13') + 1.0
wend = end('r14') + .8; LS['r11'] = wend + 1.8
tend = end('r11') + 1.0
r = lambda x: round(x, 3)
T = {'LS': {k: r(v) for k, v in LS.items()}, 'CH': [{k: r(v) for k, v in c.items()} for c in CH], 'WEND': r(wend), 'TEND': r(tend), 'D': r(tend + 4.6)}
json.dump(T, open('src/timing.json', 'w'), indent=1); print(T)
