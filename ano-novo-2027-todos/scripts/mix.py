"""Mix do filme "De novo": falas dos planos com sincronia labial (voz pt-BR do ElevenLabs encaixada no tempo da boca, audio/br, ver scripts/br_sync.py),
narração e falas fora de quadro (ElevenLabs), trilha original abaixada sob as vozes e efeitos discretos; −14 LUFS.
Uso: python3 scripts/timing.py && python3 scripts/mix.py -> public/mix.wav"""
import json, re, subprocess
TM = json.load(open('src/timing.json')); LS, DUR, D, OFF = TM['LS'], TM['DUR'], TM['D'], TM['OFF']
SP = json.load(open('audio/spans.json'))
S = {s[0]: dict(zip(['id', 'src', 'a', 'b', 'fr', 'rate', 'z0', 'z1', 'hold'], s)) for s in TM['SH']}
SYNC = {'P1': ['d15'], 'P2': ['d16'], 'A3': ['d01'], 'A4': ['d02'], 'B2': ['d04'], 'B3': ['d05'], 'C3': ['d06'], 'C4': ['d07', 'd08'], 'D1a': ['d09'], 'D2': ['d10k'], 'D1b': ['d11'], 'F4': ['d14']}
TTS = ['n1', 'n2', 'n3', 'nc1', 'nc2', 'nc3', 'n4', 'n5', 'n6', 'n7', 'n8', 'd03', 'd12k', 'd13', 'd17']
def lufs(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', *args, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
src = lambda k: f'audio/vo/{k}.wav' if k in ('d10k', 'd12k') else f'audio/vo/{k}.mp3'
REF = sum(lufs(['-i', src(k)]) for k in ['d01', 'd02', 'd04', 'd05', 'd06', 'd11']) / 6   # nível das falas gravadas
# janelas de fala dentro de cada clipe
WIN = []
for sh, ks in SYNC.items():
    s = S[sh]; clen = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'audio/br/{sh}.wav'], capture_output=True, text=True).stdout)
    sp = SP[sh]['span']; s0 = max(0, sp[0] - .3, s['fr']); s1 = min(clen, sp[1] + .6, s['fr'] + (s['b'] - s['a']) * s['rate'])
    g = REF - lufs(['-ss', f'{s0:.3f}', '-t', f'{s1 - s0:.3f}', '-i', f'audio/br/{sh}.wav'])
    WIN.append((sh, s0, s1, s['a'] + (s0 - s['fr']) / s['rate'], g))
    print(f'{sh}: clipe {s0:.2f}-{s1:.2f}s no filme {s["a"] + (s0 - s["fr"]) / s["rate"]:.2f}s ganho {g:+.1f} dB')
iv = [(LS[k] - .25, LS[k] + DUR[k] + .2) for k in TTS] + [(t, t + (b - a)) for _, a, b, t, _ in WIN]
iv.sort()
duck = 'max(' * (len(iv) - 1) + ','.join([f'clip((t-{a:.2f})/0.4,0,1)*clip(({b + .9:.2f}-t)/0.9,0,1)' + (')' if i else '') for i, (a, b) in enumerate(iv)])
# 2 s sem música depois do "A gente vai viajar!" (só o ambiente) e a música 3 dB mais baixa sob os nomes
sil = f"clip((t-{LS['d12k'] + DUR['d12k'] + .25:.2f})/0.3,0,1)*clip(({S['D4']['a'] + 2.3:.2f}-t)/0.9,0,1)"
nam = f"clip((t-{TM['T']['NAMES'] - .6:.2f})/0.8,0,1)*clip(({TM['T']['FELIZ'] - 2.6:.2f}-t)/1.0,0,1)"
gexpr = f"pow(10,(-2-16*({duck})-34*({sil})-3*({nam}))/20)"
SFX = [('amb_loja', .0, -33, 20), ('amb_loja', 14.6, -36, 10), ('amb_loja', S['B1']['a'], -30, 20), ('amb_loja', 48.0, -34, 20), ('amb_loja', 68.0, -32, 12.5),
       ('amb_casa', S['D2']['a'], -30, 3), ('amb_casa', S['D3']['a'], -28, 3.4),
       ('tick', 4.95, -24, 0), ('swell', S['B1']['a'] - 1.6, -22, 0), ('whoosh', S['B1']['a'] - .35, -22, 0), ('soft_hit', S['B1']['a'] + .05, -24, 0),
       ('pop', S['B1']['a'] + 1.7, -20, 0), ('chime', S['B1']['a'] + 1.75, -30, 0),
       ('amb_loja', S['K1']['a'], -38, 15.8), ('tick', S['K1']['a'] + .5, -26, 0), ('chime', S['K2']['a'] + .3, -30, 0), ('paper', S['K4']['a'] + .1, -26, 0), ('pop', S['K6']['a'] + .4, -27, 0),
       ('campainha', S['K6b']['a'] - .45, -29, 0), ('plastico', S['K6b']['a'] + .5, -31, 0), ('swell', S['P1']['a'] - 1.8, -20, 0), ('whoosh', S['P1']['a'] - .35, -21, 0), ('soft_hit', S['P1']['a'] + .05, -22, 0), ('amb_casa', S['P2']['a'], -32, 5),
       ('sparkle', S['E2']['a'] - 1.0, -26, 0), ('tick', S['F2']['a'] + .55, -15, 0), ('lid', S['F2']['a'] + 1.6, -24, 0),
       ('lights_on', S['F3']['a'] + .7, -19, 0),
       ('swell', S['F3']['b'] - 2.6, -18, 0), ('whoosh', S['F3']['b'] - 1.35, -20, 0), ('reveal', S['F3']['b'] - .6, -17, 0),
       ('fogos_estouro', S['F3']['b'] - .3, -24, 0), ('reveillon', S['F3']['b'] - .5, -31, 21.5), ('reveillon', S['F3']['b'] + 20.0, -33, 12.0), ('fogos_estouro', D - 2.4, -31, 0),
       ('chime', TM['VW']['y2027'][0][1] - .05, -19, 0), ('sparkle', TM['VW']['hist'][3][1] - .05, -20, 0),
       ('swell', TM['T']['NAMES'] - 1.2, -22, 0), ('twinkle', TM['T']['NAMES'] + .6, -24, 0), ('twinkle', TM['T']['NAMES'] + 2.2, -25, 0), ('twinkle', TM['T']['NAMES'] + 3.8, -25, 0), ('sparkle', TM['T']['NAMES'] + 5.4, -22, 0),
       ('impact', TM['T']['FELIZ'] + .15, -22, 0), ('sparkle', TM['T']['FELIZ'] + .25, -19, 0), ('chime', TM['T']['LOGO'], -18, 0), ('twinkle', D - 3.5, -24, 0)]
