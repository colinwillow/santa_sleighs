#!/usr/bin/env python3
# What is heard when a monster is shot (audio/dr_*.mp3; assets/monsters/drama.js), mixed from recordings that are already here (sources: audio/CREDITS.txt).   python3 tools/sfx_drama.py
#   dr_off   a piece comes away: a crack, wood giving way, a breath of a thump under it     dr_kill   the last bullet: a deep blow, glass, a crack     dr_end   it falls to pieces: long
import os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample
OUT, R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 44100
def own(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{OUT}/{n}.mp3', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def speed(x, k): return resample(x, int(len(x) / k))
def filt(x, lo=None, hi=None):
    if lo: x = sosfilt(butter(2, lo, 'highpass', fs=R, output='sos'), x)
    if hi: x = sosfilt(butter(2, hi, 'lowpass', fs=R, output='sos'), x)
    return x
def norm(x, p=1): return x * p / np.abs(x).max()
def n(name, k=1, lo=None, hi=None):
    x = norm(filt(speed(own(name), k), lo, hi)); i = np.argmax(np.abs(x) > .06); return x[max(0, i - 60):]
def mix(*L):
    m = max(int(t * R) + len(x) for x, v, t in L); y = np.zeros(m)
    for x, v, t in L: i = int(t * R); y[i:i + len(x)] += x * v
    return y
def save(name, x, sec, drive=1.6):
    x = x[:int(sec * R)].copy(); f = int(min(.35, sec * .4) * R); x[-f:] *= np.linspace(1, 0, f) ** 2; x = norm(np.tanh(norm(x) * drive), .89)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', f'{OUT}/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(name, round(len(x) / R, 2))
save('dr_off_1', mix((n('br_wood_1', .95), 1, 0), (n('sa_thump', 1.1, None, 400), .9, 0), (n('br_woodfall_1', 1.15, 300), .35, .06)), .7)
save('dr_off_2', mix((n('br_wood_2', .9), 1, 0), (n('sa_thump', .95, None, 400), .9, 0), (n('ms_woodbreak', 1.3, 250), .5, .02)), .7)
save('dr_off_3', mix((n('br_wood_4', 1.0), 1, 0), (n('sa_thump', 1.2, None, 400), .8, 0), (n('br_wood_3', 1.4, 400), .4, .05)), .6)
save('dr_kill_1', mix((n('sg_low_1', 1.05, None, 900), 1, 0), (n('sg_hit_1', .85), .8, 0), (n('br_glass_1', 1, 700), .4, .015), (n('br_wood_1', .7), .6, .03)), 1.1, 2)
save('dr_kill_2', mix((n('sg_low_1', .95, None, 900), 1, 0), (n('sg_hit_2', .8), .8, 0), (n('br_glass_4', 1, 700), .4, .02), (n('br_wood_2', .7), .6, .03)), 1.1, 2)
save('dr_end_1', mix((n('sg_low_1', .8, None, 600), 1, 0), (n('br_wood_3', .65), .9, 0), (n('ms_woodbreak', .8), .8, .04), (n('br_woodfall_1', .85), .6, .22), (n('br_glassfall_2', 1), .35, .3)), 2, 2)
save('dr_end_2', mix((n('sg_low_1', .75, None, 600), 1, 0), (n('br_wood_4', .65), .9, 0), (n('ms_woodbreak', .72), .8, .03), (n('br_woodfall_2', .85), .6, .2), (n('br_glassfall_3', 1), .35, .34)), 2, 2)
