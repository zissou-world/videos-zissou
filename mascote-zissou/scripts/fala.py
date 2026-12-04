"""Fala do mascote: voz com tom de personagem, tempos por letra, envelope de volume por quadro e mixagem.
Uso: python3 scripts/fala.py <voz>  (audio/fala/<voz>.mp3 + .json gerados pela ElevenLabs com timestamps)"""
import json, subprocess, sys, numpy as np
name = sys.argv[1] if len(sys.argv) > 1 else 'will'
PITCH = float(sys.argv[2]) if len(sys.argv) > 2 else 1.08
MUSIC = sys.argv[3] if len(sys.argv) > 3 else 'audio/music.mp3'
SFX = (sys.argv[4] if len(sys.argv) > 4 else '1') == '1'
T0, D, FPS = 1.0, 5.6, 30
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'audio/fala/{name}.mp3', '-af', (f'rubberband=pitch={PITCH},' if PITCH != 1 else '') + 'highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=5:release=80', '-ar', '48000', '-ac', '1', 'audio/fala/voz.wav'], check=True)
al = json.load(open(f'audio/fala/{name}.json'))
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'audio/fala/voz.wav', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout
x = np.frombuffer(raw, np.float32); hop = 48000 // FPS
env = [float(np.sqrt((x[i:i + hop] ** 2).mean())) for i in range(0, len(x), hop)]
mx = max(env); env = [round(e / mx, 3) for e in env]
json.dump({'t0': T0, 'dur': D, 'chars': al['characters'], 'start': al['character_start_times_seconds'], 'end': al['character_end_times_seconds'], 'env': env},
          open('src/fala.json', 'w'), ensure_ascii=False)
ms = int(T0 * 1000)
mv = '-22dB' if SFX else '-17dB'
fc = (f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms},apad,atrim=0:{D}[v];"
      f"[1:a]atrim=0:{D},aformat=sample_rates=48000:channel_layouts=stereo,volume={mv},afade=t=in:d=0.3,afade=t=out:st={D - 1.0:.2f}:d=1.0[m];")
if SFX:
    fc += ("[2:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=-12dB,adelay=480|480[s1];"
           "[3:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=-14dB,adelay=3200|3200[s2];"
           "[v][m][s1][s2]amix=inputs=4:normalize=0:duration=first[x]")
else:
    fc += "[v][m]amix=inputs=2:normalize=0:duration=first[x]"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'audio/fala/voz.wav', '-i', MUSIC, *(['-i', 'audio/sfx/boing.mp3', '-i', 'audio/sfx/twinkle.mp3'] if SFX else []),
                '-filter_complex', fc, '-map', '[x]', 'audio/fala_raw.wav'], check=True)
j = subprocess.run(['ffmpeg', '-i', 'audio/fala_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(j[j.rindex('{'):])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'audio/fala_raw.wav', '-af', af, '-ar', '48000', 'public/fala_mix.wav'], check=True)
print('ok', len(env), al['character_end_times_seconds'][-1])