inp = ['-i', 'audio/music.mp3'] + sum([['-i', src(k)] for k in TTS], []) + sum([['-i', f'audio/br/{sh}.wav'] for sh, *_ in WIN], []) + sum([['-i', f'audio/sfx/{k}.mp3'] for k, *_ in SFX], [])
fc = [f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{gexpr}':eval=frame,afade=t=out:st={D - 3.2:.2f}:d=3.2[m]"]
v = []
for j, k in enumerate(TTS):
    ms = int(LS[k] * 1000); ex = ''
    if k == 'd12k': ex = ',highpass=f=260,lowpass=f=4200,aecho=0.8:0.6:45|90:0.35|0.22,volume=-7dB'   # o filho grita de longe, dentro de casa
    if k in ('d03', 'd13'): ex = ',volume=-1.5dB'
    if k == 'd17': ex = ',rubberband=pitch=1.1,volume=-3dB'   # o filho sussurra no abraço
    fc.append(f"[{1 + j}:a]aresample=48000,aformat=channel_layouts=stereo,equalizer=f=180:t=q:w=1:g=-1.5{ex},adelay={ms}|{ms}[v{j}]"); v.append(f'[v{j}]')
n0 = 1 + len(TTS)
for j, (sh, s0, s1, t, g) in enumerate(WIN):
    ms = int(t * 1000)
    fc.append(f"[{n0 + j}:a]aresample=48000,aformat=channel_layouts=stereo,atrim={s0:.3f}:{s1:.3f},asetpts=PTS-STARTPTS,equalizer=f=180:t=q:w=1:g=-1.5,volume={g:.2f}dB,afade=t=in:d=0.12,afade=t=out:st={s1 - s0 - .25:.3f}:d=0.25,adelay={ms}|{ms}[w{j}]"); v.append(f'[w{j}]')
n1 = n0 + len(WIN); sx = []
for j, (k, t, g, L) in enumerate(SFX):
    ms = int(max(0, t) * 1000); ex = f',aloop=loop=-1:size=2e6,atrim=0:{L:.2f},afade=t=in:d=1.2,afade=t=out:st={max(0, L - 1.5):.2f}:d=1.5' if L else ''
    fc.append(f"[{n1 + j}:a]aresample=48000,aformat=channel_layouts=stereo{ex},volume={g}dB,adelay={ms}|{ms}[s{j}]"); sx.append(f'[s{j}]')
fc.append('[m]' + ''.join(v) + ''.join(sx) + f'amix=inputs={1 + len(v) + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{D:.3f},afade=t=in:d=0.5[out]')
open('audio/fc.txt', 'w').write(';\n'.join(fc))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex_script', 'audio/fc.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('mix ok', round(D, 2), 's;', len(WIN), 'falas sincronizadas,', len(TTS), 'vozes,', len(SFX), 'efeitos')
