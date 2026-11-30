"""Mixa locução, trilha e efeitos no tempo do timeline.json; normaliza para -14 LUFS. Uso: python3 scripts/mix.py"""
import json, subprocess
T = json.load(open('timeline.json')); DUR = T['duration']; HIT = T['hit']
SFX = [('whoosh', 1.0, -20), ('whoosh', 2.3, -22), ('swell', HIT - 1.9, -18), ('drumroll', HIT - 1.78, -15), ('impact', HIT - .02, -6), ('reveal', HIT + .05, -16), ('cheer', HIT + .15, -12),
       ('pop', 13.55, -17), ('pop', 15.45, -17), ('pop', 17.25, -16), ('whoosh', 19.1, -19), ('reveal', 21.75, -17)]
SFX += [('tick', HIT - 1.2 + 1.1 * (1 - (1 - k / 7) ** 1.6), -24) for k in range(7)]   # counter ticks, speeding up
inp, fc, idx = ['-i', 'audio/music.mp3'], [], 1
vo = []
for k, at in T['vo'].items():
    inp += ['-i', f'audio/vo/{k}.mp3']
    g = 2.5 if k == 'v3' else 0
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(at * 1000)}|{int(at * 1000)}[v{idx}]"); vo.append(f'[v{idx}]'); idx += 1
fc.append(''.join(vo) + f"amix=inputs={len(vo)}:normalize=0,highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB,asplit=2[vo][vsc]")
sx = []
for j, (k, t, g) in enumerate(SFX):
    inp += ['-i', f'audio/sfx/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[s{j}]"); sx.append(f'[s{j}]'); idx += 1
inp += ['-i', 'audio/sfx/buzina_zissou.mp3']
fc.append(f"[{idx}:a]atrim=0:1.25,afade=t=out:st=0.95:d=0.3,aresample=44100,aformat=channel_layouts=stereo,volume=-4dB,adelay={int(T['horn'] * 1000)}|{int(T['horn'] * 1000)}[horn]"); sx.append('[horn]')
fc.append("[0:a]aresample=44100,aformat=channel_layouts=stereo,volume=-8dB[mus0]")
fc.append("[mus0][vsc]sidechaincompress=threshold=0.04:ratio=4:attack=30:release=400[mus]")
fc.append('[mus][vo]' + ''.join(sx) + f"amix=inputs={2 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{DUR},afade=t=in:d=0.05,afade=t=out:st={DUR - .25}:d=0.25[out]")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'audio/mix.wav'], check=True)
print('mix ok')
