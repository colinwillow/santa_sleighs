// What is left of the house with far too many lights (blast.js): a black hole in the floor, the stump of its chimney, a few burnt studs. It has the same origin as the house, so it lies in the same place.
import { rnd } from '../../pieces/corner/build.js';
const COAL = { c: 0x26221d, ink: .012, lc: 0x0f100c }, CHAR = { c: 0x3a2e25, t: 'wood', ink: .012 }, RAW = { c: 0x8a6238, t: 'wood', ink: .012 }, BRICK = { c: 0x9a4b34, t: 'brick', ink: .014 };
export function ruin(P) {
  const R = rnd(23), B = P.part('floor', { mat: 'wood', hp: 90 }), ragged = (cx, cz, rx, rz, n, k, y) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, q = 1 - k * (i % 2 ? R() : R() * .3); return [cx + Math.cos(a) * rx * q, y, cz - Math.sin(a) * rz * q]; }), Y = .635;
  B.poly(ragged(-.1, -.9, 3.5, 2.15, 34, .32, Y), { c: 0x352a22, ink: 0 }); B.poly(ragged(-.1, -.9, 2.5, 1.55, 30, .30, Y + .008), { c: 0x1d1a16, ink: 0 }); const hole = ragged(-.2, -.9, 1.6, 1.0, 18, .28, Y + .016); B.poly(hole, { c: 0x0c0d0a, ink: 0 });
  // the floorboards round the hole stand up like teeth
  for (let i = 0; i < hole.length; i++) { const [x, , z] = hole[i], a = Math.atan2(z + .9, x + .2), l = .45 + R() * .75, w = .07 + R() * .06; B.push(x, Y - .03, z, -a, 0, .35 + R() * .75); B.poly([[0, 0, -w], [l * .8, .02, -w * .8], [l, .02, w * (R() - .5)], [l * .7, .02, w], [0, 0, w]].reverse(), i % 3 ? CHAR : RAW); B.poly([[0, -.03, -w], [l * .8, -.01, -w * .8], [l, .0, 0], [l * .7, -.01, w], [0, -.03, w]], COAL); B.pop(); }
  // the stump: three courses still whole, then teeth of brick
  const S = P.part('stump', { mat: 'brick', hp: 90 }), x0 = -2.78, x1 = -1.92, z0 = -2.33, z1 = -1.47; S.box(x0, x1, .6, 1.75, z0, z1, BRICK); S.box(x0 + .14, x1 - .14, 1.752, 1.76, z0 + .14, z1 - .14, { ...COAL, ink: 0 }); for (const [a, b, c, d, h] of [[x0, x0 + .3, z0, z0 + .16, .62], [x0 + .3, x0 + .55, z0, z0 + .16, .38], [x0, x0 + .16, z0 + .16, z0 + .5, .44], [x0, x0 + .16, z0 + .5, z1, .18], [x1 - .16, x1, z0, z0 + .34, .26], [x0 + .16, x0 + .46, z1 - .16, z1, .12]]) S.box(a, b, 1.75, 1.75 + h, c, d, BRICK);
  for (let i = 0; i < 7; i++) { const a = R() * 6.28, r = .7 + R() * .8; S.push(-2.3 + Math.cos(a) * r, .66, -1.85 + Math.sin(a) * r, R() * 3, R(), 0); S.box(-.11, .11, -.035, .035, -.055, .055, { ...BRICK, t: 'none' }); S.pop(); }
  // burnt studs, and one corner that has not noticed yet
  const Q = P.part('studs', { mat: 'wood', hp: 20 }); for (const [x, z, h, t] of [[-3.15, 1.0, 1.5, .07], [-3.15, -.2, .7, -.12], [-1.9, 1.08, .55, .1], [3.2, 1.0, 1.15, -.06], [3.2, -.7, 1.9, .05], [3.2, -2.2, .8, .12], [1.9, 1.08, .4, -.1], [.9, -2.3, 1.3, .08]]) { Q.push(x, .6, z, 0, t * .6, t); Q.prism([[-.06, 0], [.06, 0], [.06, h * .82], [.02, h], [-.02, h * .88], [-.06, h * .95]], -.05, .05, CHAR); Q.pop(); }
  P.round(-2.35, -1.9, .6, 0, 1.8, 'stump'); return {};
}
