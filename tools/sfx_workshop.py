"""The sounds of his corner in the workshop (audio/wh_*.mp3): cut from recordings, nothing made up.
python3 tools/sfx_workshop.py <folder with the downloads, named <number>.mp3>   sources: audio/CREDITS.txt
The nagging out of the speaking tube is a real trumpet with a wah-wah mute: its notes cut into syllables and put together in the rhythm of somebody who has a point to make. No words. The same once more through a sock (the highs taken off).
Prints the syllables [second, length, loudness]: assets/workshop/hands/tube.js moves the horn with them."""
import subprocess, sys, os, json
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
def read(n, a=0, b=99):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(a * SR):int(b * SR)].copy()
def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6), len(x))
def out(n, x, db, end=.05, br='64k', whole=0):
    k = int(.05 * SR); r = np.sqrt((x ** 2).mean()) if whole else np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same').max()); x = x * 10 ** (db / 20) / r; x = x * min(1, .8 / np.abs(x).max())
    if end: q = min(len(x), int(end * SR)); x[-q:] = x[-q:] * np.linspace(1, 0, q)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 2))
def loop(n, x, L, db, br='56k'):
    # its own first .2 s follow its end, the seam itself is faded over .3 s
    N, q = int(L * SR), int(.3 * SR); y = x[:N].copy(); w = np.linspace(0, 1, q); y[:q] = y[:q] * w ** .5 + x[N:N + q] * (1 - w) ** .5; out(n, np.concatenate([y, y[:int(.2 * SR)]]), db, 0, br, 1)
# ---- the nagging
T = read(369873); env = np.sqrt(np.convolve(T * T, np.ones(640) / 640, 'same')); on = env > .16 * env.max(); parts, i = [], 0
while i < len(on):
    if on[i]:
        j = i
        while j < len(on) and on[j]: j += 1
        if j - i > .12 * SR: parts.append((i, j))
        i = j
    i += 1
print('notes', [(round(a / SR, 2), round((b - a) / SR, 2)) for a, b in parts])
def syl(k, at, L, sp):
    a, b = parts[k % len(parts)]; a += int(at * (b - a)); n = int(L * sp * SR); x = T[a:a + n + 2]; y = np.interp(np.arange(0, len(x) - 1, sp), np.arange(len(x)), x); m = len(y); e = np.minimum(1, np.minimum(np.arange(m) / (.018 * SR), (m - np.arange(m)) / (.05 * SR))); return y * e / (np.sqrt((y ** 2).mean()) + 1e-6)
# note, where in it, length, speed (pitch), loudness, pause after it
SAY = [
  [(0, 0, .13, 1.9, .8, .02), (0, .1, .12, 1.9, .7, .02), (1, 0, .24, 2.1, 1, .05), (0, .2, .11, 1.8, .7, .02), (1, .1, .12, 2.0, .8, .02), (2, 0, .34, 2.4, 1.2, .16), (0, 0, .12, 2.2, .8, .02), (0, 0, .12, 2.2, .8, .02), (1, 0, .40, 1.7, 1.1, .1)],
  [(1, 0, .30, 2.5, 1.2, .10), (1, 0, .30, 2.5, 1.2, .12), (0, 0, .10, 2.0, .7, .015), (0, .1, .10, 2.1, .7, .015), (0, 0, .10, 2.2, .8, .015), (0, .1, .10, 2.3, .8, .015), (2, 0, .10, 2.4, .9, .015), (1, 0, .46, 2.7, 1.3, .1)],
  [(0, .1, .15, 1.6, .8, .03), (2, 0, .15, 1.8, .8, .03), (0, 0, .28, 1.5, 1, .22), (2, .1, .11, 2.1, .8, .02), (1, 0, .11, 2.3, .9, .02), (2, 0, .11, 2.1, .8, .02), (1, 0, .11, 2.3, .9, .02), (0, 0, .36, 2.0, 1.1, .1)],
  [(2, 0, .55, 2.6, 1.2, .2), (0, 0, .13, 2.0, .9, .03), (1, 0, .13, 1.9, .9, .03), (0, .1, .13, 1.8, .9, .03), (2, 0, .30, 1.6, 1, .1)]]
table = []
for n, L in enumerate(SAY):
    x, t, row = [np.zeros(int(.01 * SR))], .01, []
    for k, at, l, sp, v, p in L:
        s = syl(k, at, l, sp) * v; x += [s, np.zeros(int(p * SR))]; row.append([round(t, 3), round(len(s) / SR, 3), v]); t += len(s) / SR + p
    x = np.concatenate(x); table.append(row); out(f'wh_nag_{n + 1}', band(x, 260, 4200), -15, .03); out(f'wh_mum_{n + 1}', band(x, 120, 420), -19, .03)
print('SAY', json.dumps(table).replace(' ', ''))
# ---- the still
W = read(702856, 8, 16); loop('wh_wash_loop', band(W, 45, 5000), 5.0, -21)
B = read(423959); loop('wh_boil_loop', band(B, 80, 6000), 7.0, -23)
G = read(139769); out('wh_gurgle_1', band(G[int(7.7 * SR):int(8.35 * SR)], 60, 5000), -18, .08); out('wh_gurgle_2', band(G[int(8.35 * SR):int(9.1 * SR)], 60, 5000), -18, .08); out('wh_gurgle_3', band(G[int(.2 * SR):int(1.5 * SR)], 60, 5000), -19, .2)
# ---- the letters
out('wh_stamp', read(470710, .45, .95), -13, .12); out('wh_suck', read(855977), -17, .02)
