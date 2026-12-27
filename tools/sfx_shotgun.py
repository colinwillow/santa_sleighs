#!/usr/bin/env python3
# The shotgun's sounds (audio/sg_*.mp3), cut and mixed from recordings only (sources: audio/CREDITS.txt).   python3 -I tools/sfx_shotgun.py <folder with x/ (Free Firearm Sound Library), toy/ and cc0/>
import sys, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample
SRC, OUT, R = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 44100
def load(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(np.float64)
def lib(n): return load(f'{SRC}/x/Prepared SFX Library/{n}.wav')
def toy(n): return load(f'{SRC}/toy/toy-double-barrel-shotgun-{n}.wav')
def own(n): return load(f'{OUT}/{n}.mp3')
def cut(x, a, l, fi=.001, fo=.05):
    y = x[int(max(0, a) * R):int((a + l) * R)].copy(); i, o = int(fi * R), min(len(y), int(fo * R)); y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o) ** 2; return y
def speed(x, k): return resample(x, int(len(x) / k))
def filt(x, lo=None, hi=None, n=2):
    if lo: x = sosfilt(butter(n, lo, 'highpass', fs=R, output='sos'), x)
    if hi: x = sosfilt(butter(n, hi, 'lowpass', fs=R, output='sos'), x)
    return x
def norm(x, p=.9): return x * p / np.abs(x).max()
def warm(x, k): return np.tanh(norm(x, 1) * k) / np.tanh(k)
def fat(x, k, t=.02):
    # what comes after the first blow is lifted towards it (a studio's compressor): k = 0 not at all, 1 all level
    x = norm(x, 1); n = int(t * R); e = np.sqrt(np.convolve(np.pad(x ** 2, (n, n), mode="edge"), np.ones(n) / n)[n + n // 2:][:len(x)]) + .004; return norm(x / e ** k, 1)
def dies(x, t): return x * np.exp(-np.maximum(0, np.arange(len(x)) / R - .02) / t)
def press(x, k=1.3): return np.tanh(x / np.percentile(np.abs(x[:int(.22 * R)]), 95) * k)
def mix(*L):
    n = max(int(t * R) + len(x) for x, v, t in L); y = np.zeros(n)
    for x, v, t in L: i = int(t * R); y[i:i + len(x)] += x * v
    return y
def save(n, x, p=.94):
    x = norm(x, p); f = f'{OUT}/{n}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', f], input=x.astype(np.float32).tobytes(), check=True); print(n, '%.2f s' % (len(x) / R))
def first(x, k=.25):
    e = np.abs(x); return np.argmax(e > k * e.max()) / R
# --- the shot: near microphone (blast, body) and the one in the open (crack, air) of the same kind of gun, on the same moment
N, M, K, O = lib('Mossberg/N_30P'), lib('Mossberg/N_26P'), lib('Model 12/K_22P'), lib('Nova/O_21P'); T = lib('Model 12/K_17P'); T2 = lib('Nova/O_17P')
def on(x, about):
    a = int((about - .02) * R); w = np.abs(x[a:a + int(.08 * R)]); return (a + np.argmax(w > .3 * w.max())) / R
for i, (near, tn, far, tf) in enumerate([(N, 1.69, M, .78), (K, .84, M, 4.57), (K, 7.44, M, 7.94)], 1):
    a, b = on(near, tn), on(far, tf); body = press(dies(fat(speed(cut(near, a - .002, .34, .0005, .1), .82), .85, .012), .15), 1.7); air = press(dies(fat(cut(far, b - .002, .55, .0005, .1), .85, .012), .2), 1.5); crack = filt(cut(far, b - .002, .05, .0005, .03), lo=1800)
    # the first 10 ms stand above the rest, the body behind them does not fall away at once: that is what makes it heavy
    save(f"sg_shot_{i}", dies(press(filt(mix((body, 1, 0), (air, .7, 0), (norm(crack, 1), .5, 0)), lo=75), 1.6), .17))
