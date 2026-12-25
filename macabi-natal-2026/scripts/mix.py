"""Mix do Stories: trilha original + efeitos discretos nos momentos da animação; −14 LUFS, pico −1 dB. Uso: python3 scripts/mix.py -> public/mix.wav"""
import json, subprocess
D = 12.0
STAR = 4.35; FLASH = STAR + .62; LIGHTS = FLASH + .05; TXT1, TXT2 = 5.75, 6.55
SFX = [('whoosh', .35, -24), ('sparkle', 1.2, -27), ('whoosh', 2.1, -26), ('sparkle', 3.0, -27), ('swell', STAR - 1.3, -21), ('whoosh', STAR + .1, -22),
       ('impact', FLASH - .02, -23), ('chime', FLASH, -18), ('lights_on', LIGHTS + .15, -24), ('reveal', TXT1 - .25, -22), ('sparkle', TXT2 + .1, -21), ('twinkle', 9.0, -25)]
inp = ['-i', 'audio/music.mp3'] + sum([['-i', f'audio/sfx/{k}.mp3'] for k, *_ in SFX], [])
fc = [f'[0:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st={D - 1.2}:d=1.2[m]']
for j, (k, t, g) in enumerate(SFX):
    ms = int(t * 1000); fc.append(f'[{j + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g}dB,adelay={ms}|{ms}[s{j}]')
fc.append('[m]' + ''.join(f'[s{j}]' for j in range(len(SFX))) + f'amix=inputs={len(SFX) + 1}:normalize=0:duration=first,apad=whole_dur={D},atrim=0:{D}[out]')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('mix ok')
