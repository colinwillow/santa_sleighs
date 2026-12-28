# The green truck's engine: audio/tr_engine_loop.mp3. Only recordings: the plough's engine (audio/pl_engine_loop.mp3) slowed down, over the loop of a real car standing with its engine on.
# python3 -I tools/sfx_truck.py <loop_0.wav of https://opengameart.org/content/racing-car-engine-sound-loops>
import subprocess, sys, os
import numpy as np
R, ROOT = 44100, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def slow(x, k):
    return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
def ring(x, n, fade=.25):
    f = int(fade * R)
    while len(x) < n + f:
        x = np.concatenate([x[:-f], x[-f:] * np.linspace(1, 0, f) + x[:f] * np.linspace(0, 1, f), x[f:]])
    y = x[:n].copy(); w = np.sqrt(np.linspace(0, 1, f)); y[:f] = x[:f] * w + x[n:n + f] * w[::-1]; return y
def level(x, db):
    return x * 10 ** (db / 20) / np.sqrt(np.mean(x ** 2))
def band(x, lo, hi):
    s = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); s *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(s, len(x))
n = int(6 * R)
top = ring(slow(read(ROOT + '/audio/pl_engine_loop.mp3'), .62), n); low = ring(slow(read(sys.argv[1]), .80), n, .05)
# a telephone's loudspeaker gives nothing below 200 Hz: driven a little, the deep one is heard there too
low = np.tanh(level(low, -8) * 2.6)
y = level(band(top, 70, 2600), -17) + level(band(low, 32, 900), -19); y = np.tanh(level(y, -14) * 1.2); y *= .89 / np.abs(y).max()
# it goes round after 6 s; a little more, so that the player can skip the silence an mp3 begins with (drive: .1 to 6.1)
y = np.concatenate([y, y[:int(.4 * R)]])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', ROOT + '/audio/tr_engine_loop.mp3'], input=y.astype(np.float32).tobytes(), check=True)
