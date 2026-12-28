#!/usr/bin/env python3
# THE ANIMATIC of the second trailer (docs/TRAILER2.md): python3 tools/trailer/cuts/animatic.py <folder of the takes>
# Every line: beat of mu_dream (or 's' + second, where the song stands still) | what is seen from there to the next line. A take gets either from= or hit=(second of its hit, the beat it must land on): the take is shifted, never the cut.
# Missing things are gray cards with a word. To replace a card: put the take's name there.  Writes animatic.json, checks every cut and every hit by numbers.
import json, os, subprocess, sys
# THE SWITCH: animatic.py <takes> late=1  writes animatic_late.json: the pint stands beside Gloria instead of in the opening (Colin wants to see both)
LATE = 'late=1' in sys.argv; HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]; G = 'images/feedback/push/trailer2/'; FIRST, P = .058, 60 / 140.02
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def T(b): return float(b[1:]) if isinstance(b, str) else FIRST + b * P
# Roger's scream has one bar more than before (48 to 62): Karen 04 and 05 and the grumble come a bar later, the reindeer and the drift are that much shorter, from Linda on everything is where it was
BAR = 4 * P; GUIDE = json.load(open(G + 'guide_2.json')); late = lambda t: round(t + BAR, 3) if 20 < t < 33 else t; SAYS = {k[:2]: late(t) for t, k, _ in GUIDE['voice']}
# Karen's take, shifted so that her mouth runs with her voice (v = where the voice begins in the take)
karen = lambda n, v=.4, take=None: (take or f'santa_ka{n}', dict(says=(v, SAYS[n]), mute=True))
card = lambda w, who='': ('card', w, who); her = lambda w: ('her', w, ''); draw = lambda n, z0=1.0, z1=1.06, x=.5, y=.5: ('draw', n, (z0, z1, x, y))
GRUMBLE = ('sv2_ka_1.mp3', FIRST + 68.3 * P, 0)
END = 's84'
# Karen's line about the pin, and Roger: ONE scream from its first sound to its last over all of the titan (Colin: "if he's saying something he needs to finish"); it starts a moment before his face. YELL = where it begins in his take
PIN, YELL = 18.4, .1; SCREAM = round(T(50) - .12, 3)
L = [
 *([(0, 'walk_open', dict(at=.1)), (5, 'calm_lamp', dict(hit=(1.571, 7)))] if LATE else [(0, 'walk_open', dict(at=.1)), (4, 'calm_lamp', dict(hit=(1.571, 5))), (8, 'bar_pint', dict(at=.6, mute=True))]),
 (12, *karen('01', .2, 'on_ka01')), (24, 'tired_dog', dict(says=(.4, SAYS['02']), db=-10)),
 (30, 'lot_crowd', dict(hit=(1.3, 31), kind='shot', lead=.35)), (32, 'lot_sweep', dict(at=.95, kind='shot')), (33, 'lot_bat', dict(hit=(.6, 34), kind='shot')), (35, 'lot_gloves', dict(at=.9)), (36, 'lot_jump', dict(hit=(.6, 37), kind='shot')), (38, 'santa_pin', dict(hit=(.574, 39), db=-2)), (40, 'lot_bomb', dict(hit=(1.97, 41), kind='boom')),
 (42, 'karen_pin', dict(says=(.4, PIN), mute=True)),
 (48, 'titan_foot', dict(hit=(1.656, 49), kind='boom', lead=.6)), (50, 'roger_close', dict(says=(YELL, SCREAM), mute=True)), (54, 'titan_tub', dict(hit=(1.252, 55), kind='shot', db=-2)), (56, 'titan_rocket', dict(hit=(2.0, 57), kind='shot')), (58, 'titan_burst', dict(hit=(.903, 59), kind='boom')), (60, 'roger_close', dict(says=(YELL, SCREAM), mute=True)),
 (62, *karen('04', take='on_ka04')), (64.5, 'list_first', dict(hit=(1.35, 66), kind='boom', lead=.4)), (68, 'on_grumble', dict(says=(.6, GRUMBLE[1]), mute=True)), (72, *karen('05', .5, 'on_ka05')),
 (75.5, 'deer_road', dict(at=3.4, kind='motor', lead=.4, db=-3)), (79, 'deer_lean', dict(at=2.4, kind='motor', db=-3)), (82, 'car_drift', dict(hit=(1.42, 84), kind='motor', lead=.4)),
 (86, *karen('06', take='on_ka06')), (88, 'coupe_open', dict(hit=(.8, 89))), (89.5 if LATE else 90, 'gloria_dance', dict(at=.5, mute=True)), *([(91.5, 'bar_pint', dict(at=.5, mute=True))] if LATE else []), (93, 'chase_side', dict(hit=(2.0, 96), kind='boom', lead=.3)),
 (98, 'slope_jump', dict(at=.75, kind='motor', lead=.4)), (100, 'list_owner', dict(at=1.1, kind='boom')), (102, 'walter_fist', dict(at=6.25, db=-6)), (104, 'santa_skip', dict(hit=(.5, 105), mute=True)),
 (106, *karen('07', .3, 'on_ka07')), (108, 'on_eddie', dict(hit=(.5, 109), mute=True)), (110, 'truck_bag', dict(hit=(1.242, 111), kind='shot')), (112, 'on_milk', dict(hit=(.519, 113), kind='shot')),
 (120, *karen('09')), (125, 'santa_eyes', dict(at=.3, mute=True)), (126, *karen('10', take='on_ka10')), (130, 'santa_annoyed', dict(at=1.3, mute=True)),
 (134, 'on_strings', dict(hit=(.7, 135))), (136, 'santa_plug', dict(hit=(1.5, 137), mute=True)), (139, 'santa_scratch', dict(at=.8, db=-4)), (141, 'on_kick', dict(hit=(.87, 142), kind='shot')),
 ('s61.76', 'on_stand', dict(at=.2, mute=True)), (150, 'santa_yep', dict(says=(.65, GUIDE['yep'] + .15), mute=True)), (154, 'walk_boom', dict(says=(0, 65.9), whole=True)),
 (175, 'santa_eyes', dict(says=(.4, SAYS['12']), mute=True)), (178, 'walk_boom', dict(says=(0, 65.9), mute=True)), ('s77.6', 'sign_far', dict(hit=(.6, 182), mute=True)), (186, 'sign_close', dict(hit=(2.87, 192), mute=True, dark=.3)), (END, None)]
