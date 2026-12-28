#!/usr/bin/env python3
# THE ANIMATIC of the second trailer (docs/TRAILER2.md): python3 tools/trailer/cuts/animatic.py <folder of the takes>
# Every line: beat of mu_dream (or 's' + second, where the song stands still) | what is seen from there to the next line. A take gets either from= or hit=(second of its hit, the beat it must land on): the take is shifted, never the cut.
# Missing things are gray cards with a word. To replace a card: put the take's name there.  Writes animatic.json, checks every cut and every hit by numbers.
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]; G = 'images/feedback/push/trailer2/'; FIRST, P = .058, 60 / 140.02
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def T(b): return float(b[1:]) if isinstance(b, str) else FIRST + b * P
card = lambda w, who='': ('card', w, who); her = lambda w: ('her', w, ''); draw = lambda n, z0=1.0, z1=1.06, x=.5, y=.5: ('draw', n, (z0, z1, x, y))
L = [
 (0, 'bag_drag', dict(at=.45)), (4, 'calm_lamp', dict(hit=(1.571, 5))), (8, 'santa_look', dict(at=.3)), (10, 'cookie', dict(at=1.7)),
 (12, 'santa_karen', dict(at=0, db=-60)), (15, 'santa_karen', dict(at=1.5, db=-60)), (18, her('"Do you have a second?\nIt\'s about the noise."')),
 (24, 'fight_slam', dict(hit=(.848, 25))), (26, 'santa_army_shotgun', dict(hit=(.773, 27))), (28, 'santa_army_cane', dict(hit=(.713, 28))), (29, card('GLOVES', 'Santa')), (30, 'santa_army_pistols', dict(hit=(1.312, 30))), (31, 'santa_nog', dict(hit=(1.172, 31))),
 (32, her('"Linda heard something\non her roof."')), (38, card('ROOF: SNOW TRICKLES', 'street')), (41, card('A SHADOW OVER IT', 'titan')), (45, her('"...raccoons."')),
 (48, card('HIS FOOT COMES DOWN', 'titan')), (50, card('MURRAY AT THE WHEEL,\nSCREAMING', 'Santa')), (52, card('BATHTUB FIRES', 'titan')), (54, card('UP THE ARM', 'titan')),
 (56, her('"And now there\'s a hole\nin the church."')), (64, card('A HOUSE OVER HIS CROWN', 'titan')), (68, her('"In the CHURCH."')), (73, card('CROWN STUCK ON THE SPIRE', 'titan')),
 (76, 'car_drift', dict(hit=(1.906, 80))), (81, 'sleigh_unfold', dict(hit=(1.277, 82))), (83, card('SNOWBOARD JUMP', 'club')), (84, 'truck_bag', dict(hit=(1.242, 85))), (86, card('MURRAY', 'Santa')), (87, card('EDDIE DUCKS', 'Santa')), (88, 'gloria_face', dict(at=.1)), (89, card("WALTER'S FIST", 'Santa')), (90, card("SKIP'S GRIN", 'Santa')), (91, 'santa_bar', dict(at=2.0)),
 (92, her('"I\'m not saying it\'s you.\nNobody\'s saying it\'s you."')), (100, 'santa_karen', dict(at=1.65, db=-60)), (104, her('"Linda\'s saying it\'s you."')),
 (108, her('"Anyway! While you\'re here.\nMy Christmas lights won\'t turn on,"')), (118, 'santa_look', dict(at=1.0)), (121, draw('1_plug')),
 (124, 'house_light', dict(hit=(4.21, 125))), (128, card('HALF OF IT GOES OUT.\nHE SCRATCHES HIS HEAD', 'house, Santa')), (131, card('KICK', 'Santa')),
 (132, 'house_light', dict(at=4.9)), (137, draw('2_lights', 1.0, 1.1, .5, .4)), ('s63.26', draw('2_lights', 2.4, 3.0, .7, .02)),
 ('s64.16', card('1  BULB POPS', 'house')), ('s64.59', card('2  WINDOW', 'house')), ('s64.80', card('3  WINDOW', 'house')), ('s65.02', card('4  WINDOW', 'house')), ('s65.88', card('5  PORCH', 'house')), ('s66.73', card('6  CHIMNEY', 'house')), ('s67.16', card('7  LIKE A ROCKET', 'house')),
 ('s68.87', draw('5_walk_away', 1.0, 1.18, .5, .45)), ('s72.07', draw('4_after', 1.0, 1.05)), ('s76.42', 'sign', dict(at=1.9, db=8)), ('s81.42', None)]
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
        if 'hit' in o: h, b = o.pop('hit'); a = h - (T(b) - t0); note = f'hit on beat {b}'
        if a < 0: bad += 1; note += ' STARTS BEFORE THE TAKE'
        f = round(a * 30); o.setdefault('db', -5); shots.append([l[1], f / 30, (f + n) / 30, {**o, 'a': round(a, 4)}]); note = f'{l[1]} from {a:.3f} {note}'
    print(f'{t0:8.3f} {l[0]:>6} {off:5.0f}ms {n / 30:5.2f}s {note}')
json.dump({'shots': shots, 'music': [['../' + G + 'guide_1', 0, 0, 81.42, 0, 0, .1]], 'crf': 23, 'preset': 'veryfast'}, open(f'{HERE}/animatic.json', 'w'), indent=1); print('all on the beat' if not bad else f'{bad} WRONG'); sys.exit(bad > 0)
