"""Mixa narração, trilha e efeitos de um episódio; a trilha abaixa sob cada fala (voz ~18 dB acima); −14 LUFS.
Uso: python3 scripts/mix.py ep01"""
import json, subprocess, sys, numpy as np
ep = sys.argv[1]; T = json.load(open('src/ep.json')); DUR = T['duration']; W = T['words']
def wl(line, w, n=1):
    k = 0
    for x in W:
        if x['line'] == line and x['w'] == w:
            k += 1
            if k == n: return x['t']
    raise SystemExit(f'{line} {w}')
V = T['vo']
SFX = [('swell', .1, -17), ('whoosh', .9, -15), ('impact', 2.33, -11), ('reveal', 2.4, -16), ('whoosh', 4.2, -15),
       ('whoosh', V['s2'] - .5, -21), ('swell', V['s3'] - 1.9, -18), ('impact', V['s3'] - .05, -9), ('reveal', V['s3'], -17), ('pop', wl('s3', 'mil') - .1, -18), ('pop', wl('s3', 'recordes') - .1, -17),
       ('whoosh', V['s4'] - .5, -21), ('impact', V['s5'] - .05, -10), ('cheer', V['s5'] + .3, -16), ('whoosh', V['s6'] - .4, -20), ('reveal', wl('s6', 'superamos') - .1, -16),
       ('whoosh', V['s7'] - .4, -21), ('whoosh', V['s8'] - .4, -20)] + [('pop', wl('s8', w) - .08, -19) for w in ('guerreiro', 'unido', 'acredita', 'sonha', 'vontade')] + [
       ('whoosh', V['s9'] - .6, -22), ('reveal', V['s10'] - .1, -18), ('whoosh', V['s11'] - .5, -21), ('tick', wl('s11', 'hoje') - .1, -16), ('whoosh', V['s12'] - .5, -21),
       ('impact', V['s13'] - .05, -10), ('cheer', V['s13'] + .2, -15), ('reveal', T['voEnd'] + .9, -16)]
mus_db, MARGIN = -11, 18
def pcm(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *args, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
mus = pcm(['-i', f'audio/{ep}_music.mp3']) * 10 ** (mus_db / 20)
inp, fc, idx, vo, segs = ['-i', f'audio/{ep}_music.mp3'], [], 1, [], []
for k, at in V.items():
    inp += ['-i', f'audio/vo/{ep}/{k}.mp3']; x = pcm(['-i', f'audio/vo/{ep}/{k}.mp3']); e = len(x) / 16000
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(at * 1000)}|{int(at * 1000)}[v{idx}]"); vo.append(f'[v{idx}]'); idx += 1
    m = mus[int(at * 16000):int((at + e) * 16000)]; d = min(-4.0, (rms(x) - MARGIN) - rms(m)); segs.append((at, at + e, 1 - 10 ** (d / 20)))
fc.append(''.join(vo) + f"amix=inputs={len(vo)}:normalize=0,highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB,aecho=0.8:0.5:60:0.06,asplit=2[vo][vsc]")
sx = []
for j, (k, t, g) in enumerate(SFX):
    inp += ['-i', f'audio/sfx/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[s{j}]"); sx.append(f'[s{j}]'); idx += 1
th = wl('s13', 'time') + .25
inp += ['-i', 'audio/sfx/buzina_zissou.mp3']
fc.append(f"[{idx}:a]atrim=0:1.6,afade=t=out:st=1.2:d=0.4,aresample=44100,aformat=channel_layouts=stereo,volume=-6dB,adelay={int(th * 1000)}|{int(th * 1000)}[horn]"); sx.append('[horn]')
expr = '0'
for a, b, d in segs: expr = f"max({expr},{d:.3f}*clip((t-{a - .35:.2f})/0.35,0,1)*clip(({b + .6:.2f}-t)/0.6,0,1))"
fc.append(f"[0:a]aresample=44100,aformat=channel_layouts=stereo,volume={mus_db}dB,volume='1-{expr}':eval=frame[mus0]")
fc.append("[mus0][vsc]sidechaincompress=threshold=0.05:ratio=2:attack=40:release=500[mus]")
fc.append('[mus][vo]' + ''.join(sx) + f"amix=inputs={2 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{DUR},afade=t=in:d=0.3,afade=t=out:st={DUR - 1.2}:d=1.2[out]")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ar', '48000', f'audio/{ep}_mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'audio/{ep}_mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'audio/{ep}_mix_raw.wav', '-af', af, '-ar', '48000', f'audio/{ep}_mix.wav'], check=True)
print('mix ok')