# the voices, each its own file from its first word to its last: [file, second of the film, how long, dB]. Exchange one here
# Colin, Dec 28: "I slept like a baby. It was so quiet last night." instead of "Did you sleep?", the second runs over the cut into the slam; the hedge is out for good, a pin drops instead
NEW = [('ka3_hedge_5', 10.6, 1.85, 0), ('ka3_hedge_1', 12.25, 2.05, 2), ('ka3_quiet_pin', PIN, 1.95, 0)]
SAID = [(f'ka2_{k}', late(t), d, 0 if t < 61 else -3) for t, k, d in GUIDE['voice'] if k[:2] not in ('02', '03')] + NEW + [('santa_yep', GUIDE['yep'], 1.4, 0), ('/audio/ro_scream_4', SCREAM, 4.81, -5)]
# THE SOUND (docs/areas/trailer.md): what runs under everything, how loud what happens may be along the film, where it is silent
STOP, ON = GUIDE['marks']['music_stops'], T(181); room = lambda a, b: [[a - .5, 0], [a + .05, 1], [b, 1], [b + .5, 0]]; BAR1, CLUB = (T(8), T(12)), (T(89.5 if LATE else 90), T(93)); out = lambda *l: [[0, 1]] + [q for a, b in l for q in ([a - .5, 1], [a + .05, .15], [b, .15], [b + .5, 1])]
# what is laid by hand. The two plugs: click, clunk, the hum of the current, the bulbs one after the other. The sign: every word its own clunk, tubes that hum, a pop, a strap that tears, the clank on the last beat
def clunk(t, db): return [['hm_switch.mp3', t - .03, db - 3], ['pl_relay.mp3', t, db], ['pad_latch_1.jxa', t + .02, db - 1, dict(rate=.72)]]
PLUG, POP, CLANK = T(137), T(190), T(192)
EVENTS = [['sa_whoosh_2.mp3', T(109) - .10, -20], ['ca_letters.mp3', T(109) + .06, -24], ['hm_gulp_1.mp3', T(92.4 if LATE else 10), -30 if LATE else -36], ['cl_murmur_loop.mp3', CLUB[0] - .4, -40, dict(long=CLUB[1] - CLUB[0] + 1, fade=.6) | {'in': .4}],
 *clunk(PLUG, -15), ['st_lid_1.mp3', PLUG + .03, -20, dict(rate=.8)], ['el_spark_1.mp3', PLUG + .05, -22], ['bd_tube_loop.mp3', PLUG + .10, -25, dict(long=1.5, fade=.7)], *[[f'hm_tick_{i % 4 + 1}.jxa', PLUG + .16 + .085 * i, -25 - i % 3] for i in range(9)],
 *[e for k in range(4) for e in clunk(T(182 + k), -19)], *[['dn_zap.mp3', T(182 + k) + .03, -28 - 2 * (k > 2)] for k in range(4)], ['bd_tube_loop.mp3', T(182), -29, dict(long=84 - T(182), fade=.3) | {'in': 1.4}],
 ['el_spark_2.mp3', POP - .78, -27], ['el_spark_1.mp3', POP - .36, -26], ['el_spark_1.mp3', POP, -15], ['br_glass_2.mp3', POP + .01, -17], ['ms_glassfall.mp3', POP + .10, -27],
 ['st_creak.mp3', CLANK - .36, -23, dict(rate=.8)], ['imp_metal_hit_03.jxa', CLANK, -11, dict(rate=.75)], ['st_tin_2.mp3', CLANK + .01, -13, dict(rate=.7)], ['st_chain.mp3', CLANK + .10, -21], ['st_snow_down.mp3', CLANK + .10, -25], ['hm_creak_1.mp3', CLANK + .48, -26, dict(rate=.8)]]
