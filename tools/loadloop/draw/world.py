# What rushes past, cut from the two drawings: one sheet (parts/pass.webp) and a far view without anything near in it (parts/far.webp).
#   python3 tools/loadloop/draw/world.py
import cv2, numpy as np, os, json
from cut import L, OUT, K, poly, W, HH
wide, back = cv2.imread(L + 'wide.webp'), cv2.imread(L + 'back.webp')
C = { 'grey': (wide, [[1282,253],[1455,183],[1478,225],[1482,275],[1500,300],[1500,350],[1480,400],[1440,455],[1400,470],[1230,470],[1226,440],[1240,400],[1222,372],[1220,348],[1235,325],[1270,297],[1318,283],[1318,264],[1290,263]]),
 'red': (wide, [[1043,316],[1066,298],[1064,280],[1080,245],[1090,238],[1140,243],[1161,225],[1158,200],[1170,194],[1188,198],[1190,212],[1215,197],[1250,235],[1244,262],[1228,300],[1235,320],[1195,338],[1130,336],[1045,338]]),
 'green': (wide, [[20,305],[47,302],[47,270],[70,266],[73,300],[92,302],[107,332],[119,334],[125,360],[120,378],[137,397],[125,402],[122,455],[117,470],[50,476],[42,440],[42,365],[56,350],[36,328]]),
 'lamp': (wide, [[137,404],[146,398],[153,406],[163,432],[153,460],[146,472],[141,542],[140,592],[119,592],[122,545],[131,535],[135,470],[128,455],[123,428]]),
 'pine': (wide, [[1290,133],[1312,170],[1327,213],[1315,224],[1282,248],[1290,262],[1310,280],[1270,297],[1240,312],[1224,300],[1235,275],[1240,250],[1247,215],[1268,190],[1272,165]]),
 'bush1': (back, [[664,620],[680,568],[700,535],[735,521],[775,533],[781,558],[798,565],[790,588],[822,602],[822,625],[800,642],[795,677],[700,677],[688,652],[666,636]]),
 'bush2': (back, [[793,683],[800,653],[830,625],[868,599],[905,608],[932,603],[928,640],[905,652],[900,690],[800,697]]),
 'bush3': (wide, [[1450,500],[1470,470],[1500,455],[1536,450],[1536,545],[1425,545],[1412,525],[1425,508]]),
 'bush4': (wide, [[1280,440],[1290,420],[1310,412],[1335,425],[1345,450],[1330,470],[1290,475]]) }
def snap(im, p):
    h, w = im.shape[:2]; m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32(p)], 255); g = np.full((h, w), 0, np.uint8); g[cv2.dilate(m, K(2)) > 0] = 2; g[m > 0] = 3; g[cv2.erode(m, K(4)) > 0] = 1; x, y, a, b = cv2.boundingRect(m); s = np.s_[max(0, y - 25):y + b + 25, max(0, x - 25):x + a + 25]; q = g[s].copy(); cv2.grabCut(im[s], q, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK); o = np.zeros_like(m); o[s] = np.where((q == 1) | (q == 3), 255, 0); return cv2.morphologyEx(cv2.morphologyEx(o, cv2.MORPH_OPEN, K(1)), cv2.MORPH_CLOSE, K(2)), (x, y, a, b)
SH = np.zeros((1024, 2048, 4), np.uint8); pos = {}; cx = cy = row = 0; k = 2
def put(n, c, a):
    global cx, cy, row; h, w = a.shape
    if cx + w + 8 > 2048: cx, cy, row = 0, cy + row + 8, 0
    SH[cy:cy + h, cx:cx + w, :3] = c; SH[cy:cy + h, cx:cx + w, 3] = a; pos[n] = [cx, cy, w, h]; cx += w + 8; row = max(row, h)
for n, (im, p) in C.items():
    m, (x, y, a, b) = snap(im, p); s = np.s_[max(0, y - 2):y + b + 2, max(0, x - 2):x + a + 2]; c = cv2.inpaint(im[s], cv2.bitwise_not(cv2.erode(m[s], K(1))), 3, cv2.INPAINT_TELEA); f = lambda q, i: cv2.resize(q, None, fx=k, fy=k, interpolation=i); c = f(c, cv2.INTER_LANCZOS4); al = cv2.GaussianBlur(f(m[s], cv2.INTER_CUBIC), (0, 0), 1.6); al = np.clip((al.astype(int) - 70) * 2, 0, 255).astype(np.uint8); c = np.clip(c.astype(np.float32) + .5 * (c.astype(np.float32) - cv2.GaussianBlur(c, (0, 0), 2)), 0, 255).astype(np.uint8); put(n, c, al)
