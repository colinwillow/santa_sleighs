"""The record of the three singers (audio/cl_carol, cl_last): "Good King Wenceslas", sung by 18 people round a piano, cut and played through a small old horn. Nothing made up.
python3 tools/sfx_carol.py <folder with 483810.mp3 57746.mp3>   sources: audio/CREDITS.txt   beat times: assets/monsters/song.js"""
import subprocess, sys, os
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def level(x, db, peak=-2): r = np.sqrt((x ** 2).mean()); x = x * 10 ** (db / 20) / r; m = np.abs(x).max(); return x * min(1, 10 ** (peak / 20) / m)
def write(n, x, br): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
def band(x, lo, hi, p=6): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (lo / np.maximum(f, 1)) ** p) / np.sqrt(1 + (f / hi) ** p), len(x)).astype(np.float32)
def fade(x, a, b): i, j = int(a * SR), int(b * SR); x = x.copy(); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j); return x
m = read('483810')
# two verses, from the first note to the first note of the third; .12 s before the first beat
s = m[int(2.84 * SR):int(75.0 * SR)]
# the quiet lines a little louder (slow, one second), then the horn: narrow, a bit overdriven
e = np.sqrt(np.convolve(s ** 2, np.ones(SR) / SR, 'same')) + 1e-4; s = s * (e / e.max()) ** -.45; s = level(band(s, 380, 3300), -15, 0); s = np.tanh(s * 1.7) / 1.7
c = band(read('57746'), 250, 6500); k = int(.4 * SR); n = len(c) - k; w = np.linspace(0, np.pi / 2, k); g = np.ones(len(c)); g[:k] = np.sin(w); g[-k:] = np.cos(w); bed = np.zeros(len(s) + 2 * len(c), np.float32)
for i in range(len(s) // n + 1): bed[i * n:i * n + len(c)] += c * g
write('cl_carol', fade(level(level(s, -17) + level(bed[:len(s)], -36, -12), -18), .02, .05), '56k')
# the last word of the verse, through a shut door: only the low part of the voices is left
l = m[int(34.86 * SR):int(38.7 * SR)]; write('cl_last', fade(level(band(l, 110, 620, 8), -20), .12, 1.0), '56k')
