"""Linha do tempo a partir das falas (src/vo/*.json) -> src/timing.json, lido pelo filme, pela trilha e pelo mix. Uso: python3 scripts/timing.py
Roteiro v5: abertura, 6 partes (cliente e produtos · origem em cada item · resumo e valores · entrega pela loja · Retiradas · liderança), checklist final, cuidado pós-pagamento e fala de fechamento."""
import json
K = [f's{i}' for i in range(1, 24) if i != 10]
d = {k: json.load(open(f'src/vo/{k}.json'))['character_end_times_seconds'][-1] for k in K}
LS, CH = {}, []
end = lambda k: LS[k] + d[k]
CH.append({'a': 4.4, 'b': 7.3}); LS['s1'] = 7.6; LS['s2'] = end('s1') + .9
def chapter(prev, nxt):
    a = end(prev) + .7; CH.append({'a': a, 'b': a + 3.4}); LS[nxt] = a + 3.7
chapter('s2', 's3'); LS['s4'] = end('s3') + .9; LS['s5'] = end('s4') + 1.0
chapter('s5', 's6'); LS['s7'] = end('s6') + .9; LS['s8'] = end('s7') + .9; LS['s9'] = end('s8') + .9
chapter('s9', 's11')
chapter('s11', 's14')                                    # Parte 5 · Retiradas (vendedor)
LS['s15'] = end('s14') + 1.0; LS['s16'] = end('s15') + 1.1; LS['s17'] = end('s16') + 1.0; LS['s18'] = end('s17') + 1.2
LS['s19'] = end('s18') + 1.4; LS['s20'] = end('s19') + 1.2; LS['s21'] = end('s20') + 1.2
chapter('s21', 's22')                                    # Parte 6 · Liderança
LS['s23'] = end('s22') + 1.1
wend = end('s23') + .6; LS['s12'] = wend + 9.0          # volta ao escuro: checklist para ler, depois o cuidado pós-pagamento (sacolas)
LS['s13'] = end('s12') + 1.6                             # fala final
tend = end('s13') + .6
r = lambda x: round(x, 3)
T = {'LS': {k: r(v) for k, v in LS.items()}, 'CH': [{k: r(v) for k, v in c.items()} for c in CH], 'WEND': r(wend), 'TEND': r(tend), 'D': r(tend + 4.6)}
json.dump(T, open('src/timing.json', 'w'), indent=1); print(T)
