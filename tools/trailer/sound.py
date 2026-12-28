#!/usr/bin/env python3
# THE SOUND OF THE CUT, a track of its own (Colin, Dec 28: "the audio doesn't cut right on the visual cut"). cut.py calls mix() when the list has a "bed"; by itself: python3 tools/trailer/sound.py <list.json> <out.wav> <takes>
# What the list can say (docs/areas/trailer.md, THE SOUND):
#   shots   ["take", from, to, { a, db: louder or softer than its place in the film, lead: so many seconds its sound comes before its picture (.2), tail: so many it runs on after it (.5), kind: what a tail and a level are taken from, mute: true, whole: true = until the take ends }]
#           the sound is <take>_ears.wav (film.mjs ... sound=2.5: 2.5 s longer, without the street's own wind) if there is one, or the take's own
#   music   as in cut.py; "sounds" = the voices [file, at second, db, seconds]: always whole, everything else goes down under them
#   bed     [[file, db, [[second, 0..1], ...]], ...] loops from audio/ that run under everything   build [[second, dB], ...] how loud what happens is, over the film   stop [[from, to], ...] hard silence, only the bed is left (that much softer: "still")
import json, os, subprocess, sys, numpy as np
R = 48000; KIND = {'shot': 1.1, 'boom': 2.4, 'motor': 1.2, 'crowd': .8}
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
dB = lambda x: 10 ** (x / 20)
def ease(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def loud(w, win=.1):
    # as an ear hears it: deep rumble counts less. The level of the loudest quarter, not the peak
    m = w.mean(1); m = m - np.concatenate([[0], m[:-1]]) * .93; n = int(win * R); k = len(m) // n
    if k < 1: return -90
    e = np.sqrt((m[:k * n].reshape(k, n) ** 2).mean(1)) * 3; e = np.sort(e)[-max(1, k // 4):]; return 20 * np.log10(np.sqrt((e ** 2).mean()) + 1e-7)
def line(points, t): return np.interp(t, [p[0] for p in points], [p[1] for p in points])
def mix(L, D, out, talk=print):
    F = lambda x: round(x * 30) / 30; N = round(sum(F(s[2]) - F(s[1]) for s in L['shots']) * R); fx, mu, vo, bed = (np.zeros((N, 2)) for _ in range(4)); time = np.arange(N) / R
    def put(to, w, at):
        i = round(at * R); a, b = max(0, i), min(N, i + len(w))
        if b > a: to[a:b] += w[a - i:b - i]
    t, cuts = 0.0, []
    for n, a0, a1, *o in L['shots']:
        o = o[0] if o else {}; d = F(a1) - F(a0); a = o.get('a', F(a0)); at = t; t += d; cuts.append(round(at, 3))
        if o.get('mute'): continue
        f = next(x for x in (f'{D}/../ears/{n}_ears.wav', f'{D}/ears/{n}_ears.wav', f'{D}/{n}.wav', f'{D}/{n}.mp4') if os.path.exists(x)); w = read(f); a = max(0, a)
        lead = min(o.get('lead', .2), a, at); tail = len(w) / R - a - d if o.get('whole') else o.get('tail', KIND.get(o.get('kind'), .5)); s = w[round((a - lead) * R):round((a + d + tail) * R)].copy(); have = len(s) / R - lead - d
        if have < tail - .05: talk(f'   {n}: its sound ends {tail - have:.1f} s before its tail'); tail = max(.05, have)
        x = np.arange(len(s)) / R; g = ease((x + .01) / (lead + .02)) * (np.clip(1 - (x - lead - d) / tail, 0, 1) ** 1.7 if tail > .02 else 1); is_ = loud(w[round(a * R):round((a + d) * R)]); want = line(L['build'], at + d / 2) + o.get('db', 0); up = min(want - is_, o.get('most', 14)); put(fx, s * (g * dB(up))[:, None], at - lead); o['is'] = round(is_, 1)
        talk(f'{at:7.2f} {n:14} is {is_:6.1f}  wanted {want:6.1f}  {up:+5.1f} dB  lead {lead:.2f} tail {tail:.2f}')
    for n, at, fr, d, db, fi, fo in L.get('music', []):
        own = f'{D}/{n}.mp3'; w = read(own if os.path.exists(own) else f'audio/{n}.mp3')[round(fr * R):round((fr + d) * R)].copy(); x = np.arange(len(w)) / R; put(mu, w * (dB(db) * np.clip(x / max(fi, .005), 0, 1) * np.clip((d - x) / max(fo, .005), 0, 1))[:, None], at)
    under = np.zeros(N)
    for n, at, db, *_ in L.get('sounds', []):
        w = read(f'audio/{n}'); put(vo, w * dB(db), at); m = np.abs(w).max(1); on = np.nonzero(m > .02)[0]; p0, p1 = at + on[0] / R, at + on[-1] / R; under = np.maximum(under, np.minimum(ease((time - p0 + .17) / .15), ease((p1 + .4 - time) / .4)))
    for f, db, when in L['bed']:
        w = read(f'audio/{f}'); c = R // 2; lp = w[c // 4:-c // 4]; body = lp[:-c].copy(); k = np.linspace(0, 1, c)[:, None]; body[:c] = body[:c] * np.sqrt(k) + lp[-c:] * np.sqrt(1 - k); body *= dB(db - loud(body)); b = np.tile(body, (N // len(body) + 1, 1))[:N]; bed += b * line(when, time)[:, None]
    fx *= dB(-L.get('under', 6) * under)[:, None]; mu *= dB(-L.get('under', 6) * under)[:, None]; hold = np.ones(N)
    for a, b in L.get('stop', []): hold *= 1 - np.minimum(np.clip((time - a) / .025, 0, 1), np.clip((b - time) / .025, 0, 1))
    fx *= hold[:, None]; mu *= hold[:, None]; bed *= (1 - (1 - dB(L.get('still', -4))) * (1 - hold))[:, None]
    for a, b, db in L.get('dips', []): k = dB(db * np.minimum(ease((time - a) / .15), ease((b - time) / .02)))[:, None]; mu *= k; fx *= k
    y = fx + mu + vo + bed; r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', f'volume={L.get("gain", 0)}dB,alimiter=limit=.87:level=0:attack=4:release=90', '-c:a', 'pcm_s16le', out], input=y.astype(np.float32).tobytes(), check=True)
    return cuts, t
def check(f, L, cuts, picture=None):
    # (a) nothing falls more than 9 dB within .1 s of a picture cut, but the planned silence; (b) how loud, every two seconds
    w = read(f); h = R // 40; k = len(w) // h; e = 20 * np.log10(np.sqrt((w[:k * h].mean(1).reshape(k, h) ** 2).mean(1)) + 1e-5); bad = []
    for c in cuts[1:]:
        i = round(c * 40); near = e[max(0, i - 6):i + 7]; fall = max((e[j:j + 2].mean() - e[j + 2:j + 4].mean() for j in range(i - 4, i + 1) if j + 4 <= k), default=0)
        if fall > 9: bad.append((round(c, 2), round(float(fall), 1), 'planned' if any(abs(c - a) < .2 for a, _ in L.get('stop', [])) else 'WRONG'))
    two = [round(float(loud(w[i * R:(i + 2) * R])), 1) for i in range(0, len(w) // R - 1, 2)]; print('falls over 9 dB at a cut:', bad or 'none'); print('loud every 2 s:', two); return bad, two
if __name__ == '__main__':
    L = json.load(open(sys.argv[1])); cuts, t = mix(L, sys.argv[3], sys.argv[2]); check(sys.argv[2], L, cuts)
