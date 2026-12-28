// THE RUBBER DUCK (docs/DUCKS.md, Colin: "I want some rubber duckies to be in this game"). One duck for the whole game: here is its shape, pieces/town/ducks.js makes them live in the town.
//   duck(B, { low, mid, c, dot })   puts one into a builder (it needs the paint of the set 'summer'): middle of its belly at 0, it looks to +z, water stands at WATER of its height
//   crown(B)              the one that one of them wears, sits at CROWN on its head
import * as T from 'three';
import { limb, egg, geo, TAU } from '../yard/util.js';
import { paint } from './util.js';
export const WATER = .075, CROWN = [0, .395, .055], SIZE = { r: .19, h: .42 }, YELLOW = 0xf0b21c, BEAK = 0xe2571f;
const INKY = 0x1c1a14;
// a flat round thing on its head: middle, which way it looks (yaw, pitch), radius
function disc(B, at, yaw, up, r, n, c, e = 0) { const g = new T.CircleGeometry(r, n); g.rotateX(-up); g.rotateY(yaw); g.translate(...at); B.add(g, { c, e, ink: 0, gloss: .6 }); }
export function duck(B, o = {}) {
  const lo = o.low, mid = o.mid, Y = { gloss: .25, ink: 0, hull: 1, rim: .25 }, D = paint(B, 'yellow', (x, y, z) => [(z + .28) / .56, y / .5 + x * .3], o.c || 0xffffff, .12), E = paint(B, 'yellow', (x, y, z) => [.98 - (z + .2) / .7, .1 + (y - .12) / .22], 0xf2dcc4, .1);
  // the body: an egg, flat below, broad in the chest, its tail comes up at the back
  { const g = new T.SphereGeometry(1, lo ? 7 : mid ? 10 : 18, lo ? 4 : mid ? 6 : 11), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const back = Math.max(0, -z), t = back * back; x *= .188 * (1 - .55 * t); y = Math.max(y, -.72) * .128 * (1 - .4 * t); z *= z < 0 ? .245 : .2; p.setXYZ(i, x, .09 + y + t * t * .13, z); } g.computeVertexNormals(); D.add(g, Y); }
  // the head, a little ahead of the middle
  { const g = new T.SphereGeometry(1, lo ? 6 : mid ? 10 : 17, lo ? 4 : mid ? 6 : 11); g.scale(.12, .114, .114); g.translate(0, .294, .06); D.add(g, Y); }
  // wings that stand off a little, the tip up
  if (!lo) for (const s of [-1, 1]) for (const k of mid ? [1] : [2, 1, 0]) { const w = mid ? 1.7 : 1, a = k * .032, b = k * .05; limb(E, [[s * .150, .105 + a * .6, .10 - k * .012], [s * (.194 - k * .007), .102 + a, .035 - k * .01], [s * (.193 - k * .012), .105 + a + b * .3, -.055 - k * .012], [s * (.158 - k * .012), .118 + a + b * .55, -.128 - k * .016]], [[.010, .014 * w], [.022, .032 * w], [.020, .031 * w], [.007, .012 * w]], { ...Y, up: [0, 1, 0] }, mid ? 5 : 7); }
  // the beak: two lips, always a little open
  if (lo) { const g = new T.ConeGeometry(.052, .09, 4); g.rotateX(Math.PI / 2); g.scale(1.3, .6, 1); g.translate(0, .265, .195); B.add(g, { c: BEAK, ink: 0 }); }
  else { const lip = (y, h, l, c, tilt) => { const g = new T.SphereGeometry(1, mid ? 6 : 9, mid ? 4 : 5); g.scale(.066, h, l); g.rotateX(tilt); g.translate(0, y, .165); B.add(g, { c, ink: 0, hull: 1, gloss: .8 }); }; lip(.274, .022, .068, BEAK, -.2); lip(.246, .015, .05, 0xb83c14, .16); if (!mid) for (const s of [-1, 1]) disc(B, [s * .017, .297, .196], 0, 1.1, .006, 5, 0x7a240c); }
  // round eyes that have seen him; dot: the plain painted ones of a duck that is only a toy
  for (const s of [-1, 1]) { const a = s * .47, y = .325, R = .123, at = k => [Math.sin(a) * R * k, y, .06 + Math.cos(a) * R * k * .95]; if (o.dot) { disc(B, at(1.02), a, .2, .021, lo ? 5 : 9, INKY); if (!lo) disc(B, at(1.05).map((v, i) => v + [.006, .008, 0][i]), a, .2, .006, 5, 0xf4eeda, .3); continue; } if (!lo) disc(B, at(.985), a, .2, .046, mid ? 11 : 17, INKY); disc(B, at(1.01), a, .2, .039, lo ? 5 : mid ? 11 : 17, 0xf4eeda, .25); disc(B, at(1.03), a - s * .08, .2, .0175, lo ? 4 : mid ? 7 : 11, INKY); }
  return B;
}
export function crown(B) {
  const G = { c: 0xe8b83a, e: .3, gloss: 1, ink: 0, hull: 1, rim: .4 }, n = 15, p = [], id = [], r0 = .072, r1 = .092; for (let i = 0; i <= n; i++) { const a = i / n * TAU, pk = i % 3 === 0 ? .085 : i % 3 === 1 ? .05 : .05, r = r0 + (r1 - r0) * (pk / .085); p.push([Math.cos(a) * r0, 0, Math.sin(a) * r0], [Math.cos(a) * r, pk, Math.sin(a) * r], [Math.cos(a) * (r - .012), pk - .004, Math.sin(a) * (r - .012)], [Math.cos(a) * (r0 - .012), .004, Math.sin(a) * (r0 - .012)]); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 4; id.push(a, a + 1, b, b, a + 1, b + 1); } B.add(geo(p, id), G);
  for (let i = 0; i < 5; i++) { const a = i * 3 / n * TAU; egg(B, Math.cos(a) * .093, .094, Math.sin(a) * .093, .013, .013, .013, G, 6, 4); const b = a + TAU / 10; egg(B, Math.cos(b) * .079, .024, Math.sin(b) * .079, .011, .013, .011, { c: i % 2 ? 0xc8322a : 0x2f8f7c, e: .4, ink: 0 }, 5, 3); }
  return B;
}