SOUND = dict(events=EVENTS, bed=[['bd_wind_loop.mp3', -40, out(*([] if LATE else [BAR1]), CLUB)], ['bd_factory_loop.mp3', -46, [[0, 1]]], *([] if LATE else [['bd_hum_loop.mp3', -44, room(*BAR1)], ['cl_murmur_loop.mp3', -50, room(*BAR1)]])],
 build=[[0, -34], [T(12), -34], [T(29), -30], [T(30), -23], [T(42), -22], [T(48), -20], [T(61), -20], [T(63), -21], [T(96), -19], [T(108), -17.5], [T(120), -17], [T(141), -15], [65, -16], [70, -12], [77, -13], [81, -16]],
 ride=[[0, -10], [T(29), -9], [T(30), -7], [T(48), -5], [T(96), -4.5], [T(112), -3.5], [T(135), -3.5], [T(136), -12], [T(139), -12], [T(141), -3.5], [77, -3.5], [77.5, -1]],
 stop=[[STOP, 65.7]], dips=[[20.25, T(49), -16], [POP - .05, CLANK, -24]], under=6, gain=-1)
def song():
    # one song through the whole film, silent only where the plug is out, and for half a second before the pin's giant and the sign's clank. sound.py takes it down under a voice
    return [['mu_dream', 0, 0, STOP, 0, 0, .02], ['mu_dream', ON, ON, CLANK + 1.2 - ON, 0, .01, 1.1]]
