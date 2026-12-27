#!/usr/bin/env python3
# The sounds of the automatic rifle, the belt gun and the fat pistol (audio/ar_*, mb_*, fp_*.mp3), cut and mixed from recordings only (sources: audio/CREDITS.txt).   python3 -I tools/sfx_rifle.py <folder with "Prepared SFX Library"> <folder with rl_auto_1.mp3, rl_rifle_1.mp3 (Gun reload sounds)>
import sys, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample
SRC, RL, OUT, R = sys.argv[1], sys.argv[2], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 44100
def lib(n): return load(f'{SRC}/Prepared SFX Library/{n}.wav')
def rl(n): return load(f'{RL}/{n}.mp3')
from scipy.signal import butter, sosfilt, resample
def load(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(np.float64)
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
def on(x, about):
    a = int(max(0, about - .03) * R); w = np.abs(x[a:a + int(.1 * R)]); return (a + np.argmax(w > .3 * w.max())) / R
# --- the shot, four of them: the near microphone for the body, run slower so that it is a big gun, the middle one for crack and air. Short: the next one comes after .1 s
N, M, B = lib('AK-47/C_31P'), lib('AK-47/C_28P'), lib('AK-47/C_36P')
for i, (tn, tm, k) in enumerate([(.35, .61, .78), (4.41, 3.25, .8), (.35, 6.02, .75), (4.41, 9.15, .82)], 1):
    a, b = on(N, tn), on(M, tm); body = press(dies(fat(speed(cut(N, a - .002, .2, .0005, .08), k), .7, .01), .075), 1.7); low = filt(speed(cut(N, a - .002, .12, .0005, .08), .5), lo=55, hi=260); crack = filt(cut(M, b - .002, .07, .0005, .04), lo=1500)
    save(f'ar_shot_{i}', dies(press(filt(mix((body, 1, 0), (press(dies(low, .09)), .7, 0), (norm(crack, 1), .55, 0)), lo=80), 1.5), .085))
# --- what the houses send back after the last one
F = lib('AK-47/C_27P')
for i, t in enumerate([1.10, 6.65], 1): save(f'ar_tail_{i}', fat(filt(cut(F, on(F, t) + .07, 1.9, .03, 1.6), lo=90), .35, .05), .85)
# --- filling it: the tin is a tin, the rest is steel
G, H, tin, thump, clack = rl('rl_auto_1'), rl('rl_rifle_1'), own('st_tin_2'), own('sa_thump'), own('ms_clack_1')
s = lambda x, t, l, k: norm(filt(speed(cut(x, on(x, t) - .004, l, .001, l * .6), k), lo=90, hi=8000), 1)
save('ar_out_1', mix((s(H, .10, .16, .85), .8, 0), (norm(filt(speed(cut(tin, first(tin), .3, .001, .2), .8), hi=5000), 1), .55, .05)), .75)
save('ar_in_1', warm(mix((s(H, .89, .07, .8), .8, 0), (norm(filt(speed(cut(tin, first(tin), .2, .001, .15), .7), hi=4000), 1), .6, .004), (norm(filt(cut(thump, first(thump), .12, .001, .09), hi=900), 1), .7, 0), (s(H, .96, .12, .85), .7, .07)), 1.5), .85)
save('ar_back_1', mix((s(G, .61, .12, .85), .9, 0), (s(G, .73, .14, .85), .8, .12)), .75)
save('ar_go_1', warm(mix((s(G, .88, .25, .8), 1, 0), (norm(speed(cut(clack, first(clack), .1, .001, .07), .7), 1), .5, .004), (norm(filt(cut(thump, first(thump), .1, .001, .08), hi=800), 1), .45, 0)), 1.6), .85)
# --- THE BELT GUN: big old bolt rifles, near and middle, slower still: more belly, less crack
N, M = lib('Mosin Nagant/M_21P'), lib('1917/B_16P')
for i, (tn, tm, k) in enumerate([(1.03, .60, .74), (5.01, 5.97, .7), (9.15, .60, .76), (14.13, 5.97, .72)], 1):
    a, b = on(N, tn), on(M, tm); body = press(dies(fat(speed(cut(N, a - .002, .2, .0005, .08), k), .75, .01), .085), 1.9); low = filt(speed(cut(N, a - .002, .13, .0005, .09), .45), lo=48, hi=240); crack = filt(cut(M, b - .002, .06, .0005, .04), lo=1300)
    save(f'mb_shot_{i}', dies(press(filt(mix((body, 1, 0), (press(dies(low, .1)), .95, 0), (norm(crack, 1), .4, 0)), lo=65), 1.7), .09))
save('mb_tail_1', fat(filt(cut(M, on(M, .60) + .07, 2.3, .03, 2.0), lo=70), .35, .05), .9)
lid, sheet, chain, big = own('st_lid_1'), own('st_sheet_1'), own('st_chain'), own('sa_fistbig')
p = lambda x, l, k, hi=7000: norm(filt(speed(cut(x, max(0, first(x) - .004), l, .001, l * .6), k), lo=80, hi=hi), 1)
save('mb_lid_1', mix((s(G, .61, .1, .75), .8, 0), (p(lid, .25, .8), .7, .03)), .75)
for i, a in enumerate([0, .35], 1): save(f'mb_chain_{i}', mix((norm(filt(speed(cut(chain, a, .45, .02, .2), .8), lo=200, hi=7000), 1), .9, 0), (p(own(f'gat_casing_{i}'), .2, .7), .4, .08)), .7)
save('mb_shut_1', warm(mix((p(sheet, .25, .75, 5000), .8, 0), (s(G, .88, .2, .7), .8, .003), (p(big, .14, .9, 1000), .7, 0)), 1.7), .9)
save('mb_back_1', mix((s(G, .61, .12, .66), .9, 0), (s(G, .73, .14, .66), .8, .15)), .8)
save('mb_go_1', warm(mix((s(G, .88, .25, .62), 1, 0), (p(big, .12, 1, 900), .6, 0)), 1.7), .9)
# --- THE FAT PISTOL: a forty-five, near and middle
N, M = lib('1911/A_42P'), lib('1911/A_34P')
for i, (tn, tm, k) in enumerate([(.94, 1.54, .74), (5.0, 6.65, .77), (.94, 6.65, .7)], 1):
    a, b = on(N, tn), on(M, tm); body = press(dies(fat(speed(cut(N, a - .002, .24, .0005, .1), k), .75, .01), .11), 1.8); low = filt(speed(cut(N, a - .002, .14, .0005, .1), .45), lo=50, hi=240); crack = filt(cut(M, b - .002, .06, .0005, .04), lo=1600)
    save(f'fp_shot_{i}', dies(press(filt(mix((body, 1, 0), (press(dies(low, .11)), .85, 0), (norm(crack, 1), .5, 0)), lo=70), 1.6), .13))
save('fp_tail_1', fat(filt(cut(M, on(M, 6.65) + .08, 1.7, .03, 1.5), lo=90), .35, .05), .85)
save('fp_out_1', s(H, .10, .14, 1.0), .7)
save('fp_in_1', warm(mix((s(H, .89, .06, .95), .9, 0), (s(H, .96, .1, 1), .7, .05), (norm(filt(cut(thump, first(thump), .1, .001, .08), hi=900), 1), .5, 0)), 1.4), .8)
save('fp_go_1', warm(mix((s(G, .88, .16, 1.0), 1, 0), (norm(speed(cut(clack, first(clack), .08, .001, .06), .9), 1), .5, .003)), 1.5), .8)
