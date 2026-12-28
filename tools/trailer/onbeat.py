#!/usr/bin/env python3
# IS THE FINISHED FILM ON THE BEAT?  python3 tools/trailer/onbeat.py film.mp4 list.json [film cut without music.mp4]   measured in the file itself, not calculated:
# where the picture really changes, where the song really lies, and (third file) where the hits of the game really sound
import subprocess, json, sys, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from hits import load, rise, R
FIRST, P = .058, 60 / 140.02; film, L = sys.argv[1], json.load(open(sys.argv[2])); near = lambda t: ((t - FIRST + P / 2) % P - P / 2) * 1000
w = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', film, '-vf', 'scale=96:54', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True).stdout, np.uint8).reshape(-1, 54, 96).astype(np.float32); q = np.r_[0, np.abs(np.diff(w, axis=0)).mean((1, 2))]
t = 0; want = []
for s in L['shots']: want.append(t); t += round((s[2] - s[1]) * 30)
seen = [f for f in want[1:] if q[f] > 1.5 and q[f] == q[max(0, f - 2):f + 3].max()]; print(f'cuts: {len(seen)} of {len(want) - 1} are plain jumps of the picture on exactly their picture; not clear:', [round(f / 30, 2) for f in want[1:] if f not in seen])
songs = [near(f / 30) for f in seen if f / 30 < 63.2]; print(f'cuts against the beat while the song plays: worst {max(map(abs, songs)):.0f} ms, a picture is 33 ms')
g, m = load(film), load('audio/mu_dream.mp3')
for at in (1., 11., 33., 58.): s = g[int(at * R):int((at + 1.6) * R)]; n = len(m) + len(s); c = np.abs(np.fft.irfft(np.fft.rfft(m, n) * np.conj(np.fft.rfft(s, n)), n))[:len(m)]; print(f'song at {at:.0f} s lies {(np.argmax(c) / R - at) * 1000:+.0f} ms')
if len(sys.argv) > 3:
    o, d = rise(load(sys.argv[3])); k = 0
    for s, f in zip(L['shots'], want):
        a, b = f / 30, f / 30 + s[2] - s[1]; z = o[int(a / d) + 0:int(b / d)]
        if len(z) and z.max() > .05: i = int(np.argmax(z)); u = a + i * d; print(f'  loudest hit of {s[0]:22s} at {u:6.2f} s, {near(u):+4.0f} ms from the beat')
