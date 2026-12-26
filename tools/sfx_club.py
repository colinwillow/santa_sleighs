"""The sounds of the North Pole (audio/cl_*.mp3): cut from recordings, nothing made up.
python3 tools/sfx_club.py <folder with the previews: welte.mp3, hiccup.mp3>   sources: audio/CREDITS.txt"""
import subprocess, sys, os
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def low(x, hz): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (hz / np.maximum(f, 1)) ** 6), len(x))
def out(n, x, db, end, br, whole):
    k = int(.05 * SR); r = np.sqrt((x ** 2).mean()) if whole else np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same').max()); x = x * 10 ** (db / 20) / r; x = x * min(1, .8 / np.abs(x).max()); q = int(end * SR); x[-q:] *= np.linspace(1, 0, q)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 2))
# the roll: from its first note to its first rest, 51 seconds, then a second in which the paper is wound on (the recording's own silence). A loop starts at .1 s
w = read('welte'); k = np.flatnonzero(np.abs(w) > .02)[0]; e = int(.25 * SR); L = np.array([np.sqrt((w[i * e:(i + 1) * e] ** 2).mean()) for i in range(len(w) // e)]); stop = 205 + int(np.argmin(L[205:217])); print('rest at', stop * .25)
x = w[max(0, k - int(.12 * SR)):stop * e]; q = int(.4 * SR); x[-q:] *= np.linspace(1, 0, q); out('cl_roll_loop', low(np.concatenate([x, np.zeros(int(.9 * SR), np.float32), x[:int(.2 * SR)]]), 60), -21, .01, '48k', 1)
h = read('hiccup'); n = 0
for a, b in [(.66, .95), (6.04, 6.35), (17.33, 17.7)]:
    s = h[int(a * SR):int(b * SR)]; g = np.flatnonzero(np.abs(s) > np.abs(s).max() * .06)[0]; n += 1; out(f'cl_hic_{n}', low(s[max(0, g - 150):], 90), -17, .05, '64k', 0)
