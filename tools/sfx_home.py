"""The record player and the television of the house (audio/hm_needle, hm_music_loop, hm_static_loop): cut from recordings, nothing made up.
python3 tools/sfx_home.py <folder with the downloads: 556722.mp3 260557.mp3 572533.mp3 585861.mp3>   sources: audio/CREDITS.txt"""
import subprocess, sys, os
import numpy as np
SRC, OUT, SR = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'audio'), 32000
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def level(x, db, peak=-2): r = np.sqrt((x ** 2).mean()); x = x * 10 ** (db / 20) / r; m = np.abs(x).max(); return x * min(1, 10 ** (peak / 20) / m)
def write(n, x, br): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
def loop(x, a, d, f):
    """d seconds from a on; the f seconds after them are laid over the beginning, then its own first .2 s follow the end"""
    i, n, k = int(a * SR), int(d * SR), int(f * SR); s = x[i:i + n].copy(); t = np.linspace(0, np.pi / 2, k); s[:k] = s[:k] * np.sin(t) + x[i + n:i + n + k] * np.cos(t); return np.concatenate([s, s[:int(.2 * SR)]])
n = read(556722)[:int(1.7 * SR)]; k = int(.5 * SR); n[-k:] *= np.linspace(1, 0, k); write('hm_needle', level(n, -24), '64k')
# a music box, two whole rounds of it from the first note to the first note, through a small old loudspeaker, a record's crackle under it
def onset(x, a, b): e = np.abs(x[int(a * SR):int(b * SR)]).reshape(-1, 160).max(1); return a + int(np.argmax(e > .25 * e.max())) * 160 / SR
def band(x, lo, hi): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6), len(x)).astype(np.float32)
m = read(260557); a, b = onset(m, 10.2, 11.4) - .06, onset(m, 44.2, 45.6) - .06; m = band(m, 320, 5200); D = 34.0; r = (b - a) / D; m = np.interp(np.arange(int((D + 1) * SR)) * r + a * SR, np.arange(len(m)), m).astype(np.float32)
c = band(read(572533)[int(5 * SR):int(14.5 * SR)], 200, 7000); k = int(.5 * SR); n = len(c) - k; w = np.linspace(0, np.pi / 2, k); bed = np.zeros(len(m) + 2 * len(c), np.float32); g = np.ones(len(c)); g[:k] = np.sin(w); g[-k:] = np.cos(w)
for i in range(int(np.ceil(len(m) / n)) + 1): bed[i * n:i * n + len(c)] += c * g
write('hm_music_loop', level(loop(level(m, -21) + level(bed[:len(m)], -36, -14), 0, D, .3), -21), '56k'); print('music', a, b, 'speed', r)
write('hm_static_loop', level(loop(read(585861), .25, 3.0, .45), -24), '64k')
