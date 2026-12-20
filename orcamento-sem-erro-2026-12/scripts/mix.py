"""Mix do "Um orçamento. Cada produto no lugar certo.": locução nas marcas do filme, trilha abaixada sob a voz (cerca de 18 dB), efeitos de interface nas ações; −14 LUFS.
Trilha em duas partes (audio/music_a.mp3 e audio/music_b.mp3).
Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess
TM = json.load(open('src/timing.json')); LS = TM['LS']; CH = TM['CH']; WEND = TM['WEND']; TEND = TM['TEND']; D = TM['D']
VO = {k: json.load(open(f'src/vo/{k}.json')) for k in LS}
dur = lambda k: VO[k]['character_end_times_seconds'][-1]
def cue(k, ph, n=1, end=False):
    i = -1
    for _ in range(n): i = VO[k]['text'].index(ph, i + 1)
    return LS[k] + (VO[k]['character_end_times_seconds'][i + len(ph) - 1] if end else VO[k]['character_start_times_seconds'][i])
s1prim = cue('s1', 'Primeiro'); s1open = s1prim - .58; s1click = cue('s1', 'escolha o cliente', 1, True)
s2add = cue('s2', 'Adicione os produtos'); T_P1 = s2add + .25 + 24 / 22 + .25; T_C = T_P1 + .45; T_P2 = T_C + 4 / 8 + .25
s3click = cue('s3', 'sai da loja'); s5plus = cue('s5', 'Coloque quantidade dois', 1, True); s5sepc = cue('s5', 'clique em Separar 1 para o CD', 1, True)
TYPE = [(s2add + .25, 24 / 22), (T_C, 4 / 8)]
SFX = [('reveal', .25, -12), ('sparkle', 1.9, -18), ('whoosh', 3.6, -16)]
for c in CH: b = c['b']; SFX += [('whoosh', b - .95, -13), ('soft_hit', b - .5, -12), ('reveal', b - .45, -19)]
for w in [c['a'] - .1 for c in CH[1:]] + [WEND]: SFX += [('whoosh', w - .2, -13), ('soft_hit', w + .45, -17)]
for t in [s1open + .28, s1click - .02, s2add, s3click - .02, s5plus - .02, s5sepc - .02]: SFX.append(('click', t - .02, -9))
SFX += [('open', s1open + .35, -14), ('whoosh', s1click + .25, -15),
        ('pop', T_P1, -12), ('pop', T_P2, -12), ('soft_hit', T_P2 + .35, -19), ('pop', s3click + .7, -14), ('pop', s5sepc + .2, -11)]
SFX += [('pop', LS['s11'] + .4, -15), ('pop', cue('s11', 'solicitar Lalamuvi') - .2, -14)]
for ph in ['Confirme endereço', 'disponibilidade', 'prazo']: SFX.append(('pop', cue('s11', ph) + .15, -16))
for i in range(6): SFX.append(('pop', WEND + 1.3 + i * .45, -17))
# depois do pagamento: sacolas, passos, cartão com carimbo, etiqueta de separado
SFX += [('whoosh', LS['s12'] - .8, -14), ('soft_hit', LS['s12'] - .4, -15), ('reveal', LS['s12'] - .3, -19)]
for ph in ['separe os produtos', 'Embale com cuidado', 'um cartão bonito']: SFX.append(('pop', cue('s12', ph) - .15, -14))
SFX += [('whoosh', cue('s12', 'Na entrega por Lalamuvi') - .35, -17), ('open', cue('s12', 'Na entrega por Lalamuvi') - .2, -16),
        ('soft_hit', cue('s12', 'na portaria') - .02, -12), ('whoosh', cue('s12', 'Se o cliente for retirar') - .35, -17), ('open', cue('s12', 'Se o cliente for retirar') - .2, -16),
        ('pop', cue('s12', 'deixe tudo separado'), -13), ('pop', cue('s12', 'outro vendedor') - .1, -16), ('whoosh', LS['s13'] - .5, -16)]
# desenho de som: subida antes de cada parte, grave no título, toques suaves nos destaques
for c in CH[1:]: SFX += [('riser', c['a'] - 1.75, -17), ('boom', c['a'] + .45, -19)]
SFX += [('riser', TEND - 1.75, -15)]
import re as _re, types as _ty
src = open('src/Filme.jsx').read(); kb = src[src.index('export const K = {'):src.index('K.s1open =')]
KK = {m.group(1): cue(m.group(2), m.group(3), int(m.group(4) or 1), bool(m.group(4))) for m in _re.finditer(r"(s\d+\w+): cue\('(s\d+)', '([^']*)'(?:, (\d+), true)?\)", kb)}
KK['s1open'] = KK['s1prim'] - .58
NS = {'K': _ty.SimpleNamespace(**KK), 'LS': _ty.SimpleNamespace(**LS), 'CH': [_ty.SimpleNamespace(**c) for c in CH], 'WEND': WEND, 'T_P1': T_P1, 'T_C': T_C, 'T_P2': T_P2}
rb = src[src.index('const RINGS = ['):src.index('// câmera:')]
last = -9
for a in sorted({round(eval(m.group(1), NS), 2) for m in _re.finditer(r"\[([^,\[\]]+?), [^\[\]]+?, '\w+'\]", rb)}):
    if a - last > .45: SFX.append(('pop', a + .02, -27)); last = a
SFX += [('soft_hit', cue('s13', 'É simples') - .1, -14)] + [('pop', cue('s13', ph) - .15, -14) for ph in ['escolha CD ou Loja', 'envie o link', 'acompanhe em Retiradas', 'imprima a nota', 'registre a saída']]
SFX += [
        ('soft_hit', TEND + .5, -11), ('boom', TEND + .45, -9), ('sparkle', TEND + .8, -14)]
# Partes 5 e 6 (Retiradas): cliques, janelas, impressora, cartões que andam e saídas registradas
eb = src[src.index('const EV = {'):]; eb = eb[:eb.index('};')]; EV = {}
for m in _re.finditer(r"^\s+(\w+): ([^\n]+),$", eb, _re.M):
    NS['EV'] = _ty.SimpleNamespace(**EV); EV[m.group(1)] = eval(m.group(2), NS)
NS['EV'] = _ty.SimpleNamespace(**EV); E = EV
for k in ['menu', 'prn', 'ent', 'entOk', 'env', 'envOk', 'hist', 'canc', 'mine', 'hist2', 'bob']: SFX.append(('click', E[k] - .04, -9))
for k in ['typ1', 'typ2']: SFX.append(('click', E[k] - .49, -11))
for k in ['prn', 'ent', 'env', 'bob']: SFX.append(('open', E[k] + .2, -14))
SFX += [('print', E['prn'] + .4, -13), ('whoosh', E['menu'] + .05, -19), ('whoosh', E['toProc'], -17), ('whoosh', E['toReg'], -17), ('pop', E['toProc'] + .9, -14), ('pop', E['toReg'] + .9, -14),
        ('soft_hit', E['entOk'] + .45, -14), ('pop', E['entOk'] + .5, -12), ('soft_hit', E['envOk'] + .45, -14), ('pop', E['envOk'] + .5, -12), ('whoosh', E['att'], -19), ('whoosh', E['canc'], -19)]
for i in range(3): SFX.append(('pop', E['mine'] + .15 + i * .18, -17))
TYPE += [(E['typ1'], 25 / 18), (E['typ2'], 8 / 10)]
# Parte 5 · entrega futura: caixa marcada, data digitada, nota no pedido, dias no calendário e as viradas de câmera
SFX += [('click', KK['s24marqE'] - .04, -9), ('pop', KK['s24marqE'] + .05, -14), ('click', KK['s24pre'] + .12, -11), ('pop', KK['s24sis'] + .55, -12), ('soft_hit', KK['s24sis'] + .6, -19),
        ('whoosh', KK['s25liga'] - .05, -18), ('whoosh', KK['s26obs'] - .05, -18), ('pop', KK['s25des'] + .15, -13)] + [('pop', KK['s25sete'] + .3 + i * .12, -17) for i in range(4)]
TYPE += [(KK['s24pre'] + .3, 10 / 12)]
rb2 = src[src.index('const RINGS2 = ['):src.index('RINGS.push(')]
for a in sorted({round(eval(m.group(1), NS), 2) for m in _re.finditer(r"\[([^,\[\]]+?), [^\[\]]+?, '\w+'\]", rb2)}):
    if a - last > .45: SFX.append(('pop', a + .02, -27)); last = a
SFX = [s for s in SFX if s[2] > -90]
# trilha: −6 dB nos respiros, −24 dB sob a voz (rampas suaves)
iv = [(LS[k] - .35, LS[k] + dur(k) + .25) for k in LS]
duck = 'max(' * (len(iv) - 1) + ','.join([f'clip((t-{a:.2f})/0.35,0,1)*clip(({b + .7:.2f}-t)/0.7,0,1)' + (')' if i else '') for i, (a, b) in enumerate(iv)])
gexpr = f"pow(10,(-6-18*({duck}))/20)"
T0 = CH[6]['a'] - 1.5          # trilha: music_a até a Parte 4, music_b a partir da Parte 5 (entrega futura, CH[6]) (cruzamento de 1,5 s)
inp = ['-i', 'audio/music_a.mp3', '-i', 'audio/music_b.mp3'] + sum([['-i', f'audio/vo/{k}.mp3'] for k in LS], []) + sum([['-i', f'audio/sfx/{k}.mp3'] for k, _, _ in SFX], [])
mt = int(T0 * 1000)
fc = [f"[0:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{T0 + 1.5:.3f},afade=t=out:st={T0:.3f}:d=1.5[ma]",
      f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=-1.8dB,afade=t=in:d=1.5,adelay={mt}|{mt}[mb]",
      f"[ma][mb]amix=inputs=2:normalize=0:duration=longest,volume='{gexpr}':eval=frame,afade=t=out:st={D - 2.2:.2f}:d=2.2[m]"]
v = []
for j, k in enumerate(LS):
    ms = int(LS[k] * 1000); fc.append(f"[{2 + j}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{j}]"); v.append(f'[v{j}]')
n0 = 2 + len(LS); sx = []
for j, (k, t, g) in enumerate(SFX):
    ms = int(t * 1000); trim = ''
    fc.append(f"[{n0 + j}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g}dB,adelay={ms}|{ms}[s{j}]"); sx.append(f'[s{j}]')
# digitação: o som de teclado cortado na duração de cada campo
for j, (t, d) in enumerate(TYPE):
    inp += ['-i', 'audio/sfx/typing.mp3']; ms = int(t * 1000)
    fc.append(f"[{n0 + len(SFX) + j}:a]atrim=0:{d + .15:.2f},afade=t=out:st={d:.2f}:d=0.15,aresample=48000,aformat=channel_layouts=stereo,volume=-13dB,adelay={ms}|{ms}[k{j}]"); sx.append(f'[k{j}]')
fc.append('[m]' + ''.join(v) + ''.join(sx) + f'amix=inputs={1 + len(v) + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{D:.3f},afade=t=in:d=0.2[out]')
open('audio/fc.txt', 'w').write(';\n'.join(fc))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex_script', 'audio/fc.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('mix ok', round(D, 2), len(SFX), 'efeitos')
