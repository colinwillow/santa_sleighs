// The high cabs, one table each for cabrun.js: he climbs up, squeezes in behind the wheel, the car sinks, the door shuts. The moves come from cab/moves.py. Places in the car's own metres, everything shut.
import { cab, rimOf, backwards } from './cabrun.js';
import { WHEEL as PLOW } from '../plough.js';
import { WHEEL as MAIL } from '../mail.js';
import { WHEEL as ICE } from '../icecream.js';
import { WHEEL as TINKER } from '../tinker.js';
import { WHEEL as COUPE } from '../coupe.js';
import { WHEEL as TRUCK } from '../truck.js';
import { K } from '../car.js';
const END = 4.7, out = L => ({ in: L, out: { Left: backwards(L.Left, END), Right: backwards(L.Right, END) } });
// his left elbow lies on the edge of the window
const elbow = W => a => ({ ...rimOf(W)(a), pole: [1, .55, -.3] });
// his hand on the handle: the elbow out at his left and down, the palm on the door, whatever height it has (Colin, Dec 28: "his left arm turns upside down": over his shoulder the arm looked for a place of its own and went up)
export const DOWN = { pole: [.22, -.95, .34], firm: 1 }, DOWNR = { pole: [.20, -.90, -.35], firm: 1 };
// what he holds on to: the top edge of the door (z along it), an upright, the handle
const edge = (n, x, y, z) => ({ in: n, at: [x, y, z], way: [0, 0, 1], r: .03, flat: 1 }), post = (x, y, z, r = .035) => ({ in: '', at: [x, y, z], way: [0, 1, 0], r }), grip = (n, x, y, z) => ({ in: n, at: [x, y, z], way: [0, 0, -1], r: .02, ...DOWN });
const swing = n => (p, a) => { p[n].rotation.y = -a; };
const rims = W => ({ WHEEL: W, left: elbow(W), right: rimOf(W) });
// on his way in he pulls himself across by the dashboard, right of the wheel: his elbow goes round in front of his belly instead of through it (Colin's producer)
const dash = (W, z = .04) => { const o = rimOf(W)(-1.85, -1); return { in: '', at: [o.at[0] - .25 * K, o.at[1] + .10 * K, o.at[2] + z * K], way: [0, 0, 1], r: .03, flat: 1, pole: [-1, .1, .2] }; };
const climb = (W, door, low, sill, back, arc = [-.16, .04, 0]) => out({ Left: [[0, 0, null], [.28, .80, door], [1.20, 2.30, low], [2.70, 3.50, sill, [0, .06, 0]], [3.66, 4.06, { ...sill, pole: [1, .55, -.3] }, [0, .05, 0]], [4.50, 99, elbow(W)(1.8)]], Right: [[0, 1.30, null], [1.66, 2.26, back, arc], [2.90, 3.10, dash(W)], [3.5, 99, rimOf(W)(-1.85, -1)]] });

const plough = cab({ ...rims(PLOW), clips: { in: './cab/plough.json' }, door: swing('doorL'), whole: 1, track: .9, side: .8, top: [.5, 2.7, .3],
  FIT: { lean: -.022, drop: .012, fast: { in: 4.1, out: 4.1 }, near: 7, turn: .85, door: [1.1, -.15, 2.3], stand: [1.66, -.46], leave: [1.66, -.46, -78] },
  HANDS: climb(PLOW, grip('doorL', 1.13, 1.68, -.22), { in: 'doorL', at: [1.05, 1.58, -.36], way: [0, 1, 0], r: .04 }, edge('doorL', 1.075, 1.83, .42), { ...post(1.09, 1.95, -.40), pole: [-.6, .2, -1] }, [-.2, .1, -.1]), ROOM: [[1.75, .45, .30], [2.1, .10, .20], [1.7, -.45, .40]] });
