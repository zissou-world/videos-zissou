"""Trilha do filme (sem locução): junta as duas versões da ElevenLabs Music e os efeitos; −14 LUFS. Uso: python3 scripts/mix.py -> public/mix.wav
A = versão 1 adiantada 1,3 s (a batida cai no "71", em 14,6 s) até 73,1 s · silêncio total até 73,7 · B = piano do começo, sozinho, sob "2026." ·
C = final da versão 2 a partir de 75,6 s (o acorde final cai no logo, por volta de 89,3 s)."""
import json, subprocess
D = 91.5
# som de trailer: subida de tensão termina no impacto (o pico da subida fica em 1,85 s), grave no 71 e no +38%,
# silêncio total de 73,15 a 73,7 e um grave suave quando entra "2026."
SFX = [('riser', 14.6 - 1.85, -7), ('boom', 14.58, -5), ('soft_hit', 14.58, -12), ('whoosh', 26.75, -13), ('soft_hit', 27.0, -18),
       ('whoosh', 35.6, -13), ('soft_hit', 36.05, -14), ('riser', 50.0 - 1.85, -7), ('boom', 49.98, -5), ('soft_hit', 49.98, -14),
       ('whoosh', 61.6, -13), ('soft_hit', 62.05, -14), ('boom2026', 73.7, -8), ('reveal', 87.1, -20), ('sparkle', 89.45, -15)]
inp = ['-i', 'audio/music_v1.mp3', '-i', 'audio/music_v1.mp3', '-i', 'audio/music_v2.mp3'] + sum([['-i', f'audio/sfx/{k}.mp3'] for k, _, _ in SFX], [])
fc = ['[0:a]atrim=start=1.3,asetpts=PTS-STARTPTS,afade=t=out:st=72.35:d=0.75,aresample=44100,aformat=channel_layouts=stereo[a]',
      '[1:a]atrim=start=1.6:end=5.6,asetpts=PTS-STARTPTS,volume=-4dB,afade=t=in:d=0.25,afade=t=out:st=2.6:d=1.4,aresample=44100,aformat=channel_layouts=stereo,adelay=73700|73700[b]',
      '[2:a]atrim=start=69.4,asetpts=PTS-STARTPTS,afade=t=in:d=1.6,aresample=44100,aformat=channel_layouts=stereo,adelay=75600|75600[c]']
sx = []
for j, (k, t, g) in enumerate(SFX):
    fc.append(f"[{3 + j}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[s{j}]"); sx.append(f'[s{j}]')
fc.append('[a][b][c]' + ''.join(sx) + f'amix=inputs={3 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{D},afade=t=in:d=0.4,afade=t=out:st={D - 1.0}:d=1.0[out]')
open('audio/fc.txt', 'w').write(';'.join(fc))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex_script', 'audio/fc.txt', '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
mm = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mm[mm.rindex('{'):mm.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'public/mix.wav'], check=True)
print('mix ok')
