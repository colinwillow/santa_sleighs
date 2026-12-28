"""python3 -B rub.py <folder of the clip library>: his right hand goes to his ear and down again (recorded: Talking_On_A_Cell_Phone, the moment he lifts it) -> pieces/corner/santa/act/three/earrub.json. Only the right arm; feed.js lays the palm on the ear."""
import sys, os, json, subprocess, tempfile
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../pieces/corner/santa'); D = tempfile.mkdtemp()
subprocess.run([sys.executable, '-B', S + '/clips.py', S + '/santa3.glb', sys.argv[1], D + '/k.glb', 'earrub=Talking_On_A_Cell_Phone:once'], check=True, env={**os.environ, 'HANDS': '1'})
subprocess.run([sys.executable, '-B', S + '/act/bake.py', D + '/k.glb', 'earrub=earrub:3.45:5.75'], check=True, env={**os.environ, 'OUT': S + '/act/three'})
f = S + '/act/three/earrub.json'; d = json.load(open(f)); d['tr'] = {n: v for n, v in d['tr'].items() if 'Right' in n and any(k in n for k in ('Shoulder', 'Arm', 'Hand'))}; json.dump(d, open(f, 'w'), separators=(',', ':'))
