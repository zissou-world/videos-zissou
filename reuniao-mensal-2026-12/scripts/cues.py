"""Linha do tempo do filme: posiciona as falas, as pausas e os cartões de capítulo; grava src/film.json. Uso: python3 scripts/cues.py"""
import json, unicodedata, re
R = json.load(open('roteiro.json'))['lines']
INTRO = 7.6
CHAP = {'r01': (1, 'Um novembro inesquecível'), 'r08': (2, 'Fizemos história'), 'r23': (3, 'Uma Zissou cada vez maior'), 'r28': (4, 'Dezembro chegou!'), 'r40': (5, 'O melhor ainda está por vir')}
CARD = 3.0
GAP = {**{k: .75 for k in ['r02', 'r03', 'r04', 'r05', 'r06', 'r07', 'r17', 'r20', 'r41', 'r42', 'r43', 'r49']},
       **{k: .4 for k in ['r09', 'r10', 'r11', 'r12', 'r14', 'r16', 'r29', 'r30', 'r31', 'r32', 'r38', 'r39', 'r45']}}
POST = {'r39m': 3.6, 'r39m2': 2.2, 'r39b2': 1.4, 'r39d': 1.5}  # tempo de tela para os nomes (aniversariantes, tempo de casa)
GAP['r39m'] = .9; GAP['r39m2'] = .6; GAP['r39a'] = 1.062; GAP['r39b2'] = .3; GAP['r39d'] = .3
t = INTRO; vo = {}; words = []; chapters = []
for k in R:
    if k in CHAP: chapters.append({'n': CHAP[k][0], 'title': CHAP[k][1], 't': round(t + .15, 2)}); t += CARD + .55
    elif k != 'r01': t += GAP.get(k, .55)
    a = json.load(open(f'audio/vo/{k}.json')); ch, st, en = a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']
    vo[k] = round(t, 2); cur = ''
    for c, s0, e in zip(ch + [' '], st + [0], en + [0]):
        if c.isspace():
            if cur: words.append({'line': k, 'w': re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', cur.lower()).encode('ascii', 'ignore').decode()), 't': round(t + t0, 3), 'e': round(t + pe, 3)}); cur = ''
            continue
        if not cur: t0 = s0
        cur += c; pe = e
    t += en[-1] + POST.get(k, 0)
END = round(t + .9, 2); DUR = round(END + 18.5, 2)  # +6 s: frase do Steve Jobs antes do logo
CO, HOLD = 3.2, 1.0  # abertura de impacto (cold open) e silêncios antes dos dois grandes momentos
REC = round(vo['r08'] - .04, 2)  # ponto do "Batemos um recorde!" usado na abertura de impacto
DEZ = round(vo['r29'] - .04, 2)  # corte seco de "que acabou?" para "DEZEMBRO CHEGOU!"
HOLDS = []  # os silêncios em tela preta saíram: pareciam travamento
json.dump({'fps': 30, 'co': CO, 'hold': HOLD, 'holds': HOLDS, 'rec': REC, 'dez': DEZ, 'total': round(CO + DUR + HOLD * len(HOLDS), 2), 'intro': INTRO, 'vo': vo, 'chapters': chapters, 'voEnd': round(t, 2), 'end': END, 'duration': DUR, 'words': words}, open('src/film.json', 'w'), ensure_ascii=False)
print('duração', DUR, 'cap4', [c for c in chapters if c['n'] == 4][0]['t'], chapters)
