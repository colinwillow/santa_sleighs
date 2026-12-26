"""Santa's boots, soft (Colin, Dec 26: the old ones were tapping, 'every other foot, he's like tap dancing'; he wants them muffled and satisfying). Made only of recordings we already have (audio/sa_road_*, audio/ms_boot_*): the crunch of the sole with its sharp top taken off, over a short, deep, even thud. python3 tools/sfx_steps.py -> audio/sb_road_1..6.mp3, sb_wood_1..6.mp3"""
import subprocess, numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); SR = 32000
rd = lambda f, rate=1.: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'audio/{f}.mp3', '-ac', '1', '-af', f'asetrate={int(SR*rate)},aresample={SR}', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy()
def low(x, hz, n=4):
    X = np.fft.rfft(x, 2 * len(x)); f = np.fft.rfftfreq(2 * len(x), 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (f / hz) ** (2 * n)))[:len(x)]
def start(x): i = np.argmax(abs(x) > .12 * abs(x).max()); return x[max(0, i - int(.004 * SR)):]
def shape(x, sec, a=.006):
    n = int(sec * SR); x = np.pad(x[:n], (0, max(0, n - len(x)))); t = np.arange(n) / SR; return x * np.minimum(1, t / a) * np.minimum(1, (sec - t) / (.5 * sec)) ** 1.5
rms = lambda x: np.sqrt((x[:int(.2 * SR)] ** 2).mean())
# kind: how much sole over the thud, where the sole's top ends, how high the thud is, how long it all is, how loud
KIND = {'sb_road': (.62, 1500, 1.45, .30, .085), 'sb_wood': (.44, 1150, 2.1, .27, .085)}
for k, (sole, top, up, sec, loud) in KIND.items():
    for i in range(6):
        s = shape(low(start(rd(f'sa_road_{i % 4 + 1}', (.94, 1., .97, 1.03, 1.05, .91)[i])), top), sec); b = shape(low(start(rd(f'ms_boot_{i % 2 + 1}', up * (1, 1.04, .96, 1.08, 1.02, .98)[i])), 520), sec * .7, .004); b = np.pad(b, (0, len(s) - len(b)))
        x = s / rms(s) * sole + b / rms(b) * (1 - sole); x *= loud / rms(x); x /= max(1, abs(x).max() / .8)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f'audio/{k}_{i + 1}.mp3'], input=x.astype('f4').tobytes(), check=True)
        X = abs(np.fft.rfft(x)) ** 2; q = np.fft.rfftfreq(len(x), 1 / SR); print(k, i + 1, '%.2fs centre %d Hz, over 2 kHz %.1f%%, rms %.3f' % (len(x) / SR, (X * q).sum() / X.sum(), 100 * X[q > 2000].sum() / X.sum(), rms(x)))
