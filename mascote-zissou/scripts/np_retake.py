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
    def src(ot):  # None quando o instante não está em nenhum trecho do take (ex.: folga de corte numa descontinuidade): segura o quadro
        best = next((s for s in segs if s['a'] - PAD <= ot <= s['b'] + PAD), None)
        return None if best is None else best['src'] + (ot - best['a'])
    USE = {'W': ('W', 'M', 'L'), 'C': ('C',)}[kind]  # M e L são recortes do take aberto (Marcio de perfil para o Little Blue)
    shots = [s for s in d['shots'] if s['shot'] in USE]
    inshot = lambda t: any(s['a'] - .3 <= t < s['b'] + .3 for s in shots)
    pr = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f'public/np/take_{kind}.mp4'], capture_output=True, text=True).stdout.strip()
    n_, d_ = map(int, pr.split('/')); SF = n_ / d_
    def opendec(j0):  # decodificador a partir do quadro j0 (reabre com seek quando a linha do tempo volta ou salta no take)
        return subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{j0 / SF:.4f}', '-i', f'public/np/take_{kind}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    dec = opendec(0)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'public/np/take_{kind}_ft.mp4'], stdin=subprocess.PIPE)
    buf, idx, last, nframes = {}, -1, None, int(round(D * FPS))
    def get(j):
        global idx, dec
        if j < idx - 30 or j > idx + 250:
            dec.kill(); dec = opendec(j); idx = j - 1; buf.clear()
        while idx < j:
            b = dec.stdout.read(W * H * 3)
            if len(b) < W * H * 3: break
            idx += 1; buf[idx] = b
            for k in [k for k in buf if k < idx - 30]: del buf[k]
        return buf.get(j) or buf.get(max(buf)) if buf else None
    back = 0
    for f in range(nframes):
        t = f / FPS
        st = src(old_t(t)) if inshot(t) else None
        if st is not None and st >= 0:
            j = int(round(st * SF))
            if j < idx - 30 or j > idx + 250: back += 1
            fr = get(j); last = fr if fr else last
        enc.stdin.write(last if last else bytes(W * H * 3))
    enc.stdin.close(); enc.wait(); dec.kill()
    print(kind, 'ok', nframes, 'quadros', 'saltos com seek:', back)
