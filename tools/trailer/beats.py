#!/usr/bin/env python3
# where the beats of a song are: python3 tools/trailer/beats.py mu_brawl ...  (needs ffmpeg and numpy): beats a minute, second of the first one, how loud it is every four seconds
import subprocess, math, sys, numpy as np
for f in sys.argv[1:]:
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'audio/{f}.mp3', '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32); hop = 256; n = len(x) // hop - 4; w = np.hanning(1024)
    L = np.log1p(20 * np.abs(np.fft.rfft(np.stack([x[i * hop:i * hop + 1024] * w for i in range(n)]), axis=1))); o = np.maximum(0, np.diff(L, axis=0)).sum(1); o = np.maximum(o - np.convolve(o, np.ones(40) / 40, 'same'), 0); fps = 22050 / hop
    ac = np.correlate(o, o, 'full')[len(o) - 1:]; k0 = max(range(int(fps * 60 / 190), int(fps * 60 / 70)), key=lambda k: ac[k] + .5 * ac[2 * k] + .25 * ac[4 * k]); b = (0, 0, 0)
    for p in np.arange(k0 - 1.2, k0 + 1.2, .01):
        for ph in np.arange(0, p, 1): b = max(b, (o[np.minimum(len(o) - 1, np.arange(ph, len(o) - 1, p).round().astype(int))].mean(), p, ph))
    print(f, f'{len(x) / 22050:.1f} s, {60 * fps / b[1]:.2f} beats a minute, the first at {b[2] / fps + .023:.3f} s;', ' '.join(f'{20 * math.log10(float(np.sqrt(np.mean(x[i:i + 88200] ** 2))) + 1e-6):.0f}' for i in range(0, len(x) - 88200, 88200)))
