"""Mixa narração, trilha e efeitos no tempo do timeline.json; normaliza para -14 LUFS. Uso: python3 scripts/mix.py"""
import json, subprocess
T = json.load(open('timeline.json')); PRE = T['intro']; DUR = T['duration'] + PRE; R = T['reveal']
W = json.load(open('src/words.json'))
def wl(line, w, n=1):
    k = 0
    for x in W:
        if x['line'] == line and x['w'] == w:
            k += 1
            if k == n: return x['t']
    raise SystemExit(f'{line} {w}')
SFX = [('whoosh', 4.0, -22), ('whoosh', 16.4, -20), ('whoosh', 27.0, -19), ('reveal', wl('n5', 'mais') - .3, -20), ('whoosh', 32.8, -21), ('reveal', wl('n6', 'setenta') - .25, -18),
       ('swell', R - 2.0, -16), ('drumroll', R - 1.75, -19), ('impact', R - .02, -8), ('reveal', R + .05, -17), ('pop', T['vo']['n9'] - .1, -18),
       ('pop', wl('n10', 'mil') - .15, -20), ('pop', wl('n10', 'trinta') - .15, -20), ('pop', wl('n10', 'dezenove') - .15, -20), ('pop', wl('n10', 'seiscentos') - .15, -19),
       ('whoosh', 61.6, -21), ('whoosh', 67.4, -21), ('reveal', wl('n13', 'campeao') - .1, -19), ('whoosh', 82.0, -22), ('whoosh', T['vo']['n14b'] - .6, -22), ('reveal', wl('n14c', 'impressionante') - .3, -21), ('reveal', T['vo']['n15'] - .2, -20),
       ('whoosh', 112.3, -21), ('pop', wl('n17', 'acoes') - .2, -20), ('pop', wl('n17', 'cashback') - .2, -20), ('pop', wl('n18', 'premiacoes') - .2, -20), ('pop', wl('n18', 'incentivos') - .2, -20),
       ('whoosh', 137.4, -21), ('impact', 140.25, -12), ('reveal', 140.3, -18)]
SFX = [(k, t + PRE, g) for k, t, g in SFX] + [('swell', .1, -17), ('whoosh', .9, -15), ('impact', 2.33, -11), ('reveal', 2.4, -16), ('whoosh', 3.75, -14)]
inp, fc, idx, vo = ['-i', 'audio/music.mp3'], [], 1, []
for k, at in T['vo'].items():
    inp += ['-i', f'audio/vo/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int((at + PRE) * 1000)}|{int((at + PRE) * 1000)}[v{idx}]"); vo.append(f'[v{idx}]'); idx += 1
fc.append(''.join(vo) + f"amix=inputs={len(vo)}:normalize=0,highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB,aecho=0.8:0.5:60:0.06,asplit=2[vo][vsc]")
sx = []
for j, (k, t, g) in enumerate(SFX):
    inp += ['-i', f'audio/sfx/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[s{j}]"); sx.append(f'[s{j}]'); idx += 1
fc.append("[0:a]aresample=44100,aformat=channel_layouts=stereo,volume=-7dB[mus0]")
fc.append("[mus0][vsc]sidechaincompress=threshold=0.035:ratio=3.5:attack=40:release=500[mus]")
fc.append('[mus][vo]' + ''.join(sx) + f"amix=inputs={2 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{DUR},afade=t=in:d=0.4,afade=t=out:st={DUR - 1.4}:d=1.4[out]")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'audio/mix.wav'], check=True)
print('mix ok')
