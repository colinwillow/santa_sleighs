#!/usr/bin/env python3
# THE CUT: python3 tools/trailer/cut.py <list.json> <out.mp4> [folder of the takes]
# list: { "shots": [["take", from, to, {"db": 0, "black": .5, "dark": so many seconds of black at its end, "a": exact second where its sound starts, when that is not a whole picture}], ...],   seconds of the take; black = so many seconds of black before it, its sound already there
#         "music": [["mu_brawl", at second of the film, from second of the song, seconds, db, fade in, fade out], ...], "sounds": [["file in audio/", at second, db], ...], "crf": 20 }
# "beat": [117.x, first] of a song: tools/trailer/beats.py. Cuts are put on the whole thirtieth of a second.
import json, subprocess, sys, os, tempfile
L, out, D = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'tools/trailer/out'
W = ['-loglevel', 'error', '-y']; ins, f, v, a, t, starts = [], [], [], [], 0.0, []
R = lambda x: round(x * 30) / 30
for i, (n, a0, a1, *o) in enumerate(L['shots']):
    o = o[0] if o else {}; a0, a1 = R(a0), R(a1); d = a1 - a0; ins += ['-i', os.path.join(D, n + '.mp4')]; b = R(o.get('black', 0)); g = 10 ** (o.get('db', 0) / 20)
    f.append(f'[{i}:v]fps=30,trim=start_frame={round(a0 * 30)}:end_frame={round(a1 * 30)},setpts=N/30/TB' + (f',drawbox=c=black:t=fill:enable=\'lt(t,{b})\'' if b else '') + (f',fade=t=out:st={d - o["out"]}:d={o["out"]}' if o.get('out') else '') + (f',fade=t=in:st={b}:d={o["in"]}' if o.get('in') else '') + (f',drawbox=c=black:t=fill:enable=\'gte(t,{d - o["dark"]})\'' if o.get('dark') else '') + f',setsar=1,fps=30[v{i}]')
    f.append(f'[{i}:a]atrim={max(0, o.get('a', a0)):.4f}:{max(0, o.get('a', a0)) + d:.4f},asetpts=PTS-STARTPTS,volume={g:.3f},afade=t=in:d=0.012,afade=t=out:st={d - .02:.3f}:d=0.02,aresample=48000[a{i}]'); starts.append(round(t, 3)); t += d
k = len(L['shots']); f.append(''.join(f'[v{i}][a{i}]' for i in range(k)) + f'concat=n={k}:v=1:a=1[v][game]'); mix = ['[game]']
for n, at, fr, d, db, fi, fo in L.get('music', []): own = os.path.join(D, n + '.mp3'); ins += ['-i', own if os.path.exists(own) else f'audio/{n}.mp3']; f.append(f'[{k}:a]atrim={fr}:{fr + d},asetpts=PTS-STARTPTS,volume={10 ** (db / 20):.3f},afade=t=in:d={max(fi, .005)},afade=t=out:st={d - fo}:d={max(fo, .005)},aresample=48000,aformat=channel_layouts=stereo,adelay={int(at * 1000)}:all=1[m{k}]'); mix.append(f'[m{k}]'); k += 1
for n, at, db in L.get('sounds', []): ins += ['-i', f'audio/{n}']; f.append(f'[{k}:a]volume={10 ** (db / 20):.3f},aresample=48000,aformat=channel_layouts=stereo,adelay={int(at * 1000)}:all=1[m{k}]'); mix.append(f'[m{k}]'); k += 1
if 'bed' in L:
    # the sound is a track of its own: tools/trailer/sound.py
    import sound; wav = out + '.wav'; cuts, _ = sound.mix(L, D, wav); f = [x for x in f if ':v]' in x[:8]] + [''.join(f'[v{i}]' for i in range(len(L['shots']))) + f'concat=n={len(L["shots"])}:v=1:a=0[v]', f'[{k}:a]anull[a]']; ins += ['-i', wav]
else: f.append(''.join(mix) + f'amix=inputs={len(mix)}:duration=first:normalize=0,alimiter=limit=.89:level=0[a]')
subprocess.run(['ffmpeg', *W, *ins, '-filter_complex', ';'.join(f), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', str(L.get('crf', 20)), '-preset', L.get('preset', 'slow'), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], check=True)
if 'bed' in L: sound.check(wav, L, cuts)
print(round(t, 2), 'seconds, cuts at', starts)
n = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout.strip().strip(','))
if n != round(t * 30): sys.exit(f'WRONG: {n} pictures, should be {round(t * 30)}: a take is shorter than its shot')
