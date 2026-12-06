"""Nosso Padrão: reamostra os takes do HeyGen (feitos na linha do tempo v1) para a linha do tempo atual (src/np.json).
Cada quadro do filme pega o quadro do take que corresponde ao mesmo instante da fala original (mapa 'retime'),
então boca e voz acelerada continuam sincronizadas. Saída: public/np/take_W_ft.mp4 e take_C_ft.mp4, já no tempo do filme.
Uso: python3 scripts/np_retake.py"""
import json, subprocess, bisect
import numpy as np
FPS, W, H = 30, 1920, 1080
d = json.load(open('src/np.json')); D = d['dur']; R = d['retime']; PAD = .5
RA = [r[0] for r in R]
def old_t(t):
    i = max(0, bisect.bisect_right(RA, t) - 1); na, nb, oa, ob = R[i]
    return oa + (ob - oa) * (t - na) / max(1e-6, nb - na)
for kind in ('W', 'C'):
    segs = d['takes'][kind]
    def src(ot):
        best = min(segs, key=lambda s: 0 if s['a'] - PAD <= ot <= s['b'] + PAD else min(abs(ot - s['a']), abs(ot - s['b'])))
        return best['src'] + (ot - best['a'])
    shots = [s for s in d['shots'] if s['shot'] == kind]
    inshot = lambda t: any(s['a'] - .3 <= t < s['b'] + .3 for s in shots)
    pr = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f'public/np/take_{kind}.mp4'], capture_output=True, text=True).stdout.strip()
    n_, d_ = map(int, pr.split('/')); SF = n_ / d_
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f'public/np/take_{kind}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'public/np/take_{kind}_ft.mp4'], stdin=subprocess.PIPE)
    buf, idx, last, nframes = {}, -1, None, int(round(D * FPS))
    def get(j):
        global idx
        while idx < j:
            b = dec.stdout.read(W * H * 3)
            if len(b) < W * H * 3: break
            idx += 1; buf[idx] = b
            for k in [k for k in buf if k < idx - 30]: del buf[k]
        return buf.get(j) or buf.get(max(buf)) if buf else None
    back = 0
    for f in range(nframes):
        t = f / FPS
        if inshot(t):
            j = int(round(src(old_t(t)) * SF))
            if j < idx - 30: back += 1
            fr = get(j); last = fr if fr else last
        enc.stdin.write(last if last else bytes(W * H * 3))
    enc.stdin.close(); enc.wait(); dec.kill()
    print(kind, 'ok', nframes, 'quadros', 'recuos fora do buffer:', back)
