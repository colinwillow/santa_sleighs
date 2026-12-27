#!/usr/bin/env python3
"""Walter's newspaper (audio/wl_crack_1..3.mp3): recorded CC0 slapsticks and a rolled newspaper laid over each other. Nothing is synthesised. python3 -I tools/sfx_slapstick.py FOLDER with a.mp3 b.mp3 n.mp3 (Freesound 375714, 278974, 67040; audio/CREDITS.txt)"""
import os, subprocess, sys
import numpy as np
R = 44100; D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
def take(f):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(D, f + '.mp3'), '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); a = np.flatnonzero(np.abs(x) > np.abs(x).max() * .25)[0]; x = x[max(0, a - 40):]; return x / np.abs(x).max()
def at(x, sp): n = int(len(x) / sp); return np.interp(np.arange(n) * sp, np.arange(len(x)), x)
# (take, loudness, speed, seconds late)
for i, L in enumerate([[('b', 1, 1, 0), ('n', .55, 1, .004)], [('a', 1, .92, 0), ('n', .7, 1.12, .002), ('b', .35, .8, .003)], [('b', 1, .86, 0), ('a', .6, 1.05, .005), ('n', .5, .9, .002)]], 1):
    y = np.zeros(R)
    for f, v, sp, t in L: x = at(take(f), sp)[:int(.5 * R)]; k = int(t * R); y[k:k + len(x)] += x * v
    y = np.tanh(y / np.abs(y).max() * 2.2); y = y[:int(.42 * R)]; q = int(.12 * R); y[-q:] *= np.linspace(1, 0, q); y *= .9 / np.abs(y).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '3', os.path.join(OUT, f'wl_crack_{i}.mp3')], input=y.astype(np.float32).tobytes(), check=True); e = [round(20 * np.log10(np.sqrt((y[j:j + 882] ** 2).mean()) + 1e-6)) for j in range(0, len(y), 882)]; print(i, e)
