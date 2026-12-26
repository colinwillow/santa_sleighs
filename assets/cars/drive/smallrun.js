// The small hatchback (../small.js): what cabrun.js needs to know about it. The moves come from small/moves.py (in.json, out.json).
import { WHEEL } from '../small.js';
import { cab, rimOf } from './cabrun.js';
// lean: the car hangs on his side, for good; drop: and lies that much lower. fast: how much quicker the short version runs; near: a monster this close makes him hurry; turn: how far the wheel goes round; door: where the button is, how near he has to be
export const FIT = { lean: -.066, drop: .022, fast: { in: 4.1, out: 3.3 }, near: 7, turn: .85, door: [.95, -.42, 1.75], stand: [1.33, -.83], leave: [1.55, -1.0, -62] };
// his hands, on the clock of in.json and out.json (holds.js). Getting out he never reaches over himself: the left one pushes the door open and stays on top of it until he stands and shuts it, the right one pushes off the wheel and then holds on to the post in front of the door
const SILL = z => ({ in: 'doorL', at: [.80, .945, z], way: [0, 0, 1], r: .032, flat: 1 }), rim = rimOf(WHEEL), POST = { in: '', at: [.76, 1.12, .73], way: [0, .75, -.66], r: .03 };
// his left elbow lies on the edge of the window
const ELBOW = a => ({ ...rim(a), pole: [1, .55, -.3] });
const HANDS = {
  in: { Left: [[0, 0, null], [.28, .80, { in: 'doorL', at: [.90, .79, -.47], way: [0, 0, -1], r: .02 }], [1.12, 1.16, null], [1.56, 2.20, SILL(.10)], [3.50, 4.20, { ...SILL(.10), pole: [1, .55, -.3] }, [0, .05, 0]], [4.78, 99, ELBOW(1.8)]], Right: [[0, 1.0, null], [1.62, 2.30, { in: '', at: [.70, 1.515, -.10], way: [0, 0, 1], r: .03 }, [.12, -.02, .10]], [2.68, 99, rim(-1.85, -1)]] },
  out: { Left: [[0, .02, ELBOW(1.8), [.02, .08, 0]], [.20, 1.98, SILL(.13)], [2.45, 2.95, SILL(-.42), [0, .05, 0]], [3.25, 99, null]], Right: [[0, 1.35, rim(-1.85, -1), [0, .05, 0]], [1.72, 2.12, POST, [.05, -.05, -.30]], [2.85, 99, null]] } };
const ROOM = [[1.50, .45, .30], [1.92, .25, .20], [1.35, -.35, .35], [1.55, -1.0, .42]];
export const crew = cab({ FIT, HANDS, ROOM, WHEEL, press: .28, clips: { in: './small/in.json', out: './small/out.json' }, door: (p, a) => { p.doorL.rotation.y = -a; }, left: ELBOW, right: rim });
