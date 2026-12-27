#!/usr/bin/env python3
# The burning eggnog (audio/ng_*.mp3), cut and mixed from recordings only (sources: audio/CREDITS.txt).   python3 -I tools/sfx_nog.py fire.wav ball.wav <folder with xboom_1..4.mp3>
import sys, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample
OUT, R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 44100
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def cut(x, a, l, fi=.001, fo=.05): y = x[int(a * R):int((a + l) * R)].copy(); i, o = int(fi * R), min(len(y), int(fo * R)); y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o) ** 2; return y
def speed(x, k): return resample(x, int(len(x) / k))
def filt(x, lo=None, hi=None):
    for f, t in ((lo, 'highpass'), (hi, 'lowpass')):
        if f: x = sosfilt(butter(2, f, t, fs=R, output='sos'), x)
    return x
def norm(x, p=1): return x * p / np.abs(x).max()
def warm(x, k): return np.tanh(norm(x) * k) / np.tanh(k)
def mix(*L):
    y = np.zeros(max(int(t * R) + len(x) for x, v, t in L))
    for x, v, t in L: i = int(t * R); y[i:i + len(x)] += x * v
    return y
def save(n, x, p=.9): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', f'{OUT}/{n}.mp3'], input=norm(x, p).astype(np.float32).tobytes(), check=True); print(n, '%.2f s' % (len(x) / R))
def first(x, k=.3): e = np.abs(x); return max(0, np.argmax(e > k * e.max()) / R - .004)
fire, ball, X = load(sys.argv[1]), load(sys.argv[2]), [load(f'{sys.argv[3]}/xboom_{i}.mp3') for i in (1, 2, 3, 4)]
fwoosh = cut(ball, first(ball, .12), min(1.5, len(ball) / R - first(ball, .12) - .01), .01, .5)
save('ng_lit_1', filt(speed(cut(fwoosh, 0, .55, .008, .4), 1.45), lo=220), .7)
save('ng_fly_1', filt(speed(cut(fwoosh, 0, .9, .06, .6), .9), lo=120, hi=5000), .7)
glass = [load(f'{OUT}/br_glass_{i}.mp3') for i in (1, 3)]
for i in (0, 1):
    b = X[i + 1]; b = cut(b, first(b), min(2.2, len(b) / R - first(b) - .01), .001, 1.2); g = glass[i]
    save(f'ng_bang_{i + 1}', warm(mix((norm(cut(g, first(g), .35, .001, .25)), .5, 0), (norm(b), 1, .03), (norm(speed(fwoosh, .62)), .75, .05)), 1.8), .95)
# the loop: three seconds with the end laid over the beginning
n, o = int(5 * R), int(.6 * R); z = filt(fire[int(3 * R):int(3 * R) + n + o], lo=60).copy(); z[:o] = z[:o] * np.linspace(0, 1, o) ** .5 + z[n:n + o] * np.linspace(1, 0, o) ** .5; save('ng_fire', np.concatenate([z[n - int(.1 * R):n], z[:n], z[:int(.1 * R)]]), .8)