// the mail van: the door slides back. He throws it open, holds on to the two uprights, and pulls it shut by its edge
const slides = (p, a) => { const t = Math.max(0, (a - .12) / .88), run = t < .82 ? (t / .82) ** 1.6 : 1 - Math.sin((t - .82) / .18 * Math.PI) * .045, out = Math.min(1, Math.max(0, a / .2)); p.doorL.position.set((.88 + out * out * (3 - 2 * out) * .16) * K, p.doorL.position.y, (-.14 - Math.min(1.02, run) * .90) * K); };
const shutBy = { in: 'doorL', at: [.975, 1.45, .90], way: [0, 1, 0], r: .035 };
const mail = cab({ ...rims(MAIL), clips: { in: './cab/mail.json' }, door: slides, tips: 1, track: .85, side: .8, top: [.45, 2.6, .5], also: () => import('./mailrun.js'),
  FIT: { lean: -.030, drop: .022, fast: { in: 4.1, out: 4.1 }, near: 7, turn: .85, door: [1.05, .45, 2.2], stand: [1.60, .45], leave: [1.62, .45, -78] },
  HANDS: out({ Left: [[0, 0, null], [.28, .62, grip('doorL', 1.05, 1.25, .83)], [.86, 1.15, null], [1.62, 3.30, post(.99, 1.62, .985)], [3.74, 4.06, shutBy], [4.50, 99, elbow(MAIL)(1.8)]], Right: [[0, 1.30, null], [1.66, 2.26, { ...post(1.0, 1.60, -.19), ...DOWNR }, [-.30, .06, 0]], [2.90, 3.10, dash(MAIL)], [3.5, 99, rimOf(MAIL)(-1.85, -1)]] }), ROOM: [[1.55, .40, .35], [1.25, -.55, .12]] });
// getting out, his right arm hangs free once it has let go of the dashboard: on the narrow post it went through the wall
const loose = H => { H.out.Right.splice(2, 99, [2.9, 99, null]); return H; };
const icecream = cab({ ...rims(ICE), clips: { in: './cab/icecream.json' }, door: swing('doorL'), tips: 1, track: .92, side: .8, top: [.5, 2.7, .7], also: () => import('./icerun.js'),
  FIT: { lean: -.055, drop: .03, fast: { in: 4.1, out: 4.1 }, near: 7, turn: .85, door: [1.1, .60, 2.2], stand: [1.66, .37], leave: [1.66, .37, -78] },
  HANDS: loose(climb(ICE, grip('doorL', 1.13, 1.175, .52), { in: 'doorL', at: [1.05, 1.52, .37], way: [0, 1, 0], r: .04 }, edge('doorL', 1.06, 1.46, 1.02), { ...post(1.09, 1.60, .30), ...DOWNR })), ROOM: [[1.75, 1.20, .30], [2.1, .85, .20], [1.7, .35, .40]] });
// the green truck: up on the bar, then the floor. A long door: he holds it by its rear end
const truck = cab({ ...rims(TRUCK), press: .7, duck: 1, low: .02, aft: .10, back: .24, chin: .32, clips: { in: './cab/truck.json' }, door: swing('doorL'), whole: 0, track: 1.0, side: .8, top: [.5, 2.2, 0], also: () => import('./truckrun.js'),
  FIT: { lean: -.045, drop: .03, fast: { in: 4.1, out: 4.1 }, near: 7, turn: .85, door: [1.15, -.20, 2.3], stand: [1.72, -.50], leave: [1.74, -.55, -78] },
  HANDS: climb(TRUCK, grip('doorL', 1.135, 1.629, -.35), { in: 'doorL', at: [1.08, 1.686, -.45], way: [0, 1, 0], r: .04 }, edge('doorL', 1.06, 1.736, .30), { ...post(1.0, 2.138, -.58), pole: [-.6, .2, -1] }, [-.2, .1, -.1]), ROOM: [[1.85, .70, .30], [2.3, .30, .20], [1.75, -.50, .40]] });
