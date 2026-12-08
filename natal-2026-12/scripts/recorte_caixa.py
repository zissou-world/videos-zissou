# Recorta a caixa azul pela borda (quadrilátero), útil quando o fundo não é liso: python3 scripts/recorte_caixa.py entrada.jpg saida.png
import cv2, numpy as np, sys
from scipy import ndimage as ndi
im = cv2.imread(sys.argv[1]); H, W = im.shape[:2]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
navy = ((hsv[..., 0] > 95) & (hsv[..., 0] < 130) & (hsv[..., 1] > 60) & (hsv[..., 2] < 150)).astype(np.uint8)
navy = cv2.morphologyEx(navy, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
# a fita corta a caixa em pedaços: junta os pedaços azuis grandes e perto do centro
lab, n = ndi.label(navy); sz = ndi.sum(navy, lab, range(1, n + 1)); cm = ndi.center_of_mass(navy, lab, range(1, n + 1))
keep = [i + 1 for i in range(n) if sz[i] > .004 * H * W and abs(cm[i][1] - W / 2) < .42 * W and abs(cm[i][0] - H / 2) < .42 * H]
pts = np.vstack([np.argwhere(lab == i)[:, ::-1] for i in keep]).astype(np.int32)
hull = cv2.convexHull(pts); peri = cv2.arcLength(hull, True)
for eps in np.linspace(.01, .08, 30):
    q = cv2.approxPolyDP(hull, eps * peri, True)
    if len(q) <= 4: break
m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [q], 255)
m = cv2.erode(m, np.ones((15, 15), np.uint8)); a = cv2.GaussianBlur(m, (5, 5), 1.2)  # erosão tira a franja do fundo
rgba = np.dstack([im, a]); ys, xs = np.where(a > 4)
rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
cv2.imwrite(sys.argv[2], rgba); print(sys.argv[2], rgba.shape, 'cantos', q.reshape(-1, 2).tolist())
