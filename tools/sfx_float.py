"""The sounds of the parade float (audio/yf_*.mp3): real harmonium notes from one recording, laid together to two chords. Nothing made up.
python3 -I tools/sfx_float.py <the download, 330410/a.mp3>   source: audio/CREDITS.txt"""
import subprocess, sys, os
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
X = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
# where each key was played, second; the lowest is c, the next c sharp, and so on
AT = dict(c=.3, d=22.8, e=40.5, f=51.5, g=71.6, a=88.7, b=108.5, C=116.6, D=136.9, E=153.3, F=161.1, G=179.2, A=200.2, B=219.4, C2=228.5, E2=270.2)
def note(n, s, off=0, flat=1.0):
    # flat: this reed is a little out, as an old one is (played slower, not changed otherwise)
    i = int((AT[n] + 1.2 + off) * SR); m = int(s * SR); return np.interp(i + np.arange(m) * flat, np.arange(i, i + m + SR), X[i:i + m + SR])
def chord(ns, s): return sum(note(n, s, off=.13 * k, flat=[1, .994, 1.003, .997, 1.004][k % 5]) for k, n in enumerate(ns))
def out(n, x, db, a=0, z=0, br='64k'):
    x = x * 10 ** (db / 20) / np.sqrt((x ** 2).mean()); x = x * min(1, .8 / np.abs(x).max())
    if a: q = int(a * SR); x[:q] *= np.linspace(0, 1, q) ** 1.5
    if z: q = int(z * SR); x[-q:] *= np.linspace(1, 0, q)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 2))
def loop(n, x, s, db):
    m, f = int(s * SR), int(.5 * SR); a = x[:m].copy(); w = np.linspace(0, 1, f); a[:f] = a[:f] * np.sqrt(w) + x[m:m + f] * np.sqrt(1 - w); out(n, np.concatenate([a, a[:int(.2 * SR)]]), db)
ONE, TWO = ['c', 'g', 'E', 'C2'], ['f', 'C', 'A', 'F']
out('yf_wake', chord(ONE, 2.6), -20, 1.3, .5)
loop('yf_one_loop', chord(ONE, 5), 4, -20)
loop('yf_two_loop', chord(TWO, 5), 4, -19)
# the head: the organ's two lowest reeds, one short push of air each
out('yf_ho', note('c', .55) + note('g', .55, .2), -14, .03, .3)
# the bellows run empty: the same chord, slower and slower
c = chord(ONE, 6); m = int(3.4 * SR); r = np.linspace(1, .42, m) ** 1.0; p = np.cumsum(r); y = np.interp(p, np.arange(len(c)), c) * np.linspace(1, 0, m) ** .8; out('yf_sigh', y, -20, .02, .3)
