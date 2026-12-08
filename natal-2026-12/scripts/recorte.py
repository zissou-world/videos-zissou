# Recorta foto de produto sobre fundo coral liso: python3 scripts/recorte.py entrada.jpg saida.png
import cv2, numpy as np, sys
from scipy import ndimage as ndi
src, dst = sys.argv[1], sys.argv[2]
im = cv2.imread(src); H,W = im.shape[:2]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
h,s,v = hsv[...,0]*2, hsv[...,1]/255, hsv[...,2]/255
bg = (((h<30)|(h>335)) & (s>0.18) & (v>0.10))
bg = cv2.morphologyEx(bg.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3,3),np.uint8))
fg = 1-bg
lab,n = ndi.label(fg)
sizes = ndi.sum(fg, lab, range(1,n+1))
keep = np.zeros_like(fg)
for i,sz in enumerate(sizes):
    if sz > 0.02*H*W: keep[lab==i+1]=1
keep = ndi.binary_fill_holes(keep).astype(np.uint8)
keep = cv2.morphologyEx(keep, cv2.MORPH_OPEN, np.ones((7,7),np.uint8))
keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((9,9),np.uint8))
keep = cv2.erode(keep, np.ones((3,3),np.uint8))
a = cv2.GaussianBlur(keep.astype(np.float32), (5,5), 1.2)
# despill coral fringe at edges
edge = (a>0.02)&(a<0.98)
out = im.copy().astype(np.float32)
lum = out.mean(axis=2, keepdims=True)
out[edge] = (out[edge]*0.4 + lum[edge]*0.6)
rgba = np.dstack([out.clip(0,255).astype(np.uint8), (a*255).astype(np.uint8)])
ys,xs = np.where(a>0.02); y0,y1,x0,x1 = ys.min(),ys.max()+1,xs.min(),xs.max()+1
rgba = rgba[max(0,y0-4):y1+4, max(0,x0-4):x1+4]
cv2.imwrite(dst, rgba); print(dst, rgba.shape)
