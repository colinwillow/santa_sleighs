// The hood he rides on: torn off some old red car, dented, its grille and four round headlights still on it. Forward is +z, +x is his left as he looks down the hill. Nothing on it says what car it was.
import * as T from 'three';
import { Build, rnd } from '../../pieces/corner/build.js';
export const TOP = .15, HALF = { w: .70, l: .86 };
export function hood(M) {
  const B = new Build(), R = rnd(5), nx = 13, nz = 15, P = [];
  // the sheet: crowned, a crease on both sides, dents, the back edge bent up where it was torn off
  const dent = [[-.30, .30, .16, .055], [.38, -.10, .20, .06], [-.12, -.45, .17, .05], [.10, .55, .13, .04], [-.52, -.2, .12, .05]], y = (x, z) => { let h = TOP - .10 * Math.pow(Math.abs(x) / HALF.w, 3) - .035 * sm(.18, .26, Math.abs(x)) + .03 * sm(.5, .42, Math.abs(z)) - .10 * sm(.62, .86, z) + .13 * sm(-.66, -.86, z) * (.6 + .4 * Math.sin(x * 9)); for (const [a, b, r, d] of dent) h -= d * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r)); return h; };
  function sm(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, jag = j === 0 ? R() * .09 : 0, x = u * HALF.w * (1 - .05 * v * v) + (R() - .5) * .022, z = v * HALF.l + jag + (R() - .5) * .022; P.push([x, y(x, z), z]); }
  // three paints: red, darker red where it is worn, rust; thin snow in the dents
  const groups = { red: [], worn: [], rust: [], snow: [] }; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, t = [P[a], P[a + nx + 1], P[a + 1], P[a + 1], P[a + nx + 1], P[a + nx + 2]], k = Math.sin(i * .9 + j * .35) + Math.sin(j * .8 - i * .5 + 2), edge = j < 1 || i < 1 || i > nx - 2; (edge && Math.sin(i * 1.3 + j * .9) > .1 ? groups.rust : k > 1.15 ? groups.worn : groups.red).push(...t); }
  const geo = l => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(l.flat()), 3)); g.computeVertexNormals(); return g; };
  B.add(geo(groups.red), { c: 0x9c2f27, t: 'car', gloss: .5, ink: 0 }); B.add(geo(groups.worn), { c: 0x7e2822, t: 'car', ink: 0 }); if (groups.rust.length) B.add(geo(groups.rust), { c: 0x6a3d28, ink: 0 }); if (groups.snow.length) B.add(geo(groups.snow), { c: 0xd2c8aa, snow: 1, ink: 0 });
  // ink along the rim, the creases and the bent edge
  const at = (i, j) => P[j * (nx + 1) + i], up = p => [p[0], p[1] + .006, p[2]]; for (const i of [0, nx]) for (let j = 0; j < nz; j++) B.seg(at(i, j), at(i, j + 1), .026); for (const j of [0, nz]) for (let i = 0; i < nx; i++) B.seg(at(i, j), at(i + 1, j), .026); for (const i of [4, 9]) for (let j = 1; j < nz; j++) B.seg(up(at(i, j)), up(at(i, j + 1)), .012);
  for (const [a, b, r] of dent) for (let k = 0; k < 3; k++) { const w = k * .7 + a * 9, q = r * .8; B.seg([a + Math.cos(w) * q, y(a + Math.cos(w) * q, b + Math.sin(w) * q) + .008, b + Math.sin(w) * q], [a + Math.cos(w + .7) * q, y(a + Math.cos(w + .7) * q, b + Math.sin(w + .7) * q) + .008, b + Math.sin(w + .7) * q], .010); }
  // the front: a frame, bars, two pairs of lamps
  const z = HALF.l, w = HALF.w; B.box(-w, w, -.07, .115, z - .08, z + .02, { c: 0x23261f, ink: .02 }); for (const h of [.105, -.065]) B.box(-w - .02, w + .02, h, h + .035, z - .03, z + .06, { c: 0x9a9c88, t: 'metal', gloss: .7, ink: .012 }); for (const x of [-w - .02, w - .02]) B.box(x, x + .04, -.065, .14, z - .03, z + .06, { c: 0x9a9c88, t: 'metal', gloss: .7, ink: .012 });
  for (let i = 0; i < 5; i++) B.box(-.23, .23, -.03 + i * .027, -.018 + i * .027, z + .01, z + .035, { c: 0x7d8274, ink: 0 }); B.box(-.012, .012, -.03, .10, z + .01, z + .045, { c: 0x7d8274, ink: 0 });
  const lamps = [], L = new Build(); for (const x of [-.545, -.355, .355, .545]) { const g = new T.CylinderGeometry(.092, .092, .05, 14); g.rotateX(Math.PI / 2); g.translate(x, .025, z + .03); B.add(g, { c: 0x9a9c88, t: 'metal', ink: .012, hull: 1 }); const q = new T.CylinderGeometry(.074, .074, .03, 14); q.rotateX(Math.PI / 2); q.translate(x, .025, z + .056); (Math.abs(x) < .4 ? L : B).add(q, { c: 0xffd468, e: x > .5 ? 1.7 : 1, ink: .014 }); lamps.push([x, .025, z + .1]); }
  // snow that stays lying on it
  for (const [x, z0, s] of [[-.50, -.62, .13], [.46, .52, .12], [-.05, .66, .10], [.55, -.45, .09]]) B.lump(x, y(x, z0) - .012, z0, s * 1.3, .035, s, Math.round(x * 90 + 70), 8);
  // underneath: a dark sheet a little smaller
  B.box(-w + .06, w - .06, -.03, .02, -z + .34, z - .1, { c: 0x2c241f, ink: 0 });
  // one sees it in every flip: the pressed frame a hood has inside, a rim and two crossing braces, with rust at the ends
  { const o = { c: 0x7e2822, t: 'car', ink: .012 }, u = -.055, x = w - .10, a = -z + .38, b = z - .14; for (const s of [-1, 1]) { B.box(s < 0 ? -x : x - .09, s < 0 ? -x + .09 : x, u, -.02, a, b, o); B.box(-x, x, u, -.02, s < 0 ? a : b - .09, s < 0 ? a + .09 : b, o); B.pipe([[-s * (x - .05), u, a + .05], [s * (x - .05), u, b - .05]], .036, { c: 0x6a231e, ink: .010 }, 4); } for (const [q, r] of [[-x + .05, a + .05], [x - .05, b - .05]]) B.box(q - .08, q + .08, u - .012, u + .01, r - .08, r + .08, { c: 0x6a3d28, ink: 0 }); }
  const root = new T.Group(), ms = [...B.meshes(M)], pair = L.meshes(M); root.add(...ms, ...pair); return { root, meshes: ms.filter(m => m !== B.made.L), pair, lamps, y };
}
