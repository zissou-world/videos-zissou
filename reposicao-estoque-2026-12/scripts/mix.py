"""Mix do "Reposição de estoque": locução nas marcas do filme, trilha abaixada sob a voz (cerca de 18 dB), efeitos de interface nas ações; −14 LUFS.
Antes: node scripts/events.mjs (tempos do filme). Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess
TM = json.load(open('src/timing.json')); LS = TM['LS']; CH = TM['CH']; WEND = TM['WEND']; TEND = TM['TEND']; D = TM['D']
E = json.load(open('audio/events.json')); K = E['K']; EV = E['EV']
VO = {k: json.load(open(f'src/vo/{k}.json')) for k in LS}
dur = lambda k: VO[k]['character_end_times_seconds'][-1]
SFX = [('reveal', .25, -12), ('sparkle', 1.9, -18), ('whoosh', 3.6, -16)]
for c in CH: b = c['b']; SFX += [('whoosh', b - .95, -13), ('soft_hit', b - .5, -12), ('reveal', b - .45, -19)]
for w in [c['a'] - .1 for c in CH[1:]] + [WEND]: SFX += [('whoosh', w - .2, -13), ('soft_hit', w + .45, -17)]
for c in CH[1:]: SFX += [('riser', c['a'] - 1.75, -17), ('boom', c['a'] + .45, -19)]
# cliques do cursor (a rajada do + fica mais baixa)
cl = sorted(E['CLICKS'])
for i, t in enumerate(cl):
    burst = (i and t - cl[i - 1] < .2) or (i + 1 < len(cl) and cl[i + 1] - t < .2)
    SFX.append(('click', t - .02, -14 if burst else -9))
for a, b in E['MODALS']: SFX += [('open', a + .05, -14), ('whoosh', b, -20)]
SFX += [('pop', EV['add1'] + .12, -12), ('pop', EV['add2'] + .12, -12), ('pop', EV['urg'] + .15, -15),
        ('pop', EV['send'] + .45, -11), ('soft_hit', EV['send'] + .5, -16), ('sparkle', EV['send'] + .55, -22),
        ('pop', EV['prep'] + .12, -15), ('pop', EV['ship'] + .12, -15), ('whoosh', EV['tabRep'] + .1, -20),
        ('pop', EV['minus'] + .12, -15), ('open', EV['div'] + .1, -17), ('pop', EV['av'] + .1, -16), ('pop', EV['foto'] + .45, -13),
        ('pop', EV['divOk'] + .45, -11), ('soft_hit', EV['divOk'] + .5, -16), ('pop', EV['adj'] + .12, -15),
        ('pop', EV['pick'] + .12, -13), ('pop', EV['sinOk'] + .45, -11), ('soft_hit', EV['sinOk'] + .5, -16), ('sparkle', EV['sinOk'] + .55, -22),
        ('pop', EV['sinClose'] + .2, -14), ('pop', K['r14quando'] + .5, -15)]
last = -9
for a in sorted({round(x, 2) for x in E['RINGS']}):
    if a - last > .45: SFX.append(('pop', a + .02, -27)); last = a
# fechamento: cartões dos 5 passos e a marca
SFX += [('soft_hit', K['r11rec'] - .1, -14)] + [('pop', t - .15, -14) for t in E['FIN']]
SFX += [('pop', K['r11sempre'], -17), ('pop', K['r11reg'], -17), ('pop', K['r11redis'], -17), ('riser', TEND - 1.75, -15), ('soft_hit', TEND + .5, -11), ('boom', TEND + .45, -9), ('sparkle', TEND + .8, -14)]
TYPE = E['TYPE']
# trilha: −6 dB nos respiros, −24 dB sob a voz (rampas suaves)
iv = [(LS[k] - .35, LS[k] + dur(k) + .25) for k in LS]
duck = 'max(' * (len(iv) - 1) + ','.join([f'clip((t-{a:.2f})/0.35,0,1)*clip(({b + .7:.2f}-t)/0.7,0,1)' + (')' if i else '') for i, (a, b) in enumerate(iv)])
gexpr = f"pow(10,(-6-18*({duck}))/20)"
T0 = CH[4]['a'] - 1.5  # trilha da parte 5 em diante (music_b), com cruzamento de 1,5 s
inp = ['-i', 'audio/music.mp3', '-i', 'audio/music_b.mp3'] + sum([['-i', f'audio/vo/{k}.mp3'] for k in LS], []) + sum([['-i', f'audio/sfx/{k}.mp3'] for k, _, _ in SFX], [])
ta = int(T0 * 1000)
fc = [f"[0:a]atrim=0:{T0 + 1.5:.3f},aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st={T0:.3f}:d=1.5[ma]",
      f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=-1.8dB,afade=t=in:d=1.5,adelay={ta}|{ta}[mb]",
      f"[ma][mb]amix=inputs=2:normalize=0:duration=longest,volume='{gexpr}':eval=frame,afade=t=out:st={D - 2.2:.2f}:d=2.2[m]"]
v = []
for j, k in enumerate(LS):
    ms = int(LS[k] * 1000); fc.append(f"[{2 + j}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{j}]"); v.append(f'[v{j}]')
n0 = 2 + len(LS); sx = []
for j, (k, t, g) in enumerate(SFX):
    ms = int(t * 1000); fc.append(f"[{n0 + j}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g}dB,adelay={ms}|{ms}[s{j}]"); sx.append(f'[s{j}]')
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
