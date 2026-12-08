# Troca o logo desenhado pela IA no clipe pelo logo oficial, quadro a quadro (segue a tampa; não pinta por cima de mão).
# Uso: python3 scripts/logo_clipe.py pasta_quadros_entrada pasta_saida
import cv2, numpy as np, sys, glob, os
from scipy import ndimage as ndi
lg = cv2.imread('public/logo.png', cv2.IMREAD_UNCHANGED); la = lg[..., 3]
lab, n = ndi.label(la > 128)
comps = [(ndi.find_objects(lab)[i][1].start, np.array(ndi.center_of_mass(la > 128, lab, i + 1))[::-1], (lab == i + 1).sum()) for i in range(n)]
comps = sorted([c for c in comps if c[2] > 200], key=lambda c: c[0])
LB = np.array([c[1] for c in comps if c[2] > .5 * np.median([d[2] for d in comps])], np.float32)  # Z S S O U (sem o I)
assert len(LB) == 5, len(LB)
def masks(bgr):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    navy = (hsv[..., 0] > 100) & (hsv[..., 0] < 130) & (hsv[..., 1] > 70) & (hsv[..., 2] < 150)
    white = (hsv[..., 2] > 140) & (hsv[..., 1] < 80)
    return navy, white
def detect(bgr):
    navy, white = masks(bgr); H, W = white.shape
    lab, n = ndi.label(white); out = []
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = lab[sl] == i + 1; area = m.sum(); h = sl[0].stop - sl[0].start
        if area < 20 or area > .006 * H * W or h > .15 * H: continue
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        if navy[max(0, y0 - 6):y1 + 6, max(0, x0 - 6):x1 + 6].mean() < .4: continue
        out.append((x0, np.array(ndi.center_of_mass(white, lab, i + 1))[::-1], area, (sl, m)))
    if len(out) < 5: return None, out
    # escolhe, entre as manchas, as 5 que melhor casam com Z S S O U do logo oficial (em ordem)
    from itertools import combinations
    srt = sorted(out, key=lambda c: c[0]); srt = [c for c in srt if c[2] > .25 * max(d[2] for d in srt)]
    best = None
    for g in combinations(srt, 5):
        P = np.array([c[1] for c in g], np.float32)
        M, _ = cv2.estimateAffine2D(LB, P, method=cv2.LMEDS)
        if M is None: continue
        sc = np.sqrt(abs(np.linalg.det(M[:, :2]))); err = np.abs(cv2.transform(LB[None], M)[0] - P).max() / max(sc, 1e-6)
        if best is None or err < best[0]: best = (err, M)
    if best is None or best[0] > 65: return None, out  # erro em pixels do logo oficial
    return best[1], out
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
fs = sorted(glob.glob(src + '/*.png')); frames = [cv2.imread(f) for f in fs]
Ms = [detect(f)[0] for f in frames]
ok = [i for i, M in enumerate(Ms) if M is not None]; print('detectados', len(ok), 'de', len(fs))
# preenche buracos curtos (até 6 quadros) por interpolação e suaviza
A = np.full((len(fs), 6), np.nan)
for i in ok: A[i] = Ms[i].reshape(-1)
for j in range(6):
    col = A[:, j]; idx = np.arange(len(col)); good = ~np.isnan(col)
    if good.sum() < 2: continue
    interp = np.interp(idx, idx[good], col[good])
    # só preenche buracos curtos entre detecções
    for i in idx[~good]:
        prv = idx[good][idx[good] < i]; nxt = idx[good][idx[good] > i]
        if len(prv) and len(nxt) and nxt[0] - prv[-1] <= 12: col[i] = interp[i]
    A[:, j] = col
Sm = A.copy()
for i in range(len(fs)):
    w = [k for k in range(i - 1, i + 2) if 0 <= k < len(fs) and not np.isnan(A[k, 0])]
    if not np.isnan(A[i, 0]) and w: Sm[i] = A[w].mean(0)
H, W = frames[0].shape[:2]; SS = 3
nan_list = [i for i in range(len(fs)) if np.isnan(Sm[i, 0])]; print('sem logo trocado:', nan_list)
for i, (f, fr) in enumerate(zip(fs, frames)):
    out = fr.copy()
    if not np.isnan(Sm[i, 0]):
        M = Sm[i].reshape(2, 3)
        big = cv2.warpAffine(la, M * SS, (W * SS, H * SS), flags=cv2.INTER_LINEAR)
        wa = cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        region = cv2.dilate((wa > .02).astype(np.uint8), np.ones((41, 41), np.uint8)) > 0
        navy, white = masks(fr)
        # apaga as letras da IA dentro da região do logo
        _, comps = detect(fr); m = np.zeros((H, W), np.uint8)
        for _, c, area, (sl, mm) in comps:
            if region[int(c[1]), int(c[0])]: m[sl][mm] = 1
        m = cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=2)
        out = cv2.inpaint(out, m, 7, cv2.INPAINT_TELEA)
        # superfície da tampa (azul ou onde havia letra): não pinta sobre mão/fita
        surf = cv2.dilate(((navy | (m > 0)) & region).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32)
        surf = cv2.GaussianBlur(surf, (5, 5), 1.0)
        k = (cv2.GaussianBlur(wa, (3, 3), .5) * surf)[..., None]
        tone = np.array([232, 232, 236], np.float32)
        out = (out * (1 - k * .95) + tone * k * .95).astype(np.uint8)
    else:
        # sem como posicionar (tampa em movimento rápido ou saindo do quadro): só apaga as letras da IA
        _, comps = detect(fr); m = np.zeros((H, W), np.uint8)
        for _, c, area, (sl, mm) in comps: m[sl][mm] = 1
        if m.any(): out = cv2.inpaint(out, cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=2), 7, cv2.INPAINT_TELEA)
    cv2.imwrite(os.path.join(dst, os.path.basename(f)), out)
print('ok', dst)