def run(*a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)
def picture(k, c, n):
    out = f'{D}/an_{k:02d}.mp4'; kind, w, x = c; tail = ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-frames:v', str(n), '-t', f'{n / 30:.4f}', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', out]
    if kind == 'draw':
        z0, z1, cx, cy = x; z = f'({z0}+{z1 - z0}*on/{n})'; run('-i', f'{G}{w}.jpg', *tail[:4], '-filter_complex', f"[0:v]scale=3840:2160:force_original_aspect_ratio=increase,crop=3840:2160,zoompan=z='{z}':x='(iw-iw/zoom)*{cx}':y='(ih-ih/zoom)*{cy}':d={n}:s=1920x1080:fps=30,setsar=1[v]", '-map', '[v]', '-map', '1:a', *tail[4:]); return
    lines = w.split('\n'); big = 78 if kind == 'card' else 62; t = []
    for i, l in enumerate(lines):
        f = f'{D}/an_{k:02d}_{i}.txt'; open(f, 'w').write(l); y = f'(h-{len(lines) * big * 1.3})/2+{i * big * 1.3}' if kind == 'card' else f'h-{(len(lines) - i) * big * 1.3 + 70}'
        t.append(f"drawtext=fontfile={FONT}:textfile={f}:expansion=none:fontsize={big}:fontcolor=white:x=(w-tw)/2:y={y}:box={int(kind == 'her')}:boxcolor=black@.55:boxborderw=14")
    if x: t.append(f"drawtext=fontfile={FONT}:text='{x}':fontsize=34:fontcolor=0xb8b8b8:x=60:y=h-90")
    src = ['-ss', '0.3', '-i', f'{D}/santa_karen.mp4'] if kind == 'her' else ['-f', 'lavfi', '-i', 'color=0x4a4f50:s=1920x1080:r=30']
    pre = f'trim=end_frame=1,loop=loop={n + 2}:size=1:start=0,setpts=N/30/TB,hue=s=.25,' if kind == 'her' else ''; run(*src, *tail[:4], '-filter_complex', f"[0:v]{pre}{','.join(t)}[v]", '-map', '[v]', '-map', '1:a', *tail[4:])
shots, bad, F = [], 0, [0 if i == 0 else round(T(l[0]) * 30) for i, l in enumerate(L)]
print(f'{"cut":>8} {"beat":>6} {"off":>6}   what')
for k, l in enumerate(L[:-1]):
    f0, n = F[k], F[k + 1] - F[k]; t0 = f0 / 30; on = not isinstance(l[0], str); off = (t0 - T(l[0])) * 1000 if k else 0; note = ''
    if abs(off) > 1000 / 30: bad += 1
    if isinstance(l[1], tuple): picture(k, l[1], n); shots.append([f'an_{k:02d}', 0, n / 30, {}]); note = l[1][1].replace('\n', ' ')
    else:
        o = dict(l[2]); a = o.pop('at', None)
        if 'says' in o: v, s = o.pop('says'); a = t0 - s + v; note = 'her mouth on her voice'
        if 'hit' in o: h, b = o.pop('hit'); a = h - (T(b) - t0); note = f'hit on beat {b}'
        if a < 0: bad += 1; note += ' STARTS BEFORE THE TAKE'
        long = int(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', f'{D}/{l[1]}.mp4'], capture_output=True, text=True).stdout.strip() or 0)
        if round(a * 30) + n > long: bad += 1; note += f' TAKE ENDS {round(a * 30) + n - long} PICTURES TOO SOON'
        f = round(a * 30); shots.append([l[1], f / 30, (f + n) / 30, {**o, 'a': round(a, 4)}]); note = f'{l[1]} from {a:.3f} {note}'
    print(f'{t0:8.3f} {l[0]:>6} {off:5.0f}ms {n / 30:5.2f}s {note}')
A = lambda n: os.path.relpath(f'{G}{n}.mp3' if n[0] != '/' else n[1:] + '.mp3', 'audio')
json.dump({'shots': shots, 'music': song(), 'sounds': [[A(n), round(t, 3), db] for n, t, _, db in SAID] + [list(GRUMBLE)], **SOUND, 'crf': 29, 'preset': 'fast'}, open(f'{HERE}/animatic{"_late" if LATE else ""}.json', 'w'), indent=1); print('all on the beat' if not bad else f'{bad} WRONG'); sys.exit(bad > 0)