# bare trees: dark twigs before a lighter sky
for n, im, (x0, y0, x1, y1) in [('tree1', wide, (912, 88, 1118, 272)), ('tree2', back, (640, 180, 835, 372))]:
    c = im[y0:y1, x0:x1]; g = cv2.cvtColor(c, 6).astype(np.float32); g = np.minimum(cv2.medianBlur(g.astype(np.uint8), 3), int(np.percentile(g, 60))).astype(np.float32); a = np.clip((cv2.morphologyEx(g, cv2.MORPH_CLOSE, K(12)) - g - 9) / 12, 0, 1); h, w = a.shape; yy, xx = np.indices((h, w)); a *= np.clip(np.minimum(np.minimum(xx, w - xx), yy) / 14, 0, 1); a = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); col = np.zeros((h * k, w * k, 3), np.uint8); col[:] = (24, 26, 27); put(n, col, (np.clip(a, 0, 1) * 255).astype(np.uint8))
cv2.imwrite(OUT + 'pass.webp', SH, [cv2.IMWRITE_WEBP_QUALITY, 88]); json.dump(pos, open(OUT + 'pass.json', 'w')); print(pos)
# far view: the sky of back.webp without branch, house and trees; hills with their little lights (from wide) along the horizon
br = cv2.imread(L + 'branch.webp').astype(int); bm = ((br[:, :, 1] - np.maximum(br[:, :, 0], br[:, :, 2]) < 60) * 255).astype(np.uint8); b = back.astype(int); warm = ((b[:, :, 2] > b[:, :, 0] + 2) | (b.min(2) > 95)).astype(np.uint8) * 255; warm[440:] = 0; warm[:, 545:] = 0
hole = cv2.dilate(cv2.bitwise_or(bm, warm), K(6)); sky = cv2.inpaint(back, hole, 5, cv2.INPAINT_TELEA); soft = cv2.GaussianBlur(sky, (0, 0), 6); hh = cv2.GaussianBlur(hole.astype(np.float32) / 255, (0, 0), 4)[:, :, None]; sky = sky * (1 - hh) + soft * hh; grain = back[150:460, 540:640].astype(np.float32); gr = grain - cv2.GaussianBlur(grain, (0, 0), 1.6); gr = np.tile(np.concatenate([gr, gr[::-1]]), (4, 11, 1))[:HH, :W]; sky += np.clip(gr, -4, 4) * hh
h2 = poly([[655,560],[590,300],[640,190],[740,165],[835,195],[1024,60],[1024,700],[600,700]]); q = cv2.resize(np.clip(sky, 0, 255).astype(np.uint8), None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA); q[60:] = q[59:60]; m2 = cv2.dilate(cv2.resize(h2, (q.shape[1], q.shape[0]), interpolation=0), K(1)); q = cv2.GaussianBlur(cv2.resize(cv2.inpaint(q, m2, 4, cv2.INPAINT_TELEA), (W, HH), interpolation=cv2.INTER_CUBIC), (0, 0), 14).astype(np.float32) + np.clip(gr, -4, 4); h2 = cv2.GaussianBlur(h2.astype(np.float32) / 255, (0, 0), 11)[:, :, None]; far = sky * (1 - h2) + q * h2
hill = wide[238:350, 112:285].astype(np.float32); hill = np.concatenate([hill, hill[:, ::-1]], 1); hill = cv2.resize(np.concatenate([hill] * 3, 1), None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC); h, w = hill.shape[:2]; a = np.clip((np.arange(h) - 34) / 40, 0, 1)[:, None] * np.ones((1, w)); src = np.float32([[0, h], [w, h], [0, 0]]); e = w / 1024
M = cv2.getAffineTransform(src, np.float32([[-60, 676], [-60 + w * .979, 676 - w * .203], [-60 - h * .2, 676 - h * .979]])); hw = cv2.warpAffine(hill, M, (W, HH)); ha = cv2.warpAffine(a.astype(np.float32), M, (W, HH))[:, :, None]; far = far * (1 - ha) + hw * ha; cv2.imwrite(OUT + 'far.webp', np.clip(far, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
c = cv2.imread(L + 'branch.webp').astype(np.float32); al = 1 - np.clip((c[:, :, 1] - np.maximum(c[:, :, 0], c[:, :, 2]) - 30) / 70, 0, 1); c[:, :, 1] = np.minimum(c[:, :, 1], np.maximum(c[:, :, 0], c[:, :, 2]) * 1.05 + 3); al *= np.clip(np.indices(al.shape)[0] / 30, 0, 1); cv2.imwrite(OUT + 'branch.webp', np.clip(np.dstack([c, al * 255]), 0, 255).astype(np.uint8)[:640, :], [cv2.IMWRITE_WEBP_QUALITY, 88])
