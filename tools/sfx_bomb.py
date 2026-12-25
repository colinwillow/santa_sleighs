# The sounds of the ornament bomb and of the bursting milk bottle (audio/ob_*): layered from recordings only, all CC0, sources in audio/CREDITS.txt.
#   python3 tools/sfx_bomb.py <unzipped "25 CC0 bang / firework SFX"> <Cyanide's audio folder>
import os, subprocess, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import jxa_pack, re
FW, CY = sys.argv[1], sys.argv[2]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'audio'); R = 32000
def rd(f, rate=1.0, lo=None, hi=None):
    fl = [f'asetrate=48000*{rate}', f'aresample={R}'] + ([f'lowpass=f={lo}'] if lo else []) + ([f'highpass=f={hi}'] if hi else [])
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-af', 'aresample=48000,' + ','.join(fl), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
    a = np.argmax(np.abs(x) > .02 * np.abs(x).max()); x = x[a:]; return x / np.abs(x).max()
def mix(name, sec, layers, peak=.95, drive=1.0):
    y = np.zeros(int(sec * R), np.float32)
    for x, at, vol in layers: i = int(at * R); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * vol
    y = np.tanh(y * drive); f = int(.25 * R); y[-f:] *= np.linspace(1, 0, f) ** 2; y *= peak / np.abs(y).max()
    p = os.path.join(OUT, name + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', p], input=y.astype(np.float32).tobytes(), check=True); jxa_pack.pack(p, p[:-4] + '.jxa'); print(name, len(y) / R)
jxa_pack.WEAPON = re.compile('ob_'); fw = lambda n, *a, **k: rd(f'{FW}/{n}.ogg', *a, **k); cy = lambda n, *a, **k: rd(f'{CY}/{n}.mp3', *a, **k)
# the bang: a hard slap, a cannon played low under it, the long roll of an explosion
mix('ob_bang_1', 2.6, [(fw('cannon_04'), 0, .9), (fw('cannon_01', .55, lo=420), .004, 1.5), (fw('bang_03', .42, lo=220), .01, 1.4), (cy('xboom_3', .8), .02, .7)], drive=1.5)
mix('ob_bang_2', 2.6, [(fw('cannon_01'), 0, .9), (fw('cannon_04', .52, lo=420), .004, 1.5), (fw('bang_09', .4, lo=220), .01, 1.4), (cy('xboom_2', .85), .02, .7)], drive=1.5)
# a rocket opening high up: the real thing, a little lower, with its crackle
mix('ob_sky_1', 1.5, [(fw('fw_01', .85), 0, 1), (fw('fw_03', 1)[int(.25 * R):], .16, .55)])
mix('ob_sky_2', 1.6, [(fw('fw_05', .8), 0, 1), (fw('fw_04', 1.05)[int(.3 * R):], .14, .6)])
mix('ob_sky_3', 1.6, [(fw('fw_06', .85), 0, 1), (fw('fw_03', .9)[int(.25 * R):], .18, .55)])
mix('ob_crackle_1', 2.1, [(fw('fw_04')[int(.22 * R):], 0, 1), (fw('fw_03', 1.12)[int(.25 * R):], .5, .7)], .8)
# the bottle: a heavy wet slap, the milk coming down after it
mix('ob_milk_1', 1.5, [(cy('slm_splash_2', .8), 0, 1.1), (cy('splash_2', .75), .03, .9), (cy('splash_3', .9), .34, .4), (cy('splash_1', 1.1), .55, .25)], drive=1.2)
mix('ob_milk_2', 1.5, [(cy('slm_splash_1', .78), 0, 1.1), (cy('splash_3', .72), .02, .9), (cy('splash_1', .9), .3, .4), (cy('splash_2', 1.2), .5, .22)], drive=1.2)
