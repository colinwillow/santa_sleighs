"""The sounds of the North Pole (audio/cl_*.mp3): cut from recordings, nothing made up.
python3 tools/sfx_club.py <folder with the previews: welte.mp3, hiccup.mp3, murmur.mp3, pinball.mp3; the ones that are not there are left alone>   sources: audio/CREDITS.txt"""
import subprocess, sys, os
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
has = lambda n: os.path.exists(f'{SRC}/{n}.mp3')
def low(x, hz): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (hz / np.maximum(f, 1)) ** 6), len(x))
def out(n, x, db, end, br, whole):
    k = int(.05 * SR); r = np.sqrt((x ** 2).mean()) if whole else np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same').max()); x = x * 10 ** (db / 20) / r; x = x * min(1, .8 / np.abs(x).max()); q = int(end * SR); x[-q:] *= np.linspace(1, 0, q)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 2))
# the roll: from its first note to its first rest, 51 seconds, then a second in which the paper is wound on (the recording's own silence). A loop starts at .1 s
if has('welte'):
    w = read('welte'); k = np.flatnonzero(np.abs(w) > .02)[0]; e = int(.25 * SR); L = np.array([np.sqrt((w[i * e:(i + 1) * e] ** 2).mean()) for i in range(len(w) // e)]); stop = 205 + int(np.argmin(L[205:217])); print('rest at', stop * .25)
    x = w[max(0, k - int(.12 * SR)):stop * e]; q = int(.4 * SR); x[-q:] *= np.linspace(1, 0, q); out('cl_roll_loop', low(np.concatenate([x, np.zeros(int(.9 * SR), np.float32), x[:int(.2 * SR)]]), 60), -21, .01, '48k', 1)
if has('hiccup'):
    h = read('hiccup'); n = 0
    for a, b in [(.66, .95), (6.04, 6.35), (17.33, 17.7)]:
        s = h[int(a * SR):int(b * SR)]; g = np.flatnonzero(np.abs(s) > np.abs(s).max() * .06)[0]; n += 1; out(f'cl_hic_{n}', low(s[max(0, g - 150):], 90), -17, .05, '64k', 0)
# old men at a bar: ten even seconds of a room full of people, dull as through a coat; its end runs into its beginning (a loop starts at .1 s)
if has('murmur'):
    x = read('murmur')[int(5.2 * SR):int(16.7 * SR)]; F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); x = np.fft.irfft(F / np.sqrt(1 + (f / 1500) ** 4), len(x)); n = 10 * SR; q = len(x) - n; t = np.sin(np.linspace(0, np.pi / 2, q)); y = x[:n].copy(); y[:q] = y[:q] * t + x[n:] * t[::-1]
    k = SR; r = np.sqrt(np.convolve(np.concatenate([y[-k:], y, y[:k]]) ** 2, np.ones(k) / k, 'same')[k:-k]); y = y / (r + .01); out('cl_murmur_loop', low(np.concatenate([y, y[:int(.3 * SR)]]), 120), -22, .01, '48k', 1)
# a pinball table with real bells and reels
if has('pinball'):
    x = read('pinball')
    for n, (a, b) in enumerate([(.17, 1.05), (2.75, 4.3), (7.55, 9.0)]): out(f'cl_pin_{n + 1}', low(x[int(a * SR):int(b * SR)], 90), -15, .25, '64k', 0)
