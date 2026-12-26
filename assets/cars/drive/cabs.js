// The high cabs, one table each for cabrun.js: he climbs up, squeezes in behind the wheel, the car sinks, the door shuts. The moves come from cab/moves.py. Places in the car's own metres, everything shut.
import { cab, rimOf, backwards } from './cabrun.js';
import { WHEEL as PLOW } from '../plough.js';
import { WHEEL as MAIL } from '../mail.js';
import { WHEEL as ICE } from '../icecream.js';
import { K } from '../car.js';
const END = 4.7, out = L => ({ in: L, out: { Left: backwards(L.Left, END), Right: backwards(L.Right, END) } });
// his left elbow lies on the edge of the window
const elbow = W => a => ({ ...rimOf(W)(a), pole: [1, .55, -.3] });
// what he holds on to: the top edge of the door (z along it), an upright, the handle
const edge = (n, x, y, z) => ({ in: n, at: [x, y, z], way: [0, 0, 1], r: .03, flat: 1 }), post = (x, y, z, r = .035) => ({ in: '', at: [x, y, z], way: [0, 1, 0], r }), grip = (n, x, y, z) => ({ in: n, at: [x, y, z], way: [0, 0, -1], r: .02 });
const swing = n => (p, a) => { p[n].rotation.y = -a; };
const rims = W => ({ WHEEL: W, left: elbow(W), right: rimOf(W) });
const climb = (W, door, low, sill, back) => out({ Left: [[0, 0, null], [.28, .80, door], [1.20, 2.30, low], [2.70, 3.50, sill, [0, .06, 0]], [3.66, 4.06, { ...sill, pole: [1, .55, -.3] }, [0, .05, 0]], [4.50, 99, elbow(W)(1.8)]], Right: [[0, 1.30, null], [1.66, 2.26, back, [-.16, .04, 0]], [2.76, 2.9, { ...rimOf(W)(-1.85, -1), pole: [-1, .1, .3] }], [3.3, 99, rimOf(W)(-1.85, -1)]] });

const plough = cab({ ...rims(PLOW), clips: { in: './cab/plough.json' }, door: swing('doorL'), whole: 1, track: .9, side: .8, top: [.5, 2.7, .3],
  FIT: { lean: -.022, drop: .012, fast: { in: 4.1, out: 4.1 }, near: 7, turn: .85, door: [1.1, -.15, 2.3], stand: [1.66, -.46], leave: [1.66, -.46, -78] },
  HANDS: climb(PLOW, grip('doorL', 1.13, 1.68, -.22), { in: 'doorL', at: [1.05, 1.58, -.36], way: [0, 1, 0], r: .04 }, edge('doorL', 1.075, 1.83, .42), post(1.09, 1.95, -.40)), ROOM: [[1.75, .45, .30], [2.1, .10, .20], [1.7, -.45, .40]] });
// the mail van: the door slides back. He throws it open, holds on to the two uprights, and pulls it shut by its edge
const slides = (p, a) => { const t = Math.max(0, (a - .12) / .88), run = t < .82 ? (t / .82) ** 1.6 : 1 - Math.sin((t - .82) / .18 * Math.PI) * .045, out = Math.min(1, Math.max(0, a / .2)); p.doorL.position.set((.88 + out * out * (3 - 2 * out) * .16) * K, p.doorL.position.y, (-.14 - Math.min(1.02, run) * .90) * K); };
const shutBy = { in: 'doorL', at: [.975, 1.45, .90], way: [0, 1, 0], r: .035 };
const mail = cab({ ...rims(MAIL), clips: { in: './cab/mail.json' }, door: slides, tips: 1, track: .85, side: .8, top: [.45, 2.6, .5], also: () => import('./mailrun.js'),
  FIT: { lean: -.030, drop: .022, fast: { in: 4.1, out: 4.1 }, near: 7, turn: .85, door: [1.05, .45, 2.2], stand: [1.60, .45], leave: [1.62, .45, -78] },
  HANDS: out({ Left: [[0, 0, null], [.28, .62, grip('doorL', 1.05, 1.25, .83)], [.86, 1.15, null], [1.62, 3.30, post(.99, 1.62, .985)], [3.74, 4.06, shutBy], [4.50, 99, elbow(MAIL)(1.8)]], Right: [[0, 1.30, null], [1.66, 2.26, post(1.0, 1.60, -.19), [-.30, .06, 0]], [2.80, 2.95, { ...rimOf(MAIL)(-1.85, -1), pole: [-1, .1, .3] }], [3.3, 99, rimOf(MAIL)(-1.85, -1)]] }), ROOM: [[1.55, .40, .35], [1.25, -.55, .12]] });
const icecream = cab({ ...rims(ICE), clips: { in: './cab/icecream.json' }, door: swing('doorL'), tips: 1, track: .92, side: .8, top: [.5, 2.7, .7], also: () => import('./icerun.js'),
  FIT: { lean: -.055, drop: .03, fast: { in: 4.1, out: 4.1 }, near: 7, turn: .85, door: [1.1, .60, 2.2], stand: [1.66, .37], leave: [1.66, .37, -78] },
  HANDS: climb(ICE, grip('doorL', 1.13, 1.175, .52), { in: 'doorL', at: [1.05, 1.52, .37], way: [0, 1, 0], r: .04 }, edge('doorL', 1.06, 1.46, 1.02), post(1.09, 1.60, .30)), ROOM: [[1.75, 1.20, .30], [2.1, .85, .20], [1.7, .35, .40]] });
const as = crew => ({ crew }), P = as(plough), L = as(mail), I = as(icecream);
export { P as plough, L as mail, I as icecream };
