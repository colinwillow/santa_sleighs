"""The sounds of the diner (audio/dn_*.mp3): cut from recordings, nothing made up.
python3 tools/sfx_diner.py <folder with the downloads, named <number>.mp3>   sources: audio/CREDITS.txt"""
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
out('dn_bell', low(read(556710, 0, 2.6), 300), -17, .6)
out('dn_squeak', low(read(125139), 150), -20)
out('dn_sofa', low(read(472373), 100), -22)
out('dn_slide', low(read(489757, .5, 2.4), 200), -20, .5)
out('dn_zap', read(881756, 0, .34), -24, .06)
out('dn_jukeclick', low(read(616081, 0, 1.3), 80), -20, .2)
out('dn_pour', low(read(348268, 1.2, 4.6), 120), -20, .4)
out('dn_till', low(read(584168, 10.1, 11.7), 80), -17, .3)
# the record is a loop as it comes (29.0 s, quiet at the seam); its own first .2 s follow its end
j = read(613388, 0, 99, 0); n = int(29.0 * SR); out('dn_juke_loop', low(np.concatenate([j[:n], j[:int(.2 * SR)]]), 70), -21, 0, '56k', 1)
