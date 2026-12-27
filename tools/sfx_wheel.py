# The clicks of the weapon wheel (audio/wh_*, assets/weapons/wheel.js): real keys with a long travel, both CC0, sources in audio/CREDITS.txt.
#   python3 tools/sfx_wheel.py <folder with 500430.mp3 (IBM Model F keyboard) and 380143.mp3 (a space bar), both from freesound.org>
# A click has two parts: down (the spring snaps, first sample = the moment of the groove) and lock (the key lands). wh_clack = one groove, wh_quick = only the snap, for a fast spin, wh_lock = it falls into the last groove.
# Written as JXA3 (assets/cars/fly/sound.js, unpack): full quality, no lead-in as an mp3 would have, nothing to decode.
import os, struct, subprocess, sys, numpy as np
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'audio'); R = 32000
def rd(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, f), '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
KEYS, BAR = rd('500430.mp3'), rd('380143.mp3')
# one strike: from second `at`, `sec` long, `rate` = speed (lower = a heavier key), (lo, hi) in Hz
def hit(at, sec, rate=1.0, src=None, lo=None, hi=None):
    x = (KEYS if src is None else src)[int(at * 48000):int((at + sec * rate) * 48000)]
    fl = f'asetrate={int(48000 * rate)},aresample={R}' + (f',highpass=f={lo}' if lo else '') + (f',lowpass=f={hi}' if hi else '')
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', '-af', fl, '-f', 'f32le', '-'], input=x.tobytes(), capture_output=True, check=True).stdout, np.float32).copy()
    a = max(0, np.argmax(np.abs(x) > .12 * np.abs(x).max()) - 6); x = x[a:]; n = max(8, int(len(x) * .45)); x[-n:] *= np.linspace(1, 0, n) ** 2; return x / np.abs(x).max()
def mix(name, sec, layers, drive=1.3, peak=.9):
    y = np.zeros(int(sec * R), np.float32)
    for x, at, vol in layers: i = int(at * R); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * vol
    y = np.tanh(y * drive); n = int(.02 * R); y[-n:] *= np.linspace(1, 0, n); y *= peak / np.abs(y).max()
    q = np.clip(y * 32767, -32768, 32767).astype('<i2'); open(f'{OUT}/{name}.jxa', 'wb').write(b'JXA3' + struct.pack('<II', R, len(q)) + b'\0' * 4 + q.tobytes()); print(name, sec)
bar = lambda rate, hi: hit(0, .16, rate, BAR, None, hi)
# four keys of the same board, each: a small snap, then the same key landing
for i, (snap, land, r) in enumerate([(6.720, 8.171, .80), (4.130, 14.276, .78), (.078, 4.380, .82), (9.435, .651, .79)]):
    mix(f'wh_clack_{i + 1}', .15, [(hit(snap, .05, 1.02, lo=500), 0, .5), (hit(land, .085, r), .024, 1.0), (bar(.72, 900), .024, .75)])
    mix(f'wh_quick_{i + 1}', .055, [(hit(land, .045, r + .14), 0, 1.0), (bar(.9, 700), .002, .3)])
for i, (snap, land, back) in enumerate([(6.720, 14.276, 9.507), (4.130, 8.171, 13.076)]):
    mix(f'wh_lock_{i + 1}', .30, [(hit(snap, .05, .92, lo=400), 0, .55), (hit(land, .13, .64), .026, 1.05), (bar(.55, 700), .026, 1.05), (hit(back, .09, .74), .088, .38)], 1.6)
