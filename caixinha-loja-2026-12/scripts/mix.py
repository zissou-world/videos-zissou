"""Mix da Caixinha da Loja: locução nas marcas do filme, trilha abaixada sob a voz (cerca de 18 dB), efeitos de interface nas palavras; −14 LUFS.
Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess
LS = {'s1': 7.6, 's2': 16.6, 's3': 26.7, 's4': 39.8, 's5': 50.7, 's6': 61.8, 's7': 74.8, 's8': 89.5, 'sf': 106.4, 's9': 123.2}
VO = {k: json.load(open(f'src/vo/{k}.json')) for k in LS}
dur = lambda k: VO[k]['character_end_times_seconds'][-1]
def cue(k, ph, n=1, end=False):
    i = -1
    for _ in range(n): i = VO[k]['text'].index(ph, i + 1)
    return LS[k] + (VO[k]['character_end_times_seconds'][i + len(ph) - 1] if end else VO[k]['character_start_times_seconds'][i])
TEND = LS['s9'] + dur('s9') + .35; D = TEND + 4.4
CH_B = [7.3, 39.5, 74.5, 106.2]; WIPES = [36.8, 71.9, 103.9, 122.4]
s2click = cue('s2', 'Registrar recebimento', 1, True); s6click = cue('s6', 'Registrar recebimento', 1, True); s7ver = cue('s7', 'Ver lançamentos', 1, True)
s7nao = cue('s7', 'ainda não confirmou'); s8corr = cue('s8', 'clique em Corrigir', 1, True); s8aviso = cue('s8', 'Se aparecer'); sfdata = cue('sf', 'confirma com a data')
TYPE = [(cue('s3', 'digite o número') + .55, 5 / 7), (cue('s4', 'Registre apenas') + .15, 6 / 9), (cue('s5', 'A observação') + 1.0, 37 / 20), (cue('s8', 'explique o motivo') + .4, 51 / 22)]
SFX = [('reveal', .25, -12), ('sparkle', 1.9, -18), ('whoosh', 3.95, -16)]
for b in CH_B: SFX += [('whoosh', b - .95, -13), ('soft_hit', b - .5, -12), ('reveal', b - .45, -19)]
for w in WIPES: SFX += [('whoosh', w - .2, -13), ('soft_hit', w + .45, -17)]
for t in [s2click, s6click, s7ver, s7nao, s8corr, sfdata + 1.6, cue('s8', 'confira o lançamento')]: SFX.append(('click', t - .02, -9))
SFX += [('open', s2click + .12, -14), ('open', s7nao + .1, -15), ('open', s8corr + .15, -15), ('whoosh', s7ver + .2, -17), ('whoosh', s8aviso - .05, -17),
        ('pop', cue('s6', 'aguarde a confirmação') - .2, -12), ('pop', cue('s4', 'Registre apenas'), -13), ('pop', s8aviso - .45, -14),
        ('sparkle', cue('s7', 'Depósito confirmado') - .3, -15), ('pop', cue('s8', 'Não registre') - .1, -14)]
for i in range(4): SFX.append(('pop', cue('s6', 'confira tudo') + i * .28, -22))
for ph in ['a loja', 'o pedido', 'o valor em dinheiro', 'a data do pagamento']: SFX.append(('pop', cue('s2', ph), -23))
SFX += [('soft_hit', TEND + .5, -10), ('sparkle', TEND + .8, -14)]
SFX = [s for s in SFX if s[2] > -90]
# trilha: −6 dB nos respiros, −24 dB sob a voz (rampas suaves)
iv = [(LS[k] - .35, LS[k] + dur(k) + .25) for k in LS]
duck = 'max(' * (len(iv) - 1) + ','.join([f'clip((t-{a:.2f})/0.35,0,1)*clip(({b + .7:.2f}-t)/0.7,0,1)' + (')' if i else '') for i, (a, b) in enumerate(iv)])
gexpr = f"pow(10,(-6-18*({duck}))/20)"
inp = ['-i', 'audio/music.mp3'] + sum([['-i', f'audio/vo/{k}.mp3'] for k in LS], []) + sum([['-i', f'audio/sfx/{k}.mp3'] for k, _, _ in SFX], [])
fc = [f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{gexpr}':eval=frame,afade=t=out:st={D - 2.2:.2f}:d=2.2[m]"]
v = []
for j, k in enumerate(LS):
    ms = int(LS[k] * 1000); fc.append(f"[{1 + j}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{j}]"); v.append(f'[v{j}]')
n0 = 1 + len(LS); sx = []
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
