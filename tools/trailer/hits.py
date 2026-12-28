#!/usr/bin/env python3
# where the hits of a take are: python3 tools/trailer/hits.py take.wav ...   the loudest sudden starts, second and strength. The cut puts these on the beat by shifting the take, never the cut
import subprocess, sys, os, numpy as np
R, HOP = 22050, 110
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
def rise(x):
    n = len(x) // HOP; e = np.sqrt(np.mean(x[:n * HOP].reshape(n, HOP) ** 2, axis=1) + 1e-10); k = 12
    return np.array([max(0.0, float(e[i:i + 4].mean() - e[max(0, i - k):i].mean())) if i else 0.0 for i in range(n)]), HOP / R
def hits(f, most=6, gap=.12):
    o, d = rise(load(f)); out = []
    for i in np.argsort(-o):
        t = i * d
        if len(out) >= most or o[i] < .15 * o.max(): break
        if all(abs(t - u) > gap for u, _ in out): out.append((round(float(t), 3), round(float(o[i]), 3)))
    return out
if __name__ == '__main__':
    for f in sys.argv[1:]: print(os.path.basename(f), *(f'{t}({v})' for t, v in hits(f)))
