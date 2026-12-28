#!/usr/bin/env python3
# THE GIANT'S STEP (audio/ti_*.mp3), cut and mixed only from recordings that are in audio/ already (sources: audio/CREDITS.txt).   python3 -I tools/sfx_titan.py <folder with Cyanide's xboom_1..4.mp3>
# ti_lift: his wooden leg creaks while the foot is up. ti_step: the blow, then planks and snow that come down. ti_panes: windows of the houses around rattle in their frames. A step takes about two seconds, so none is longer than 1.6
import os, sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample
OUT, R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 44100
def load(n, d=OUT): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/{n}.mp3', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def cut(x, l, fo=.05, fi=.001):
    e = np.abs(x); a = max(0, int(np.argmax(e > .25 * e.max())) - 130); y = x[a:a + int(l * R)].copy(); i, o = max(1, int(fi * R)), min(len(y), int(fo * R)); y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o) ** 2; return y
def slow(x, k): return resample(x, int(len(x) / k))
def filt(x, lo=None, hi=None):
    for f, t in ((lo, 'highpass'), (hi, 'lowpass')):
        if f: x = sosfilt(butter(2, f, t, fs=R, output='sos'), x)
    return x
def norm(x, p=1): return x * p / np.abs(x).max()
def mix(*L):
    y = np.zeros(max(int(t * R) + len(x) for x, v, t in L))
    for x, v, t in L: i = int(t * R); y[i:i + len(x)] += norm(x) * v
    return y
def end(x, l, fo): x = x[:int(l * R)].copy(); o = int(fo * R); x[-o:] *= np.linspace(1, 0, o) ** 2; return x
def save(n, x, k=1, p=.93):
    x = norm(np.tanh(norm(x) * k), p); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
    F = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / R); w = int(.4 * R); print(n, '%.2f s  under 200 Hz %d %%  loudest .4 s %.1f dB' % (len(x) / R, 100 * F[f < 200].sum() / F.sum(), 10 * np.log10(max((x[i:i + w] ** 2).mean() for i in range(0, max(1, len(x) - w), 2000)))))
X = sys.argv[1]; boom, dull = load('xboom_1', X), load('xboom_3', X); thump = load('sa_thump')
wood, snow, rock = [load(f'br_woodfall_{i}') for i in (1, 2)], [load(n) for n in ('st_snow_down', 'st_snow_plop', 'st_snow_down')], [load(f'br_rockfall_{i}') for i in (1, 2, 3)]
creak, sash, pane = [load(n) for n in ('hm_creak_1', 'hm_creak_2', 'st_creak')], [load(n) for n in ('ms_rattle', 'st_wood_1', 'st_wood_2')], [load(f'br_glassfall_{i}') for i in (1, 2)]
for i in range(3):
    k = 1 + .05 * (i - 1)
    blow = mix((slow(cut(thump, .6, .3), .42 * k), 1, 0), (filt(slow(cut(boom, 1.2, .7), .62 * k), 28, 260), .95, 0), (filt(slow(cut(dull, .8, .5), .6 * k), 40, 700), .45, .01))
    save(f'ti_step_{i + 1}', end(mix((blow, 1, 0), (slow(cut(wood[i % 2], .6, .3), .62 * k), .34, .22), (slow(cut(wood[1 - i % 2], .4, .2), .8), .20, .55 + .07 * i), (filt(slow(cut(snow[i], .9, .5), .7), 200), .30, .30), (filt(slow(cut(rock[i], .5, .3), .7), 120, 3000), .22, .12)), 1.6, .55), 1.6)
for i in range(2): save(f'ti_lift_{i + 1}', filt(mix((slow(cut(creak[i], .5, .2, .03), .42), 1, 0), (slow(cut(creak[2], .34, .1, .02), .5 + .1 * i), .55, .42)), 70, 3500), 1.2, .8)
for i in range(2):
    r = np.random.default_rng(3 + i); L = [(filt(cut(pane[i], .5, .3), 1500), .22, .16)]; t = .13
    # a moment after the blow the sashes knock faster and faster and quieter
    for j in range(9): L.append((filt(slow(cut(sash[j % 3], .12, .07), .85 + .3 * r.random()), 250), .9 * .80 ** j, t)); t += .085 - .004 * j + .02 * r.random()
    save(f'ti_panes_{i + 1}', mix(*L), 1.2, .8)
