// The ground: the road plane and the banks of ploughed snow, heap on heap.
import * as T from 'three';
import { rnd } from './build.js';
import { heaps } from './solids.js';
import { buried } from './zones.js';
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// height of the ground at x, d (used for walking too)
export function ground(x, d) { const l = sm(-3.05, -4.5, x) * (.42 + .3 * sm(7, 4.6, d) - .22 * sm(9, 13, d)), r = sm(1.95, 3.6, x) * (.42 - .12 * sm(12, 16, d)); return Math.max(0, x < 0 ? l : r); }
// gives back a function that takes out the snow under the snow: to be called when everything is built (the paint of what is built later depends on how much there is already)
export function snow(B, back) {
  const from = B.solid.p.length / 3, ends = [], done = () => buried(B, from, ends, ground);
  for (const s of [-1, 1]) { const nx = 10, nd = back ? 6 : 50, pos = [], idx = []; for (let i = 0; i <= nd; i++) { const d = back ? -46 + i * 7.75 : .5 + 99.5 * Math.pow(i / nd, 1.6); for (let j = 0; j <= nx; j++) { const x = s < 0 ? -3 - 7 * Math.pow(j / nx, 1.7) : 1.9 + 8 * Math.pow(j / nx, 1.7); pos.push(x, ground(x, d) - .03, -d); } }
    for (let i = 0; i < nd; i++) for (let j = 0; j < nx; j++) { const p = i * (nx + 1) + j; idx.push(p, p + 1, p + nx + 1, p + 1, p + nx + 2, p + nx + 1); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); q.setIndex(s < 0 ? idx.reverse() : idx); q.computeVertexNormals(); const N = q.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); B.add(q, { c: 0xcdc3a6, snow: 1, ink: 0 }); ends.push(B.solid.p.length / 3); }
  const L = (x, d, rx, ry, rz, i, seg = 16) => { heaps.push([x, ground(x, d) - ry * .22, -d, rx, ry, rz]); B.lump(x, ground(x, d) - ry * .22, -d, rx, ry, rz, i, seg); ends.push(B.solid.p.length / 3); };
  if (back) { const R = rnd(9); let n = 900; for (let d = 1; d > -44; d -= 2.1 - d * .07) for (const s of [-3.35, -4, 2.3, 3]) L(s + R() * .3, d, .6 + R() * .4, .18 + R() * .16, (1.1 + R() * .7) * (1 - d * .02), n++, 7); return done; }
  // left, close: the big ones by hand, as in the picture
  [[-4.15, 4.3, .5, .56, .5], [-4.5, 5.0, .45, .46, .45], [-4.0, 5.65, .46, .46, .46], [-4.7, 3.2, .7, .7, .8]].forEach((a, i) => L(...a, i + 1, 18));
  // smaller heaps on and in front of the big ones, rows stepping down to the kerb
  { const R = rnd(21); let n = 300; for (let d = 2.3; d < 8.6; d += .4) for (let j = 0; j < 5; j++) { const f = j / 4, r = .36 - .15 * f + R() * .1; L(-4.32 + f * 1.24 + (R() - .5) * .16, d + (R() - .5) * .3, r, r * (.8 - .22 * f), r * 1.12, n++, 9); }
    for (let d = 2.8; d < 9; d += .55) for (let j = 0; j < 3; j++) { const r = .24 + j * .09 + R() * .1; L(2.04 + j * .36 + R() * .14, d + (R() - .5) * .3, r, r * (.72 + j * .1), r * 1.1, n++, 9); } }
  // right, close: the pile at the foot of the pole and the heaps behind the red car
  [[2.9, 9.7, .62, .62, .6], [3.6, 9.9, .6, .8, .6], [2.4, 9.3, .46, .42, .48], [3.2, 9.0, .5, .5, .45], [2.9, 11.6, .7, .55, .7], [2.35, 8.1, .42, .36, .45], [2.2, 6.6, .36, .28, .4], [2.2, 5.3, .36, .26, .4], [2.5, 3.55, .55, .3, .5], [3.1, 3.3, .7, .45, .5], [2.15, 4.3, .4, .15, .45], [2.0, 3.6, .3, .1, .3]].forEach((a, i) => L(...a, i + 31, 16));
  const R = rnd(4); let n = 50;
  for (let d = 8.6; d < 46; d += .34 + d * .018) { const k = 1 + d * .012; for (let j = 0; j < (d > 24 ? 2 : 3); j++) { const x = -3.12 - j * .42 * k - R() * .3; L(x, d + R() * .3, (.26 + R() * .22 + j * .06) * k, (.09 + j * .07 + R() * .06), (.36 + R() * .3) * k, n++, d < 14 ? 9 : 7); } }
  for (let d = 2; d < 46; d += .36 + d * .02) { const k = 1 + d * .012; for (let j = 0; j < (d > 24 ? 2 : 4); j++) { const x = 2.02 + j * .42 * k + R() * .3; L(x, d + R() * .3, (.26 + R() * .2 + j * .05) * k, (.17 + j * .1 + R() * .1), (.28 + R() * .16) * k, n++, d < 12 ? 9 : 7); } }
  for (let d = 48; d < 98; d += 3) for (const s of [-3.6, 2.6]) L(s, d, 1, .3, 2, n++, 8);
  return done;
}
