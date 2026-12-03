"""Mixa narração, trilha (partes A e B) e efeitos; a trilha abaixa sob cada fala (voz ~18 dB acima); −14 LUFS.
Abertura de impacto (cold open) na frente e 1 s de silêncio antes de "Batemos um recorde!" e de "Dezembro chegou!".
Uso: python3 scripts/mix.py  -> public/mix_v4.wav"""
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
WHIPS = [49.33, 58.29, 64.09, 120.44, 159.19, 167.89, 179.94, 188.09, V['r38'] - .11]
SFX = [('heartbeat', .25, -12), ('heartbeat', 1.3, -16), ('swell', .1, -17), ('whoosh', .9, -15), ('impact', 2.4, -11), ('reveal', 2.45, -16), ('whoosh', 6.8, -14), ('reveal', 7.45, -15)]
SFX += [s for n, t in CH.items() for s in (('whoosh', t - .25, -17), ('reveal', t + .35, -20), ('braam', t - .02, -19))]
SFX += [('whoosh', t - .18, -17) for t in WHIPS]
SFX += [('impact', V['r08'] - .03, -9), ('sub_drop', V['r08'] - .03, -16), ('cheer', V['r08'] + .2, -16), ('impact', w('r10', 'cinco') - .05, -11), ('reveal', w('r10', 'cinco'), -17), ('pop', w('r11', 'mil') - .1, -18),
        ('pop', w('r12', 'duas') - .1, -15), ('reveal', w('r13', 'trinta') - .1, -18), ('pop', w('r13', 'bi') - .1, -19), ('pop', w('r15', 'duzentos') - .1, -18), ('reveal', w('r15', 'crescimento') - .1, -16),
        ('impact', w('r16', 'conquista') - .05, -12), ('cheer', w('r16', 'conquista'), -18), ('reveal', w('r17', 'pessoas') - .1, -17)]
SFX += [('pop', w('r18', x) - .12, -19) for x in ('planejamento', 'criatividade', 'tecnologia', 'dedicacao', 'atendimento', 'operacao', 'logistica')]
SFX += [('whoosh', w('r19', 'linha') - .4, -19), ('whoosh', w('r19', 'tantos') - .3, -19), ('pop', w('r24', 'be') - .25, -17), ('reveal', V['r24'] - .15, -18)]
SFX += [('pop', w('r25', x) - .3, -19) for x in ('talentos', 'promocoes', 'ferramentas')] + [('reveal', V['r27'] - .2, -17)]
SFX += [('tick', V['r28'] - .05, -15), ('drumroll', V['r29'] - 1.4, -18), ('impact', V['r29'] - .03, -8), ('sub_drop', V['r29'] - .03, -16), ('cheer', V['r29'] + .15, -14)]
SFX += [('pop', w('r31', x) - .12, -18) for x in ('presentear', 'renovar', 'realizar', 'noites')]
SFX += [('pop', w('r32', 'preparou') - .2, -19), ('pop', w('r33', 'quinze') - .2, -18), ('pop', w('r33', 'vinte') - .2, -18)]
SFX += [('pop', w('r34', x) - .25, -20) for x in ('credito', 'condicoes', 'parcelamento')]
SFX += [('impact', w('r39', 'superando') - .05, -11), ('cheer', w('r39', 'superando'), -16)]
SFX += [('cheer', V['r39b'] - .05, -13), ('impact', V['r39b'] - .08, -14)] + [('pop', V['r39b'] + .9 + i * .16, -22) for i in range(8)]
SFX += [('reveal', w('r39c', 'completa'), -17)] + [('pop', w('r39c', 'completa') + i * .25, -20) for i in range(3)]
SFX += [('impact', w('r47', 'limite') + .5, -14), ('reveal', w('r47', 'nova') - .1, -15), ('tick', w('r48', 'dois', 2) - .1, -14), ('reveal', w('r48', 'dois', 2), -16),
        ('swell', V['r49'] - 1.5, -19), ('impact', V['r50'] - .05, -8), ('cheer', V['r50'] + .1, -13), ('swell', END + 4.6, -19), ('heartbeat', END + 8.07, -7), ('heartbeat', END + 9.07, -9), ('heartbeat', END + 10.27, -13),
        ('reveal', END + 14.0, -14), ('impact', END + 14.1, -15), ('braam', END + 14.0, -19)]
SH = CH[5] - 209.25
AMB = [('amb_cidade', 10.75, 20.0), ('amb_escritorio', 23.65, 30.3), ('amb_loja', 30.2, 36.7), ('amb_escritorio', 77.0, 82.55), ('amb_loja', 88.5, 99.2), ('amb_loja', 105.85, 120.47),
       ('amb_escritorio', 128.45, 134.2), ('amb_natal', 147.25, 156.45), ('amb_natal', 159.16, 167.92), ('amb_casa', 167.86, 179.97), ('amb_natal', 179.91, 188.12), ('amb_loja', 188.06, V['r38'] - .1),
       ('amb_natal', 212.3 + SH, 216.45 + SH), ('amb_cidade', 216.4 + SH, 221.7 + SH), ('amb_cidade', 230.55 + SH, 237.7 + SH), ('amb_escritorio', 237.65 + SH, 248.15 + SH), ('amb_loja', 248.1 + SH, 253.35 + SH), ('amb_cidade', 253.3 + SH, 262.8 + SH)]
