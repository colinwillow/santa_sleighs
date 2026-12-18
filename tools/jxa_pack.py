#!/usr/bin/env python3
"""JXA: the game's sounds PRE-DECODED offline (build 1475, decoded-audio memory).

Why: Safari's decodeAudioData always resamples to the AudioContext's rate (48 kHz on an iPhone) and keeps float32 -- a 22 kHz mono mp3
decodes to the same size as a 48 kHz one. Re-encoding the mp3s cannot shrink decoded memory. A .jxa file is the sound ALREADY decoded,
at its own rate, as 4-bit IMA ADPCM: the game (06 jxaBuf) unpacks it into an AudioBuffer at THAT rate (AC.createBuffer(1, n, rate);
playback resamples, no pitch change), synchronously, in ~1 ms -- no decodeAudioData, no OfflineAudioContext, no queue, no timeout.

Per file (every audio/**/*.mp3 except audio/music/):
  mono (L+R)/2; rate 22050 (impacts, UI, voice) or 32000 (weapons, WEAPON below), never above the source's;
  leading silence trimmed (below -50 dB of the file's peak), the tail cut 60 ms after the last sound above -50 dB with a 40 ms fade
  (loops -- names with 'loop' -- are NOT trimmed: their length is their period).
Format (little endian): 'JXA1' | u32 rate | u32 samples | i16 predictor | u8 step index | u8 0 | nibbles (low nibble first) = IMA ADPCM (SFX);
        'JXA3' | u32 rate | u32 samples | 4 x 0 | int16 (HIFI: the charge click -- full quality);
        'JXA2' | u32 rate | u32 samples | 4 x 0 | int8 mu-law, one a sample (voice + tonal UI: chimes, beeps, clicks -- TONAL).

  python3 tools/jxa_pack.py            # only files whose .mp3 is newer than its .jxa
  python3 tools/jxa_pack.py --all      # every file again
  python3 tools/jxa_pack.py --report   # sizes only
"""
import os, re, struct, subprocess, sys
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
WEAPON = re.compile(r'^(pistol|rifle|rl_|gn_|mg_|mg$|shot|k_plasma|launch|eq_|uzi|smg|gun|rpg|gs_|fire|bh_)')
STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230,
        253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327,
        3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767]
HIFI = re.compile(r'^(fc_cock|goal_boom)$')
TONAL = re.compile(r'chime|beep|ui|pu_|bell|ping|card|ready|tick|blip|coin|menu|sel|tone|hum|whirr')
IDX = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8]


def src_rate(f):
    try: return int(subprocess.run(['ffprobe', '-v', 'quiet', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip())
    except Exception: return 44100


def pcm(f, rate):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-ac', '1', '-ar', str(rate), '-af', 'aresample=resampler=soxr', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def trim(x, rate, loop):
    if loop or not len(x): return x
    a = np.abs(x); pk = a.max()
    if pk <= 0: return x[:1]
    idx = np.nonzero(a > pk * 10 ** (-50 / 20))[0]
    s = max(0, idx[0] - int(.001 * rate)); e = min(len(x), idx[-1] + int(.06 * rate))
    y = x[s:e].copy(); f = min(len(y), int(.04 * rate))
    if f > 1: y[-f:] *= np.linspace(1, 0, f, dtype=np.float32)
    return y


def ima(x):
    s = np.clip(np.round(x * 32767), -32768, 32767).astype(np.int32)
    pred = int(s[0]) if len(s) else 0; index = 0; p0, i0 = pred, index; out = bytearray((len(s) + 1) // 2); hi = False
    for k, v in enumerate(s.tolist()):
        step = STEP[index]; d = v - pred; code = 0
        if d < 0: code = 8; d = -d
        diff = step >> 3
        if d >= step: code |= 4; d -= step; diff += step
        step >>= 1
        if d >= step: code |= 2; d -= step; diff += step
        step >>= 1
        if d >= step: code |= 1; diff += step
        pred = pred - diff if code & 8 else pred + diff
        pred = -32768 if pred < -32768 else 32767 if pred > 32767 else pred
        index += IDX[code]; index = 0 if index < 0 else 88 if index > 88 else index
        if hi: out[k >> 1] |= code << 4
        else: out[k >> 1] = code
        hi = not hi
    return p0, i0, bytes(out)


def pack(mp3, jxa):
    name = os.path.relpath(mp3, ROOT)[:-4]; base = os.path.basename(name)
    vo = name.startswith(('vo/', 'vop/', 'vo_audition/'))
    rate = max(22050, min(src_rate(mp3), 32000 if (not vo and WEAPON.match(base)) else 22050))  # (Safari's createBuffer: 22050 at least)
    x = trim(pcm(mp3, rate), rate, 'loop' in base)
    if not len(x): x = np.zeros(1, np.float32)
    if HIFI.match(base):   # (1481) cues that must stay CRISP: 16-bit at the source rate, untrimmed
        r = src_rate(mp3); y = pcm(mp3, r); q = np.clip(np.round(y * 32767), -32768, 32767).astype('<i2')
        with open(jxa, 'wb') as fh: fh.write(b'JXA3' + struct.pack('<IIhBB', r, len(q), 0, 0, 0) + q.tobytes())
        return r, len(q)
    if vo or TONAL.search(base):   # voice + tonal UI: 8-bit mu-law (~38 dB; ADPCM's ~25 dB grit is audible on these)
        q = np.clip(np.round(np.sign(x) * np.log1p(255 * np.minimum(1, np.abs(x))) / np.log(256) * 127), -127, 127).astype(np.int8)
        with open(jxa, 'wb') as fh: fh.write(b'JXA2' + struct.pack('<IIhBB', rate, len(x), 0, 0, 0) + q.tobytes())
        return rate, len(x)
    p0, i0, data = ima(x)
    with open(jxa, 'wb') as fh: fh.write(b'JXA1' + struct.pack('<IIhBB', rate, len(x), p0, i0, 0) + data)
    return rate, len(x)


def _one(a):
    try: return pack(*a)
    except Exception as e: print('FAIL', a[0], e, flush=True)


def main():
    allf = '--all' in sys.argv; report = '--report' in sys.argv; jobs = []; tot = 0
    for dp, _, fs in os.walk(ROOT):
        if os.path.relpath(dp, ROOT).split(os.sep)[0] == 'music': continue
        for f in sorted(fs):
            if not f.endswith('.mp3'): continue
            mp3 = os.path.join(dp, f); jxa = mp3[:-4] + '.jxa'
            if report:
                if os.path.exists(jxa):
                    with open(jxa, 'rb') as fh: h = fh.read(12)
                    tot += struct.unpack('<I', h[8:12])[0] * 4
                continue
            if not allf and os.path.exists(jxa) and os.path.getmtime(jxa) >= os.path.getmtime(mp3): continue
            jobs.append((mp3, jxa))
    if report: print('all .jxa decoded: %.1f MB' % (tot / 1e6)); return
    from multiprocessing import Pool
    with Pool(os.cpu_count() or 2) as P: P.map(_one, jobs, chunksize=4)
    print(len(jobs), 'packed')


if __name__ == '__main__': main()
