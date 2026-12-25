"""The sounds of the clocking-in machine (audio/ci_*.mp3): cut from recordings, nothing made up.
python3 tools/sfx_clockin.py <folder with the downloads, <number>/a.mp3>   sources: audio/CREDITS.txt"""
import subprocess, sys, os
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
def read(n, a=0, b=99, trim=1, slow=1):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}/a.mp3', '-ac', '1', '-ar', str(int(SR * slow)), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(a * SR * slow):int(b * SR * slow)]
    if trim: k = np.flatnonzero(np.abs(x) > np.abs(x).max() * .04); x = x[max(0, k[0] - 200):]
    return x
def low(x, hz):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (hz / np.maximum(f, 1)) ** 6), len(x))
def out(n, x, db, end=.08, whole=0):
    k = int(.05 * SR); r = np.sqrt((x ** 2).mean()) if whole else np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same').max()); x = x * 10 ** (db / 20) / r; x = x * min(1, .8 / np.abs(x).max())
    if end: q = min(len(x), int(end * SR)); x = x.copy(); x[-q:] *= np.linspace(1, 0, q)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '56k', f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
def loop(n, x, s, db):
    # its end runs into its beginning; the first .2 s follow once more
    m, f = int(s * SR), int(.4 * SR); a = x[:m].copy(); w = np.linspace(0, 1, f); a[:f] = a[:f] * np.sqrt(w) + x[m:m + f] * np.sqrt(1 - w); out(n, np.concatenate([a, a[:int(.2 * SR)]]), db, 0, 1)
out('ci_vac_on', low(read(154783, .7, 2.9), 80), -20, .7); loop('ci_vac_loop', low(read(154783, 9, 15, 0), 80), 4, -22)
loop('ci_dryer_loop', low(read(272446, 1, 6, 0), 90), 4, -24)
out('ci_timer_ring', low(read(468081, 9.95, 10.95), 200), -18, .12); loop('ci_crackle_loop', low(read(57746, 2, 7, 0), 120), 4, -34)
out('ci_toast_on', low(read(676374, 1.2, 2.3), 90), -20); out('ci_toast_pop', low(read(676374, 6.7, 7.6), 90), -15)
out('ci_garage', low(read(383828, .95, 4.6), 60), -16, .9)
out('ci_yawn', low(read(364695, 0, .86, 1, 1.9), 60), -20, .2)
