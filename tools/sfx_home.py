"""The record player and the television of the house (audio/hm_needle, hm_music_loop, hm_static_loop): cut from recordings, nothing made up.
python3 tools/sfx_home.py <folder with the downloads: 556722.mp3 18627.mp3 585861.mp3>   sources: audio/CREDITS.txt"""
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
write('hm_music_loop', level(loop(read(18627), 5.3, 40, 1.2), -21), '48k')
write('hm_static_loop', level(loop(read(585861), .25, 3.0, .45), -24), '64k')
