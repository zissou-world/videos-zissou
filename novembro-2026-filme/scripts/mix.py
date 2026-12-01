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
       ('whoosh', T['podium'] - .3, -20), ('pop', wl('p1', 'dez') - .2, -18),
       ('reveal', wl('p2', 'silvia') - .3, -17), ('pop', wl('p2', 'loja') + .25, -19), ('reveal', wl('p3', 'luzia') - .3, -17), ('pop', wl('p3', 'loja') + .25, -19),
       ('reveal', wl('p4', 'margarida') - .3, -17), ('pop', wl('p4', 'loja') + .25, -19), ('swell', wl('p5', 'lucas') - 2.0, -17), ('impact', wl('p5', 'lucas') - .3, -9),
       ('cheer', wl('p5', 'lucas') - .1, -15), ('pop', wl('p5', 'loja') + .25, -18), ('reveal', T['vo']['p6'] - .2, -17),
       ('whoosh', 138.7, -21), ('pop', wl('n17', 'acoes') - .2, -20), ('pop', wl('n17', 'cashback') - .2, -20), ('pop', wl('n18', 'premiacoes') - .2, -20), ('pop', wl('n18', 'incentivos') - .2, -20),
       ('whoosh', 163.8, -21), ('impact', 166.65, -12), ('reveal', 166.7, -18)]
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
# per-line ducking: under each line the score drops just enough to sit ~16 dB below the voice; it comes back up in the pauses
import numpy as np
def pcm(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *args, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
MUS_DB, MARGIN = -11, 18
mus = pcm(['-i', 'audio/music.mp3']) * 10 ** (MUS_DB / 20)
rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
segs = []
for k, at in T['vo'].items():
    a = json.load(open(f'audio/vo/{k}.json')); e = a['character_end_times_seconds'][-1]; x = pcm(['-i', f'audio/vo/{k}.mp3'])
    t0, t1 = at + PRE, at + PRE + e; m = mus[int(t0 * 16000):int(t1 * 16000)]
    duck_db = min(-4.0, (rms(x) - MARGIN) - rms(m))          # always at least -4 dB under the voice
    segs.append((t0, t1, 1 - 10 ** (duck_db / 20)))
expr = '0'
for t0, t1, d in segs:
    w = f"{d:.3f}*clip((t-{t0 - .35:.2f})/0.35,0,1)*clip(({t1 + .6:.2f}-t)/0.6,0,1)"
    expr = f"max({expr},{w})"
fc.append(f"[0:a]aresample=44100,aformat=channel_layouts=stereo,volume={MUS_DB}dB,volume='1-{expr}':eval=frame[mus0]")
fc.append("[mus0][vsc]sidechaincompress=threshold=0.05:ratio=2:attack=40:release=500[mus]")
fc.append('[mus][vo]' + ''.join(sx) + f"amix=inputs={2 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{DUR},afade=t=in:d=0.4,afade=t=out:st={DUR - 1.4}:d=1.4[out]")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'audio/mix.wav'], check=True)
print('mix ok')
