"""python3 -B low.py <santa3.glb undone with gltf-transform copy> <folder> -> tinker_in.json, tinker_out.json : the small hatchback's moves (../small/moves.py) carried over to a bigger low car. Same steps on the ground, everything in the car moved to where that car has it. Hands: the game lays them (../holds.js)."""
import sys, os, importlib.util; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../small'); sys.path.insert(0, D); from play import *
s = importlib.util.spec_from_file_location('small_moves', os.path.join(D, 'moves.py')); small = importlib.util.module_from_spec(s); s.loader.exec_module(small)
# out: how much wider the car is at the door, in: how much further out the seat is; up: the seat, foot: the floor is that much higher; on: everything that much further forward; lean: of the small car's
CARS = dict(tinker=dict(out=.22, inn=.11, up=.30, foot=.15, on=.23, lean=.76))
def carried(C, c):
    side = lambda x: c['inn'] + (c['out'] - c['inn']) * float(np.clip((x - .45) / .6, 0, 1))
    def hip(t): x, y, z, a = C['hip'](t); return A(x + side(x), y + c['up'] * (1 - float(C['ground'](t)[0])), z + c['on'], a)
    def foot(f):
        def g(t): v = np.array(f(t), float); v[0] += side(v[0]); v[1] += c['foot'] * (1 - float(np.clip(v[5], 0, 1))); v[2] += c['on']; return v
        return g
    lean = lambda t: C['lean'](t) * c['lean']; N = [(0, 99, None, None, .2)]
    return {**C, 'hip': hip, 'footR': foot(C['footR']), 'footL': foot(C['footL']), 'lean': lean, 'handL': N, 'handR': N}
for n, c in CARS.items(): play(n + '_in', 4.5, carried(small.IN, c)); play(n + '_out', 3.0, carried(small.OUTB, c))
