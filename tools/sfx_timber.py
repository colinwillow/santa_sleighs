#!/usr/bin/env python3
"""The bat and the four-by-four (audio/tb_crack_1..3, tb_big_1..2): recorded CC0 hits of a real bat with wood out of audio/ under them. Nothing is synthesised.
python3 -I tools/sfx_timber.py FOLDER   with 860786.mp3 851452.mp3 162886.mp3 173119.mp3 (Freesound numbers; audio/CREDITS.txt)"""
import os, subprocess, sys
import numpy as np
R = 32000; D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
def take(f, sp=1, sec=.5):
    p = os.path.join(D, f + '.mp3') if f.isdigit() else os.path.join(OUT, f + '.mp3'); x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    pk = int(np.abs(x).argmax()); w = x[max(0, pk - int(.03 * R)):pk + int(sec * sp * R)]; a = np.flatnonzero(np.abs(w) > np.abs(w).max() * .2)[0]; w = w[max(0, a - 30):]; n = int(len(w) / sp); y = np.interp(np.arange(n) * sp, np.arange(len(w)), w); y /= np.abs(y).max(); q = min(len(y), int(.05 * R)); y[-q:] *= np.linspace(1, 0, q); return y
# (recording, loudness, speed, seconds late, seconds of it)
SET = {'tb_crack_1': [('860786', 1, 1, 0, .3), ('br_wood_1', .6, 1.05, .002, .2), ('sa_thump', .3, 1.4, 0, .15)], 'tb_crack_2': [('851452', 1, .95, 0, .3), ('860786', .5, 1.12, .001, .2), ('br_wood_3', .5, .95, .003, .2)], 'tb_crack_3': [('860786', 1, .9, 0, .3), ('162886', .5, 1, 0, .25), ('br_wood_1', .5, 1.05, .002, .2)],
    'tb_big_1': [('860786', 1, .82, 0, .5), ('br_wood_2', .55, .9, .006, .5), ('sa_thump', .8, .95, 0, .35), ('ms_snap', .4, .95, .002, .3)], 'tb_big_2': [('851452', .9, .78, 0, .5), ('860786', .7, .9, .002, .4), ('br_wood_4', .55, .88, .008, .5), ('sa_thump', .8, .9, 0, .35)]}
for name, L in SET.items():
    n = int((.62 if 'big' in name else .36) * R); y = np.zeros(n)
    for f, v, sp, t, sec in L: x = take(f, sp, sec)[:n - int(t * R)]; k = int(t * R); y[k:k + len(x)] += x * v
    y = np.tanh(y / np.abs(y).max() * 1.9); q = n // 3; y[-q:] *= np.linspace(1, 0, q); y *= .92 / np.abs(y).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(OUT, name + '.mp3')], input=y.astype(np.float32).tobytes(), check=True); print(name, 'first 60 ms rms', round(float(np.sqrt((y[:1920] ** 2).mean())), 2), 'whole', round(float(np.sqrt((y ** 2).mean())), 2))
