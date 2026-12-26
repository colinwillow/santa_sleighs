"""The gun shop's trout (audio/gu_trout.mp3): two seconds of our own record audio/cl_carol.mp3 ("Good King Wenceslas", sung by 18 people, CC0: audio/CREDITS.txt), through a speaker the size of a coin whose battery is nearly flat. Nothing made up.
python3 tools/sfx_guns.py   prints where the syllables lie, for SONG in assets/guns/touch.js"""
import subprocess, os
import numpy as np
D, SR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'), 32000
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/cl_carol.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(.10 * SR):int(3.2 * SR)]
# how fast the tape runs: a little slow and uneven, and at the end the battery gives up
n = int(2.6 * SR); t = np.arange(n) / SR; v = .93 + .012 * np.sin(t * 9) + .008 * np.sin(t * 23) - .36 * np.clip((t - 1.85) / .75, 0, 1) ** 1.6
s = np.interp(np.cumsum(v), np.arange(len(x)), x)
F = np.fft.rfft(s); f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.irfft(F / np.sqrt(1 + (620 / np.maximum(f, 1)) ** 8) / np.sqrt(1 + (f / 2700) ** 8), n)
s = np.tanh(s / np.sqrt((s ** 2).mean()) * .9); a, b = int(.03 * SR), int(.18 * SR); s[:a] *= np.linspace(0, 1, a); s[-b:] *= np.linspace(1, 0, b); s *= .10 / np.sqrt((s ** 2).mean())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', f'{D}/gu_trout.mp3'], input=np.clip(s, -.9, .9).astype(np.float32).tobytes(), check=True)
e = [np.sqrt((s[i:i + 1600] ** 2).mean()) for i in range(0, n - 1600, 1600)]; print(' '.join(f'{i * .05:.2f}:{k * 100:.0f}' for i, k in enumerate(e)))
