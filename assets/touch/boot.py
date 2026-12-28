"""python3 -B boot.py <folder of the clip library>: the three kicks of boot.js, recorded, cut and laid on Santa 3 -> pieces/corner/santa/act/three/kick*.json
kick: the flat sole (Sword_And_Shield_Kick). kick_toe: short, from the knee (Kick_Soccerball). kick_side: the outer edge, low (Mma_Kick_7); its boxer's arms and its head are left out, his own go on with what they do."""
import sys, os, json, subprocess, tempfile
H = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(H, '../../pieces/corner/santa'); D = tempfile.mkdtemp(); CUT = dict(kick=('Sword_And_Shield_Kick', .18, 1.13), kick_toe=('Kick_Soccerball', 0, .6), kick_side=('Mma_Kick_7', .21, 1.10))
subprocess.run([sys.executable, '-B', S + '/clips.py', S + '/santa3.glb', sys.argv[1], D + '/k.glb', *[f'{n}={c[0]}:once' for n, c in CUT.items()]], check=True, env={**os.environ, 'HANDS': '1'})
subprocess.run([sys.executable, '-B', S + '/act/bake.py', D + '/k.glb', *[f'{n}={n}:{a}:{b}' for n, (_, a, b) in CUT.items()]], check=True, env={**os.environ, 'OUT': S + '/act/three'})
f = S + '/act/three/kick_side.json'; d = json.load(open(f)); d['tr'] = {n: v for n, v in d['tr'].items() if not any(k in n for k in ('Shoulder', 'Arm', 'Hand', 'Neck', 'Head'))}; json.dump(d, open(f, 'w'), separators=(',', ':'))
