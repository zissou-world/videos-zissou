"""Mix da mensagem de Natal: locução, trilha original (mais presente nos respiros, abaixada sob a voz) e efeitos de Natal nas passagens; −14 LUFS.
Antes: node scripts/events.mjs. Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess
TM = json.load(open('src/timing.json')); LS = TM['LS']; D = TM['D']
E = json.load(open('audio/events.json')); T = E['T']; W = E['WORDS']
VO = {k: json.load(open(f'src/vo/{k}.json')) for k in LS}
dur = lambda k: VO[k]['character_end_times_seconds'][-1]
cue = lambda k, w: next(x['t'] for x in W[k] if x['w'].lower().startswith(w.lower()))
SFX = [('amb_natal', 0.0, -30), ('twinkle', 2.2, -24),
       ('lights_on', LS['n1'] + .45, -16), ('twinkle', 6.6, -21), ('twinkle', 7.5, -22), ('twinkle', 8.4, -21), ('twinkle', 9.3, -23),
       ('whoosh', T['W1'] - 1.2, -18), ('swell', T['W1'] - 1.6, -17), ('soft_hit', T['W1'] - .05, -20),
       ('paper', T['B2'] + .2, -24), ('swell', T['X3'] - 1.2, -15), ('sparkle', T['X3'] - .1, -15), ('chime', cue('n3', 'cuidar') - .05, -14),
       ('whoosh', T['X4'] - .85, -17), ('soft_hit', T['X4'] - .1, -19), ('sparkle', T['X4'] - .2, -22),
       ('whoosh', T['B2'] - .25, -22), ('sparkle', T['B2'] - .05, -25), ('whoosh', T['B3'] - .25, -22), ('sparkle', T['B3'] - .05, -25),
       ('whoosh', T['D2'] - .25, -21), ('sparkle', T['D2'] - .05, -24),
       ('whoosh', T['X5'] - 1.0, -19), ('twinkle', T['X5'] + .3, -20), ('twinkle', T['X5'] + 1.2, -22), ('swell', T['X6'] - 1.2, -19),
       ('whoosh', T['X6'] - .75, -20), ('sparkle', T['X6'] - .55, -22),
       ('paper', T['F2'] + .5, -20), ('paper', T['F2'] + 1.1, -23), ('ribbon', T['F2'] + .2, -24),
       ('swell', T['X7'] - 1.0, -16), ('reveal', T['X7'] + .4, -14), ('sparkle', T['X7'] + .8, -16), ('chime', T['X7'] + 1.0, -16), ('twinkle', T['X7'] + 1.5, -21), ('twinkle', T['X7'] + 2.2, -21), ('sparkle', T['X7'] + 2.85, -17), ('chime', T['X7'] + 3.05, -18),
       ('swell', T['X8'] - 1.3, -13), ('impact', T['X8'] - .02, -15), ('sparkle', T['X8'] + .1, -12), ('chime', T['X8'] + .25, -13),
       ('chime', cue('n9', 'Zissou') - .05, -14), ('sparkle', cue('n9', 'Zissou') + .4, -17), ('twinkle', D - 4.5, -22)]
iv = [(LS[k] - .3, LS[k] + dur(k) + .2) for k in LS]
duck = 'max(' * (len(iv) - 1) + ','.join([f'clip((t-{a:.2f})/0.4,0,1)*clip(({b + .8:.2f}-t)/0.8,0,1)' + (')' if i else '') for i, (a, b) in enumerate(iv)])
gexpr = f"pow(10,(-3-17*({duck}))/20)"
inp = ['-i', 'audio/music.mp3'] + sum([['-i', f'audio/vo/{k}.mp3'] for k in LS], []) + sum([['-i', f'audio/sfx/{k}.mp3'] for k, _, _ in SFX], [])
fc = [f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{gexpr}':eval=frame,afade=t=out:st={D - 3.0:.2f}:d=3.0[m]"]
v = []
for j, k in enumerate(LS):
    ms = int(LS[k] * 1000); fc.append(f"[{1 + j}:a]aresample=48000,aformat=channel_layouts=stereo,equalizer=f=180:t=q:w=1:g=-1.5,adelay={ms}|{ms}[v{j}]"); v.append(f'[v{j}]')
n0 = 1 + len(LS); sx = []
for j, (k, t, g) in enumerate(SFX):
    ms = int(max(0, t) * 1000); ex = ',afade=t=in:d=2,afade=t=out:st=16:d=4' if k.startswith('amb') else ''
    fc.append(f"[{n0 + j}:a]aresample=48000,aformat=channel_layouts=stereo{ex},volume={g}dB,adelay={ms}|{ms}[s{j}]"); sx.append(f'[s{j}]')
fc.append('[m]' + ''.join(v) + ''.join(sx) + f'amix=inputs={1 + len(v) + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{D:.3f},afade=t=in:d=0.3[out]')
open('audio/fc.txt', 'w').write(';\n'.join(fc))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex_script', 'audio/fc.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('mix ok', round(D, 2), len(SFX), 'efeitos')
