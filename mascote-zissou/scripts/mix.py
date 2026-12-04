"""Mixagem: trilha + efeitos no tempo das reações -> public/mix.wav (-14 LUFS). Uso: python3 scripts/mix.py"""
import json, subprocess
T = json.load(open('src/timeline.json')); R0, S, n = T['intro'], T['seg'], len(T['reactions']); D = round(R0 + n * S + T['outro'], 3); OUT = round(R0 + n * S, 3)
r = lambda i, x: R0 + i * S + x
FX = [('fall', .05, -8), ('squish', .6, -4), ('twinkle', 1.12, -10),
      ('boing', r(0, .3), -6), ('squish', r(0, .76), -6), ('twinkle', r(0, 1.6), -6),
      ('sparkle', r(1, .35), -6), ('boing', r(1, .4), -12), ('boing', r(1, 1.25), -14),
      ('slide_up', r(2, .25), -5), ('squish', r(2, .74), -5),
      ('bubble', r(3, .7), -8), ('bubble', r(3, 1.0), -7), ('bubble', r(3, 1.3), -6), ('ding', r(3, 2.25), -4), ('boing', r(3, 2.35), -12),
      ('swish', r(4, .38), -6), ('shine', r(4, .9), -6),
      ('heart', r(5, .4), -6), ('sparkle', r(5, .45), -14),
      ('sad', r(6, .45), -6),
      ('sleepy', r(7, .5), -8), ('snore', r(7, 2.45), -4),
      ('boing', r(8, .25), -6), ('spin', r(8, .32), -5), ('confetti', r(8, .9), -3), ('squish', r(8, 1.15), -5),
      ('boing', OUT + .3, -8), ('squish', OUT + .76, -8), ('sparkle', OUT + .5, -10), ('buzina_zissou', OUT + 1.0, -6)]
ins = ['-i', 'audio/music.mp3'] + sum([['-i', f'audio/sfx/{k}.mp3'] for k, _, _ in FX], [])
fc = [f'[0:a]atrim=0:{D},volume=-4dB,afade=t=out:st={D - .8:.3f}:d=0.8[m]']
for i, (k, t, db) in enumerate(FX, 1):
    ms = int(t * 1000); fc.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={ms}|{ms}[s{i}]')
fc.append('[m]aformat=sample_rates=48000:channel_layouts=stereo[mm]')
fc.append('[mm]' + ''.join(f'[s{i}]' for i in range(1, len(FX) + 1)) + f'amix=inputs={len(FX) + 1}:normalize=0:duration=first,atrim=0:{D}[x]')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fc), '-map', '[x]', 'audio/mix_raw.wav'], check=True)
j = subprocess.run(['ffmpeg', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(j[j.rindex('{'):])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('ok', D)
