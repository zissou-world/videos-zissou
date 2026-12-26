"""Troca a tela do monitor no plano K1 por uma tela de pedidos da Zissou (dados de exemplo), seguindo os cantos da tela quadro a quadro.
Uso: python3 scripts/tela_k1.py -> public/clips/K1.mp4 (a partir de ref/raw/K1_up_semblur.mp4 e ref/tela/tela.png)"""
import cv2, numpy as np, subprocess
src = 'ref/raw/K1_up_semblur.mp4'; ui = cv2.imread('ref/tela/tela.png').astype(np.float32) / 255
cap = cv2.VideoCapture(src); frames = []
while True:
    ok, f = cap.read()
    if not ok: break
    frames.append(f)
C = []
for f in frames:
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY); m = (g > 190).astype(np.uint8); m[:, 800:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); j = 1 + np.argmax(st[1:, 4]); ys, xs = np.where(lab == j); p = np.stack([xs, ys], 1)
    s = p.sum(1); d = p[:, 0] - p[:, 1]; C.append([p[s.argmin()], p[d.argmax()], p[s.argmax()], p[d.argmin()]])
C = np.array(C, np.float32); T = np.arange(len(C))
for k in range(4):                         # movimento de câmera suave: ajuste de 2º grau no tempo
    for a in range(2): C[:, k, a] = np.polyval(np.polyfit(T, C[:, k, a], 2), T)
H, W = frames[0].shape[:2]; hu, wu = ui.shape[:2]
srcq = np.float32([[0, 0], [wu, 0], [wu, hu], [0, hu]])
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', 'public/clips/K1.mp4'], stdin=subprocess.PIPE)
for f, q in zip(frames, C):
    cen = q.mean(0); q = cen + (q - cen) * .985          # um pouco para dentro da moldura
    M = cv2.getPerspectiveTransform(srcq, q.astype(np.float32))
    w = cv2.warpPerspective(ui, M, (W, H), flags=cv2.INTER_CUBIC)
    mk = cv2.warpPerspective(np.ones((hu, wu), np.float32), M, (W, H))
    fo = f.astype(np.float32) / 255
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); leaf = ((hsv[..., 0] > 28) & (hsv[..., 0] < 95) & (hsv[..., 1] > 50)).astype(np.float32); leaf[:, 420:] = 0; leaf[:560] = 0   # folha da planta na frente
    leaf = cv2.GaussianBlur(cv2.dilate(leaf, np.ones((5, 5), np.uint8)), (0, 0), 3)
    mk = cv2.GaussianBlur(mk, (0, 0), 1.2) * (1 - leaf)
    lum = cv2.GaussianBlur(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255, (0, 0), 40)
    ref = np.median(lum[mk > .9]) if (mk > .9).any() else 1
    shade = np.clip(lum / max(ref, 1e-3), .8, 1.15)[..., None]
    w = cv2.GaussianBlur(w, (0, 0), .7) * shade * .97 + .02
    out = fo * (1 - mk[..., None]) + w * mk[..., None]
    p.stdin.write((np.clip(out, 0, 1) * 255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); print('ok', len(frames))