AMB_DB = -12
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
for j, (k, a, b) in enumerate(AMB):
    inp += ['-i', f'audio/sfx/{k}.mp3']; d = b - a
    fc.append(f"[{idx}:a]atrim=0:{d:.2f},asetpts=PTS-STARTPTS,afade=t=in:d=0.7,afade=t=out:st={d - .7:.2f}:d=0.7,aresample=44100,aformat=channel_layouts=stereo,volume={AMB_DB}dB,adelay={int(a * 1000)}|{int(a * 1000)}[am{j}]"); sx.append(f'[am{j}]'); idx += 1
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
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex_script', 'audio/fc.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_main.wav'], check=True)
# abertura de impacto: loja cheia, R$ 5,5 mi, "Batemos um recorde!" (o próprio som do filme nesse ponto) e corte seco para o silêncio
CO, HOLD, HS, REC = T['co'], T['hold'], T['holds'], T['rec']
BEATS = [(.45, -5), (1.45, -5), (2.4, -4), (3.6, -5), (4.35, -9), (5.1, -5), (5.7, -7), (6.0, -6), (6.3, -4)]  # coração (igual a BEATS no Reuniao.jsx)
COS = [('heartbeat', b - .03, g) for b, g in BEATS]
COS += [('whoosh', 2.2, -15), ('braam', 2.4, -13), ('amb_loja', 2.4, -5), ('whoosh', 3.45, -16), ('impact', 3.6, -14), ('reveal', 3.65, -17),
        ('whoosh', 4.95, -16), ('reveal', 5.1, -15), ('riser_hit', 4.75, -16)]
ci, cf = ['-i', 'audio/mix_main.wav'], []
for j, (k, t, g) in enumerate(COS):
    ci += ['-i', f'audio/sfx/{k}.mp3']; lim = ',atrim=0:1.2,afade=t=out:st=1.0:d=0.2' if k.startswith('amb') else ''
    cf.append(f"[{j + 1}:a]aresample=48000,aformat=channel_layouts=stereo{lim},volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[c{j}]")
seg = 38 / 30
# "Batemos um recorde!" na abertura sem a locução (a voz fica guardada para o momento real): só a trilha nesse ponto, impacto, grave e aplausos
ci += ['-i', 'audio/music.wav', '-i', 'audio/sfx/impact.mp3', '-i', 'audio/sfx/sub_drop.mp3', '-i', 'audio/sfx/cheer.mp3']; n0 = len(COS) + 1
cf.append(f"[{n0}:a]aresample=48000,aformat=channel_layouts=stereo,atrim={REC + .02:.3f}:{REC + .02 + seg:.3f},asetpts=PTS-STARTPTS,volume={mus_db + 3}dB,afade=t=out:st={seg - .22:.3f}:d=0.22[rm]")
cf.append(f"[{n0 + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=-9dB[ri];[{n0 + 2}:a]aresample=48000,aformat=channel_layouts=stereo,volume=-16dB[rs];[{n0 + 3}:a]aresample=48000,aformat=channel_layouts=stereo,volume=-15dB,adelay=150|150[rc]")
cf.append(f"[rm][ri][rs][rc]amix=inputs=4:normalize=0,atrim=0:{seg:.3f},afade=t=out:st={seg - .22:.3f}:d=0.22,adelay=6300|6300[rec]")
cf.append(''.join(f'[c{j}]' for j in range(len(COS))) + f"[rec]amix=inputs={len(COS) + 1}:normalize=0,apad,atrim=0:{CO}[co]")
cuts = [0, *HS, None]
for k in range(len(HS) + 1):
    a, b = cuts[k], cuts[k + 1]
    rng = f"atrim={a}" + (f":{b}" if b else '')
    fi = ',afade=t=in:d=0.01' if a else ''
    fo = f",afade=t=out:st={b - a - .015:.3f}:d=0.015" if b else ''
    cf.append(f"[0:a]{rng},asetpts=PTS-STARTPTS{fi}{fo}[m{k}]")
    if b: cf.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{HOLD}[z{k}]")
order = '[co]' + ''.join(f'[m{k}]' + (f'[z{k}]' if k < len(HS) else '') for k in range(len(HS) + 1))
cf.append(order + f"concat=n={2 * len(HS) + 2}:v=0:a=1[out]")
open('audio/fc_full.txt', 'w').write(';'.join(cf))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ci, '-filter_complex_script', 'audio/fc_full.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix_v4.wav'], check=True)
print('mix ok', len(SFX), 'efeitos')
