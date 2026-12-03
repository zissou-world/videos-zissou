"""Mixa narração, trilha e efeitos; a trilha abaixa sob cada fala (voz ~18 dB acima); −14 LUFS. Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess, numpy as np
T = json.load(open('src/film.json')); DUR = T['duration']; Wd = T['words']; V = T['vo']; CH = {c['n']: c['t'] for c in T['chapters']}; END = T['end']; CARD = T['card']
def w(line, word, n=1):
    k = 0
    for x in Wd:
        if x['line'] == line and x['w'] == word:
            k += 1
            if k == n: return x['t']
    raise SystemExit(f'{line} {word}')
G2C = [w('s24', 'conversa') - .12, w('s24', 'oportunidade') - .12]
WHIPS = [V['s08'] - .33, V['s09'] - .33, V['s10'] - .33, V['s12'] - .33, V['s15'] - .33, V['s19'] - .33, *G2C]
SFX = [('swell', .1, -17), ('whoosh', .9, -15), ('impact', 2.4, -11), ('reveal', 2.45, -16), ('whoosh', 5.5, -13), ('reveal', 6.15, -15)]
SFX += [s for n, t in CH.items() for s in (('whoosh', t - .25, -16), ('reveal', t + .3, -19), ('braam', t - .02, -19))]
SFX += [('whoosh', t - .18, -17) for t in WHIPS]
SFX += [('impact', V['s01'] - .05, -16), ('reveal', w('s01', 'segredos'), -18)]
SFX += [('whoosh', w('s02', 'rapido') - .3, -12), ('impact', w('s02', 'rapido') - .05, -9), ('sub_drop', w('s02', 'devagar') - .05, -14), ('swell', w('s02', 'devagar') - .2, -20), ('pop', V['s03'] - .1, -17)]
SFX += [('pop', w('s04', 'chama') - .1, -18), ('pop', w('s04', 'chama') + .55, -19), ('tick', w('s04', 'pressa') - .1, -18)]
SFX += [('impact', V['s06'] - .05, -14)] + [('reveal', V[k] - .15, -18) for k in ('s07', 's08', 's09', 's10')]
SFX += [('pop', w('s11', x) - .1, -16) for x in ('escutem', 'se', 'criem')]
SFX += [('pop', w('s12', 'problema') - .1, -17), ('whoosh', w('s12', 'apresentar') - .2, -19), ('pop', w('s12', 'solucao') - .1, -16)]
SFX += [('pop', w('s13', 'especialistas') - .1, -16), ('pop', w('s13', 'conhecem') - .1, -18), ('reveal', w('s13', 'ajudar') - .1, -17)]
SFX += [('reveal', w('s14', 'negociacao') - .1, -17), ('impact', w('s15', 'aumenta') - .05, -13), ('reveal', w('s15', 'natural') - .1, -18), ('reveal', w('s16', 'sejam') - .2, -17)]
SFX += [('snap', w('s17', 'colchoes') + .35, -12), ('impact', V['s18'] - .05, -12), ('swell', w('s18', 'melhorar') - .3, -18), ('reveal', w('s18', 'dias'), -16)]
SFX += [('whoosh', w('s19', 'pessoa') - .4, -18)] + [('pop', w('s19', x) - .1, -17) for x in ('pessoa', 'historia', 'necessidade')]
SFX += [('snap', w('s20', 'produtos') + .3, -14), ('reveal', w('s20', 'diferenca') - .1, -16), ('swell', V['s21'] - 1.6, -17)]
SFX += [s for k in ('s21', 's22', 's23') for s in (('impact', V[k] - .05, -8), ('braam', V[k] - .03, -16))] + [('sub_drop', V['s23'] - .03, -13)]
SFX += [('whoosh', w('s24', 'atendimento') - .3, -16)] + [('whoosh', t - .15, -15) for t in G2C]
SFX += [('swell', V['s25'] - .3, -19), ('reveal', w('s25', 'especiais') - .1, -15), ('drumroll', V['s26'] - 1.3, -19)]
SFX += [('impact', V['s26'] - .05, -7), ('cheer', V['s26'] + .1, -12), ('reveal', END + .9, -15), ('impact', END + .95, -15), ('braam', END + .9, -19)]
AMB = [('amb_loja', 6.25, V['s02'] - .1), ('amb_loja', CH[1] + CARD, V['s05'] - .5), ('amb_loja', V['s05'] - .35, CH[2] + .1), ('amb_casa', CH[2] + CARD, V['s08'] - .3),
       ('amb_cidade', V['s08'] - .35, V['s09'] - .3), ('amb_loja', V['s09'] - .35, CH[3] + .1), ('amb_loja', CH[3] + CARD, V['s12'] - .3), ('amb_loja', V['s13'] - .35, CH[4] + .1),
       ('amb_loja', V['s15'] - .35, V['s16'] - .3), ('amb_cidade', V['s18'] - .35, V['s19'] - .3), ('amb_cidade', V['s20'] - .35, V['s21'] - .3), ('amb_loja', V['s24'] - .35, V['s25'] - .3)]
AMB_DB = -13
mus_db, MARGIN = -11, 18
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/music.mp3', '-af', 'aresample=44100', 'audio/music.wav'], check=True)
def pcm(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *args, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
mus = pcm(['-i', 'audio/music.wav']) * 10 ** (mus_db / 20)
inp, fc, idx, vo, segs = ['-i', 'audio/music.wav'], [], 1, [], []
for k, at in V.items():
    inp += ['-i', f'audio/vo/{k}.mp3']; x = pcm(['-i', f'audio/vo/{k}.mp3']); e = len(x) / 16000
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(at * 1000)}|{int(at * 1000)}[v{idx}]"); vo.append(f'[v{idx}]'); idx += 1
    m = mus[int(at * 16000):int((at + e) * 16000)]; d = min(-4.0, (rms(x) - MARGIN) - rms(m)); segs.append((at, at + e, 1 - 10 ** (d / 20)))
fc.append(''.join(vo) + f"amix=inputs={len(vo)}:normalize=0,highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB,aecho=0.8:0.5:60:0.06,asplit=2[vo][vsc]")
sx = []
for j, (k, t, g) in enumerate(SFX):
    inp += ['-i', f'audio/sfx/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[s{j}]"); sx.append(f'[s{j}]'); idx += 1
for j, (k, a, b) in enumerate(AMB):
    inp += ['-i', f'audio/sfx/{k}.mp3']; d = b - a
    fc.append(f"[{idx}:a]atrim=0:{d:.2f},asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st={d - .6:.2f}:d=0.6,aresample=44100,aformat=channel_layouts=stereo,volume={AMB_DB}dB,adelay={int(a * 1000)}|{int(a * 1000)}[am{j}]"); sx.append(f'[am{j}]'); idx += 1
th = w('s26', 'time') + .45  # buzina Zissou logo depois do "Bora vender, time!"
inp += ['-i', 'audio/sfx/buzina_zissou.mp3']
fc.append(f"[{idx}:a]atrim=0:1.6,afade=t=out:st=1.2:d=0.4,aresample=44100,aformat=channel_layouts=stereo,volume=-8dB,adelay={int(th * 1000)}|{int(th * 1000)}[horn]"); sx.append('[horn]')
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
