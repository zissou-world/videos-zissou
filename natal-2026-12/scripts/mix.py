"""Mixa narração, trilha e efeitos; a trilha abaixa sob cada fala (voz ~18 dB acima); −14 LUFS. Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess, numpy as np
T = json.load(open('src/film.json')); DUR = T['duration']; Wd = T['words']; V = T['vo']; END = T['end']; TEMPO = T.get('tempo', 1.0)
CH = {c['n']: c['t'] for c in T['chapters']}
def w(line, word, n=1):
    k = 0
    for x in Wd:
        if x['line'] == line and x['w'] == word:
            k += 1
            if k == n: return x['t']
    raise SystemExit(f'{line} {word}')
CS = {1: CH[1], 2: CH[2], 3: CH[3], 4: w('s18', 'ai') - .35, 5: CH[5]}
LB0 = V['s28'] - 5.2  # clipe do mascote: luzes acendem em +0.35 s, pulo em +5.3 s
LID = V['s25'] + 4.05  # a tampa assenta no clipe do embrulho (início do clipe em +0.4 s)
F1E = w('s25', 'o', 2) - .3
SFX = [('swell', .05, -19)]
SFX += [('pop', w('s01', x) - .12, -20) for x in ('jeito', 'casa', 'momentos')]
SFX += [('whoosh', V['s02'] - .4, -18), ('chime', w('s02', 'natal') - .05, -14), ('sparkle', w('s02', 'natal'), -19)]
SFX += [('whoosh', V['s03'] - .45, -17), ('reveal', w('s03', 'campanha') - .15, -19), ('soft_hit', w('s03', 'ritual') - .06, -11), ('chime', w('s03', 'ritual'), -14), ('sparkle', w('s03', 'ritual') + .05, -17)]
SFX += [('whoosh', w('s03', 'e', 2) - .35, -18)]
SFX += [('pop', w('s04', 'tres') + .1 + i * .25, -17) for i in range(3)] + [('pop', w('s04', 'montar') - .1, -16), ('chime', w('s04', 'vamos') - .1, -20)]
for n, t in CS.items(): SFX += [('whoosh', t - .25, -16), ('soft_hit', t - .02, -16), ('reveal', t + .3, -19), ('chime', t + .5, -21)]
SFX += [('pop', w('s06', x) - .15, -15) for x in ('roupao', 'caneca', 'kit')]
SFX += [s for i in range(3) for s in (('whoosh', V['s08'] + .1 + i * .55, -21), ('paper', V['s08'] + .7 + i * .55, -21))] + [('pop', V['s08'] + 2.0, -18)]
SFX += [('lid', V['s09'] + .1, -13), ('chime', w('s09', 'dez') - .1, -12), ('sparkle', w('s09', 'dez'), -16), ('chime', w('s09', 'caixa') - .1, -15), ('sparkle', w('s09', 'eme'), -17)]
SFX += [('pop', w('s11', x) - .15, -16) for x in ('siena', 'lile', 'sprei', 'pausar', 'ge')] + [('whoosh', w('s11', 'ganha') - .3, -20)]
SFX += [('pop', w('s12', x) - .15, -19) for x in ('casa', 'serie', 'tarde')]
SFX += [('ribbon', V['s13'] - .3, -15), ('pop', w('s13', 'texturas') + .3, -18)]
SFX += [('pop', w('s15', x) - .2, -16) for x in ('toalhas', 'sprei', 'ge')] + [('whoosh', w('s15', 'ganha') - .3, -20)]
SFX += [('pop', w('s16', x) - .15, -19) for x in ('banho', 'toalha', 'ambiente')]
SFX += [('tick', V['s17'] - .05, -13), ('pop', w('s17', 'tarde') - .1, -18), ('pop', w('s17', 'banho') - .1, -18), ('chime', w('s17', 'brindes') - .1, -19), ('whoosh', w('s17', 'adicionais') + .15, -15), ('tick', w('s17', 'adicionais') + .4, -14)]
SFX += [('whoosh', V['s18'] - .35, -19), ('reveal', w('s19', 'quem') - .25, -18)]
SFX += [('pop', w('s20', x) - .15, -17) for x in ('manta', 'roupao', 'toalha', 'cha', 'aroma')] + [('tick', w('s20', 'e') - .15, -19)]
SFX += [('whoosh', V['s21'] - .35, -19)]
SFX += [('whoosh', w('s22', 'duas') - .1, -19), ('paper', w('s22', 'duas') + .55, -20), ('whoosh', w('s22', 'pecas') - .1, -19), ('paper', w('s22', 'pecas') + .55, -20), ('pop', w('s22', 'duas') - .05, -17), ('chime', w('s22', 'dez') - .1, -12), ('sparkle', w('s22', 'dez'), -16)]
SFX += [('pop', V['s23'] + .2 + i * .25, -19) for i in range(3)] + [s for x in ('pe', 'eme', 'ge') for s in (('tick', w('s23', x) - .1, -14), ('chime', w('s23', x) - .05, -20))] + [('pop', w('s23', 'abaixo') - .1, -17)]
SFX += [('paper', V['s25'] - .2, -12), ('ribbon', w('s25', 'cuidado') - .2, -17), ('lid', LID, -11)]
SFX += [('pen', w('s25', 'explica'), -11)]
SFX += [('pop', w('s26', x) - .08, -19) for x in ('escutem', 'apresentem', 'ajudem')] + [('chime', w('s26', 'caixa') - .1, -16)]
SFX += [('lights_on', LB0 + .3, -11), ('twinkle', LB0 + 2.2, -19), ('chime', w('s27', 'sentido'), -20), ('soft_hit', V['s28'] - .06, -14), ('sparkle', V['s28'], -12), ('twinkle', V['s28'] + .6, -17)]
SFX += [('soft_hit', END + .55, -14), ('chime', END + 1.2, -13), ('sparkle', END + 1.25, -18)]
AMB = [('amb_natal', 0, V['s02'] - .1), ('amb_loja', w('s03', 'e', 2) - .1, V['s04'] - .3), ('amb_casa', V['s07'] - .3, V['s08'] - .3), ('amb_casa', V['s12'] - .3, V['s13'] - .3),
       ('amb_casa', V['s16'] - .3, V['s17'] - .3), ('amb_loja', V['s21'] - .3, V['s22'] - .3), ('amb_loja', V['s25'] - .3, F1E + .1), ('amb_natal', LB0, END + .4)]
AMB_DB = -15
mus_db, MARGIN = -11, 18
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/music.mp3', '-af', 'aresample=44100', 'audio/music.wav'], check=True)
def pcm(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *args, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
mus = pcm(['-i', 'audio/music.wav']) * 10 ** (mus_db / 20)
inp, fc, idx, vo, segs = ['-i', 'audio/music.wav'], [], 1, [], []
for k, at in V.items():
    inp += ['-i', f'audio/vo/{k}.mp3']; x = pcm(['-i', f'audio/vo/{k}.mp3']); e = len(x) / 16000 / TEMPO
    fc.append(f"[{idx}:a]atempo={TEMPO},aresample=44100,aformat=channel_layouts=stereo,adelay={int(at * 1000)}|{int(at * 1000)}[v{idx}]"); vo.append(f'[v{idx}]'); idx += 1
    m = mus[int(at * 16000):int((at + e) * 16000)]; d = min(-4.0, (rms(x) - MARGIN) - rms(m)); segs.append((at, at + e, 1 - 10 ** (d / 20)))
fc.append(''.join(vo) + f"amix=inputs={len(vo)}:normalize=0,highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB,aecho=0.8:0.5:60:0.06,asplit=2[vo][vsc]")
sx = []
for j, (k, t, g) in enumerate(SFX):
    inp += ['-i', f'audio/sfx/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(max(0, t) * 1000)}|{int(max(0, t) * 1000)}[s{j}]"); sx.append(f'[s{j}]'); idx += 1
for j, (k, a, b) in enumerate(AMB):
    inp += ['-i', f'audio/sfx/{k}.mp3']; d = min(b - a, 19.5)
    fc.append(f"[{idx}:a]atrim=0:{d:.2f},asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st={d - .6:.2f}:d=0.6,aresample=44100,aformat=channel_layouts=stereo,volume={AMB_DB}dB,adelay={int(a * 1000)}|{int(a * 1000)}[am{j}]"); sx.append(f'[am{j}]'); idx += 1
terms = [f"{d:.3f}*clip((t-{a - .35:.2f})/0.35,0,1)*clip(({b + .6:.2f}-t)/0.6,0,1)" for a, b, d in segs]
chain = '[0:a]aresample=44100,aformat=channel_layouts=stereo,volume=' + f'{mus_db}dB'
for i in range(0, len(terms), 12):
    ex = '0'
    for tm in terms[i:i + 12]: ex = f'max({ex},{tm})'
    chain += f",volume='1-{ex}':eval=frame"
fc.append(chain + '[mus0]')
fc.append("[mus0][vsc]sidechaincompress=threshold=0.05:ratio=2:attack=40:release=500[mus]")
fc.append('[mus][vo]' + ''.join(sx) + f"amix=inputs={2 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{DUR},afade=t=in:d=0.3,afade=t=out:st={DUR - 1.5}:d=1.5[out]")
open('audio/fc.txt', 'w').write(';'.join(fc))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex_script', 'audio/fc.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('mix ok', len(SFX), 'efeitos')
