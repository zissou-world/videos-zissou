"""Mede em que instante cada clipe com fala pronuncia a linha (correlação entre o áudio do clipe e o áudio de referência)
e grava audio/offsets.json. Também transcreve o áudio do clipe para conferir. Uso: python3 scripts/lag.py [clipe ...]"""
import json, os, subprocess, sys, uuid, urllib.request
import numpy as np
M = {'A3': ('a3_d01', [('d01', .4)]), 'A4': ('a4_d02', [('d02', .5)]), 'B2': ('b2_d04', [('d04', .4)]), 'B3': ('b3_d05', [('d05', .3)]),
     'C3': ('c3_d06', [('d06', .5)]), 'C4': ('c4_d07', [('d07', .3), ('d08', 1.4)]), 'D1a': ('d1a_d09', [('d09', .4)]), 'D1b': ('d1b_d11', [('d11', .4)]),
     'D2': ('d2_d10', [('d10k', .4)]), 'F4': ('f4_d14', [('d14', .6)])}
def pcm(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout, dtype=np.int16).astype(float)
env = lambda a: np.array([np.sqrt(np.mean(a[i:i + 80] ** 2)) for i in range(0, len(a) - 80, 80)])  # 10 ms
def stt(p):
    data = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vn', '-ac', '1', '-ar', '16000', '-f', 'wav', '-'], capture_output=True).stdout
    bd = uuid.uuid4().hex
    body = (f'--{bd}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode() + data + f'\r\n--{bd}--\r\n'.encode()
    r = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': f'multipart/form-data; boundary={bd}'})
    return json.load(urllib.request.urlopen(r, timeout=120))['text']
OFF = json.load(open('audio/offsets.json')) if os.path.exists('audio/offsets.json') else {}
for c in (sys.argv[1:] or M):
    f = f'ref/raw/{c}.mp4'
    if not os.path.exists(f): continue
    ref, lines = M[c]; eg, er = env(pcm(f)), env(pcm(f'audio/ref/{ref}.mp3')); n = min(len(eg), len(er)); eg, er = eg[:n], er[:n]
    best = max(range(-80, 81), key=lambda s: np.corrcoef(np.roll(eg, s), er)[0, 1]); r = np.corrcoef(np.roll(eg, best), er)[0, 1]
    lag = -best / 100   # o clipe fala `lag` segundos depois da referência
    for k, o in lines: OFF[k] = round(o + lag, 3)
    print(f'{c}: atraso {lag:+.2f}s  correlação {r:.2f}  | {stt(f)}')
json.dump(OFF, open('audio/offsets.json', 'w'), indent=1)
