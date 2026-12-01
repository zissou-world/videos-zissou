"""Mede, em cada fala, quantos dB a voz fica acima da trilha. Uso: python3 scripts/check_balance.py [ganho_musica_dB] [duck]"""
import json, subprocess, sys, numpy as np
T = json.load(open('timeline.json')); PRE = T['intro']
MUS = float(sys.argv[1]) if len(sys.argv) > 1 else -7; DUCK = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
def pcm(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *args, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
dur = T['duration'] + PRE
vo = np.zeros(int(dur * 16000) + 16000)
for k, at in T['vo'].items():
    x = pcm(['-i', f'audio/vo/{k}.mp3']); i = int((at + PRE) * 16000); vo[i:i + len(x)] += x[:len(vo) - i]
mus = pcm(['-i', 'audio/music.mp3']) * 10 ** (MUS / 20)
n = min(len(vo), len(mus)); vo, mus = vo[:n], mus[:n]
rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
for k, at in T['vo'].items():
    a = json.load(open(f'audio/vo/{k}.json')); e = a['character_end_times_seconds'][-1]
    i0, i1 = int((at + PRE) * 16000), int((at + PRE + e) * 16000)
    print(f"{k:5s} {at + PRE:6.1f}s  voz {rms(vo[i0:i1]):6.1f}  trilha {rms(mus[i0:i1] * DUCK):6.1f}  margem {rms(vo[i0:i1]) - rms(mus[i0:i1] * DUCK):5.1f} dB")
