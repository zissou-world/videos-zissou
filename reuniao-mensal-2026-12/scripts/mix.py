"""Mixa narração, trilha (partes A e B) e efeitos; a trilha abaixa sob cada fala (voz ~18 dB acima); −14 LUFS.
Uso: python3 scripts/mix.py  -> public/mix.wav"""
import json, subprocess, numpy as np
T = json.load(open('src/film.json')); DUR = T['duration']; Wd = T['words']; V = T['vo']; CH = {c['n']: c['t'] for c in T['chapters']}; END = T['end']
def w(line, word, n=1):
    k = 0
    for x in Wd:
        if x['line'] == line and x['w'] == word:
            k += 1
            if k == n: return x['t']
    raise SystemExit(f'{line} {word}')
CUT = CH[4]
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/music_A.mp3', '-i', 'audio/music_B.mp3', '-filter_complex',
                f"[0:a]aresample=44100,atrim=0:{CUT},afade=t=out:st={CUT - .25}:d=0.25[a];[1:a]aresample=44100,afade=t=in:d=0.04[b];[a][b]concat=n=2:v=0:a=1[m]",
                '-map', '[m]', 'audio/music.wav'], check=True)
WHIPS = [49.33, 58.29, 64.09, 120.44, 159.19, 167.89, 179.94, 188.09, 195.19, 202.69]
SFX = [('swell', .1, -17), ('whoosh', .9, -15), ('impact', 2.4, -11), ('reveal', 2.45, -16), ('whoosh', 6.8, -14), ('reveal', 7.45, -15)]
SFX += [s for n, t in CH.items() for s in (('whoosh', t - .25, -17), ('reveal', t + .35, -20))]
SFX += [('whoosh', t - .18, -17) for t in WHIPS]
SFX += [('impact', V['r08'] - .05, -9), ('cheer', V['r08'] + .2, -16), ('impact', w('r10', 'cinco') - .05, -11), ('reveal', w('r10', 'cinco'), -17), ('pop', w('r11', 'mil') - .1, -18),
        ('pop', w('r12', 'duas') - .1, -15), ('reveal', w('r13', 'trinta') - .1, -18), ('pop', w('r13', 'bi') - .1, -19), ('pop', w('r15', 'duzentos') - .1, -18), ('reveal', w('r15', 'crescimento') - .1, -16),
        ('impact', w('r16', 'conquista') - .05, -12), ('cheer', w('r16', 'conquista'), -18), ('reveal', w('r17', 'pessoas') - .1, -17)]
SFX += [('pop', w('r18', x) - .12, -19) for x in ('planejamento', 'criatividade', 'tecnologia', 'dedicacao', 'atendimento', 'operacao', 'logistica')]
SFX += [('whoosh', w('r19', 'linha') - .4, -19), ('whoosh', w('r19', 'tantos') - .3, -19), ('pop', w('r24', 'be') - .25, -17), ('reveal', V['r24'] - .15, -18)]
SFX += [('pop', w('r25', x) - .3, -19) for x in ('talentos', 'promocoes', 'ferramentas')] + [('reveal', V['r27'] - .2, -17)]
SFX += [('tick', V['r28'] - .05, -15), ('drumroll', V['r29'] - 1.4, -18), ('impact', V['r29'] - .05, -8), ('cheer', V['r29'] + .15, -14)]
SFX += [('pop', w('r31', x) - .12, -18) for x in ('presentear', 'renovar', 'realizar', 'noites')]
SFX += [('pop', w('r32', 'preparou') - .2, -19), ('pop', w('r33', 'quinze') - .2, -18), ('pop', w('r33', 'vinte') - .2, -18)]
SFX += [('pop', w('r34', x) - .25, -20) for x in ('credito', 'condicoes', 'parcelamento')]
SFX += [('reveal', w('r37', 'premiacoes') - .2, -17), ('pop', w('r37', 'semanais') - .2, -18), ('pop', w('r37', 'mensal') - .2, -17), ('cheer', w('r37', 'energia'), -18),
        ('impact', w('r39', 'superando') - .05, -11), ('cheer', w('r39', 'superando'), -16)]
SFX += [('cheer', V['r39b'] - .05, -13), ('impact', V['r39b'] - .08, -14)] + [('pop', V['r39b'] + .9 + i * .16, -22) for i in range(8)]
SFX += [('reveal', w('r39c', 'completa'), -17)] + [('pop', w('r39c', 'completa') + i * .25, -20) for i in range(3)]
SFX += [('impact', w('r47', 'limite') + .5, -14), ('reveal', w('r47', 'nova') - .1, -15), ('tick', w('r48', 'dois', 2) - .1, -14), ('reveal', w('r48', 'dois', 2), -16),
        ('swell', V['r49'] - 1.5, -19), ('impact', V['r50'] - .05, -8), ('cheer', V['r50'] + .1, -13), ('swell', END + 4.6, -19), ('reveal', END + 8.0, -14), ('impact', END + 8.1, -15)]
mus_db, MARGIN = -11, 18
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
th = w('r50', 'vez') + .45
inp += ['-i', 'audio/sfx/buzina_zissou.mp3']
fc.append(f"[{idx}:a]atrim=0:1.6,afade=t=out:st=1.2:d=0.4,aresample=44100,aformat=channel_layouts=stereo,volume=-8dB,adelay={int(th * 1000)}|{int(th * 1000)}[horn]"); sx.append('[horn]')
# ducking expression built in chunks (ffmpeg expression nesting limit)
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
