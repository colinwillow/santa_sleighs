// THE WAY HOME BY CAR (pieces/town/homeward.js plays it, workshop/bay.js ends it): a bedsheet on a washing line in the field beside his garage, with a tunnel painted on it. He drives into it, and for as long as the hall needs to wake up he drives IN the painting: stones, road and lamps as badly painted as from outside.
// tunnel: poles, line, cloth. tunnel with inside: 1 = RINGS arches of painted stones, GAP metres apart (they are pushed along under the car), the cloth on the car, a corner of it over the lens
import { tube } from './rig.js';
import { S2 } from './car.js';
import { sheet, drape } from '../workshop/sheet.js';
export const LINE = { half: 2.55, low: .16, top: 3.75, pole: 3.05 }, RINGS = 9, GAP = 4;
const WOOD = { c: 0x7b5a3c, t: 'wood', ink: .012 };
function outside(P) {
  const L = LINE, F = P.part('poles', { mat: 'wood', hp: 9999 });
  for (const s of S2) { F.push(s * L.pole, 0, 0, 0, 0, s * -.05); tube(F, [[0, -.3, 0], [0, L.top + .42, 0]], .065, WOOD, 7); F.box(-.42, .42, L.top + .16, L.top + .25, -.05, .05, WOOD); F.pop(); F.seg([s * L.pole * 1.03, L.top - .1, 0], [s * (L.pole + 1.25), .02, .1], .018, 0xb9ae90, .004); F.box(s * (L.pole + 1.25) - .04, s * (L.pole + 1.25) + .04, -.1, .22, .06, .14, WOOD); }
  F.path(Array.from({ length: 9 }, (_, i) => { const u = -1 + i / 4; return [u * L.pole * .96, L.top + .20 - .16 * (1 - u * u), 0]; }), .020, 0xd8d0b4, .004);
  const Q = P.part('cloth', { at: [0, L.top, 0], mat: 'cloth', hp: 9999 }), hang = u => .16 - .15 * (1 - u * u);
  sheet(Q, (u, v, l = 0) => [-u * (L.half - .10 * (1 - v)), hang(u) + (v - 1) * (L.top - L.low) + .05 * Math.cos(u * 6.3) * (1 - v), -l + .11 * Math.sin(u * 5.2 + .6) * (1 - v * .7) + .05 * Math.sin(u * 11 + v * 4)], { n: 12, m: 8, back: 1 });
  for (const u of [-.94, -.55, -.12, .33, .70, .95]) Q.box(-u * L.half - .025, -u * L.half + .025, hang(u) - .10, hang(u) + .10, -.03, .03, { c: 0xc79a55, t: 'wood', ink: .006 });
  for (const s of S2) P.round(s * L.pole, 0, .10, 0, L.top, null, 'pole');
}
function inside(P) {
  const Q = P.part('tube', { mat: 'none', hp: 9999 }), STONE = [0xa9a08a, 0x8f8877, 0xb8ad94], flat = (a, b, c, d, col, e = .55) => Q.quad(a, b, c, d, { c: col, t: 'cloth', e, ink: 0, hull: 0 }), end = RINGS * GAP;
  flat([-2.2, .01, -GAP * 2], [-2.0, .01, end], [2.1, .01, end], [2.2, .01, -GAP * 2], 0x4b4943);
  for (let k = -2; k < RINGS; k++) { const z = k * GAP; flat([-.09, .03, z], [-.07, .03, z + 1.7], [.08, .03, z + 1.6], [.09, .03, z + .1], 0xe0c56a);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10, x = Math.cos(a), y = Math.sin(a), g = 1 + .05 * Math.sin(i * 7), R = 2.75, H = 3.9, w = .17; const p = (t, r) => [Math.cos(t) * R * r, Math.max(.0, Math.sin(t)) * H * r, z]; flat(p(a + w, 1), p(a - w * .9, 1), p(a - w, 1.16 * g), p(a + w * .85, 1.14 * g), STONE[(i + k + 9) % 3]); }
    if (k % 2) flat([-.20, 3.30, z - .06], [.18, 3.27, z - .06], [.15, 3.62, z - .06], [-.17, 3.60, z - .06], 0xffd98a, 1); }
  drape(P.part('drape', { mat: 'cloth', hp: 9999 }));
  // the corner that whips over the lens
  sheet(P.part('flap', { mat: 'cloth', hp: 9999 }), (u, v, l = 0) => [u * 1.5, (v - .5) * 2.6 + .05 * Math.sin(u * 7), l + .06 * Math.sin(u * 6 + v * 5)], { n: 6, m: 6 });
}
export const tunnel = { id: 'tunnel', name: 'The painted tunnel', tags: ['prop'], size: [6.2, 4.2, .6], build: (P, o) => { if (o.inside) inside(P); else outside(P); return {}; } };