// the tinkerer's car: low like the small one, so he gets in like into that (cab/low.py). Beside him the levers, which he only reaches for when he needs them (tinkerrun.js)
const SILL = z => ({ in: 'doorFL', at: [1.05, 1.195, z], way: [0, 0, 1], r: .032, flat: 1 }), PILLAR = { in: '', at: [.93, 1.40, .91], way: [0, .67, -.74], r: .03 }, rimT = rimOf(TINKER), restT = elbow(TINKER);
const tinker = cab({ ...rims(TINKER), press: .55, clips: { in: './cab/tinker_in.json', out: './cab/tinker_out.json' }, door: swing('doorFL'), track: .92, side: .8, top: [.4, 1.7, .4], also: () => import('./tinkerrun.js'),
  FIT: { lean: -.050, drop: .022, fast: { in: 4.1, out: 3.3 }, near: 7, turn: .85, door: [1.17, -.19, 1.9], stand: [1.55, -.60], leave: [1.77, -.77, -62] },
  HANDS: { in: { Left: [[0, 0, null], [.28, .80, { in: 'doorFL', at: [1.12, 1.025, -.075], way: [0, 0, -1], r: .02, ...DOWN }], [1.12, 1.16, null], [1.56, 2.20, SILL(.30)], [3.50, 4.20, { ...SILL(.30), pole: [1, .55, -.3] }, [0, .05, 0]], [4.78, 99, restT(1.8)]], Right: [[0, 1.0, null], [1.62, 2.30, { in: '', at: [.80, 1.79, .13], way: [0, 0, 1], r: .03 }, [.12, -.02, .10]], [2.68, 99, rimT(-1.85, -1)]] },
    out: { Left: [[0, .02, restT(1.8), [.02, .08, 0]], [.20, 1.98, SILL(.33)], [2.45, 2.95, SILL(-.16), [0, .05, 0]], [3.25, 99, null]], Right: [[0, 1.35, rimT(-1.85, -1), [0, .05, 0]], [1.72, 2.12, PILLAR, [.05, -.05, -.30]], [2.85, 99, null]] } },
  ROOM: [[1.72, .68, .30], [2.14, .48, .20], [1.57, -.12, .35], [1.77, -.77, .42]] });
// his old coupe: he gets in and sits as in the tinkerer's car, only everything is a hand lower (low)
const EDGE = z => ({ in: 'doorL', at: [1.045, 1.135, z], way: [0, 0, 1], r: .032, flat: 1 }), rimC = rimOf(COUPE), restC = elbow(COUPE), LOW = .10;
const coupe = cab({ ...rims(COUPE), right: (a, u) => rimC(a - .75, u), press: .5, early: .9, duck: 1, elbow: 1, low: LOW, aft: .12, back: .30, chin: .34, clips: { in: './cab/tinker_in.json', out: './cab/tinker_out.json' }, door: swing('doorL'), track: .98, side: .8, top: [.4, 1.7, .2], also: () => import('./couperun.js'),
  FIT: { lean: -.035, drop: .022, fast: { in: 4.1, out: 3.3 }, near: 7, turn: .85, door: [1.17, -.19, 1.9], stand: [1.55, -.60], leave: [1.77, -.77, -62] },
  HANDS: { in: { Left: [[0, 0, null], [.28, .80, { in: 'doorL', at: [1.12, .98, -.42], way: [0, 0, -1], r: .02, ...DOWN }], [1.12, 1.16, null], [1.56, 2.20, EDGE(.30)], [3.50, 4.20, { ...EDGE(.30), pole: [1, .55, -.3] }, [0, .05, 0]], [4.78, 99, restC(1.8)]], Right: [[0, 1.0, null], [1.62, 2.30, { in: '', at: [.80, 1.72, .10], way: [0, 0, 1], r: .03 }, [.12, -.02, .10]], [2.68, 99, rimC(-1.85, -1)]] },
    out: { Left: [[0, .02, restC(1.8), [.02, .08, 0]], [.20, 1.98, EDGE(.33)], [2.45, 2.95, EDGE(-.16), [0, .05, 0]], [3.25, 99, null]], Right: [[0, 1.35, rimC(-1.85, -1), [0, .05, 0]], [1.72, 2.12, { in: '', at: [.93, 1.33, .84], way: [0, .67, -.74], r: .03 }, [.05, -.05, -.30]], [2.85, 99, null]] } },
  ROOM: [[1.72, .68, .30], [2.14, .48, .20], [1.57, -.12, .35], [1.77, -.77, .42]] });
// Karen's street (CARS.plow in index.js): the same car, his tub is the blade
const as = crew => ({ crew }), P = as(plough), L = as(mail), I = as(icecream), N = as(tinker), O = as(coupe), G = as(truck);
export { P as plough, L as mail, I as icecream, N as tinker, O as coupe, G as truck };
