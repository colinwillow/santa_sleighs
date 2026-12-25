"""The sounds of the diner (audio/dn_*.mp3): cut from recordings, nothing made up.
python3 tools/sfx_diner.py <folder with the downloads, named <number>.mp3>   sources: audio/CREDITS.txt
python3 tools/sfx_diner.py box   only the voice in the order boxes, from files that are already in audio/"""
import subprocess, sys, os
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
def read(n, a=0, b=99, trim=1):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(a * SR):int(b * SR)].copy()
    if trim: k = np.flatnonzero(np.abs(x) > np.abs(x).max() * .04); x = x[max(0, k[0] - 200):]
    return x
def low(x, hz):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (hz / np.maximum(f, 1)) ** 6), len(x))
def out(n, x, db, end=.08, br='64k', whole=0):
    # as loud as its loudest 50 ms, no peak over -2 dB
    k = int(.05 * SR); r = np.sqrt((x ** 2).mean()) if whole else np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same').max()); x = x * 10 ** (db / 20) / r; x = x * min(1, .8 / np.abs(x).max())
    if end: q = min(len(x), int(end * SR)); x[-q:] = x[-q:] * np.linspace(1, 0, q)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 2))
if SRC == 'box':
    # the voice in the order boxes: recorded sleepy grunts (tw_mumble_*, credited), said through a bad little loudspeaker (the lows and highs taken off), with recorded crackle (ci_crackle_loop) and a burst of static (dn_zap) before and after
    SRC = OUT; M = [read(f'tw_mumble_{i}') for i in (1, 2, 3, 4)]; C, Z = read('ci_crackle_loop', 0, 99, 0), read('dn_zap')
    fast = lambda x, k: np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
    def tin(x): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (480 / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / 2700) ** 8), len(x))
    lv = lambda x, v: x * v / np.sqrt((x ** 2).mean())
    for n, L in enumerate([[(2, 1.12), (0, 1.0), (3, 1.2), (1, .9)], [(3, .95), (3, 1.15), (2, 1.0)], [(1, 1.1), (2, 1.25), (0, .85), (0, 1.1), (3, 1.05)]]):
        w = np.concatenate([np.zeros(int(.22 * SR))] + [np.concatenate([lv(fast(M[i], k), .14), np.zeros(int(.03 * SR))]) for i, k in L] + [np.zeros(int(.25 * SR))]); w = np.tanh(tin(w) * 5) / 5
        bed = np.resize(C, len(w)); bed = lv(bed, .022); z = lv(Z, .06); w += bed; w[:min(len(z), int(.24 * SR))] += z[:int(.24 * SR)]; w[-int(.2 * SR):] += z[:int(.2 * SR)]; out(f'dn_box_{n + 1}', w, -15, .03)
    sys.exit()
out('dn_squeak', low(read(125139), 150), -20)
out('dn_sofa', low(read(472373), 100), -22)
out('dn_zap', read(881756, 0, .34), -24, .06)
for i, (a, b) in enumerate([(.42, 2.37), (2.85, 4.7)]): out(f'dn_honk_{i + 1}', low(read(480002, a, b), 90), -13, .35)
# the record is a loop as it comes (29.0 s, quiet at the seam); its own first .2 s follow its end
j = read(613388, 0, 99, 0); n = int(29.0 * SR); out('dn_juke_loop', low(np.concatenate([j[:n], j[:int(.2 * SR)]]), 70), -21, 0, '56k', 1)
