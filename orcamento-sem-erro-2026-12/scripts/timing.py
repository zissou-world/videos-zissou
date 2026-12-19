"""Linha do tempo a partir das falas (src/vo/*.json) -> src/timing.json, lido pelo filme, pela trilha e pelo mix. Uso: python3 scripts/timing.py
Roteiro v4: abertura, 4 partes (cliente e produtos · origem em cada item · resumo e valores · depois do pagamento), checklist final e fala de fechamento."""
import json
K = [f's{i}' for i in range(1, 14)]
d = {k: json.load(open(f'src/vo/{k}.json'))['character_end_times_seconds'][-1] for k in K}
LS, CH = {}, []
end = lambda k: LS[k] + d[k]
CH.append({'a': 4.4, 'b': 7.3}); LS['s1'] = 7.6; LS['s2'] = end('s1') + .9
def chapter(prev, nxt):
    a = end(prev) + .7; CH.append({'a': a, 'b': a + 3.4}); LS[nxt] = a + 3.7
chapter('s2', 's3'); LS['s4'] = end('s3') + .9; LS['s5'] = end('s4') + 1.0
chapter('s5', 's6'); LS['s7'] = end('s6') + .9; LS['s8'] = end('s7') + .9; LS['s9'] = end('s8') + .9
chapter('s9', 's10'); LS['s11'] = end('s10') + 1.1
wend = end('s11') + .6; LS['s12'] = wend + 9.0          # volta ao escuro: checklist para ler, depois o cuidado pós-pagamento (sacolas)
LS['s13'] = end('s12') + 1.6                             # fala final
tend = end('s13') + .6
r = lambda x: round(x, 3)
T = {'LS': {k: r(v) for k, v in LS.items()}, 'CH': [{k: r(v) for k, v in c.items()} for c in CH], 'WEND': r(wend), 'TEND': r(tend), 'D': r(tend + 4.6)}
json.dump(T, open('src/timing.json', 'w'), indent=1); print(T)
