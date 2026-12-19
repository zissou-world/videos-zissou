"""Mix do "Orçamento sem erro": locução nas marcas do filme, trilha abaixada sob a voz (cerca de 18 dB), efeitos de interface nas ações; −14 LUFS.
Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess
TM = json.load(open('src/timing.json')); LS = TM['LS']; CH = TM['CH']; WEND = TM['WEND']; TEND = TM['TEND']; D = TM['D']
VO = {k: json.load(open(f'src/vo/{k}.json')) for k in LS}
dur = lambda k: VO[k]['character_end_times_seconds'][-1]
def cue(k, ph, n=1, end=False):
    i = -1
    for _ in range(n): i = VO[k]['text'].index(ph, i + 1)
    return LS[k] + (VO[k]['character_end_times_seconds'][i + len(ph) - 1] if end else VO[k]['character_start_times_seconds'][i])
s1open = cue('s1', 'abra Novo Orçamento'); s1click = cue('s1', 'atendimento certo', 1, True); s2click = cue('s2', 'Envio pelo CD', 1, True)
s3click = cue('s3', 'Envio pela Loja', 1, True); s4add = cue('s4', 'adicione os produtos'); T_PROD = s4add + .35 + 24 / 22 + .2
s5dois = cue('s5', 'faça dois orçamentos')
CKT = [LS['s7'] + .7, cue('s7', 'Confirme o endereço') + .2, cue('s7', 'escolha um transporte') + .2, cue('s7', 'Só prometa o horário') + .3, cue('s7', 'acompanhe o recebimento') + .2]
TYPE = [(s4add + .35, 24 / 22)]
SFX = [('reveal', .25, -12), ('sparkle', 1.9, -18), ('whoosh', 3.6, -16)]
for c in CH: b = c['b']; SFX += [('whoosh', b - .95, -13), ('soft_hit', b - .5, -12), ('reveal', b - .45, -19)]
for w in [CH[1]['a'] - .1, CH[2]['a'] - .1, WEND]: SFX += [('whoosh', w - .2, -13), ('soft_hit', w + .45, -17)]
for t in [s1open + .28, s1click, s2click, s3click, s4add + .18]: SFX.append(('click', t - .02, -9))
SFX += [('open', s1open + .35, -14), ('whoosh', s1click + .25, -15), ('open', LS['s7'] + .1, -15),
        ('pop', T_PROD, -12), ('pop', LS['s5'] - .3, -12), ('soft_hit', LS['s5'] + .8, -16), ('pop', LS['s6'] + .15, -11),
        ('pop', s5dois + .2, -13), ('pop', s5dois + .45, -15)]
for t in CKT: SFX.append(('pop', t, -17))
for ph in ['Shopify processado', 'nota emitida', 'estoque baixado']: SFX.append(('pop', cue('s8', ph), -16))
SFX.append(('pop', cue('s8', 'Nota emitida não'), -14))
for ph in ['escolha a origem', 'separe os orçamentos', 'combine a entrega']: SFX.append(('pop', cue('s9', ph) - .15, -14))
SFX += [('soft_hit', cue('s9', 'Produto da loja') - .1, -14), ('soft_hit', cue('s9', 'Colchão e base') - .1, -13),
        ('soft_hit', TEND + .5, -10), ('sparkle', TEND + .8, -14)]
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
