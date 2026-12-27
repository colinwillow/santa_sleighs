#!/usr/bin/env python3
# THE SNOW CANNON (audio/sc_*.mp3), cut and mixed only from recordings that are in audio/ already (sources: audio/CREDITS.txt).   python3 -I tools/sfx_snowcannon.py <folder with Cyanide's xboom_1..4.mp3>
import os, sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample
OUT, R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 44100
def load(n, d=OUT):
    f = f'{d}/{n}'
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def first(x, k=.25): e = np.abs(x); return max(0, np.argmax(e > k * e.max()) / R - .003)
def cut(x, l, fo=.05, fi=.001, a=None): a = first(x) if a is None else a; y = x[int(a * R):int((a + l) * R)].copy(); i, o = max(1, int(fi * R)), min(len(y), int(fo * R)); y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o) ** 2; return y
def speed(x, k): return resample(x, int(len(x) / k))
def filt(x, lo=None, hi=None):
    for f, t in ((lo, 'highpass'), (hi, 'lowpass')):
        if f: x = sosfilt(butter(2, f, t, fs=R, output='sos'), x)
    return x
def norm(x, p=1): return x * p / np.abs(x).max()
def warm(x, k): return np.tanh(norm(x) * k) / np.tanh(k)
def mix(*L):
    y = np.zeros(max(int(t * R) + len(x) for x, v, t in L))
    for x, v, t in L: i = int(t * R); y[i:i + len(x)] += norm(x) * v
    return y
def save(n, x, p=.9):
    x = norm(x, p); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
    F = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / R); print(n, '%.2f s  under 200 Hz %d %%  middle %d Hz  rms %.2f' % (len(x) / R, 100 * F[f < 200].sum() / F.sum(), (F * f).sum() / F.sum(), np.sqrt((x ** 2).mean())))
boom, thump = [load(f'xboom_{i}.mp3', sys.argv[1]) for i in (1, 2, 3, 4)], load('sa_thump.mp3'); snow, wet, ice = [load(f'br_snow_{i}.mp3') for i in (1, 2, 3, 4)], [load(f'br_snowwet_{i}.mp3') for i in (1, 2, 3, 4)], [load(f'ms_ice_{i}.mp3') for i in (1, 2)]; fall = [load(f'br_glassfall_{i}.mp3') for i in (1, 2, 3)]
for i in range(4):
    # a stove pipe spits: the belly of a blast, short, a thump with it, snow tearing off the rim
    save(f'sc_shot_{i + 1}', warm(mix((filt(speed(cut(boom[i], .34, .2), 1.18 + .05 * i), 45, 900), 1, 0), (speed(cut(thump, .3, .2), 1.25 + .06 * i), .7, 0), (filt(cut(snow[i], .22, .15), 500), .4, .004)), 1.9), .92)
    # a head of packed snow meets somebody: deep and dull first, wet after it
    save(f'sc_hit_{i + 1}', warm(mix((filt(speed(cut(thump, .36, .24), .84 + .05 * i), 38, 700), 1, 0), (cut(wet[i], .3, .2), .62, .006), (filt(cut(snow[(i + 1) % 4], .25, .18), 300), .45, .014)), 1.7), .92)
for i in range(2): save(f'sc_wall_{i + 1}', warm(mix((filt(speed(cut(thump, .32, .22), 1.05 + .08 * i), 45, 1200), .9, 0), (speed(cut(snow[i], .4, .28), .82), .9, .003), (speed(cut(wet[i + 2], .35, .25), .8), .5, .02)), 1.6), .85)
# it freezes: crackling that runs together and locks. It breaks: glass-hard on top, a blow underneath, pieces falling
save('sc_freeze_1', mix((speed(cut(ice[0], .5, .3), 1.25), .6, 0), (speed(cut(ice[1], .5, .3), 1.05), .8, .07), (speed(cut(ice[0], .7, .4), .8), 1, .15), (filt(speed(cut(thump, .3, .2), .9), None, 500), .7, .15)), .85)
for i in range(2): save(f'sc_break_{i + 1}', warm(mix((speed(cut(ice[i], .8, .5), .72), 1, 0), (speed(cut(ice[1 - i], .6, .4), 1.1), .7, .012), (filt(cut(boom[i + 1], .5, .35), 40, 800), .9, 0), (speed(cut(fall[i], 1.1, .7), .82), .5, .06), (speed(cut(snow[i], .5, .35), .7), .5, .03)), 1.7), .95)
save('sc_boom_1', warm(mix((speed(cut(boom[0], 1.9, 1.3), .74), 1, 0), (speed(cut(boom[2], 1.2, .9), .55), .7, .01), (speed(cut(thump, .5, .3), .6), .9, 0), (speed(cut(snow[2], .6, .4), .55), .6, .05), (speed(cut(wet[1], .6, .4), .6), .4, .09)), 2), .97)
# the machine: motor and drum together, a loop without a seam; its howl up and down
up, down, spin, motor = load('gat_spinup.mp3'), load('gat_spindown.mp3'), load('gat_spin_loop.mp3'), load('ci_vac_loop.mp3'); diesel = load('pl_engine_loop.mp3'); n, o = int(2.4 * R), int(.4 * R)
def bed(x, k, l): x = speed(x, k); x = x[int(.1 * R):-int(.1 * R)]; return np.tile(x, int(np.ceil(l / len(x))))[:l] if len(x) < l else x[:l]
z = norm(filt(bed(motor, .72, n + o), 40)) * .8 + norm(filt(bed(spin, .62, n + o), 50)) * .55 + norm(filt(bed(diesel, .8, n + o), 35, 420)) * 1.1; y = z[:n].copy(); w = np.linspace(0, 1, o); y[:o] = z[:o] * w ** .5 + z[n:n + o] * (1 - w) ** .5; e = int(.1 * R); save('sc_storm_loop', np.concatenate([y[-e:], y, y[:e]]), .8)
save('sc_up_1', mix((speed(cut(up, min(1.2, len(up) / R - .02), .3, .02, 0), .9), 1, 0), (filt(speed(cut(thump, .2, .1), 1.4), None, 900), .4, 0)), .8); save('sc_down_1', speed(cut(down, min(1.6, len(down) / R - .02), .7, .01, 0), .8), .8)
