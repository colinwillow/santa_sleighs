// THE OTHER NOSE: half a folding guest bed, stood on edge, mattress forward, on its own springs. What the car runs into flies off with a boing, and so does the car. He hangs it on in the workshop (workshop/bay.js) instead of the bathtub (tinker.js).
// Which one is on: nose(). It is kept in his phone; setNose() tells everybody who shows the car.
import { S2 } from './car.js';
import { skin, ball, tube } from './rig.js';
export const NOSES = ['tub', 'bed'];
export const nose = () => { try { return localStorage.getItem('santa.nose') === 'bed' ? 'bed' : 'tub'; } catch { return 'tub'; } };
export const setNose = n => { try { localStorage.setItem('santa.nose', n); } catch { } globalThis.dispatchEvent?.(new Event('santa.nose')); };
// real car measurements like everything in here: three pieces side by side as the tub has, HALF = half of all of it, MID = half the middle one
export const BED = { half: 1.5, mid: .52, foot: [.12, .40], head: [1.06, .20], thick: .10 };
const TICK = { c: 0xe6dcc0, t: 'cloth' }, IRONS = { c: 0x56685f, t: 'metal', gloss: .6 }, BRASS = { c: 0xcf9a35, t: 'metal', gloss: 1 };
export function bedPiece(B, x0, x1) {
  const f = BED.foot, h = BED.head, l = Math.hypot(h[0] - f[0], h[1] - f[1]), u = [(h[0] - f[0]) / l, (h[1] - f[1]) / l], n = [-u[1], u[0]], g = .012, a = x0 + g, b = x1 - g;
  // a point on the mattress: s along its height 0..1, t across it -1 (back) .. 1 (front)
  const at = (s, t) => [f[0] + (h[0] - f[0]) * s + n[0] * t * BED.thick, f[1] + (h[1] - f[1]) * s + n[1] * t * BED.thick];
  const ring = [[.05, 1], [.35, 1.16], [.68, 1.16], [.95, 1], [1, 0], [.95, -1], [.05, -1], [0, 0]].map(p => at(...p)), N = ring.length, X = [a, a + .05, (a + b) / 2, b - .05, b], big = [.86, 1, 1.05, 1, .86], my = (f[0] + h[0]) / 2, mz = (f[1] + h[1]) / 2, pt = (i, j) => { const p = ring[j % N], k = big[i]; return [X[i], my + (p[0] - my) * (k < 1 ? .97 : 1), mz + (p[1] - mz) * k]; };
  skin(B, 4, N, pt, { ...TICK, hull: 1, flip: 0 }); for (const i of [0, 4]) { const r = ring.map((_, j) => pt(i, j)); B.poly(i ? r : r.slice().reverse(), { ...TICK, ink: 0 }); }
  // the stripes of the ticking, and where it was slept through
  for (let x = a + .09; x < b - .05; x += .118) B.path([.05, .35, .68, .95].map((s, i) => { const [y, z] = at(s, i % 3 ? 1.21 : 1.05); return [x, y, z + .004]; }), .030, 0x9c3b30, .001);
  // the frame behind it, and the springs in between
  const y0 = f[0] - .02, y1 = h[0] + .04, zb = s => at(s, -1)[1] - .15; tube(B, [[a, y0, zb(0)], [a, y1, zb(1)], [b, y1, zb(1)], [b, y0, zb(0)], [a, y0, zb(0)]], .030, IRONS, 5);
  for (const e of [.28, .72]) for (const s of [.25, .75]) { const c = at(s, -1), x = a + (b - a) * e; B.path(Array.from({ length: 11 }, (_, i) => [x + (i % 2 ? .05 : -.05), c[0], c[1] - .15 * i / 10]), .016, 0x8f9488, .001); }
  for (const s of S2) { const x = s < 0 ? a : b; if (Math.abs(x) < BED.half - .05) continue; ball(B, x, y1 + .05, zb(1), .055, .055, .055, BRASS, 8, 5); }
}
