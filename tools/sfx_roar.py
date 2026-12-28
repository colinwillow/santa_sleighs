#!/usr/bin/env python3
# THE ROAR of the mounted guns (audio/rg_*.mp3, played by assets/fx/roar.js), from recordings only (sources: audio/CREDITS.txt).   python3 -I tools/sfx_roar.py <folder with "Prepared SFX Library">
# The shots are the recipe of Cyanide's minigun, the one Colin picked there (jax tools/sfx_mg.py, mg_a: real bursts, pitched down, fifty a second), cut anew from the same recordings: without the whir in its start and tail, that one was no recording; ours has the drill motor (gat_spin*).
# One file for each layer, so that each has its own number in roar.js: loop = the shots, low = the blows in the belly, crack = the hard edge, start = the first rounds, tail = the last round and what the houses send back.
import sys, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SRC, OUT, R, PAD = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 44100, .1
rng = np.random.default_rng(31)
def load(f, k=1.):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).astype(np.float64); return speed(x, k) if k != 1 else x
def speed(x, k): return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
def filt(x, lo=None, hi=None, n=2):
    if lo: x = sosfilt(butter(n, lo, 'highpass', fs=R, output='sos'), x)
    if hi: x = sosfilt(butter(n, hi, 'lowpass', fs=R, output='sos'), x)
    return x
def norm(x): return x / (np.abs(x).max() + 1e-9)
def ends(y, a=.001, b=.012): y = y.copy(); i, o = int(a * R), min(len(y), int(b * R)); y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o); return y
def onsets(x, h=88):
    e = np.array([np.sqrt(np.mean(x[i:i + h] ** 2)) for i in range(0, len(x) - h, h)]) + 1e-9; d = 20 * np.log10(e); out, last = [], -9
    for i in range(3, len(d)):
        if d[i] > d.max() - 30 and d[i] - d[i - 3] > 9 and i * h / R - last > .03: out.append(i * h); last = i * h / R
    return out
def rounds(names, k, most, **f):
    S, T = [], []
    for n in names:
        x = filt(load(f'{SRC}/Prepared SFX Library/{n}.wav', k), **f); o = onsets(x)
        for i, s in enumerate(o):
            a = max(0, s - int(.003 * R)); nx = o[i + 1] if i + 1 < len(o) else None
            if nx and (nx - s) / R < .25: S.append(norm(ends(x[a:a + min(nx - a, int(most * R))])))
            else: T.append(x[a:a + int(2.4 * R)])
    return S, [t / np.abs(t[:int(.1 * R)]).max() for t in T if len(t) > R]
def own(n, k=1.): return load(f'{OUT}/{n}.mp3', k)
def dies(x, t): return x * np.exp(-np.arange(len(x)) / R / t)
def ring(n, L):
    y = np.zeros(int(n * R))
    for x, t, v in L: np.add.at(y, (np.arange(len(x)) + int(t * R)) % len(y), x * v)
    return y
def hard(x, db, k=1.): return np.tanh(x * 10 ** (db / 20) / np.sqrt(np.mean(x ** 2)) * k)
def save(n, x, p=.95):
    x = x * p / np.abs(x).max(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '128k', f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, '%.3f s' % (len(x) / R), 'rms %.1f dB' % (20 * np.log10(np.sqrt(np.mean(x ** 2)))))
def loop(n, y): i = int(PAD * R); save(n, np.concatenate([y[-i:], y, y[:i]]))
jit = lambda v: rng.uniform(1 - v, 1 + v)
PP = ['PPSh/P_34P', 'PPSh/P_22P', 'PPSh/P_16P', 'PPSh/P_18P']
S, T = rounds(PP, .72, .07, lo=60, hi=3400); C, _ = rounds(PP, .9, .03, lo=1600, hi=9000); print(len(S), len(T), len(C))
one = lambda: dies(speed(S[rng.integers(len(S))], jit(.06)), .020)
# 1.5 s of it: 75 rounds
N = 1.5; loop('rg_loop', hard(ring(N, [(one(), (i + rng.uniform(-.04, .04)) * .02, 10 ** (rng.uniform(-2.5, 2.5) / 20)) for i in range(75)]), -9, 1.2))
# the belly: the shotgun's low blow and the body's thump, ten a second
B = [ends(dies(filt(own('sg_low_1', k), lo=38, hi=190), .085), .001, .05)[:int(.34 * R)] for k in (.86, .95, 1.04)]; B = [norm(b) for b in B]
loop('rg_low', hard(ring(N, [(B[i % 3], (i + rng.uniform(-.05, .05)) * .1, rng.uniform(.75, 1)) for i in range(15)]), -10, 1.1))
loop('rg_crack', hard(ring(N, [(dies(C[rng.integers(len(C))], .010), (i + rng.uniform(-.06, .06)) * .04, rng.uniform(.6, 1)) for i in range(int(round(N / .04)))]), -13, 1.2))
# the first rounds: a blow of its own
y = np.zeros(int(.5 * R)); X = [(norm(own('mb_shot_1')), 0, .9), (B[0], 0, .9)] + [(one(), i * .02, .8) for i in range(12)]
for x, t, v in X: i = int(t * R); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * v
save('rg_start', ends(np.tanh(y * 1.3), .0005, .2))
y = np.zeros(int(2.2 * R)); X = [(T[0], 0, .9), (norm(own('mb_shot_3')), 0, .8), (B[0], .01, .8), (filt(own('mb_tail_1'), lo=60, hi=5000), .04, .8), (T[-1] * .5, .13, .5)]
for x, t, v in X: i = int(t * R); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * v
save('rg_tail', ends(np.tanh(y * 1.2), .0005, .9))
