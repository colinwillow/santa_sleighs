# The running street, sewn from the painted streaks of the two drawings (parts/road_dark.webp, road_snow.webp: along = to the right, endless both ways).
#   python3 tools/loadloop/draw/street.py
import cv2, numpy as np, os
H = os.path.dirname(os.path.abspath(__file__)); L = H + '/../../../images/feedback/push/loading2/layers/'; OUT = H + '/parts/'; rng = np.random.default_rng(4)
def src(n, deg, use, no, box):
    im = cv2.imread(L + n + '.webp'); h, w = im.shape[:2]; m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32(use)], 255)
    for p in no: cv2.fillPoly(m, [np.int32(p)], 0)
    M = cv2.getRotationMatrix2D(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), deg, 1); S = 1100; M[:, 2] += [S / 2 - (box[0] + box[2]) / 2, S / 2 - (box[1] + box[3]) / 2]
    return cv2.warpAffine(im, M, (S, S), flags=cv2.INTER_CUBIC).astype(np.float32), cv2.warpAffine(m, M, (S, S), flags=0)
WN = [[[1040,775],[1100,670],[1190,680],[1195,590],[1290,585],[1400,570],[1395,740],[1385,800],[1290,800],[1340,810],[1330,870],[1240,990],[1140,985],[1130,930],[1060,920],[1080,865],[980,865],[985,800],[1150,860],[1140,800]], [[920,780],[1000,780],[995,845],[960,845]], [[985,870],[1065,890],[1070,930],[990,905]], [[1220,975],[1275,975],[1275,1015],[1220,1015]], [[1330,870],[1536,860],[1536,1024],[1440,1024],[1330,950]], [[895,828],[940,828],[940,865],[895,865]], [[940,865],[980,865],[980,900],[940,900]]]
S = [src('wide', 33, [[790,900],[960,880],[1130,930],[1230,1010],[1240,1024],[900,1024],[790,960]], WN, (790, 860, 1240, 1024)), src('wide', 25, [[870,800],[1040,800],[1150,860],[1140,1024],[950,1024],[850,900]], WN, (850, 800, 1150, 1024)), src('wide', 27, [[1240,900],[1340,840],[1440,1024],[1130,1024]], WN, (1130, 840, 1440, 1024)), src('wide', 10, [[1260,540],[1536,560],[1536,740],[1400,760],[1400,570],[1290,560]], [], (1260, 540, 1536, 760)), src('key', 37, [[520,1340],[640,1410],[780,1440],[800,1500],[860,1536],[470,1536],[430,1500],[500,1420]], [[[535,1455],[600,1455],[600,1525],[535,1525]]], (430, 1340, 860, 1536)), src('key', 27, [[850,1490],[1024,1400],[1024,1536],[860,1536]], [[[905,1480],[965,1480],[965,1530],[905,1530]]], (850, 1400, 1024, 1536))]
PW, PH = 110, 30
def pool():
    out = []
    for im, m in S:
        ii = cv2.integral((m > 0).astype(np.uint8))
        for y in range(0, 1100 - PH, 3):
            for x in range(0, 1100 - PW, 6):
                if ii[y + PH, x + PW] - ii[y, x + PW] - ii[y + PH, x] + ii[y, x] >= PW * PH * .995: p = im[y:y + PH, x:x + PW]; out += [p, p[:, ::-1]] if rng.random() < .4 else [p]
    return np.array(out)
A = pool(); lum = A.mean((1, 2)) @ np.float32([.11, .59, .3]); warm = (A[..., 2] - A[..., 0]).mean((1, 2)); print('patches', len(A), 'light', np.percentile(lum, [5, 30, 50, 70, 95]))
def sew(B, w, h, name, hot):
    used = np.zeros(len(B)); W0 = (B[..., 2] - B[..., 0]).max((1, 2)); spot = B.max((1, 2, 3)) - B.mean((1, 2, 3)); extra = np.clip(W0 - hot, 0, 200) * 14 + np.clip(spot - 90, 0, 200) * 9
    ox, oy = 22, 9; sx, sy = PW - ox, PH - oy; nx, ny = w // sx, h // sy; W, HH = nx * sx, ny * sy; out = np.zeros((HH, W, 3), np.float32); wt = np.zeros((HH, W, 1), np.float32); fx = np.minimum(1, np.minimum(np.arange(PW) + 1, PW - np.arange(PW)) / ox); fy = np.minimum(1, np.minimum(np.arange(PH) + 1, PH - np.arange(PH)) / oy); f = (fy[:, None] * fx[None])[:, :, None].astype(np.float32); f = f * f * (3 - 2 * f); mean = B.mean((0, 1, 2))
    for j in range(ny):
        for i in range(nx):
            yy = (np.arange(PH) + j * sy) % HH; xx = (np.arange(PW) + i * sx + (j % 3) * 21) % W; g = np.ix_(yy, xx); ws = wt[g]; cur = out[g] / np.maximum(ws, 1e-4); has = np.minimum(ws, 1); idx = rng.choice(len(B), min(len(B), 700), False); C = B[idx]; e = (((C - cur) ** 2) * has).sum((1, 2, 3)) / (has.sum() * 3 + 1); e = e + used[idx] * 420 + extra[idx]; k = idx[rng.choice(np.argsort(e)[:4])]; near = np.abs(B[:, ::6, ::9] - B[k][::6, ::9]).mean((1, 2, 3)) < 9; used[near] += .6; used[k] += 1; out[g] += B[k] * f; wt[g] += f
    out /= np.maximum(wt, 1e-4); lo = out.copy(); t = np.concatenate([out] * 3, 1); lo = np.concatenate([cv2.GaussianBlur(np.concatenate([t] * 3, 0), (0, 0), 60)])[HH:2 * HH, W:2 * W]; out = out - (lo - mean) * .7
    out = cv2.resize(np.clip(out, 0, 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_CUBIC); cv2.imwrite(OUT + name + '.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 90]); return out
d = sew(A[(lum < np.percentile(lum, 42))], 1536, 768, 'road_dark', 60); s = sew(A[(lum > np.percentile(lum, 66))], 1536, 768, 'road_snow', 90); cv2.imwrite('/tmp/claude-0/s/381921477242/scratchpad/ll/p/road.png', np.vstack([d, s])) if os.path.isdir('/tmp/claude-0/s/381921477242/scratchpad/ll/p') else 0
