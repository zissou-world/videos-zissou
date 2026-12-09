"""Mixa locução, trilha e efeitos; a trilha abaixa sob cada fala (voz ~18 dB acima); −14 LUFS. Uso: python3 scripts/mix.py -> public/mix.wav
Os tempos vêm de src/Filme.jsx (SHOTS, VO, M0) e src/Marca.jsx (T)."""
import json, re, subprocess, numpy as np
src = open('src/Filme.jsx').read(); msrc = open('src/Marca.jsx').read()
M0 = float(re.search(r'export const M0 = ([\d.]+)', src).group(1)); MD = float(re.search(r'MARCA_DUR = ([\d.]+)', msrc).group(1)); DUR = M0 + MD
VO = {k: float(eval(v.replace('M0', str(M0)))) for k, v in re.findall(r"(l\d): ([^,}]+)", re.search(r'export const VO = \{([^}]*)\}', src).group(1))}
SH = {k: float(a) for k, a in re.findall(r"k: '(p\d)', a: ([\d.]+)", src)}
T = {k: float(v) for k, v in re.findall(r"(\w+): ([\d.]+)", re.search(r'export const T = \{([^}]*)\}', msrc).group(1))}
MDL = 1.2  # a trilha entra 1,2 s depois: a batida da marca cai em M0 + T.hit e o acorde final no logo
SFX = [('whoosh', SH['p2'] - .5, -24), ('soft_hit', SH['p3'] - .02, -16), ('whoosh', SH['p4'] - .3, -16), ('whoosh', SH['p5'] - .35, -19), ('whoosh', SH['p6'] - .3, -17),
       ('reveal', M0 + T['w3'] - .1, -20), ('sparkle', M0 + T['logo'] + .5, -18)]
mus_db, MARGIN = -9, 18
def pcm(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *args, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
mus = np.concatenate([np.zeros(int(MDL * 16000)), pcm(['-i', 'audio/music.mp3'])]) * 10 ** (mus_db / 20)
inp, fc, idx, vo, segs = ['-i', 'audio/music.mp3'], [], 1, [], []
for k, at in VO.items():
    inp += ['-i', f'audio/vo/{k}.mp3']; x = pcm(['-i', f'audio/vo/{k}.mp3']); e = len(x) / 16000
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(at * 1000)}|{int(at * 1000)}[v{idx}]"); vo.append(f'[v{idx}]'); idx += 1
    m = mus[int(at * 16000):int((at + e) * 16000)]; d = min(-4.0, (rms(x) - MARGIN) - rms(m)); segs.append((at, at + e, 1 - 10 ** (d / 20)))
fc.append(''.join(vo) + f"amix=inputs={len(vo)}:normalize=0,highpass=f=70,equalizer=f=120:t=q:w=1:g=2,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB,aecho=0.8:0.6:70|140:0.10|0.05,asplit=2[vo][vsc]")
sx = []
for j, (k, t, g) in enumerate(SFX):
    inp += ['-i', f'audio/sfx/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(max(0, t) * 1000)}|{int(max(0, t) * 1000)}[s{j}]"); sx.append(f'[s{j}]'); idx += 1
ex = '0'
for a, b, d in segs: ex = f"max({ex},{d:.3f}*clip((t-{a - .35:.2f})/0.35,0,1)*clip(({b + .6:.2f}-t)/0.6,0,1))"
fc.append(f"[0:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(MDL * 1000)}|{int(MDL * 1000)},volume={mus_db}dB,volume='1-{ex}':eval=frame[mus0]")
fc.append("[mus0][vsc]sidechaincompress=threshold=0.05:ratio=2:attack=40:release=500[mus]")
fc.append('[mus][vo]' + ''.join(sx) + f"amix=inputs={2 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{DUR},afade=t=in:d=0.2,afade=t=out:st={DUR - 1.2}:d=1.2[out]")
open('audio/fc.txt', 'w').write(';'.join(fc))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex_script', 'audio/fc.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('mix ok', DUR, VO)