# --- its belly: the near shot run at half speed, only the low end of it, pushed so hard that a phone's speaker still has something of it (its overtones at 150 to 400)
low = filt(speed(cut(K, on(K, .84) - .002, .30, .0005, .22), .5), lo=45, hi=210, n=3); save('sg_low_1', filt(press(dies(fat(cut(low, 0, .6, .001, .1), .8, .04), .16)), hi=700))
# --- what comes back: outside from the houses, inside at once and short
for i, (x, t) in enumerate([(T, .9), (T, 7.05)], 1): save(f'sg_tail_{i}', fat(filt(cut(x, on(x, t) + .06, 2.3, .03, 1.9), lo=90), .35, .05), .9)
r = cut(M, on(M, .78) + .03, .30, .004, .26); save('sg_room_1', mix((r, 1, 0), (filt(r, hi=3200), .7, .023), (filt(r, hi=2200), .5, .051), (filt(r, hi=1500), .35, .083)), .85)
# --- the break: a lever and a hinge, brass out, brass in, steel on steel, two hammers
clack, eq, lt, unc, coc, rel = load(f'{SRC}/cc0/cock.wav'), toy('equip'), toy('left-trigger'), toy('uncocked'), toy('cocked'), toy('reloading')
door, thump = own('sa_fistbig'), own('sa_thump')
heavy = lambda k: filt(norm(speed(cut(clack, 0, .3, .001, .15), k), 1), lo=60)
save('sg_open_1', mix((norm(speed(cut(lt, first(lt) - .004, .2, .001, .1), .8), 1), .7, 0), (heavy(.72), .9, .055), (norm(filt(speed(cut(eq, 0, .3), .7), hi=5000), 1), .5, .06)))
S1, S2 = load(f'{SRC}/cc0/s/ShotgunSounds/Shell in Chamber.mp3'), load(f'{SRC}/cc0/s/ShotgunSounds/First Shell.mp3')
save('sg_out_1', mix((norm(filt(speed(cut(coc, first(coc) - .004, .14, .001, .08), .85), hi=7000), 1), .7, 0), (norm(filt(speed(cut(unc, first(unc) - .004, .16, .001, .1), .9), hi=6500), 1), .55, .035)), .7)
s2 = cut(S2, first(S2) - .006, .16, .001, .1); s1 = cut(S1, first(S1) - .006, .16, .001, .1)
save('sg_in_1', mix((norm(filt(speed(s2, .62), lo=120, hi=6000), 1), .9, 0), (norm(filt(speed(s1, .66), lo=120, hi=6000), 1), .8, .07), (norm(filt(cut(thump, first(thump), .1, .001, .08), hi=900), 1), .5, .002), (norm(filt(cut(thump, first(thump), .1, .001, .08), hi=900), 1), .45, .072)), .8)
save('sg_shut_1', warm(mix((heavy(.8), 1, 0), (heavy(1.05), .6, .006), (norm(speed(cut(rel, 1.28 - .006, .3, .001, .15), .75), 1), .6, 0), (norm(filt(cut(door, first(door), .14, .001, .1), hi=1200), 1), .7, 0)), 1.8))
save('sg_cock_1', mix((norm(filt(speed(cut(coc, first(coc) - .004, .16, .001, .08), .72), hi=6000), 1), .9, 0), (norm(filt(speed(cut(coc, first(coc) - .004, .16, .001, .08), .68), hi=6000), 1), .8, .06)), .7)
# --- the empties: on stone and boards
for i in (1, 2, 3):
    c = own(f'gat_casing_{i}'); save(f'sg_case_{i}', speed(c, .82), .8)
    if i < 3: save(f'sg_casew_{i}', mix((norm(filt(speed(c, .7), hi=3800), 1), .8, 0), (norm(filt(cut(thump, first(thump), .09, .001, .07), lo=140, hi=1400), 1), .6, 0)), .7)
# --- where it lands: a door kicked in; a sheet of steel punched through
for i, k in enumerate((1, .86), 1):
    w = own(f'br_wood_{i}'); save(f'sg_hit_{i}', warm(mix((norm(speed(door, k), 1), 1, 0), (norm(filt(cut(N, on(N, 1.69), .2, .001, .16), hi=1600), 1), .8, 0), (norm(filt(cut(w, first(w), .3, .001, .2), lo=200), 1), .45, .008)), 2.2))
    s = own(f'st_sheet_{i}'); save(f'sg_sheet_{i}', warm(mix((norm(speed(cut(s, first(s), .7, .001, .4), .85 if i == 1 else .95), 1), 1, 0), (norm(filt(cut(N, on(N, 4.96), .15, .001, .12), hi=2500), 1), .5, 0)), 1.8))
